/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { getUserSetting } from "@api/UserSettings";
import { cut, fillIn, now, polite } from "@utils/fatalSpotify";
import { broadcast, NOTES, refresh } from "@utils/songBroadcast";
import { SpotifyCheck } from "@utils/spotifyCheck";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { FluxDispatcher, showToast, UserSettingsActionCreators } from "@webpack/common";

interface Status { text: string; expiresAtMs: string; emojiId: string; emojiName: string; createdAtMs: string; label?: any; }
const settings = definePluginSettings({
    check: { type: OptionType.COMPONENT, displayName: "Is it working?", component: () => SpotifyCheck({}) },
    text: { type: OptionType.STRING, displayName: "What it says", description: "What your status says. {line}, {song}, {artist} and {album} are filled in", default: "{line}" },
    pace: { type: OptionType.SLIDER, displayName: "Seconds between changes", description: "At least. 1 is as quick as Discord allows, which is five changes in any 20 seconds", markers: [1, 2, 3, 4, 5, 6, 8, 10, 15, 20], default: 1, stickToMarkers: true, onChange: refresh },
    early: { type: OptionType.SLIDER, displayName: "Timing", description: "Milliseconds ahead of the song, because a change takes a moment to reach people. Higher is sooner", markers: [-2000, -1000, -500, 0, 250, 500, 1000, 1500, 2000, 3000], default: 500, stickToMarkers: false, onChange: refresh },
    share: { type: OptionType.BOOLEAN, displayName: "Quick lines share a change", description: "When a song is quicker than Discord allows, two lines show together, like this / and this. Off leaves the second one out", default: true, onChange: refresh },
    without: { type: OptionType.SELECT, displayName: "Songs without timed lyrics", description: "Songs without timed lyrics", options: [{ label: "Keep my own status", value: "mine", default: true }, { label: "Show the song's name", value: "song" }] },
    clean: { type: OptionType.BOOLEAN, displayName: "Hide swear words", description: "Star out swear words", default: true },
    /** Where versions before 1.0.26 kept your own status while a song played */
    mine: { type: OptionType.CUSTOM, default: null as null | { status: Status | null; }, hidden: true }
});

const Saved = () => UserSettingsActionCreators.PreloadedUserSettingsActionCreators as any;
const read = (): Status | undefined => { try { return Saved().getCurrentValue().status?.customStatus || undefined; } catch { return; } };
/**
 * Changes it here and for everyone who sees you, but doesn't save it to your account. So it's instant, your own status stays safe
 * where it is, and nothing is left behind if Discord closes in the middle of a song. It's what Discord does itself before it saves
 */
function show(status?: Status) {
    const all = Saved(), Status = all.ProtoClass.fields.find((f: any) => f.localName === "status").T(), is = all.getCurrentValue().status, next = is ? Status.fromBinary(Status.toBinary(is)) : Status.create(), proto = all.ProtoClass.create();
    // Every field has to be there, or Discord can't pack it
    next.customStatus = status && { ...status, emojiId: status.emojiId ?? "0", emojiName: status.emojiName ?? "", expiresAtMs: `${status.expiresAtMs ?? "0"}`, createdAtMs: `${status.createdAtMs ?? "0"}` };
    proto.status = next;
    void FluxDispatcher.dispatch({ type: "USER_SETTINGS_PROTO_UPDATE", settings: { type: all.type ?? 1, proto }, partial: true, local: true } as any);
}

/** Runs out by itself, in case Discord saves it together with something else you change */
const LASTS = 30 * 60_000;
/** One that a song left behind isn't yours to keep */
const leftover = (s: Status) => s.text === NOTES || [10 * 60_000, LASTS].some(t => Math.abs(+s.expiresAtMs - +(s.createdAtMs ?? 0) - t) < 1500);
let mine: { status?: Status; } | undefined, recent: string[] = [], paused = "", told = false, stop: (() => void) | undefined;

function giveBack() {
    if (!mine) return;
    const { status } = mine, is = read()?.text;
    mine = undefined;
    // If you wrote something yourself in the meantime, that stays
    if (!is || recent.includes(is)) show(status);
}
function prepare(line: string | undefined) {
    const { song, playing, lyrics } = now, s = settings.store;
    if (song && playing && lyrics.kind === "loading") return;
    if (!song || !playing || line === undefined && s.without === "mine") return mine && giveBack;
    if (paused === song.id) return;
    const is = read();
    // Neither one of its lines nor what was there before, so you changed it yourself and this song leaves it alone
    if (mine && !(is && recent.includes(is.text)) && (is?.text ?? "") !== (mine.status?.text ?? "")) {
        paused = song.id;
        mine = undefined;
        return;
    }
    const raw = line === undefined ? `${song.name} by ${song.artist}` : line === NOTES ? NOTES : fillIn(s.text, line), text = cut((s.clean ? polite(raw) : raw).trim());
    if (!text || text === is?.text) return;
    return () => {
        mine ??= { status: is && !leftover(is) ? { ...is } : undefined };
        recent = [text, ...recent.filter(t => t !== text)].slice(0, 12);
        const t = Date.now();
        try { show({ text, expiresAtMs: `${t + LASTS}`, emojiId: "0", emojiName: "", createdAtMs: `${t}` }); } catch (e) {
            new Logger("SpotifyLyricsStatus").error("Couldn't change the status", e);
            if (!told) showToast({ text: "Discord didn't take the new status", variant: "critical" } as any);
            told = true;
        }
    };
}

export default definePlugin({
    name: "SpotifyLyricsStatus",
    description: "Your status follows the song, line by line, and your own comes back when the music stops",
    tags: ["Activity", "Media"],
    searchTerms: ["spotify", "lyrics", "custom status", "rotating status", "animated status"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["FatalSpotifyAPI", "UserSettingsAPI"],
    settings,
    flux: {
        /** Left over from a version that saved every line: your own status goes back for good, once */
        CONNECTION_OPEN() {
            const old = settings.store.mine, is = read();
            if (!old) return;
            settings.store.mine = null;
            if (!is || leftover(is)) void getUserSetting<any>("status", "customStatus")?.updateSetting(old.status ? { ...old.status, createdAtMs: old.status.createdAtMs ?? "0" } : undefined);
        }
    },
    start() {
        const s = settings.store;
        // How it started out
        if (s.text === "♪ {line}") s.text = "{line}";
        stop = broadcast({ every: () => s.pace, early: () => s.early, join: () => s.share, prepare });
    },
    stop() {
        stop?.();
        giveBack();
        paused = "";
    }
});
