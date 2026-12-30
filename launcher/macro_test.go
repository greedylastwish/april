package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
)

func TestMacro(t *testing.T) {
	ver, body, sum := "1.0.0", []byte("MZ one"), ""
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/macro/macro.json":
			fmt.Fprintf(w, `{"version":"%s","file":"../April Macro.exe","at":"%s","sha256":"%s","size":%d,"changes":[{"version":"%s","date":"today","notes":["a"]}]}`, ver, strings.Repeat("ab", 20), sum, len(body), ver)
		case "/" + strings.Repeat("ab", 20) + "/April Macro.exe":
			w.Write(body)
		default:
			w.WriteHeader(404)
		}
	}))
	defer srv.Close()
	web, wait = srv.Client(), 0
	t.Setenv("LUNAR_TEST", t.TempDir())
	t.Setenv("HOME", t.TempDir())
	l := &launcher{data: t.TempDir(), discordRoot: "/none", macroSource: srv.URL + "/macro/macro.json"}
	do := func(what string, ok bool) {
		t.Helper()
		if _, err := l.doMacro(what); (err == nil) != ok {
			t.Fatal(what, err)
		}
	}
	for _, w := range []string{"open", "save", "shortcut", "nonsense"} {
		do(w, false)
	}
	sum = strings.Repeat("0", 64) // a file that isn't the one it says
	do("get", false)
	if exists(l.macroFile(macroExe)) {
		t.Fatal("kept a wrong file")
	}
	body = []byte("<html>")
	sum = sumOf(body)
	do("get", false)
	body = []byte("MZ one")
	sum = sumOf(body)
	do("check", true)
	do("get", true)
	if s := l.macroState(); s["installed"] != "1.0.0" || s["latest"] != "1.0.0" || s["running"] != false {
		t.Fatal(s)
	}
	do("open", true)
	ver, body = "1.0.1", []byte("MZ two")
	sum = sumOf(body)
	do("check", true)
	if s := l.macroState(); s["installed"] != "1.0.0" || s["latest"] != "1.0.1" {
		t.Fatal(s)
	}
	do("get", true) // was open, so it's open again
	b, _ := os.ReadFile(l.macroFile(macroExe))
	if s := l.macroState(); string(b) != "MZ two" || s["installed"] != "1.0.1" || s["running"] != true {
		t.Fatal(string(b), s)
	}
	do("save", true)
	os.Remove(l.macroFile(macroExe)) // an antivirus took it
	l.macro = nil                    // and april was closed since
	if s := l.macroState(); s["lost"] != true || s["installed"] != "" || s["latest"] != "1.0.1" {
		t.Fatal(s)
	}
	do("open", false)
	do("get", true)
	do("remove", true)
	if s := l.macroState(); s["installed"] != "" || s["lost"] != false || s["running"] != false {
		t.Fatal(s)
	}
}
