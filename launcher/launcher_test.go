package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func sumOf(b []byte) string { s := sha256.Sum256(b); return hex.EncodeToString(s[:]) }

// A release that comes out between the check and the press of Update is simply the one you get.
func TestReleaseInBetween(t *testing.T) {
	a, b := pack("99.5.0", "99.1.0", ""), pack("99.6.0", "99.1.0", "")
	asked := 0
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "json") {
			asked++
			if asked < 3 { // the old one is still named the first time Update looks
				fmt.Fprintf(w, `{"version":"99.5.0","file":"april.zip","sha256":"%s","needs":1}`, sumOf(a))
			} else {
				fmt.Fprintf(w, `{"version":"99.6.0","file":"april.zip","sha256":"%s","needs":1}`, sumOf(b))
			}
			return
		}
		w.Write(b)
	}))
	defer srv.Close()
	web, wait = srv.Client(), 0
	current.Store(nil)
	l := &launcher{data: t.TempDir(), discordRoot: "/none"}
	l.load()
	l.source = srv.URL + "/latest/update.json"
	if err := l.check(); err != nil {
		t.Fatal(err)
	}
	if err := l.fetchUpdate(); err != nil || files().version != "99.6.0" {
		t.Fatal(err, files().version)
	}
	if files().moving() == nil || previewLink("mb1") != "" {
		t.Fatal("addresses")
	}
}

// Slow is fine, silent isn't, and every kind of failure says what it is.
func TestFetch(t *testing.T) {
	quiet = 300 * time.Millisecond
	defer func() { quiet = 45 * time.Second }()
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/slow":
			for i := 0; i < 8; i++ {
				w.Write([]byte("x"))
				w.(http.Flusher).Flush()
				time.Sleep(100 * time.Millisecond)
			}
		case "/stuck":
			w.Write([]byte("x"))
			w.(http.Flusher).Flush()
			<-r.Context().Done()
		case "/busy":
			w.WriteHeader(429)
		case "/broken":
			w.WriteHeader(502)
		default:
			w.WriteHeader(404)
		}
	}))
	defer srv.Close()
	web = srv.Client()
	if b, err := fetch(srv.URL+"/slow", 99); err != nil || len(b) != 8 {
		t.Fatal("slow", err, len(b))
	}
	for at, want := range map[string]string{"/stuck": "halfway", "/busy": "too many", "/broken": "502", "/none": "no release"} {
		if _, err := fetch(srv.URL+at, 99); err == nil || !strings.Contains(err.Error(), want) {
			t.Error(at, err)
		}
	}
}

func TestBackups(t *testing.T) {
	d := t.TempDir()
	l := &launcher{data: d}
	set := filepath.Join(d, "settings", "settings.json")
	os.MkdirAll(filepath.Dir(set), 0o755)
	os.WriteFile(set, []byte(`{"v":"old"}`), 0o644)
	first, _ := l.backup()
	os.WriteFile(set, []byte(`{"v":"new"}`), 0o644)
	if err := l.restore(first); err != nil {
		t.Fatal(err)
	}
	if b, _ := os.ReadFile(set); string(b) != `{"v":"old"}` || len(l.backups()) != 2 {
		t.Fatal("restoring has to keep what was there", len(l.backups()))
	}
	mine := filepath.Join(d, "backups", "mine.zip")
	os.WriteFile(mine, nil, 0o644)
	os.Chtimes(mine, time.Unix(1, 0), time.Unix(1, 0))
	last := ""
	for i := 0; i < 40; i++ {
		last, _ = l.backup()
	}
	if n := len(l.backups()); n != mostBackups+1 || !exists(mine) || !exists(filepath.Join(d, "backups", last)) {
		t.Fatal(n)
	}
}

func TestDamagedFavorites(t *testing.T) {
	d := t.TempDir()
	l := &launcher{data: d}
	os.WriteFile(filepath.Join(d, "launcher.json"), []byte(`{"stars":["a"],`), 0o644)
	if err := l.prefer("look", "x"); err != nil {
		t.Fatal(err)
	}
	if old, _ := filepath.Glob(filepath.Join(d, "launcher damaged*.json")); len(old) != 1 {
		t.Fatal("the damaged one is gone")
	}
}

// Clearing never takes the background in use or anything someone added
func TestClear(t *testing.T) {
	current.Store(nil)
	d := t.TempDir()
	l := &launcher{data: d}
	var c struct{ Themes []struct{ ID, P string } }
	json.Unmarshal(files().file("ui/discord.json"), &c)
	id, pic := "", ""
	for _, x := range c.Themes {
		if previewName.MatchString(x.P) {
			id, pic = x.ID, x.P
		}
	}
	os.MkdirAll(filepath.Join(d, "settings"), 0o755)
	os.WriteFile(l.settingsFile(), []byte(`{"plugins":{"LunarThemes":{"theme":"`+id+`","walls":{"fatal":"file:wh222222"}}}}`), 0o644)
	dir := filepath.Join(d, "backgrounds", "downloads")
	os.MkdirAll(dir, 0o755)
	os.MkdirAll(filepath.Join(d, "previews", "window"), 0o755)
	for _, n := range []string{pic, "wh222222", "wh333333", "my-cat"} {
		os.WriteFile(filepath.Join(dir, n+".jpg"), make([]byte, 1<<20), 0o644)
	}
	if text, err := l.do("clear", request{}); err != nil || text != "Freed 1 MB" {
		t.Fatal(text, err)
	}
	for n, want := range map[string]bool{pic: true, "wh222222": true, "wh333333": false, "my-cat": true} {
		if exists(filepath.Join(dir, n+".jpg")) != want {
			t.Error(n, want)
		}
	}
}

// Every theme's picture comes with Fatal or has an address to get a preview from
func TestPreviewsCovered(t *testing.T) {
	current.Store(nil)
	for id, p := range files().picture() {
		if _, ok := files().thumbs().at[p]; p != "" && !ok && previewLink(p) == "" {
			t.Error(id, p)
		}
	}
}

// A second Fatal.exe finds the first one
func TestAlready(t *testing.T) {
	l := &launcher{data: t.TempDir(), key: "k", clients: map[chan string]bool{}}
	srv := httptest.NewServer(l)
	defer srv.Close()
	l.host = strings.TrimPrefix(srv.URL, "http://")
	if l.already() {
		t.Fatal("nothing is open")
	}
	os.WriteFile(l.openFile(), []byte(l.host+" wrong "+files().build()), 0o600)
	if l.already() {
		t.Fatal("wrong key")
	}
	os.WriteFile(l.openFile(), []byte(l.host+" k "+files().build()), 0o600)
	if !l.already() {
		t.Fatal("not found")
	}
	os.WriteFile(l.openFile(), []byte(l.host+" k"), 0o600)
	if l.already() {
		t.Fatal("showed the window of another build")
	}
}
