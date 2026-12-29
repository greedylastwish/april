/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { getUserSetting } from "@api/UserSettings";
import { findStoreLazy } from "@webpack";
import { PresenceStore, useEffect, useReducer, UserStore } from "@webpack/common";

import { findLyrics, useSpotify } from "./fatalSpotify";
import { relaunch } from "./native";

const Accounts = findStoreLazy("ConnectedAccountsStore");
const tried = <T,>(f: () => T): T | undefined => { try { return f(); } catch { return; } };

const Local = findStoreLazy("LocalActivityStore"), Self = findStoreLazy("SelfPresenceStore"), Sessions = findStoreLazy("SessionsStore");
/** The same line at three places, live. Whichever stays behind is where it gets stuck */
function Trace() {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { const timer = setInterval(again, 500); return () => clearInterval(timer); }, []);
    const line = (f: () => any[]) => tried(() => f().find(a => a.type === 2)?.details as string | undefined) ?? "Nothing";
    const rows: [string, string][] = [["april sends", line(() => Local.getActivities())], ["You see on your profile", line(() => Self.getActivities(true))], ["Discord's server has", line(() => Sessions.getRemoteActivities())]];
    return <><b>Right now</b><ul className="fsp-check">{rows.map(([where, text], i) => <li key={where} data-ok={i !== 1 || text === rows[0][1]}>{where}: {text}</li>)}</ul></>;
}
/** Everything that has to be right before other people see anything, and what to do about the part that isn't */
export function SpotifyCheck({ activity }: { activity?: boolean; }) {
    const { song, playing, lyrics } = useSpotify("song", "state", "lyrics"), linked = tried(() => Accounts.getAccounts().some((a: any) => a.type === "spotify"));
    const shared = tried(() => getUserSetting<boolean>("status", "showCurrentGame")?.getSetting()), hidden = tried(() => PresenceStore.getStatus(UserStore.getCurrentUser().id)) === "invisible", restart = lyrics.kind === "failed" && lyrics.why === "restart";
    const rows: [ok: boolean, text: string][] = [
        [linked !== false, linked === false ? "Spotify isn't linked. Discord's Settings, Connections, Spotify" : "Spotify is linked"],
        [!!song && playing, !song ? "No song yet. Play one on Spotify, or skip to the next if one is on" : playing ? `Playing: ${song.name}` : "The music is paused"]
    ];
    if (activity) rows.push([shared !== false, shared === false ? "Discord hides your activity. Turn on sharing under Discord's Settings, Activity Privacy" : "Discord shares your activity"]);
    if (hidden) rows.push([false, "You're set to invisible, so nobody sees it"]);
    if (song) rows.push([lyrics.kind === "synced" || lyrics.kind === "loading", { synced: "This song has timed lyrics", loading: "Looking for the lyrics", plain: "This song's lyrics have no times, so they can't follow along", none: "Nobody has added lyrics for this song yet", instrumental: "This song has no words", failed: restart ? "Discord has to restart fully after the update" : "The lyrics library didn't answer" }[lyrics.kind]]);
    return (
        <div className="lunar-stack">
            <b>Is it working?</b>
            <ul className="fsp-check">{rows.map(([ok, text]) => <li key={text} data-ok={ok}>{text}</li>)}</ul>
            {activity && !!song && playing && <Trace />}
            {restart ? <button className="lunar-button" onClick={relaunch}>Restart Discord</button> : lyrics.kind === "failed" && <button className="lunar-button" onClick={() => findLyrics(true)}>Look again</button>}
        </div>
    );
}
