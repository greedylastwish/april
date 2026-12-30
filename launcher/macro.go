package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

// April: Macro is a program of its own, with its own versions. It lives in the
// branch "macro" on GitHub, so a new one doesn't need a new launcher. This window downloads, updates and opens it.
const macroHome = "https://raw.githubusercontent.com/greedylastwish/april/macro/macro.json"

const macroExe = "April Macro.exe" // Windows doesn't allow a colon in a file's name

// macroRelease is macro.json, changelog included. At is the commit that has the file: GitHub
// keeps old copies of a branch for some minutes, but a commit never changes.
type macroRelease struct {
	Version string        `json:"version"`
	File    string        `json:"file"`
	At      string        `json:"at"`
	Sum     string        `json:"sha256"`
	Size    int64         `json:"size"`
	Changes []macroChange `json:"changes"`
}

type macroChange struct {
	Version string   `json:"version"`
	Date    string   `json:"date"`
	Notes   []string `json:"notes"`
}

var commit = regexp.MustCompile(`^[0-9a-f]{40}$`)

func (l *launcher) macroFile(name string) string { return filepath.Join(l.data, "macro", name) }

func readMacro(path string) *macroRelease {
	b, err := os.ReadFile(path)
	var m macroRelease
	if err != nil || json.Unmarshal(b, &m) != nil || !plain.MatchString(m.Version) || len(m.Sum) != 64 {
		return nil
	}
	return &m
}

// macroLatest is the newest one april heard of, also from before when there's no internet.
func (l *launcher) macroLatest() *macroRelease {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.macro == nil {
		l.macro = readMacro(l.macroFile("latest.json"))
	}
	return l.macro
}

func (l *launcher) macroState() object {
	o := object{"installed": "", "latest": "", "size": 0, "running": running("macro"), "lost": false, "changes": []macroChange{}}
	if have := readMacro(l.macroFile("installed.json")); have != nil {
		if exists(l.macroFile(macroExe)) {
			o["installed"] = have.Version
		} else {
			o["lost"] = true // most likely an antivirus
		}
		o["changes"] = have.Changes
	}
	if m := l.macroLatest(); m != nil {
		o["latest"], o["size"], o["changes"] = m.Version, m.Size, m.Changes
	}
	return o
}

func (l *launcher) checkMacro() error {
	b, err := fetch(l.macroSource, 1<<20)
	if err != nil {
		return err
	}
	var m macroRelease
	if json.Unmarshal(b, &m) != nil || !plain.MatchString(m.Version) || m.File == "" || len(m.Sum) != 64 {
		return errors.New("The macro on GitHub has something else in it")
	}
	m.File = filepath.Base(filepath.FromSlash(m.File)) // always from the same place as macro.json
	l.mu.Lock()
	l.macro = &m
	l.mu.Unlock()
	if os.MkdirAll(l.macroFile(""), 0o755) == nil {
		replace(l.macroFile("latest.json"), b)
	}
	return nil
}

// getMacro downloads the newest one and puts it in april's folder. It opens again if it was open.
func (l *launcher) getMacro() error {
	base, err := url.Parse(l.macroSource)
	if err != nil {
		return err
	}
	var m *macroRelease
	var b []byte
	for try := 0; ; try++ { // a new one can come out in between, then the next look has the right one
		if err := l.checkMacro(); err != nil {
			return err
		}
		m = l.macroLatest()
		l.say("Downloading April: Macro %s", m.Version)
		from := &url.URL{Path: m.File}
		if commit.MatchString(m.At) {
			from.Path = "../" + m.At + "/" + m.File
		}
		if b, err = fetch(base.ResolveReference(from).String(), 200<<20); err != nil {
			return err
		}
		if sum := sha256.Sum256(b); strings.EqualFold(hex.EncodeToString(sum[:]), m.Sum) && bytes.HasPrefix(b, []byte("MZ")) {
			break
		}
		if try == 2 {
			return errors.New("The download is damaged or isn't the real one, so it wasn't used")
		}
		time.Sleep(wait)
	}
	was := running("macro")
	if was {
		l.say("Closing April: Macro")
		if !stop("macro") {
			return errors.New("April: Macro wouldn't close. Close it yourself, then try again")
		}
	}
	if err := os.MkdirAll(l.macroFile(""), 0o755); err != nil {
		return err
	}
	if err := replace(l.macroFile(macroExe), b); err != nil {
		return errors.New("Couldn't save April: Macro. Check that your drive has room and try again")
	}
	info, _ := json.Marshal(m)
	if err := replace(l.macroFile("installed.json"), info); err != nil {
		return err
	}
	if was {
		return l.openMacro()
	}
	return nil
}

func (l *launcher) openMacro() error {
	exe := l.macroFile(macroExe)
	if !exists(exe) {
		return errors.New("April: Macro's file is gone. Your antivirus may have removed it. Download it again")
	}
	if launch(exe) != nil {
		return errors.New("Windows wouldn't open April: Macro. Your antivirus may be holding it back")
	}
	return nil
}

// saveMacro puts a copy of the program in the Downloads folder, to keep or send to a friend.
func (l *launcher) saveMacro() error {
	b, err := os.ReadFile(l.macroFile(macroExe))
	if err != nil {
		return errors.New("Download April: Macro first")
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	dir := filepath.Join(home, "Downloads")
	if !exists(dir) {
		dir = home
	}
	if err := replace(filepath.Join(dir, macroExe), b); err != nil {
		return errors.New("The copy in your Downloads folder is open. Close it and try again")
	}
	return shell(dir)
}

func (l *launcher) removeMacro() error {
	if running("macro") {
		l.say("Closing April: Macro")
		if !stop("macro") {
			return errors.New("April: Macro wouldn't close. Close it yourself, then try again")
		}
	}
	desktopLink("April Macro", "", "")
	if err := patient(func() error {
		if err := os.Remove(l.macroFile(macroExe)); err != nil && !os.IsNotExist(err) {
			return err
		}
		return nil
	}); err != nil {
		return errors.New("Windows is still using April: Macro. Try again in a moment")
	}
	os.Remove(l.macroFile("installed.json"))
	return nil
}

func (l *launcher) doMacro(what string) (string, error) {
	switch what {
	case "get":
		had := exists(l.macroFile(macroExe))
		err := l.getMacro()
		if had {
			return "April: Macro is up to date", err
		}
		return "April: Macro is ready to open", err
	case "open":
		return "April: Macro is open", l.openMacro()
	case "check":
		if err := l.checkMacro(); err != nil {
			return "", err
		}
		have := readMacro(l.macroFile("installed.json"))
		if have == nil || compare(l.macroLatest().Version, have.Version) > 0 {
			return "April: Macro " + l.macroLatest().Version + " is out", nil
		}
		return "You have the newest April: Macro", nil
	case "shortcut":
		if !exists(l.macroFile(macroExe)) {
			return "", errors.New("Download April: Macro first")
		}
		return "April Macro is on your desktop", desktopLink("April Macro", l.macroFile(macroExe), "")
	case "save":
		return "Saved in your Downloads folder", l.saveMacro()
	case "remove":
		return "April: Macro is removed. Your recordings are still here", l.removeMacro()
	}
	return "", errors.New("Not something april can do")
}
