/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { addToQueue, ask, attempt, coverUrl, now, playSong, type Song, toSong, useSpotify } from "@utils/fatalSpotify";
import { isKept, keep, type Kept, useKept } from "@utils/keptSongs";
import { addPanel, removePanel } from "@utils/lunarDock";
import { SongIcon } from "@utils/songIcons";
import definePlugin from "@utils/types";
import { IconUtils, PresenceStore, RelationshipStore, useEffect, useReducer, UserStore, useState } from "@webpack/common";

function Row({ song, note, face }: { song: Kept; note?: string; face?: string; }) {
    useKept();
    const button = (icon: string, name: string, go: () => void) => <button aria-label={`${name}: ${song.name}`} title={name} onClick={go}><SongIcon name={icon} size={16} /></button>, has = isKept(song.id);
    return (
        <div className="fsb-row" data-now={song.id === now.song?.id || undefined}>
            <span>{song.cover ? <img src={coverUrl(song.cover)} alt="" loading="lazy" /> : <SongIcon name="sound" />}{face && <img className="fsb-face" src={face} alt="" />}</span>
            <div>{note && <small>{note}</small>}<b>{song.name}</b><small>{song.artist}</small></div>
            {!song.id.startsWith("local:") && <>
                {button("play", "Play now", () => attempt(() => playSong(song.id)))}{button("queue", "Add to the queue", () => attempt(() => addToQueue(song.id), "Added to your queue"))}{button(has ? "heart" : "heartless", has ? "Take out of my kept songs" : "Keep", () => keep(song))}
            </>}
        </div>
    );
}
/** Asks Spotify, and shows what it says if it won't */
function useAsked(run: () => Promise<Song[]>, again: any[]) {
    const [got, set] = useState<{ list?: Song[]; no?: string; }>({});
    useEffect(() => { let here = true; run().then(list => here && set({ list }), (e: Error) => here && set({ no: e.message })); return () => { here = false; }; }, again);
    return got;
}
const Rows = ({ got, none }: { got: { list?: Song[]; no?: string; }; none: string; }) => got.no ? <p className="lunar-empty">{got.no}</p> : !got.list ? <p className="lunar-empty">One moment…</p> : got.list.length ? <>{got.list.map((s, i) => <Row key={s.id + i} song={s} />)}</> : <p className="lunar-empty">{none}</p>;
const songs = (list: any[] = []) => list.map(toSong).filter((s): s is Song => !!s);

function Search() {
    const [text, setText] = useState(""), [asked, setAsked] = useState("");
    useEffect(() => { const t = setTimeout(() => setAsked(text.trim()), 450); return () => clearTimeout(t); }, [text]);
    const got = useAsked(async () => asked ? songs((await ask("get", "/search", { query: { q: asked, type: "track", limit: 10 } }))?.tracks?.items) : [], [asked]);
    return <><input autoFocus className="lunar-input" placeholder="A song, an artist, or both" aria-label="Search Spotify" value={text} onChange={e => setText(e.currentTarget.value)} />{asked ? <Rows got={got} none="Nothing by that name" /> : <p className="lunar-empty">Type to search all of Spotify.</p>}</>;
}
function Queue() {
    useSpotify("song");
    return <Rows got={useAsked(async () => songs((await ask("get", "/me/player/queue"))?.queue).slice(0, 20), [now.song?.id])} none="Nothing is waiting" />;
}
/** What your friends already show on Discord right now. Nothing about them is saved */
function Friends() {
    const [, look] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { const t = setInterval(look, 5000); return () => clearInterval(t); }, []);
    const list = (RelationshipStore.getFriendIDs?.() ?? []).flatMap(id => {
        const a = PresenceStore.getActivities(id)?.find((x: any) => x.type === 2 && x.sync_id) as any, user = UserStore.getUser(id) as any;
        return a && user ? [{ who: RelationshipStore.getNickname?.(id) ?? user.globalName ?? user.username, face: IconUtils.getUserAvatarURL(user, false, 32), id, song: { id: a.sync_id, name: a.details ?? "", artist: (a.state ?? "").replace(/;/g, ","), cover: (a.assets?.large_image ?? "").replace("spotify:", "") } }] : [];
    });
    return list.length ? <>{list.map(f => <Row key={f.id} song={f.song} note={f.who} face={f.face} />)}</> : <p className="lunar-empty">None of your friends show a song right now.</p>;
}
function KeptSongs() {
    const list = useKept();
    return list.length ? <>{list.slice(0, 100).map(s => <Row key={s.id} song={s} />)}</> : <p className="lunar-empty">Press the heart on a song to keep it here.</p>;
}
const TABS = { Search, Queue, Friends, Kept: KeptSongs };
function Browser() {
    const [tab, setTab] = useState<keyof typeof TABS>("Search"), Page = TABS[tab];
    return <div className="lunar-stack"><div className="lunar-tabs" role="tablist">{Object.keys(TABS).map(t => <button key={t} role="tab" aria-selected={t === tab} onClick={() => setTab(t as any)}>{t}</button>)}</div><div className="fsb-list"><Page /></div></div>;
}

export default definePlugin({
    name: "SpotifyBrowser",
    description: "Search Spotify, see what's next, play what a friend is hearing, and keep songs you like, all under Tools",
    tags: ["Media", "Friends"],
    searchTerms: ["spotify", "search song", "queue", "add to queue", "friends listening", "saved songs", "favourites"],
    authors: [{ name: "Fatal", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    start: () => addPanel({ id: "music", icon: "search", name: "Music", Component: Browser }),
    stop: () => removePanel("music")
});
