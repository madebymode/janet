package slack

import (
	"bytes"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	goslack "github.com/slack-go/slack"
)

type directoryClient struct {
	slackClient
	calls int
}

func (c *directoryClient) GetConversations(p *goslack.GetConversationsParameters) ([]goslack.Channel, string, error) {
	c.calls++
	if c.calls > 2 {
		return nil, "", errors.New("offline")
	}
	ch := goslack.Channel{}
	if p.Cursor == "" {
		ch.ID, ch.Name = "C1", "general"
		return []goslack.Channel{ch}, "next", nil
	}
	ch.ID, ch.Name = "C2", "design"
	return []goslack.Channel{ch}, "", nil
}

func TestChannelDirectoryCache(t *testing.T) {
	client := &directoryClient{}
	s := NewWebService(client, ServiceOptions{})
	if s.ChannelName("C1") != "general" || s.ChannelName("C2") != "design" || s.ChannelName("legacy") != "legacy" || client.calls != 2 {
		t.Fatal("expected a single paginated directory lookup")
	}
	s.cacheFetchedAt = time.Now().Add(-time.Hour)
	if s.ChannelName("C1") != "general" || s.ChannelName("C2") != "design" || client.calls != 3 {
		t.Fatal("failed refresh discarded names or retried before cooldown")
	}
}

type avatarTransport func(*http.Request) (*http.Response, error)

func (f avatarTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestAvatarDiskCache(t *testing.T) {
	photo, err := os.ReadFile("../web-react/public/judge-48.jpg")
	if err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	client := &fakeSlackClient{userBatches: [][]goslack.User{{{ID: "U1", Name: "alice", Profile: goslack.UserProfile{Image192: "https://avatars.slack-edge.com/avatar.jpg"}}}}}
	calls := 0
	original := avatarClient
	t.Cleanup(func() { avatarClient = original })
	avatarClient = &http.Client{Transport: avatarTransport(func(r *http.Request) (*http.Response, error) {
		calls++
		if r.Header.Get("Authorization") != "" {
			t.Fatal("sent Slack token to CDN")
		}
		if calls > 1 {
			return nil, errors.New("offline")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(bytes.NewReader(photo))}, nil
	})}
	serve := func() {
		s := NewWebService(client, ServiceOptions{AttachmentsDir: dir, SlackToken: "test"})
		w := httptest.NewRecorder()
		s.ServeAvatar(w, httptest.NewRequest("GET", AvatarPath("U1"), nil), "U1")
		if w.Code != 200 || w.Header().Get("Content-Type") != "image/jpeg" || !bytes.Equal(w.Body.Bytes(), photo) {
			t.Fatal("wrong photo response")
		}
	}
	serve()
	serve()
	if calls != 1 || client.getUsersCallCount() != 1 {
		t.Fatal("disk cache miss after restart")
	}
	files, _ := filepath.Glob(filepath.Join(dir, "avatars", "*"))
	if len(files) != 1 {
		t.Fatal("expected one cached photo")
	}
	old := time.Now().Add(-25 * time.Hour)
	if err := os.Chtimes(files[0], old, old); err != nil {
		t.Fatal(err)
	}
	serve()
	if calls != 2 {
		t.Fatal("expired photo was not refreshed")
	}
}
