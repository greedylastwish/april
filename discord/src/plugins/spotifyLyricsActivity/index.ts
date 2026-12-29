/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { cut, fillIn, now, polite, position, songUrl } from "@utils/fatalSpotify";
import { broadcast, inOne, NOTES, refresh } from "@utils/songBroadcast";
import { SpotifyCheck } from "@utils/spotifyCheck";
import definePlugin, { OptionType } from "@utils/types";
import { findStoreLazy } from "@webpack";
import { FluxDispatcher } from "@webpack/common";

const change = () => { last = ""; refresh(); };
const settings = definePluginSettings({
    check: { type: OptionType.COMPONENT, displayName: "Is it working?", component: () => SpotifyCheck({ activity: true }) },
    show: { type: OptionType.SELECT, displayName: "What it shows", description: "On the card, and under your name", options: [{ label: "The lyrics, line by line", value: "lyrics", default: true }, { label: "Song name and artist", value: "both" }, { label: "Only the song name", value: "song" }], onChange: change },
    empty: { type: OptionType.SELECT, displayName: "Songs without lyrics", description: "Also shown before the first line and in long breaks", options: [{ label: "Song name and artist", value: "both", default: true }, { label: "Only the song name", value: "song" }, { label: "No card", value: "none" }], onChange: change },
    title: { type: OptionType.STRING, displayName: "Title", description: "After \"Listening to\". {song}, {artist} and {album} are filled in", default: "Spotify", onChange: change },
    first: { type: OptionType.STRING, displayName: "First line", description: "First line. {line} is what's being sung", default: "{line}", onChange: change },
    second: { type: OptionType.STRING, displayName: "Second line", description: "Second line", default: "{song} — {artist}", onChange: change },
    under: { type: OptionType.SELECT, displayName: "Under your name", description: "What the member list says under your name", options: [{ label: "The first line, so the lyrics", value: 2, default: true }, { label: "The second line", value: 1 }, { label: "The title", value: 0 }], onChange: change },
    pace: { type: OptionType.SLIDER, displayName: "Seconds between changes", description: "At least. 1 is as quick as Discord allows, which is five changes in any 20 seconds", markers: [1, 2, 3, 4, 5, 6, 8, 10, 15, 20], default: 1, stickToMarkers: true, onChange: refresh },
    early: { type: OptionType.SLIDER, displayName: "Timing", description: "Milliseconds ahead of the song, because a change takes a moment to reach people. Higher is sooner", markers: [-2000, -1000, -500, 0, 250, 500, 1000, 1500, 2000, 3000], default: 500, stickToMarkers: false, onChange: refresh },
    /** What versions before 1.0.41 had in place of "empty" */
    without: { type: OptionType.BOOLEAN, description: "", default: true, hidden: true },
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
let last = "", up = false, began = 0, since = 0, stop: (() => void) | undefined;
const send = (activity: any) => { up = !!activity; hideOwn(!!activity && settings.store.alone); return FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId: "FatalSpotifyLyrics", activity }); };
function prepare(line: string | undefined, lines: string[]) {
    const { song, playing, lyrics } = now, s = settings.store;
    // Without lyrics to follow, the card is only the song, the way you picked it
    const plain = s.show !== "lyrics" ? s.show : line === undefined ? s.empty : line === NOTES && s.empty !== "none" ? s.empty : "", gone = () => up ? () => { last = ""; send(null); } : undefined;
    if (!song || !playing) return gone();
    // Lyrics are nearly always there within a second, so the card starts with them
    if (s.show === "lyrics" && lyrics.kind === "loading" && Date.now() - (since ||= Date.now()) < 1500) { setTimeout(refresh, 1500); return; }
    if (lyrics.kind !== "loading") since = 0;
    if (plain === "none") return gone();
    // Two quick lines in one change: each gets a row of its own, so the second isn't cut off behind the first
    const both = !plain && lines.length > 1 && s.first.includes("{line}") && !s.second.includes("{line}") ? inOne(lines.slice(1)) : "";
    if (both) line = lines[0];
    const put = (text: string) => { const t = fillIn(text, line).trim(); return t ? cut(s.clean ? polite(t) : t).padEnd(2, "\u2800") : undefined; };
    const start = Math.round(Date.now() - position()), name = put(s.title) || "Spotify", details = put(plain ? "{song}" : s.first), state = plain ? plain === "both" ? put("{artist}") : undefined : both ? cut(s.clean ? polite(both) : both) : put(s.second);
    // With only one line there's no second one to show under your name
    const under = !state && s.under === 1 ? 2 : s.under;
    // The same words again would only use up a change
    const key = [name, details, state, song.id, `${s.button}${under}`].join("\n");
    // Half a second off isn't worth a change, but a jump in the song is
    if (key === last && Math.abs(start - began) < 1500) return;
    return () => { last = key; began = start; send({
        application_id: "0", name, details, state, type: 2, flags: 1, status_display_type: under, timestamps: { start, end: start + song.duration },
        // Discord writes the text as one more line on the card, so the one with only the song goes without
        assets: song.cover ? { large_image: `spotify:${song.cover}`, ...!plain && { large_text: cut(both ? `${song.name} — ${song.artist}` : song.album || song.name) } } : undefined,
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
        if (!s.without) { s.empty = "none"; s.without = true; }
        if (s.second === "{song} by {artist}") s.second = "{song} — {artist}";
        stop = broadcast({ every: () => s.pace, early: () => s.early, join: () => true, prepare });
    },
    stop() {
        stop?.();
        if (up) send(null);
        last = "";
    }
});
