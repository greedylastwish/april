/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import { coverUrl, now, on, songUrl } from "@utils/fatalSpotify";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    when: { type: OptionType.SELECT, displayName: "When to show them", description: "When to show them", options: [{ label: "Always", value: "always", default: true }, { label: "Only while Discord is in front", value: "front" }, { label: "Only while I'm in something else", value: "away" }] }
});
let stop: (() => void) | undefined, last = "", timer: ReturnType<typeof setTimeout> | undefined;
function said() {
    clearTimeout(timer);
    // Skipping through five songs shows one, for the song you stopped at
    timer = setTimeout(() => {
        const { song, playing } = now, front = document.hasFocus(), { when } = settings.store;
        if (!song || !playing || song.id === last || when === "front" && !front || when === "away" && front) return;
        last = song.id;
        showNotification({ title: song.name, body: song.album && song.album !== song.name ? `${song.artist}, on ${song.album}` : song.artist, icon: coverUrl(song.cover), noPersist: true, onClick: () => { if (!song.local) VencordNative.native.openExternal(songUrl(song)); } });
    }, 900);
}
export default definePlugin({
    name: "SpotifyNotices",
    description: "A small notice with the cover when a new song starts. Press it to open the song",
    tags: ["Media", "Notifications"],
    searchTerms: ["spotify", "song notification", "now playing", "new song"],
    authors: [{ name: "Fatal", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    settings,
    start() { last = now.song?.id ?? ""; stop = on(["song", "state"], said); },
    stop() { stop?.(); clearTimeout(timer); }
});
