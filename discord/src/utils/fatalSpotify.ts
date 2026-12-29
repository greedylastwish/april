/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { PluginNative } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { showToast, useEffect, useReducer } from "@webpack/common";

/*
 * What every Spotify plugin of april's stands on. It uses the Spotify account linked to Discord, through Discord's own
 * connection, so april never sees a password. Nothing here runs unless one of those plugins is on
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
    // The same song playing on, and what Discord heard is only a little older than what's known here: that isn't a jump
    const old = !other && playing && now.playing && sure === song?.id && (at || 0) - position() < 150 && (at || 0) - position() > -3500;
    now.playing = playing && !!song;
    if (!old) { base = at || 0; since = Date.now(); heard = undefined; behind = 0; if (other) sure = ""; }
    if (other) {
        now.line = -1;
        tries = readings = behind = 0;
        heard = undefined;
        now.lyrics = { kind: "none" };
        tell("song");
        if (wanted) findLyrics();
        else tell("lyrics");
    }
    tell("state");
    follow();
    checkSoon();
}
let checks: ReturnType<typeof setTimeout> | undefined, checked = 0, readings = 0, behind = 0, sure = "", nextFor = "";
/** The last answer, to tell a clock that runs from one that stands still */
let heard: { p: number; t: number; } | undefined;
/**
 * Discord hears about a song a little late, and doesn't say how late, so Spotify itself is asked. Its answer can be old: for some players
 * it's where the song was when something last changed, and stays there. It's never early, though. So an answer that's further along
 * is right, and one that's behind only counts once two in a row have moved on with the clock
 */
async function whereIsIt() {
    clearTimeout(checks);
    const { song } = now;
    if (!song || !now.playing || !wanted) return;
    const asked = Date.now();
    checked = asked;
    let soon = 0;
    try {
        const s = await ask("get", "/me/player"), back = Date.now(), at = s?.progress_ms + (back - asked) / 2;
        if (s?.item && now.song === song && back - asked < 3000) {
            const is = toSong(s.item)?.id;
            // The next one started and Discord hasn't said so yet
            if (is !== song.id && s.is_playing && song.duration - position() < 1500) take(s.item, true, at);
            else if (is === song.id && s.is_playing) {
                const p = s.progress_ms, gone = heard ? asked - heard.t : 0, runs = !!heard && Math.abs(p - heard.p - gone) < 400, stuck = !!heard && gone > 900 && p - heard.p < gone * 0.5;
                heard = { p, t: asked };
                // Standing still, but it says since when. That gives the same place, unless this PC's clock is off
                const since2 = stuck && s.timestamp > 0 ? p + back - s.timestamp : 0, off = at - position(), off2 = since2 - position();
                const move = (to: number) => { base = to; since = back; behind = 0; follow(); tell("state"); };
                if (off > 60) move(at);
                else if (since2 && off2 > 60 && off2 < 2500) move(since2);
                else if (runs && off < -150) { if (behind && Math.abs(off - behind) < 400) move(at); else { behind = off; soon = 1200; } }
                else { behind = 0; if (!stuck && off < -150 && readings < 6) soon = 1200; }
                sure = song.id;
            }
        }
    } catch { /* What Discord said is close enough */ }
    if (now.song !== song) return;
    void lookAhead();
    // Often at first, then only now and then, and right when the song should be over
    const left = song.duration - position();
    clearTimeout(checks);
    checks = setTimeout(whereIsIt, soon || Math.min([2500, 6000, 12_000][readings++] ?? 25_000, left > 0 ? left + 350 : 2500));
}
/** The lyrics of the next song are fetched during this one, so its first lines aren't late */
async function lookAhead() {
    const { song } = now;
    if (!song || nextFor === song.id || position() < 8000) return;
    nextFor = song.id;
    try {
        const next = toSong((await ask("get", "/me/player/queue"))?.queue?.[0]);
        if (next && !known.has(next.id) && Native?.getLyrics) keepLyrics(next, await Native.getLyrics(next.name, next.artists[0]?.name ?? "", next.album, Math.round(next.duration / 1000)));
    } catch { /* Then they're looked up when it starts */ }
}
/** Soon, but not for every little thing that happens */
const checkSoon = () => { clearTimeout(checks); checks = setTimeout(whereIsIt, Math.max(350, checked + 1500 - Date.now())); };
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
export async function seek(ms: number) { base = ms; since = Date.now(); behind = 0; follow(); tell("state"); await press("put", "/seek", { position_ms: Math.round(ms) }); }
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
    if (!wanted++ && now.song) { findLyrics(); checkSoon(); }
    let done = false;
    return () => { if (!done) { done = true; if (!--wanted) { clearTimeout(timer); clearTimeout(checks); } } };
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
/** What the library answered, kept so the same song is instant next time */
function keepLyrics(song: Song, got: any): Lyrics {
    const lines = got?.synced ? readLines(got.synced) : [];
    const result: Lyrics = got && "error" in got ? { kind: "failed", why: got.error } : lines.length ? { kind: "synced", lines } : got?.plain ? { kind: "plain", text: got.plain } : { kind: got?.instrumental ? "instrumental" : "none" };
    if (result.kind !== "failed") {
        known.set(song.id, result);
        if (known.size > 40) known.delete(known.keys().next().value!);
    }
    return result;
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
    const result = keepLyrics(song, got);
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

/** For buttons: runs it, and says why if Spotify refuses */
export const attempt = (f: () => Promise<unknown>, done?: string) => f().then(() => done && toast(done, "success"), (e: Error) => toast(e.message, "critical"));
const toast = (text: string, variant: "success" | "critical") => showToast({ text, variant } as any);
export const clockTime = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
