package main

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestHeldFile(t *testing.T) {
	defer func() { rename, busy = os.Rename, 10*time.Second }()
	p := filepath.Join(t.TempDir(), "app.asar")
	os.WriteFile(p, []byte("old"), 0o644)
	denied, tries := &os.LinkError{Op: "rename", Old: "a", New: "b", Err: fs.ErrPermission}, 0
	rename = func(a, b string) error {
		if tries++; tries < 4 {
			return denied
		}
		return os.Rename(a, b)
	}
	if err := replace(p, []byte("new")); err != nil || tries != 4 {
		t.Fatal("let go after a moment:", err, tries)
	}
	if b, _ := os.ReadFile(p); string(b) != "new" {
		t.Fatal("not replaced")
	}
	busy, rename = 300*time.Millisecond, func(a, b string) error { return denied }
	if err := replace(p, []byte("new")); err != nil {
		t.Fatal("the same file is fine as it is:", err)
	}
	if err := replace(p, []byte("newer")); err == nil || errors.Is(err, fs.ErrPermission) {
		t.Fatal("should say what to do:", err)
	}
	if exists(p + ".tmp") {
		t.Fatal("left something behind")
	}
	if b, _ := os.ReadFile(p); string(b) != "new" {
		t.Fatal("the old one has to stay")
	}
}
