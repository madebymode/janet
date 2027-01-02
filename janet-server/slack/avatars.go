package slack

import (
	"bytes"
	"context"
	"crypto/sha256"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sync"
	"time"
)

const maxAvatarBytes = 2 << 20

var avatarClient = &http.Client{
	Timeout:       6 * time.Second,
	CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
}

// Bound concurrent downloads and avoid fetching the same photo twice.
var avatarLocks [32]sync.Mutex

func AvatarPath(identity string) string {
	return "/api/avatars/" + url.PathEscape(identity)
}

// ServeAvatar resolves a workspace identity, never a client-supplied image URL.
func (s *Service) ServeAvatar(w http.ResponseWriter, r *http.Request, identity string) {
	if identity == "" || s.attachmentsDir == "" {
		http.NotFound(w, r)
		return
	}
	key := sha256.Sum256([]byte(identity))
	lock := &avatarLocks[key[0]%32]
	lock.Lock()
	defer lock.Unlock()
	dir := filepath.Join(s.attachmentsDir, "avatars")
	path := filepath.Join(dir, fmt.Sprintf("%x", key))
	data, _ := os.ReadFile(path)
	info, err := os.Stat(path)
	if len(data) == 0 || err != nil || time.Since(info.ModTime()) >= 24*time.Hour {
		if user, err := s.getSlackUserByUsername(identity); err == nil {
			src := user.Profile.Image192
			if src == "" {
				src = user.Profile.Image72
			}
			if fresh, err := downloadAvatar(r.Context(), avatarClient, src); err == nil {
				data = fresh
				if err := saveAvatar(path, data); err != nil && s.logger != nil {
					s.logger.Err(err).Error("failed to cache Slack avatar")
				}
			}
		}
	}
	if len(data) == 0 {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "private, max-age=3600")
	w.Header().Set("Content-Type", http.DetectContentType(data))
	http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(data))
}

func downloadAvatar(ctx context.Context, client *http.Client, src string) ([]byte, error) {
	u, err := url.Parse(src)
	if err != nil || u.Scheme != "https" || u.User != nil ||
		(u.Host != "avatars.slack-edge.com" && u.Host != "secure.gravatar.com") {
		return nil, fmt.Errorf("invalid Slack avatar source")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, src, nil)
	if err != nil {
		return nil, err
	}
	// Profile images are public CDN resources. Never send the Slack token.
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("avatar request returned %d", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxAvatarBytes+1))
	if err != nil || len(data) > maxAvatarBytes {
		return nil, fmt.Errorf("invalid avatar response")
	}
	switch http.DetectContentType(data) {
	case "image/jpeg", "image/png", "image/gif", "image/webp":
		return data, nil
	}
	return nil, fmt.Errorf("unexpected avatar format")
}

func saveAvatar(path string, data []byte) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	file, err := os.CreateTemp(dir, ".avatar-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	_, err = file.Write(data)
	if closeErr := file.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	return os.Rename(file.Name(), path)
}
