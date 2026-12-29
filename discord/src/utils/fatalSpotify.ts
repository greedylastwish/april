/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { PluginNative } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { showToast, useEffect, useReducer } from "@webpack/common";

/*
 * What every Spotify plugin of Fatal's stands on. It uses the Spotify account linked to Discord, through Discord's own
 * connection, so Fatal never sees a password. Nothing here runs unless one of those plugins is on
 */
export interface Song { id: string; name: string; artist: string; artists: { id: string; name: string; }[]; album: string; albumId: string; cover: string; duration: number; local: boolean; }
export interface Line { at: number; text: string; }
type Lyrics = { kind: "none" | "loading" | "instrumental"; } | { kind: "failed"; why?: string; } | { kind: "plain"; text: string; } | { kind: "synced"; lines: Line[]; };
export type Repeat = "off" | "track" | "context";

export const now = { song: undefined as Song | undefined, playing: false, volume: 50, shuffle: false, repeat: "off" as Repeat, device: undefined as string | undefined, lyrics: { kind: "none" } as Lyrics, line: -1 };
let base = 0, since = 0;
/** Where the song is, in milliseconds */
export const position = () => Math.min(now.song?.duration ?? 0, base + (now.playing ? Date.now() - since : 0));

type Moment = "song" | "state" | "lyrics" | "line";
const waiting: Record<Moment, Set<() => void>> = { song: new Set(), state: new Set(), lyrics: new Set(), line: new Set() };
const tell = (what: Moment) => waiting[what].forEach(f => f());
/** Calls back when one of these changes. Gives back what stops it */
export function on(what: Moment | Moment[], f: () => void) {
    const list = [what].flat();
    list.forEach(w => waiting[w].add(f));
    return () => list.forEach(w => waiting[w].delete(f));
}
export function useSpotify(...what: Moment[]) {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => on(what, again), []);
    return now;
}

// ---------- What Spotify says ----------
const coverId = (url?: string) => url?.split("/").pop() ?? "";
export const coverUrl = (id: string) => id ? `https://i.scdn.co/image/${id}` : undefined;
export const songUrl = (s: Pick<Song, "id">) => `https://open.spotify.com/track/${s.id}`;
/** From Discord's event, or straight from Spotify: they name the same things a little differently */
export const toSong = (t: any): Song | undefined => t?.name ? {
    id: t.id ?? `local:${t.name}`, name: t.name, artists: (t.artists ?? []).map((a: any) => ({ id: a.id, name: a.name })), artist: (t.artists ?? []).map((a: any) => a.name).join(", "),
    album: t.album?.name ?? "", albumId: t.album?.id ?? "", cover: coverId(t.album?.image?.url ?? (t.album?.images?.[1] ?? t.album?.images?.[0])?.url), duration: t.duration ?? t.duration_ms ?? 0, local: !!(t.isLocal ?? t.is_local)
} : undefined;

function take(track: any, playing: boolean, at: number) {
    const song = toSong(track), other = song?.id !== now.song?.id;
    now.song = song;
    now.playing = playing && !!song;
    base = at || 0;
    since = Date.now();
    if (other) {
        now.line = -1;
        tries = 0;
        now.lyrics = { kind: "none" };
        tell("song");
        if (wanted) findLyrics();
        else tell("lyrics");
    }
    tell("state");
    follow();
}
export function onPlayerState(e: any) {
    now.volume = e.volumePercent ?? now.volume;
    now.shuffle = e.fatalShuffle ?? false;
    now.repeat = e.fatalRepeat ?? (e.repeat ? "context" : "off");
    if (e.device?.id) now.device = e.device.id;
    take(e.track, !!e.isPlaying, e.position);
}
export function onDevices({ devices }: { devices: any[]; }) {
    now.device = (devices.find(d => d.is_active) ?? devices[0])?.id;
    tell("state");
}

// ---------- Asking Spotify for something ----------
const Socket = findByPropsLazy("getActiveSocketAndDevice"), Api = findByPropsLazy("fatalSpotifyMarker");
export async function ask(method: "get" | "put" | "post", path: string, { query, body }: { query?: Record<string, string | number>; body?: any; } = {}): Promise<any> {
    const socket = Socket.getActiveSocketAndDevice()?.socket;
    if (!socket) throw new Error("Play something on Spotify first, on any device");
    try {
        const res = await Api[method](socket.accountId, socket.accessToken, { url: `https://api.spotify.com/v1${path}`, query, body });
        return res?.body;
    } catch (e: any) {
        const why = e?.body?.error;
        throw new Error(why?.reason === "PREMIUM_REQUIRED" ? "Spotify only allows this with Premium" : e?.status === 403 ? "Spotify doesn't let Discord do this" : e?.status === 404 ? "Spotify isn't open on any device" : e?.status === 429 ? "Too many requests. Wait a moment" : why?.message ?? "Spotify didn't answer");
    }
}
const press = (method: "put" | "post", path: string, query: Record<string, string | number> = {}, body?: any) => ask(method, `/me/player${path}`, { query: now.device ? { device_id: now.device, ...query } : query, body });
export const skip = (back = false) => press("post", back ? "/previous" : "/next");
export async function play(on: boolean) { await press("put", on ? "/play" : "/pause"); base = position(); since = Date.now(); now.playing = on; tell("state"); follow(); }
export async function seek(ms: number) { base = ms; since = Date.now(); follow(); tell("state"); await press("put", "/seek", { position_ms: Math.round(ms) }); }
export async function setVolume(v: number) { now.volume = v; tell("state"); await press("put", "/volume", { volume_percent: Math.round(v) }); }
export async function setShuffle(on: boolean) { await press("put", "/shuffle", { state: `${on}` }); now.shuffle = on; tell("state"); }
export async function setRepeat(r: Repeat) { await press("put", "/repeat", { state: r }); now.repeat = r; tell("state"); }
export const playSong = (id: string) => press("put", "/play", {}, { uris: [`spotify:track:${id}`] });
export const addToQueue = (id: string) => press("post", "/queue", { uri: `spotify:track:${id}` });
/** The song you're on already, if the first plugin is switched on in the middle of one */
export async function wakeUp() {
    try {
        if (now.song || !Socket.getActiveSocketAndDevice()?.socket) return;
        const s = await ask("get", "/me/player");
        if (!s?.item || now.song) return;
        now.device = s.device?.id; now.volume = s.device?.volume_percent ?? 50; now.shuffle = !!s.shuffle_state; now.repeat = s.repeat_state ?? "off";
        take(s.item, s.is_playing, s.progress_ms);
    } catch { /* It arrives by itself with the next change */ }
}

// ---------- Lyrics ----------
const Native = VencordNative.pluginHelpers.FatalSpotifyAPI as PluginNative<typeof import("../plugins/_api/fatalSpotify/native")>;
const known = new Map<string, Lyrics>();
let wanted = 0, tries = 0;
/** Lyrics are only looked up while something shows them. Gives back what says you're done */
export function needLyrics() {
    if (!wanted++ && now.song) findLyrics();
    let done = false;
    return () => { if (!done) { done = true; if (!--wanted) clearTimeout(timer); } };
}
/** "[01:23.45]words", and some lines carry more than one time */
export function readLines(text: string): Line[] {
    const lines: Line[] = [];
    for (const row of text.split("\n")) {
        const times = [...row.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
        if (!times.length) continue;
        // Some files also mark each word, like <01:23.45>
        const words = row.slice(times.at(-1)!.index! + times.at(-1)![0].length).replace(/<[\d:.]+>/g, "").replace(/\s+/g, " ").trim();
        for (const [, m, s] of times) lines.push({ at: Math.round((+m * 60 + parseFloat(s.replace(":", "."))) * 1000), text: words });
    }
    return lines.sort((a, b) => a.at - b.at);
}
export async function findLyrics(again = false) {
    const song = now.song;
    if (!song) return;
    const set = (l: Lyrics) => { if (now.song?.id !== song.id) return; now.lyrics = l; now.line = -1; tell("lyrics"); follow(); };
    const had = known.get(song.id);
    if (had && !again) return set(had);
    set({ kind: "loading" });
    // The part that looks them up lives outside the window, so after an update it's only there once Discord has fully restarted
    const got: any = !Native?.getLyrics ? { error: "restart" } : await Native.getLyrics(song.name, song.artists[0]?.name ?? "", song.album, Math.round(song.duration / 1000)).catch(() => ({ error: "" }));
    const lines = got?.synced ? readLines(got.synced) : [];
    const result: Lyrics = got && "error" in got ? { kind: "failed", why: got.error } : lines.length ? { kind: "synced", lines } : got?.plain ? { kind: "plain", text: got.plain } : { kind: got?.instrumental ? "instrumental" : "none" };
    if (result.kind !== "failed") {
        known.set(song.id, result);
        if (known.size > 40) known.delete(known.keys().next().value!);
    }
    set(result);
    // The library is free and sometimes slow, so a song gets another try or two
    if (result.kind === "failed" && result.why !== "restart" && tries++ < 2) setTimeout(() => { if (now.song?.id === song.id && now.lyrics.kind === "failed" && wanted) void findLyrics(true); }, 12_000);
    else if (result.kind !== "failed") tries = 0;
}
export const lines = () => now.lyrics.kind === "synced" ? now.lyrics.lines : [];
/** What's being sung. Empty between verses, and undefined without timed lyrics */
export const currentLine = () => now.lyrics.kind === "synced" ? lines()[now.line]?.text ?? "" : undefined;

let timer: ReturnType<typeof setTimeout> | undefined;
/** One timer, set for exactly when the next line starts. Nothing ticks in between */
function follow() {
    clearTimeout(timer);
    const list = lines();
    if (!list.length || !wanted) return;
    const at = position();
    let i = list.length - 1;
    while (i >= 0 && list[i].at > at) i--;
    if (i !== now.line) { now.line = i; tell("line"); }
    if (now.playing && list[i + 1]) timer = setTimeout(follow, Math.max(20, list[i + 1].at - at + 8));
}

/** For lines other people see. Keeps the first letter */
const ROUGH = /\b(f+u+c+k\w*|motherf\w+|sh[i1]t\w*|b[i1]tch\w*|c[u]nt\w*|n[i1]gg\w+|f[a4]g\w*|pussy|dick\w*|cock\w*|wh[o0]re\w*|sluts?|asshole\w*)\b/gi;
export const polite = (text: string) => text.replace(ROUGH, w => w[0] + "*".repeat(w.length - 1));
export const cut = (text: string, most = 128) => text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;
/** Words in braces become what they stand for */
export const fillIn = (text: string, line = "") => text.replace(/\{(line|song|artist|album)\}/g, (_, k) => k === "line" ? line : k === "song" ? now.song?.name ?? "" : k === "artist" ? now.song?.artist ?? "" : now.song?.album ?? "");

/** What to show other people: the line, or notes while nobody sings for a while. Undefined without timed lyrics */
export const NOTES = "♫ ♪";
export function shownLine() {
    const list = lines(), i = now.line;
    if (!list.length) return;
    if (list[i]?.text) return list[i].text;
    if ((list[i + 1]?.at ?? now.song!.duration) - position() > 5000) return NOTES;
    // A short breath keeps the line before it
    for (let k = i - 1; k >= 0; k--) if (list[k].text) return list[k].text;
    return NOTES;
}

/**
 * Sends lines out to other people without flooding Discord. There's room for one change every so many seconds, and one can be
 * saved up, so a line is on time when the one before it was slow. With no room left, the one that's current by then goes out
 */
export function pacer(every: () => number, send: () => boolean | void) {
    let room = 2, last = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const now = () => Math.min(2, room + (Date.now() - last) / (every() * 1000));
    const go = () => { timer = undefined; const had = now(); if (send()) { room = had - 1; last = Date.now(); } };
    return {
        push() {
            if (timer) return;
            const left = Math.max((1 - now()) * every() * 1000, last + 1200 - Date.now());
            if (left <= 0) go(); else timer = setTimeout(go, left);
        },
        stop() { clearTimeout(timer); timer = undefined; }
    };
}

/** For buttons: runs it, and says why if Spotify refuses */
export const attempt = (f: () => Promise<unknown>, done?: string) => f().then(() => done && toast(done, "success"), (e: Error) => toast(e.message, "critical"));
const toast = (text: string, variant: "success" | "critical") => showToast({ text, variant } as any);
export const clockTime = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
