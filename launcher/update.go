package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// home is where april's own releases are.
const home = "https://github.com/greedylastwish/april/releases/latest/download/update.json"

// release is update.json. Needs is the engine an update wants, see bundle.go.
type release struct {
	Version string `json:"version"`
	File    string `json:"file"`
	Sum     string `json:"sha256"`
	Needs   int    `json:"needs,omitempty"`
}

func compare(a, b string) int {
	x, y := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < 3; i++ {
		p, q := 0, 0
		if i < len(x) {
			p, _ = strconv.Atoi(x[i])
		}
		if i < len(y) {
			q, _ = strconv.Atoi(y[i])
		}
		if p != q {
			return p - q
		}
	}
	return 0
}

// A slow download may take as long as it needs. fetch and preview stop it when nothing arrives any more.
var web = &http.Client{Transport: &http.Transport{
	Proxy:                 http.ProxyFromEnvironment,
	DialContext:           (&net.Dialer{Timeout: 20 * time.Second, KeepAlive: 30 * time.Second}).DialContext,
	TLSHandshakeTimeout:   20 * time.Second,
	ResponseHeaderTimeout: 40 * time.Second,
	IdleConnTimeout:       90 * time.Second,
	ForceAttemptHTTP2:     true,
}, CheckRedirect: func(r *http.Request, via []*http.Request) error {
	if r.URL.Scheme != "https" || len(via) > 9 {
		return errors.New("that address isn't safe")
	}
	return nil
}}

// quiet is how long a download may go without a single byte
var quiet = 45 * time.Second

// awake pushes the deadline back whenever something arrives
type awake struct {
	io.Reader
	alarm *time.Timer
}

func (a awake) Read(p []byte) (int, error) {
	n, err := a.Reader.Read(p)
	if n > 0 {
		a.alarm.Reset(quiet)
	}
	return n, err
}

func fetch(addr string, most int64) ([]byte, error) {
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	alarm := time.AfterFunc(quiet, stop)
	defer alarm.Stop()
	q, err := http.NewRequestWithContext(ctx, "GET", addr, nil)
	if err != nil {
		return nil, err
	}
	r, err := web.Do(q)
	if err != nil {
		return nil, errors.New("Couldn't reach GitHub. Check your internet and try again")
	}
	defer r.Body.Close()
	switch {
	case r.StatusCode == 200:
	case r.StatusCode == 404:
		return nil, errors.New("There's no release on GitHub yet")
	case r.StatusCode == 403 || r.StatusCode == 429:
		return nil, errors.New("GitHub is getting too many requests right now. Try again in a few minutes")
	default:
		return nil, errors.New("GitHub has a problem right now (" + strconv.Itoa(r.StatusCode) + "). Try again later")
	}
	b, err := io.ReadAll(io.LimitReader(awake{r.Body, alarm}, most+1))
	if err != nil {
		return nil, errors.New("The download stopped halfway. Check your internet and try again")
	}
	if int64(len(b)) > most {
		return nil, errors.New("That download is far too big")
	}
	return b, nil
}

func (l *launcher) newer() *release {
	l.mu.Lock()
	defer l.mu.Unlock()
	return l.update
}

var plain = regexp.MustCompile(`^\d+\.\d+\.\d+$`)

func (l *launcher) check() error {
	b, err := fetch(l.source, 64<<10)
	if err != nil {
		return err
	}
	var u release
	if json.Unmarshal(b, &u) != nil || !plain.MatchString(u.Version) || u.File == "" || len(u.Sum) != 64 {
		return errors.New("The release on GitHub has something else in it")
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	l.update = nil
	if compare(u.Version, files().version) > 0 {
		u.File = filepath.Base(filepath.FromSlash(u.File)) // always from the same place as update.json
		l.update = &u
	}
	return nil
}

// wait is the pause before a download that didn't match is tried again
var wait = 3 * time.Second

// fetchUpdate downloads the new bundle and switches to it, then puts its Discord half in
// Discord if april is there. This exe isn't touched.
func (l *launcher) fetchUpdate() error {
	if err := l.download(); err != nil {
		return err
	}
	if l.discordStatus() == "lunar" && (compare(files().discord, l.installed()) > 0 || l.otherBuild()) {
		return l.quietly("discord", true, l.installDiscord)
	}
	return nil
}

// download gets the newest april and keeps it, without putting it in Discord yet
func (l *launcher) download() error {
	base, err := url.Parse(l.source)
	if err != nil {
		return err
	}
	var u *release
	var b []byte
	// The file is always the newest one. If a release comes out in between, look again and take that one
	for try := 0; ; try++ {
		if err := l.check(); err != nil {
			return err
		}
		if u = l.newer(); u == nil {
			return errors.New("You already have the newest april")
		}
		if u.Needs > engine {
			return errors.New("This one is too big a change for your april. Download it again from GitHub, just this once")
		}
		l.say("Downloading april %s", u.Version)
		if b, err = fetch(base.ResolveReference(&url.URL{Path: u.File}).String(), 200<<20); err != nil {
			return err
		}
		if sum := sha256.Sum256(b); strings.EqualFold(hex.EncodeToString(sum[:]), u.Sum) {
			break
		}
		if try == 2 {
			return errors.New("The download is damaged or isn't the real one, so it wasn't used")
		}
		time.Sleep(wait)
	}
	if err := l.keep(u, b); err != nil {
		return err
	}
	l.mu.Lock()
	l.update = nil
	l.mu.Unlock()
	return nil
}
