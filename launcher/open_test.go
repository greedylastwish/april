package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOpenDiscord(t *testing.T) {
	current.Store(nil)
	run, d := t.TempDir(), t.TempDir()
	t.Setenv("LUNAR_TEST", run)
	root := filepath.Join(d, "Discord")
	l := &launcher{data: filepath.Join(d, "Lunar"), discordRoot: root}
	l.load()
	if err := l.openDiscord(); err == nil || !strings.Contains(err.Error(), "discord.com") || running("discord") {
		t.Fatal("no Discord:", err)
	}
	res := filepath.Join(root, "app-1.0.9000", "resources")
	os.MkdirAll(res, 0o755)
	own := make([]byte, 100<<10)
	os.WriteFile(filepath.Join(res, "app.asar"), own, 0o644)
	os.WriteFile(filepath.Join(root, "app-1.0.9000", "Discord.exe"), nil, 0o755)
	must := func(what string) {
		t.Helper()
		if err := l.openDiscord(); err != nil {
			t.Fatal(what, err)
		}
		if l.discordStatus() != "lunar" || !running("discord") {
			t.Fatal(what, l.discordStatus(), running("discord"))
		}
	}
	must("puts april in and opens it")
	if l.installed() != files().discord {
		t.Fatal(l.installed(), files().discord)
	}
	// An older one is replaced, but never under a Discord that's in use
	js := filepath.Join(l.data, "dist", "renderer.js")
	b, _ := os.ReadFile(js)
	old := []byte(strings.Replace(string(b), files().discord, "1.0.0", 1))
	os.WriteFile(js, old, 0o644)
	must("in use")
	if l.installed() != "1.0.0" {
		t.Fatal("changed while Discord was running")
	}
	stop("discord")
	must("newer")
	if l.installed() != files().discord {
		t.Fatal("not updated", l.installed())
	}
	// The same number, made from other code
	stop("discord")
	b, _ = os.ReadFile(js)
	os.WriteFile(js, []byte(strings.Replace(string(b), "Vencord ", "Vencord 0", 1)), 0o644)
	if !l.otherBuild() || l.state()["otherBuild"] != true {
		t.Fatal("another build looks the same")
	}
	must("another build")
	if l.otherBuild() {
		t.Fatal("other build stayed")
	}
	// Discord updated itself: a new folder without april
	stop("discord")
	res = filepath.Join(root, "app-1.0.9001", "resources")
	os.MkdirAll(res, 0o755)
	os.WriteFile(filepath.Join(res, "app.asar"), own, 0o644)
	os.WriteFile(filepath.Join(root, "app-1.0.9001", "Discord.exe"), nil, 0o755)
	must("after a Discord update")
}
