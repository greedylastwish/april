/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { ApplicationCommandInputType } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { attempt, clockTime, coverUrl, now, play, position, seek, setRepeat, setShuffle, setVolume, skip, songUrl, useSpotify } from "@utils/fatalSpotify";
import { isKept, keep, useKept } from "@utils/keptSongs";
import { SongIcon } from "@utils/songIcons";
import definePlugin, { OptionType } from "@utils/types";
import { useEffect, useRef, useState } from "@webpack/common";

const settings = definePluginSettings({
    size: { type: OptionType.SELECT, displayName: "Size", description: "How big it is", options: [{ label: "Small: one row", value: "small" }, { label: "Normal", value: "normal", default: true }, { label: "Big cover", value: "big" }] },
    back: { type: OptionType.SELECT, displayName: "Background", description: "What's behind it", options: [{ label: "The cover, blurred", value: "cover", default: true }, { label: "Your theme's colors", value: "theme" }, { label: "Nothing", value: "none" }] },
    extras: { type: OptionType.BOOLEAN, displayName: "Extra buttons", description: "Show shuffle, repeat, volume and the heart", default: true },
    hide: { type: OptionType.SELECT, displayName: "While paused", description: "While paused", options: [{ label: "Stay", value: 0 }, { label: "Go away after a minute", value: 1, default: true }, { label: "Go away after 5 minutes", value: 5 }, { label: "Go away at once", value: -1 }] }
});
const open = (url: string) => VencordNative.native.openExternal(url);

/** Moves by itself without drawing again all the time: one animation as long as the song, started where it is */
function Bar() {
    useSpotify("state");
    const { song, playing } = now, [drag, setDrag] = useState<number>(), [, tick] = useState(0), fill = useRef<HTMLElement>(null), shown = drag ?? position(), length = song?.duration || 1;
    useEffect(() => {
        if (!playing || drag !== undefined) return;
        // Only the clock next to it needs the seconds
        const timer = setInterval(() => { if (!document.hidden && document.hasFocus()) tick(n => n + 1); }, 1000);
        return () => clearInterval(timer);
    }, [playing, song?.id, drag === undefined]);
    return (
        <div className="fsp-bar">
            <small>{clockTime(shown)}</small>
            <div><i ref={fill} style={{ transform: `scaleX(${shown / length})` }} />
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

export function Player() {
    const { song, playing, shuffle, repeat, volume } = useSpotify("song", "state"), { size, back, extras, hide } = settings.use(["size", "back", "extras", "hide"]), [gone, setGone] = useState(false), [loud, setLoud] = useState(false);
    useKept();
    useEffect(() => {
        if (playing || !hide) return setGone(false);
        if (hide < 0) return setGone(true);
        const timer = setTimeout(() => setGone(true), hide * 60_000);
        return () => clearTimeout(timer);
    }, [playing, hide, song?.id]);
    if (!song || gone) return null;
    const url = coverUrl(song.cover);
    return (
        <div className="fsp" data-size={size} data-back={back} role="group" aria-label="Spotify">
            {back === "cover" && url && <div className="fsp-back" style={{ backgroundImage: `url("${url}")` }} />}
            <button className="fsp-cover" aria-label={`Open the album ${song.album}`} title={song.album} disabled={!song.albumId} onClick={() => open(`https://open.spotify.com/album/${song.albumId}`)}>{url ? <img src={url} alt="" /> : <SongIcon name="sound" size={22} />}</button>
            <div className="fsp-text">
                <button title={song.name} disabled={song.local} onClick={() => open(songUrl(song))}>{song.name}</button>
                <small title={song.artist}>{song.artists.map((a, i) => <span key={a.id ?? a.name}>{i ? ", " : ""}<button disabled={!a.id} onClick={() => open(`https://open.spotify.com/artist/${a.id}`)}>{a.name}</button></span>)}</small>
            </div>
            {extras && !song.local && <div className="fsp-keep"><Press icon={isKept(song.id) ? "heart" : "heartless"} name={isKept(song.id) ? "Take out of my kept songs" : "Keep this song"} on={isKept(song.id)} go={() => keep(song)} /></div>}
            {size !== "small" && <Bar />}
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
}

export default definePlugin({
    name: "SpotifyPlayer",
    description: "A Spotify player above your account, with the cover and all the buttons",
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
