package main

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// discord is one install: res is Discord's resources folder, data is Fatal's folder.
type discord struct{ res, data string }

func (d discord) app() string  { return filepath.Join(d.res, "app.asar") }
func (d discord) orig() string { return filepath.Join(d.res, "_app.asar") }
func (d discord) prev() string { return filepath.Join(d.data, "previous-loader.asar") }

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

// rename is swapped out in tests
var rename = os.Rename

// busy is how long to keep trying a file that Windows won't let go of
var busy = 10 * time.Second

// patient tries again while something else has the file open. Discord's files can stay locked for a few seconds after it
// closes, and antivirus programs like to look at a file that just changed.
func patient(f func() error) error {
	for end := time.Now().Add(busy); ; time.Sleep(250 * time.Millisecond) {
		err := f()
		if err == nil || !held(err) {
			return err
		}
		if time.Now().After(end) {
			return errors.New("Windows is still holding on to one of Discord's files. Close Discord completely (also by the clock), wait a few seconds, then try again. If it keeps happening, your antivirus may be blocking april")
		}
	}
}

// held is true for "Access is denied" and for a file that's open somewhere else
func held(err error) bool {
	var n syscall.Errno
	return errors.Is(err, fs.ErrPermission) || runtime.GOOS == "windows" && errors.As(err, &n) && (n == 32 || n == 33)
}

// replace writes a file in one step, so a crash can't leave half of it.
func replace(path string, b []byte) error {
	// Nothing to do if it's the same already, and then it doesn't matter who has it open
	if i, err := os.Stat(path); err == nil && i.Size() == int64(len(b)) {
		if old, err := os.ReadFile(path); err == nil && bytes.Equal(old, b) {
			return nil
		}
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o644); err != nil {
		return err
	}
	if err := patient(func() error { return rename(tmp, path) }); err != nil {
		os.Remove(tmp)
		return err
	}
	return nil
}

// state looks at what app.asar is. Discord's own is large; a client mod's loader is tiny.
func (d discord) state() string {
	i, err := os.Stat(d.app())
	if err != nil {
		return "broken"
	}
	if i.Size() > 64<<10 {
		return "clean"
	}
	b, err := os.ReadFile(d.app())
	if err != nil {
		return "broken"
	}
	for _, m := range [][2]string{{"Lunar", "lunar"}, {"EmberDesktop", "ember"}, {"Vencord", "vencord"}} {
		if bytes.Contains(b, []byte(m[0])) {
			return m[1]
		}
	}
	return "other"
}

// loader is a two-file asar that starts Fatal, which then starts Discord.
func loader(patcher string) []byte {
	p, _ := json.Marshal(patcher)
	index, pkg := "require("+string(p)+")", "{\n\t\"name\": \"discord\",\n\t\"main\": \"index.js\"\n}"
	head := `{"files":{"index.js":{"size":` + strconv.Itoa(len(index)) + `,"offset":"0"},"package.json":{"size":` + strconv.Itoa(len(pkg)) + `,"offset":"` + strconv.Itoa(len(index)) + `"}}}`
	pad := (4 - len(head)%4) % 4
	var b bytes.Buffer
	for _, n := range []int{4, len(head) + pad + 8, len(head) + pad + 4, len(head)} {
		binary.Write(&b, binary.LittleEndian, uint32(n))
	}
	b.WriteString(head + strings.Repeat("\x00", pad) + index + pkg)
	return b.Bytes()
}

func (d discord) install() error {
	st := d.state()
	if st == "broken" || st != "clean" && !exists(d.orig()) {
		return errors.New("Discord's files look damaged. Reinstall Discord, then try again")
	}
	dist := filepath.Join(d.data, "dist")
	if err := os.MkdirAll(dist, 0o755); err != nil {
		return err
	}
	ours, err := fs.ReadDir(files(), "dist")
	if err != nil {
		return err
	}
	for _, f := range ours {
		b, err := fs.ReadFile(files(), "dist/"+f.Name())
		if err != nil {
			return err
		}
		if err := replace(filepath.Join(dist, f.Name()), b); err != nil {
			return err
		}
	}
	load := loader(filepath.Join(dist, "patcher.js"))
	switch st {
	case "clean":
		os.Remove(d.prev())
		os.Remove(d.orig())
		if err := patient(func() error { return rename(d.app(), d.orig()) }); err != nil {
			return err
		}
		if err := replace(d.app(), load); err != nil {
			patient(func() error { return rename(d.orig(), d.app()) })
			return err
		}
		return nil
	case "ember":
		// Ember kept whatever was there before it; that is the one worth going back to.
		os.Remove(d.prev())
		if b, err := os.ReadFile(filepath.Join(d.data, "..", "EmberDesktop", "previous-loader.asar")); err == nil {
			if err := replace(d.prev(), b); err != nil {
				return err
			}
		}
	case "vencord", "other":
		b, err := os.ReadFile(d.app())
		if err != nil {
			return err
		}
		if err := replace(d.prev(), b); err != nil {
			return err
		}
	}
	return replace(d.app(), load)
}

func (d discord) uninstall() error {
	if d.state() != "lunar" {
		return errors.New("april isn't installed in Discord")
	}
	if b, err := os.ReadFile(d.prev()); err == nil {
		if err := replace(d.app(), b); err != nil {
			return err
		}
		os.Remove(d.prev())
		return nil
	}
	if !exists(d.orig()) {
		return errors.New("Discord's original file is missing. Reinstall Discord to fix it")
	}
	if err := patient(func() error { return os.Remove(d.app()) }); err != nil {
		return err
	}
	return patient(func() error { return rename(d.orig(), d.app()) })
}

// newest finds the resources folder of the newest Discord version under root.
func newest(root string) string {
	dirs, _ := filepath.Glob(filepath.Join(root, "app-*"))
	best, at := []int(nil), ""
	for _, dir := range dirs {
		res := filepath.Join(dir, "resources")
		if !exists(filepath.Join(res, "app.asar")) {
			continue
		}
		var v []int
		for _, p := range strings.Split(strings.TrimPrefix(filepath.Base(dir), "app-"), ".") {
			n, _ := strconv.Atoi(p)
			v = append(v, n)
		}
		if at == "" || newerThan(v, best) {
			best, at = v, res
		}
	}
	return at
}

func newerThan(a, b []int) bool {
	for i := 0; i < len(a) || i < len(b); i++ {
		x, y := 0, 0
		if i < len(a) {
			x = a[i]
		}
		if i < len(b) {
			y = b[i]
		}
		if x != y {
			return x > y
		}
	}
	return false
}
