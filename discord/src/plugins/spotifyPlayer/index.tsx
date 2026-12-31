/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { ApplicationCommandInputType } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import ErrorBoundary from "@components/ErrorBoundary";
import { attempt, clockTime, coverUrl, now, play, position, seek, setRepeat, setShuffle, setVolume, skip, type Song, songUrl, useSpotify } from "@utils/fatalSpotify";
import { isKept, keep, useKept } from "@utils/keptSongs";
import { SongIcon } from "@utils/songIcons";
import definePlugin, { OptionType } from "@utils/types";
import { ReactDOM, useEffect, useState } from "@webpack/common";
import type { PointerEvent as Pressed } from "react";

const settings = definePluginSettings({
    look: { type: OptionType.COMPONENT, displayName: "How it looks", component: () => <Player sample /> },
    size: { type: OptionType.SELECT, displayName: "Design", description: "What it looks like", options: [{ label: "Slim: one row", value: "small" }, { label: "Card", value: "normal", default: true }, { label: "Poster: the cover fills it", value: "big" }, { label: "Record: a disc that turns", value: "disc" }] },
    place: { type: OptionType.SELECT, displayName: "Where it is", description: "You can also just drag it out by its cover or an empty spot. A double-click there sends it back", options: [{ label: "Above your account", value: "home", default: true }, { label: "Floating, wherever you put it", value: "free" }] },
    width: { type: OptionType.SLIDER, displayName: "Width while floating", description: "In pixels", markers: [220, 260, 300, 340, 380, 420], default: 300, stickToMarkers: false },
    back: { type: OptionType.SELECT, displayName: "Background", description: "What's behind it", options: [{ label: "The cover, blurred", value: "cover", default: true }, { label: "Your theme's colors", value: "theme" }, { label: "Plain", value: "none" }] },
    extras: { type: OptionType.BOOLEAN, displayName: "Extra buttons", description: "Show shuffle, repeat, volume and the heart", default: true },
    hide: { type: OptionType.SELECT, displayName: "While paused", description: "What it does when the music stops", options: [{ label: "Stay", value: 0 }, { label: "Go away after a minute", value: 1, default: true }, { label: "Go away after 5 minutes", value: 5 }, { label: "Go away at once", value: -1 }] }
}).withPrivateSettings<{ /** How far from the left and the top, from 0 to 1, so it's still on screen in a smaller window */ x?: number; y?: number; }>();
const open = (url: string) => VencordNative.native.openExternal(url);

/** Moves by itself without drawing again all the time: one animation as long as the song, started where it is */
function Bar({ song, playing, sample }: { song: Song; playing: boolean; sample?: boolean; }) {
    const [drag, setDrag] = useState<number>(), [, tick] = useState(0), shown = drag ?? (sample ? song.duration * 0.4 : position()), length = song.duration || 1;
    useEffect(() => {
        if (!playing || drag !== undefined || sample) return;
        // Only the clock next to it needs the seconds
        const timer = setInterval(() => { if (!document.hidden && document.hasFocus()) tick(n => n + 1); }, 1000);
        return () => clearInterval(timer);
    }, [playing, song?.id, drag === undefined]);
    return (
        <div className="fsp-bar">
            <small>{clockTime(shown)}</small>
            <div><i style={{ transform: `scaleX(${shown / length})` }} />
                <input
                    type="range" min={0} max={length} step={1000} value={shown} aria-label="Where in the song" aria-valuetext={clockTime(shown)} onChange={e => setDrag(+e.currentTarget.value)}
                    onPointerUp={() => { if (drag !== undefined) { attempt(() => seek(drag)); setDrag(undefined); } }} onKeyUp={() => { if (drag !== undefined) { attempt(() => seek(drag)); setDrag(undefined); } }}
                />
            </div>
            <small>{clockTime(length)}</small>
        </div>
    );
}
const Press = ({ icon, name, on, go, big }: { icon: string; name: string; on?: boolean; go(): void; big?: boolean; }) => <button className={big ? "fsp-big" : ""} aria-label={name} title={name} aria-pressed={on} onClick={go}><SongIcon name={icon} size={big ? 20 : 17} /></button>;

const within = (v: number) => Math.max(0, Math.min(1, v));
/** Follows the pointer without drawing anything again, and only keeps the spot once it's let go of */
function drag(e: Pressed<HTMLElement>) {
    const box = e.currentTarget, from = e.target as Element, s = settings.store;
    if (e.button || from.closest("input") || from.closest("button") && !from.closest(".fsp-cover")) return;
    const r = box.getBoundingClientRect(), startX = e.clientX, startY = e.clientY, id = e.pointerId;
    let moving = false, x = r.left, y = r.top;
    const move = (m: PointerEvent) => {
        if (m.pointerId !== id) return;
        if (!moving && Math.hypot(m.clientX - startX, m.clientY - startY) < (s.place === "free" ? 4 : 14)) return;
        moving = true;
        x = Math.max(4, Math.min(innerWidth - r.width - 4, r.left + m.clientX - startX)); y = Math.max(4, Math.min(innerHeight - r.height - 4, r.top + m.clientY - startY));
        box.dataset.held = ""; box.style.translate = `${x - r.left}px ${y - r.top}px`;
    };
    const end = (u: PointerEvent) => {
        if (u.pointerId !== id) return;
        document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", end); document.removeEventListener("pointercancel", end);
        if (!moving) return;
        delete box.dataset.held; box.style.translate = "";
        // Letting go also counts as a click, which would open the album
        const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
        document.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", stop, true), 0);
        s.x = within(x / Math.max(1, innerWidth - r.width)); s.y = within(y / Math.max(1, innerHeight - r.height)); s.place = "free";
    };
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
}
const SAMPLE: Song = { id: "local:sample", name: "Moonlight Sonata", artist: "Beethoven", artists: [{ id: "", name: "Beethoven" }], album: "", albumId: "", cover: "", duration: 340_000, local: true };

export function Player({ sample }: { sample?: boolean; }) {
    const live = useSpotify("song", "state"), { shuffle, repeat, volume } = live, song = live.song ?? (sample ? SAMPLE : undefined), playing = live.song ? live.playing : !!sample;
    const { size, back, extras, hide, place, width, x = 0.5, y = 0.9 } = settings.use(["size", "back", "extras", "hide", "place", "width", "x", "y"]), [gone, setGone] = useState(false), [loud, setLoud] = useState(false), free = place === "free" && !sample;
    useKept();
    useEffect(() => {
        if (playing || !hide || sample) return setGone(false);
        if (hide < 0) return setGone(true);
        const timer = setTimeout(() => setGone(true), hide * 60_000);
        return () => clearTimeout(timer);
    }, [playing, hide, song?.id]);
    if (!song || gone) return null;
    const url = coverUrl(song.cover), disc = size === "disc";
    const all = (
        <div
            className="fsp" data-size={size} data-back={back} data-free={free || undefined} data-sample={sample || undefined} data-playing={playing || undefined} role="group" aria-label="Spotify"
            style={free ? { width: Math.max(200, Math.min(480, width)), left: `calc(${within(x)} * (100vw - ${width}px))`, top: `${within(y) * 100}%`, transform: `translateY(${-within(y) * 100}%)` } : undefined}
            onPointerDown={sample ? undefined : drag} onDragStart={e => e.preventDefault()} onDoubleClick={e => { if (free && !(e.target as Element).closest("button, input")) settings.store.place = "home"; }}
        >
            {(back === "cover" || size === "big") && url && <div className="fsp-back" style={{ backgroundImage: `url("${url}")` }} />}
            <button className="fsp-cover" aria-label={`Open the album ${song.album}`} title={song.album} disabled={!song.albumId} onClick={() => open(`https://open.spotify.com/album/${song.albumId}`)}>{url ? <img src={url} alt="" draggable={false} /> : <SongIcon name="sound" size={22} />}{disc && <i />}</button>
            <div className="fsp-text">
                <button title={song.name} disabled={song.local} onClick={() => open(songUrl(song))}>{song.name}</button>
                <small title={song.artist}>{song.artists.map((a, i) => <span key={a.id ?? a.name}>{i ? ", " : ""}<button disabled={!a.id} onClick={() => open(`https://open.spotify.com/artist/${a.id}`)}>{a.name}</button></span>)}</small>
            </div>
            {extras && !song.local && <div className="fsp-keep"><Press icon={isKept(song.id) ? "heart" : "heartless"} name={isKept(song.id) ? "Take out of my kept songs" : "Keep this song"} on={isKept(song.id)} go={() => keep(song)} /></div>}
            <Bar song={song} playing={playing} sample={sample && !live.song} />
            {free && <button className="fsp-home" aria-label="Put it back above your account" title="Put it back above your account" onClick={() => { settings.store.place = "home"; }}><LunarIcon name="close" size={13} /></button>}
            <div className="fsp-buttons">
                {extras && size !== "small" && <Press icon="shuffle" name={shuffle ? "Shuffle is on" : "Shuffle is off"} on={shuffle} go={() => attempt(() => setShuffle(!shuffle))} />}
                {/* Like Spotify: a few seconds in, it starts the song again first */}
                <Press icon="back" name="Previous" go={() => attempt(() => position() > 4000 ? seek(0) : skip(true))} />
                <Press big icon={playing ? "pause" : "play"} name={playing ? "Pause" : "Play"} go={() => attempt(() => play(!playing))} />
                <Press icon="next" name="Next" go={() => attempt(() => skip())} />
                {extras && size !== "small" && <>
                    <Press icon="repeat" name={{ off: "Repeat is off", context: "Repeats everything", track: "Repeats this song" }[repeat]} on={repeat !== "off"} go={() => attempt(() => setRepeat(({ off: "context", context: "track", track: "off" } as const)[repeat]))} />
                    {repeat === "track" && <b className="fsp-one">1</b>}
                    <Press icon="sound" name={`Volume, ${volume}%`} on={loud} go={() => setLoud(!loud)} />
                </>}
            </div>
            {loud && extras && size !== "small" && <input className="fsp-volume" type="range" min={0} max={100} defaultValue={volume} aria-label="Volume" onPointerUp={e => { const v = +e.currentTarget.value; attempt(() => setVolume(v)); }} onKeyUp={e => { const v = +e.currentTarget.value; attempt(() => setVolume(v)); }} />}
        </div>
    );
    return free ? ReactDOM.createPortal(all, document.body) : all;
}

export default definePlugin({
    name: "SpotifyPlayer",
    description: "A Spotify player above your account or floating anywhere, with the cover and all the buttons",
    tags: ["Media", "Activity"],
    searchTerms: ["spotify", "music", "song", "controls", "mini player", "skip", "pause"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["FatalSpotifyAPI", "CommandsAPI"],
    settings,
    patches: [{
        find: "#{intl::USER_PROFILE_ACCOUNT_POPOUT_BUTTON_A11Y_LABEL}",
        // Discord's own account box, with the player put in front of it
        replacement: { match: /(?<=\i\.jsxs?\)\()(\i),{(?=[^}]*?userTag:\i,occluded:)/, replace: "$self.Above,{FatalAccount:$1," }
    }],
    commands: [{
        name: "song", description: "Sends a link to the song you're listening to", inputType: ApplicationCommandInputType.BUILT_IN_TEXT,
        execute: () => ({ content: now.song && !now.song.local ? songUrl(now.song) : "Nothing's playing right now" })
    }],
    Above({ FatalAccount, ...props }: any) {
        return <><ErrorBoundary noop><Player /></ErrorBoundary><FatalAccount {...props} /></>;
    }
});
