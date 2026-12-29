/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { cut, fillIn, now, polite, position, songUrl } from "@utils/fatalSpotify";
import { broadcast, refresh } from "@utils/songBroadcast";
import { SpotifyCheck } from "@utils/spotifyCheck";
import definePlugin, { OptionType } from "@utils/types";
import { findStoreLazy } from "@webpack";
import { FluxDispatcher } from "@webpack/common";

const change = () => { last = ""; refresh(); };
const settings = definePluginSettings({
    check: { type: OptionType.COMPONENT, displayName: "Is it working?", component: () => SpotifyCheck({ activity: true }) },
    title: { type: OptionType.STRING, displayName: "Title", description: "After \"Listening to\". {song}, {artist} and {album} are filled in", default: "Spotify", onChange: change },
    first: { type: OptionType.STRING, displayName: "First line", description: "First line. {line} is what's being sung", default: "{line}", onChange: change },
    second: { type: OptionType.STRING, displayName: "Second line", description: "Second line", default: "{song} — {artist}", onChange: change },
    under: { type: OptionType.SELECT, displayName: "Under your name", description: "What the member list says under your name", options: [{ label: "The first line, so the lyrics", value: 2, default: true }, { label: "The second line", value: 1 }, { label: "The title", value: 0 }], onChange: change },
    pace: { type: OptionType.SLIDER, displayName: "Seconds between changes", description: "At least. 1 is as quick as Discord allows, which is five changes in any 20 seconds", markers: [1, 2, 3, 4, 5, 6, 8, 10, 15, 20], default: 1, stickToMarkers: true, onChange: refresh },
    early: { type: OptionType.SLIDER, displayName: "Timing", description: "Milliseconds ahead of the song, because a change takes a moment to reach people. Higher is sooner", markers: [-2000, -1000, -500, 0, 250, 500, 1000, 1500, 2000, 3000], default: 500, stickToMarkers: false, onChange: refresh },
    share: { type: OptionType.BOOLEAN, displayName: "Quick lines share a change", description: "When a song is quicker than Discord allows, two lines show together, like this / and this. Off leaves the second one out", default: true, onChange: refresh },
    without: { type: OptionType.BOOLEAN, displayName: "Songs without timed lyrics", description: "Also show songs that have no timed lyrics, with the song's name in place of the line", default: true, onChange: change },
    clean: { type: OptionType.BOOLEAN, displayName: "Hide swear words", description: "Star out swear words", default: true, onChange: change },
    alone: { type: OptionType.BOOLEAN, displayName: "Only this card", description: "Hide Discord's own Spotify card while this one shows. Friends can't use Listen Along then", default: true, onChange: change },
    button: { type: OptionType.BOOLEAN, displayName: "Open on Spotify button", description: "A button that opens the song. Only other people see it", default: true, onChange: change }
});

/** Discord's own card for the same song would sit right next to this one */
const Spotify = findStoreLazy("SpotifyStore");
let own: (() => boolean) | undefined;
function hideOwn(on: boolean) {
    try {
        if (on && !own) {
            own = Spotify.shouldShowActivity;
            Spotify.shouldShowActivity = () => false;
        } else if (!on && own) {
            // Without its own copy, the store falls back on the one it came with
            delete Spotify.shouldShowActivity;
            own = undefined;
        }
    } catch { /* Then both show */ }
}
let last = "", began = 0, since = 0, stop: (() => void) | undefined;
const send = (activity: any) => { hideOwn(!!activity && settings.store.alone); return FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId: "FatalSpotifyLyrics", activity }); };
function prepare(line: string | undefined) {
    const { song, playing, lyrics } = now, s = settings.store;
    if (!song || !playing || line === undefined && !s.without) {
        if (!last) return;
        return () => { last = ""; send(null); };
    }
    // Lyrics are nearly always there within a second, so the card starts with them
    if (lyrics.kind === "loading" && Date.now() - (since ||= Date.now()) < 1500) { setTimeout(refresh, 1500); return; }
    if (lyrics.kind !== "loading") since = 0;
    const words = line ?? song.name, put = (text: string) => { const t = fillIn(text, words).trim(); return t ? cut(s.clean ? polite(t) : t).padEnd(2, "\u2800") : undefined; };
    const start = Math.round(Date.now() - position()), details = put(s.first), second = put(s.second), state = line === undefined && details === song.name && second?.startsWith(song.name) ? put("{artist}") : second, name = put(s.title) || "Spotify";
    // The same words again would only use up a change
    const key = [name, details, state, song.id, `${s.button}${s.under}`].join("\n");
    // Half a second off isn't worth a change, but a jump in the song is
    if (key === last && Math.abs(start - began) < 1500) return;
    return () => { last = key; began = start; send({
        application_id: "0", name, details, state, type: 2, flags: 1, status_display_type: s.under, timestamps: { start, end: start + song.duration },
        assets: song.cover ? { large_image: `spotify:${song.cover}`, large_text: cut(song.album || song.name) } : undefined,
        ...s.button && !song.local && { buttons: ["Open on Spotify"], metadata: { button_urls: [songUrl(song)] } }
    }); };
}

export default definePlugin({
    name: "SpotifyLyricsActivity",
    description: "Shows the line you're hearing in your activity, with the cover and how far the song is, in place of Discord's own Spotify card",
    tags: ["Activity", "Media"],
    searchTerms: ["spotify", "lyrics", "rpc", "rich presence", "activity", "listening to"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    settings,
    start() {
        // How it started out
        const s = settings.store;
        if (s.title === "{song}") s.title = "Spotify";
        if (s.second === "{song} by {artist}") s.second = "{song} — {artist}";
        stop = broadcast({ every: () => s.pace, early: () => s.early, join: () => s.share, prepare });
    },
    stop() {
        stop?.();
        if (last) send(null);
        last = "";
    }
});
