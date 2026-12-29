/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { cut, fillIn, needLyrics, now, on, pacer, polite, position, shownLine, songUrl } from "@utils/fatalSpotify";
import { SpotifyCheck } from "@utils/spotifyCheck";
import definePlugin, { OptionType } from "@utils/types";
import { findStoreLazy } from "@webpack";
import { FluxDispatcher } from "@webpack/common";

const change = () => { last = ""; update(); };
const settings = definePluginSettings({
    check: { type: OptionType.COMPONENT, displayName: "Is it working?", component: () => SpotifyCheck({ activity: true }) },
    title: { type: OptionType.STRING, displayName: "Title", description: "After \"Listening to\". {song}, {artist} and {album} are filled in", default: "Spotify", onChange: change },
    first: { type: OptionType.STRING, displayName: "First line", description: "First line. {line} is what's being sung", default: "{line}", onChange: change },
    second: { type: OptionType.STRING, displayName: "Second line", description: "Second line", default: "{song} — {artist}", onChange: change },
    under: { type: OptionType.SELECT, displayName: "Under your name", description: "What the member list says under your name", options: [{ label: "The first line, so the lyrics", value: 2, default: true }, { label: "The second line", value: 1 }, { label: "The title", value: 0 }], onChange: change },
    every: { type: OptionType.SLIDER, displayName: "Seconds between changes", description: "On average. A few quick lines can still follow each other, and then it waits. Discord only takes about five changes every 20 seconds", markers: [4, 5, 6, 8, 10, 15, 20], default: 4, stickToMarkers: true },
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
let last = "", stops: (() => void)[] = [], running = false;
const send = (activity: any) => { hideOwn(!!activity && settings.store.alone); return FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId: "FatalSpotifyLyrics", activity }); };
function update() {
    const { song, playing, lyrics } = now, s = settings.store, said = shownLine();
    if (!running) return;
    const timed = lyrics.kind === "synced";
    if (!song || !playing || !timed && !s.without) {
        if (last) { last = ""; send(null); return true; }
        return;
    }
    const words = timed ? said! : song.name, put = (text: string) => { const t = fillIn(text, words).trim(); return t ? cut(s.clean ? polite(t) : t).padEnd(2, "\u2800") : undefined; };
    const start = Math.round(Date.now() - position()), details = put(s.first), second = put(s.second), state = !timed && details === song.name && second?.startsWith(song.name) ? put("{artist}") : second, name = put(s.title) || "Spotify";
    // The same words again would only use up a change
    const key = [name, details, state, song.id, Math.round(start / 4000)].join("\n");
    if (key === last) return;
    last = key;
    send({
        application_id: "0", name, details, state, type: 2, flags: 1, status_display_type: s.under, timestamps: { start, end: start + song.duration },
        assets: song.cover ? { large_image: `spotify:${song.cover}`, large_text: cut(song.album || song.name) } : undefined,
        ...s.button && !song.local && { buttons: ["Open on Spotify"], metadata: { button_urls: [songUrl(song)] } }
    });
    return true;
}
const pace = pacer(() => settings.store.every, update);

export default definePlugin({
    name: "SpotifyLyricsActivity",
    description: "Shows the line you're hearing in your activity, with the cover and how far the song is, in place of Discord's own Spotify card",
    tags: ["Activity", "Media"],
    searchTerms: ["spotify", "lyrics", "rpc", "rich presence", "activity", "listening to"],
    authors: [{ name: "Fatal", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    settings,
    start() {
        running = true;
        // How it started out
        const s = settings.store;
        if (s.title === "{song}") s.title = "Spotify";
        if (s.second === "{song} by {artist}") s.second = "{song} — {artist}";
        stops = [needLyrics(), on(["line", "lyrics", "state"], pace.push)];
        pace.push();
    },
    stop() {
        running = false;
        stops.forEach(f => f());
        pace.stop();
        if (last) send(null);
        last = "";
    }
});
