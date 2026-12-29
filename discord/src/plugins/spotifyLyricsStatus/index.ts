/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { getUserSetting } from "@api/UserSettings";
import { currentLine, cut, fillIn, needLyrics, now, on, pacer, polite } from "@utils/fatalSpotify";
import { SpotifyCheck } from "@utils/spotifyCheck";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { showToast, UserSettingsActionCreators } from "@webpack/common";

interface Status { text: string; expiresAtMs: string; emojiId: string; emojiName: string; createdAtMs: string; label?: any; }
/** Discord's own setting for it, or the place where that one saves if it can't be found */
const custom = () => { try { return getUserSetting<Status | undefined>("status", "customStatus"); } catch { return; } };
const Saved = () => UserSettingsActionCreators.PreloadedUserSettingsActionCreators as any;

const settings = definePluginSettings({
    check: { type: OptionType.COMPONENT, displayName: "Is it working?", component: () => SpotifyCheck({}) },
    text: { type: OptionType.STRING, displayName: "What it says", description: "What your status says. {line}, {song}, {artist} and {album} are filled in", default: "♪ {line}" },
    every: { type: OptionType.SLIDER, displayName: "Seconds between changes", description: "At least this many seconds between changes. A status is saved to your account each time, so slower is safer. Lines that pass sooner are skipped", markers: [3, 4, 5, 6, 8, 10, 15, 20, 30], default: 5, stickToMarkers: true },
    without: { type: OptionType.SELECT, displayName: "Songs without timed lyrics", description: "Songs without timed lyrics", options: [{ label: "Keep my own status", value: "mine", default: true }, { label: "Show the song's name", value: "song" }] },
    clean: { type: OptionType.BOOLEAN, displayName: "Hide swear words", description: "Star out swear words", default: true },
    /** Your own status, kept here so it comes back even if Discord closes in the middle of a song */
    mine: { type: OptionType.CUSTOM, default: null as null | { status: Status | null; last: string; }, hidden: true }
});

let ours = "", said = "", stops: (() => void)[] = [], running = false, paused = "", told = false;
const read = () => { try { const c = custom(); return (c ? c.getSetting() : Saved().getCurrentValue().status?.customStatus) || undefined; } catch { return undefined; } };
/** Every field has to be there: with one missing, Discord can't save it, nor any other setting after it */
const save = (status?: Status) => void Promise.resolve().then(() => { const c = custom(); return c ? c.updateSetting(status as any) : Saved().updateAsync("status", (s: any) => { s.customStatus = status; }, 0); }).catch(e => {
    new Logger("SpotifyLyricsStatus").error("Couldn't change the status", e);
    ours = "";
    if (!told) showToast({ text: "Discord didn't take the new status", variant: "critical" } as any);
    told = true;
});
function giveBack() {
    const { mine } = settings.store;
    if (!mine) return false;
    settings.store.mine = null;
    // If you wrote something yourself in the meantime, that stays
    const is = read()?.text;
    if (!is || is === (ours || mine.last)) save(mine.status ? { ...mine.status, createdAtMs: mine.status.createdAtMs ?? "0" } : undefined);
    ours = "";
    return true;
}
function update() {
    const { song, playing, lyrics } = now, s = settings.store, line = currentLine();
    if (!running) return;
    if (line) said = line;
    const timed = lyrics.kind === "synced";
    if (!song || !playing || lyrics.kind === "loading" || !timed && s.without === "mine") return playing && lyrics.kind === "loading" ? undefined : giveBack();
    if (paused === song.id || timed && !said) return;
    const is = read();
    if (ours && is?.text !== ours) {
        // You changed it by hand, so this song leaves it alone
        paused = song.id;
        ours = "";
        settings.store.mine = null;
        return;
    }
    const raw = timed ? fillIn(s.text, said) : `${song.name} by ${song.artist}`, text = cut((s.clean ? polite(raw) : raw).trim());
    if (!text || text === ours) return;
    if (!s.mine) s.mine = { status: is ? { text: is.text, expiresAtMs: `${is.expiresAtMs ?? "0"}`, emojiId: `${is.emojiId ?? "0"}`, emojiName: is.emojiName ?? "", createdAtMs: `${is.createdAtMs ?? "0"}` } : null, last: text };
    else s.mine = { ...s.mine, last: text };
    ours = text;
    // It runs out by itself, so a line never stays for days if this computer goes off
    save({ text, expiresAtMs: `${Date.now() + 10 * 60_000}`, emojiId: "0", emojiName: "", createdAtMs: `${Date.now()}` });
    return true;
}
const pace = pacer(() => settings.store.every, update);

export default definePlugin({
    name: "SpotifyLyricsStatus",
    description: "Your status follows the song, line by line, and your own comes back when the music stops. Discord isn't made for a status that changes this often, so use it at your own risk",
    tags: ["Activity", "Media"],
    searchTerms: ["spotify", "lyrics", "custom status", "rotating status", "animated status"],
    authors: [{ name: "Fatal", id: 0n }],
    dependencies: ["FatalSpotifyAPI", "UserSettingsAPI"],
    settings,
    flux: {
        /** Left over from last time: Discord closed while a song was playing */
        CONNECTION_OPEN() { if (settings.store.mine && !ours && !now.playing) giveBack(); }
    },
    start() {
        running = true;
        stops = [needLyrics(), on("song", () => { said = ""; }), on(["line", "lyrics", "state"], pace.push)];
        pace.push();
    },
    stop() {
        running = false;
        stops.forEach(f => f());
        pace.stop();
        giveBack();
        said = paused = "";
    }
});
