package server

import (
	"io/fs"
	"net/http/httptest"
	"os"
	"regexp"
	"testing"
	"testing/fstest"
)

func TestDashboardAssetVersions(t *testing.T) {
	files := fstest.MapFS{
		"web/static/js/main.js":   {Data: []byte("first")},
		"web/static/css/main.css": {Data: []byte("styles")},
	}
	for _, name := range []string{"app", "base", "index", "leaderboard", "stats"} {
		path := "web/templates/" + name + ".html"
		data, err := fs.ReadFile(os.DirFS(".."), path)
		if err != nil {
			t.Fatal(err)
		}
		files[path] = &fstest.MapFile{Data: data}
	}

	render := func() []string {
		t.Helper()
		s := &Server{webFS: files}
		if err := s.setupTemplates(); err != nil {
			t.Fatal(err)
		}
		w := httptest.NewRecorder()
		s.handleReactApp(w, httptest.NewRequest("GET", "/leaderboard", nil))
		if w.Header().Get("Cache-Control") != "no-cache" {
			t.Fatal("dashboard HTML must revalidate")
		}
		urls := regexp.MustCompile(`/static/(css/main\.css|js/main\.js)\?v=[0-9a-f]{16}`).FindAllString(w.Body.String(), -1)
		if len(urls) != 2 {
			t.Fatalf("expected two versioned assets in %s", w.Body.String())
		}
		return urls
	}
	before := render()
	files["web/static/js/main.js"].Data = []byte("second")
	after := render()
	if before[0] != after[0] || before[1] == after[1] {
		t.Fatalf("only the script URL should change: %v -> %v", before, after)
	}
}
