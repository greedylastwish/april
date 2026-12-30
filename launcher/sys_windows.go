package main

import (
	"context"
	"errors"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

var process = map[string]string{"discord": "Discord.exe", "spotify": "Spotify.exe", "macro": macroExe}

func box(text string) {
	t, _ := syscall.UTF16PtrFromString(text)
	c, _ := syscall.UTF16PtrFromString("April: Launcher")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x40)
}

// console borrows the terminal this was started from, since the program has none itself.
func console() {
	if r, _, _ := syscall.NewLazyDLL("kernel32.dll").NewProc("AttachConsole").Call(^uintptr(0)); r != 0 {
		if f, err := os.OpenFile("CONOUT$", os.O_RDWR, 0); err == nil {
			os.Stdout, os.Stderr = f, f
		}
	}
}

func run(name string, args ...string) ([]byte, error) {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", name), args...)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return c.Output()
}

func running(app string) bool {
	h, err := syscall.CreateToolhelp32Snapshot(syscall.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return false
	}
	defer syscall.CloseHandle(h)
	e := syscall.ProcessEntry32{}
	e.Size = uint32(unsafe.Sizeof(e))
	for err = syscall.Process32First(h, &e); err == nil; err = syscall.Process32Next(h, &e) {
		if strings.EqualFold(syscall.UTF16ToString(e.ExeFile[:]), process[app]) {
			return true
		}
	}
	return false
}

func stop(app string) bool {
	// These save things as they close, so ask nicely first.
	if app != "discord" && running(app) {
		run("taskkill.exe", "/IM", process[app])
		for i := 0; i < 12 && running(app); i++ {
			time.Sleep(250 * time.Millisecond)
		}
	}
	if running(app) {
		run("taskkill.exe", "/F", "/IM", process[app])
	}
	for i := 0; i < 20 && running(app); i++ {
		time.Sleep(250 * time.Millisecond)
	}
	return !running(app)
}

// memory adds up every process of the app, in MB.
func memory(app string) int {
	if !running(app) {
		return 0
	}
	out, err := run("tasklist.exe", "/FI", "IMAGENAME eq "+process[app], "/FO", "CSV", "/NH")
	if err != nil {
		return 0
	}
	kb := 0
	for _, line := range strings.Split(string(out), "\n") {
		if f := strings.Split(strings.TrimSpace(line), `","`); len(f) >= 5 {
			n := 0
			for _, c := range f[4] {
				if c >= '0' && c <= '9' {
					n = n*10 + int(c-'0')
				}
			}
			kb += n
		}
	}
	return kb / 1024
}

func start(app, discordRoot string) error {
	c := exec.Command(filepath.Join(musicDir, "Spotify.exe"))
	if app == "discord" {
		res := newest(discordRoot)
		if res == "" {
			return errors.New("Regular Discord isn't installed")
		}
		c = exec.Command(filepath.Join(filepath.Dir(res), "Discord.exe"))
	}
	return detach(c)
}

// launch opens a program by its path.
func launch(path string) error {
	c := exec.Command(path)
	c.Dir = filepath.Dir(path)
	return detach(c)
}

func detach(c *exec.Cmd) error {
	c.SysProcAttr = &syscall.SysProcAttr{CreationFlags: 0x00000008 | 0x00000200} // lives on after april closes
	if err := c.Start(); err != nil {
		return err
	}
	return c.Process.Release()
}

func shell(what string) error {
	verb, _ := syscall.UTF16PtrFromString("open")
	p, err := syscall.UTF16PtrFromString(what)
	if err != nil {
		return err
	}
	r, _, _ := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW").Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(p)), 0, 0, 1)
	if r <= 32 {
		return errors.New("Windows couldn't open " + what)
	}
	return nil
}

func openWindow(url string) error {
	for _, p := range []string{`${ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe`, `${ProgramFiles}\Microsoft\Edge\Application\msedge.exe`,
		`${ProgramFiles}\Google\Chrome\Application\chrome.exe`, `${LOCALAPPDATA}\Google\Chrome\Application\chrome.exe`} {
		p = os.Expand(p, os.Getenv)
		if exists(p) && exec.Command(p, "--app="+url, "--window-size=1240,800", "--no-first-run").Start() == nil {
			return nil
		}
	}
	return shell(url)
}

// tidy closes the old Ember program and removes the proxy setting it left behind.
func tidy() {
	if key, err := os.ReadFile(filepath.Join(os.Getenv("LOCALAPPDATA"), "Ember", "window.key")); err == nil {
		ctx, done := context.WithTimeout(context.Background(), 2*time.Second)
		defer done()
		if r, err := http.NewRequestWithContext(ctx, "POST", "http://127.0.0.1:47821/api/quit", nil); err == nil {
			r.Header.Set("Origin", "http://127.0.0.1:47821")
			r.AddCookie(&http.Cookie{Name: "ember", Value: string(key)})
			if a, err := http.DefaultClient.Do(r); err == nil {
				a.Body.Close()
				time.Sleep(time.Second)
			}
		}
	}
	const at = `HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings`
	if out, err := run("reg.exe", "query", at, "/v", "AutoConfigURL"); err == nil && strings.Contains(string(out), "127.0.0.1:47821/proxy.pac") {
		run("reg.exe", "delete", at, "/v", "AutoConfigURL", "/f")
	}
}

// shortcut points at a copy of this exe in april's own folder, so moving the download is fine.
func (l *launcher) shortcut(app string) error {
	me, err := os.Executable()
	if err != nil {
		return err
	}
	exe := filepath.Join(l.data, discordExe)
	if !strings.EqualFold(me, exe) {
		b, err := os.ReadFile(me)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(l.data, 0o755); err != nil {
			return err
		}
		if err := replace(exe, b); err != nil {
			return err
		}
	}
	title, icon := "April Discord", filepath.Join(l.discordRoot, "app.ico")
	// Values go in through the environment, so nothing needs quoting.
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), `System32\WindowsPowerShell\v1.0\powershell.exe`), "-NoProfile", "-Command",
		`$d=[Environment]::GetFolderPath('Desktop');foreach($n in 'april','Fatal','Lunar','Ember'){Remove-Item -LiteralPath (Join-Path $d ('Discord ('+$n+').lnk')) -ErrorAction SilentlyContinue};`+
			`$s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) ($env:LUNAR_TITLE+'.lnk')));`+
			`$s.TargetPath=$env:LUNAR_EXE;$s.Arguments='launch '+$env:LUNAR_APP;$s.IconLocation=$env:LUNAR_ICON+',0';$s.Save()`)
	c.Env = append(os.Environ(), "LUNAR_TITLE="+title, "LUNAR_EXE="+exe, "LUNAR_ICON="+icon, "LUNAR_APP="+app)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if c.Run() != nil {
		return errors.New("Windows wouldn't add the shortcut")
	}
	// The shortcut now runs April Discord.exe, so the copy under the old name isn't used by anything
	if old := filepath.Join(l.data, "Fatal.exe"); !strings.EqualFold(me, old) {
		os.Remove(old)
	}
	return nil
}

// desktopLink puts a shortcut on the desktop, or takes it away when there's nothing to point at.
func desktopLink(title, target, args string) error {
	script := `$p=Join-Path ([Environment]::GetFolderPath('Desktop')) ($env:LUNAR_TITLE+'.lnk');`
	if target == "" {
		script += `Remove-Item -LiteralPath $p -ErrorAction SilentlyContinue`
	} else {
		script += `$s=(New-Object -ComObject WScript.Shell).CreateShortcut($p);$s.TargetPath=$env:LUNAR_EXE;$s.Arguments=$env:LUNAR_APP;$s.WorkingDirectory=Split-Path $env:LUNAR_EXE;$s.Description='April: Macro';$s.Save()`
	}
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), `System32\WindowsPowerShell\v1.0\powershell.exe`), "-NoProfile", "-Command", script)
	c.Env = append(os.Environ(), "LUNAR_TITLE="+title, "LUNAR_EXE="+target, "LUNAR_APP="+args)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if c.Run() != nil {
		return errors.New("Windows wouldn't add the shortcut")
	}
	return nil
}
