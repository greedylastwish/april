/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "../spotifyBrowser/style.css";

import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { attempt, coverUrl, now, on, playSong } from "@utils/fatalSpotify";
import type { Kept } from "@utils/keptSongs";
import { addPanel, removePanel } from "@utils/lunarDock";
import definePlugin, { OptionType } from "@utils/types";
import { useEffect, useReducer, useState } from "@webpack/common";

const settings = definePluginSettings({
    recent: { type: OptionType.SELECT, displayName: "Recent songs to remember", description: "How many recent songs it remembers. The numbers always count everything", options: [{ label: "100", value: 100 }, { label: "300", value: 300, default: true }, { label: "None", value: 0 }] }
});
interface Count { n: number; ms: number; }
interface Diary { recent: (Kept & { at: number; })[]; songs: Record<string, Kept & Count>; artists: Record<string, Count>; days: Record<string, number>; }
const KEY = "FatalSpotifyDiary", empty = (): Diary => ({ recent: [], songs: {}, artists: {}, days: {} });
let diary = empty(), heard = 0, whole = 0, since = 0, id = "", noted = false, stop: (() => void) | undefined, ready = false;
const seen = new Set<() => void>(), day = (t = Date.now()) => new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

/** Adds what was really heard, so skipping doesn't count and pausing doesn't either */
function settle() {
    const { song } = now;
    if (since) heard += Date.now() - since;
    since = now.playing && song?.id === id ? Date.now() : 0;
}
let current: { song: typeof now.song; } = { song: undefined };
async function write() {
    const { song } = current;
    if (!song || !ready || heard < 1000) return;
    whole += heard;
    const ms = heard, plays = !noted && (whole >= 30_000 || whole >= song.duration / 2);
    const s = diary.songs[song.id] ??= { id: song.id, name: song.name, artist: song.artist, cover: song.cover, n: 0, ms: 0 };
    s.ms += ms; diary.days[day()] = (diary.days[day()] ?? 0) + ms;
    for (const a of song.artists) { const c = diary.artists[a.name] ??= { n: 0, ms: 0 }; c.ms += ms; if (plays) c.n++; }
    if (plays) { noted = true; s.n++; diary.recent = [{ id: song.id, name: song.name, artist: song.artist, cover: song.cover, at: Date.now() }, ...diary.recent].slice(0, settings.store.recent as number); }
    heard = 0;
    // Years of songs you heard once don't need to stay
    const all = Object.values(diary.songs);
    if (all.length > 3000) for (const x of all.sort((a, b) => a.ms - b.ms).slice(0, 500)) delete diary.songs[x.id];
    await DataStore.set(KEY, diary);
    seen.forEach(f => f());
}
function changed() {
    const { song } = now;
    if (song?.id !== id) {
        if (since) heard += Date.now() - since;
        void write();
        id = song?.id ?? ""; current = { song }; noted = false; heard = whole = 0; since = now.playing ? Date.now() : 0;
        return;
    }
    settle();
    void write();
}
const hours = (ms: number) => ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(1)} h`;
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60_000); return m < 1 ? "now" : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`; };

const PAGES = ["Numbers", "Recent", "Songs", "Artists"];
function DiaryPanel() {
    const [, again] = useReducer((n: number) => n + 1, 0), [page, setPage] = useState(PAGES[0]), [sure, setSure] = useState(false);
    useEffect(() => { settle(); void write(); seen.add(again); return () => void seen.delete(again); }, []);
    const top = <T extends Count>(o: Record<string, T>) => Object.entries(o).sort((a, b) => b[1].ms - a[1].ms).slice(0, 25), week = Array.from({ length: 7 }, (_, i) => day(Date.now() - (6 - i) * 86_400_000)), most = Math.max(1, ...week.map(d => diary.days[d] ?? 0));
    let streak = 0;
    while (diary.days[day(Date.now() - (streak + (diary.days[day()] ? 0 : 1)) * 86_400_000)] > 60_000) streak++;
    const row = (s: Kept, note: string, k: any) => <button key={k} className="fsd-row" title={s.id.startsWith("local:") ? undefined : "Play it again"} disabled={s.id.startsWith("local:")} onClick={() => attempt(() => playSong(s.id))}>{s.cover ? <img src={coverUrl(s.cover)} alt="" loading="lazy" /> : <i />}<span><b>{s.name}</b><small>{s.artist}</small></span><small>{note}</small></button>;
    const songs = Object.values(diary.songs), total = Object.values(diary.days).reduce((a, b) => a + b, 0);
    return (
        <div className="lunar-stack">
            <div className="lunar-tabs" role="tablist">{PAGES.map(p => <button key={p} role="tab" aria-selected={p === page} onClick={() => setPage(p)}>{p}</button>)}</div>
            {!songs.length ? <p className="lunar-empty">It fills up as you listen, from now on. Nothing leaves this computer.</p> : page === "Numbers" ? <>
                <div className="fsd-big">{[[hours(diary.days[day()] ?? 0), "today"], [hours(week.reduce((a, d) => a + (diary.days[d] ?? 0), 0)), "this week"], [hours(total), "in all"], [`${streak}`, streak === 1 ? "day in a row" : "days in a row"]].map(([n, t]) => <div key={t}><b>{n}</b><small>{t}</small></div>)}</div>
                <div className="fsd-week" role="img" aria-label="The last seven days">{week.map(d => <div key={d} title={hours(diary.days[d] ?? 0)}><i style={{ height: `${Math.max(3, (diary.days[d] ?? 0) / most * 100)}%` }} /><small>{new Date(`${d}T12:00`).toLocaleDateString([], { weekday: "short" })}</small></div>)}</div>
                <button className="lunar-chip" onClick={() => { if (!sure) return setSure(true); diary = empty(); void DataStore.set(KEY, diary); setSure(false); }}>{sure ? "Really clear all of it?" : "Clear the diary"}</button>
            </> : page === "Recent" ? diary.recent.slice(0, 60).map(s => row(s, ago(s.at), s.id + s.at)) : page === "Songs" ? top(diary.songs).map(([k, s]) => row(s, `${s.n}×, ${hours(s.ms)}`, k)) : top(diary.artists).map(([name, c], i) => <div key={name} className="lunar-line"><div><b>{i + 1}. {name}</b></div><small>{c.n}×, {hours(c.ms)}</small></div>)}
        </div>
    );
}

export default definePlugin({
    name: "SpotifyDiary",
    description: "Remembers what you listened to, and counts your top songs, artists and hours. It stays on this computer",
    tags: ["Media", "Utility"],
    searchTerms: ["spotify", "history", "recently played", "stats", "wrapped", "top songs", "top artists"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    settings,
    async start() {
        addPanel({ id: "diary", icon: "chart", name: "Listening diary", Component: DiaryPanel });
        diary = { ...empty(), ...await DataStore.get<Diary>(KEY).catch(() => undefined) };
        ready = true;
        id = "";
        changed();
        stop = on(["song", "state"], changed);
    },
    stop() { stop?.(); settle(); void write(); since = heard = 0; removePanel("diary"); }
});
