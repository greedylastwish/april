/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { onDevices, onPlayerState, wakeUp } from "@utils/fatalSpotify";
import { seeLimit } from "@utils/songBroadcast";
import definePlugin from "@utils/types";
import { findStoreLazy } from "@webpack";
import { showToast, UserStore } from "@webpack/common";

const Accounts = findStoreLazy("ConnectedAccountsStore");
let timer: ReturnType<typeof setTimeout> | undefined;
let tries: ReturnType<typeof setTimeout>[] = [];
/** Discord takes a moment to reach Spotify, so it asks a few times what's on */
const again = () => { tries.forEach(clearTimeout); tries = [3, 10, 30].map(s => setTimeout(wakeUp, s * 1000)); };
/** Everything here runs on the Spotify account in Discord's own Connections, so without one nothing would happen */
function check() {
    clearTimeout(timer);
    timer = setTimeout(() => {
        try {
            if (UserStore.getCurrentUser() && !Accounts.getAccounts().some((a: any) => a.type === "spotify")) showToast({ text: "Link Spotify first: Discord's Settings, Connections, Spotify", variant: "critical" } as any);
        } catch { /* Can't tell, so it says nothing */ }
    }, 8000);
}

export default definePlugin({
    name: "FatalSpotifyAPI",
    description: "What april's Spotify plugins share: the song you're on, its lyrics and the buttons",
    authors: [{ name: "april", id: 0n }],

    patches: [
        {
            // Discord sends five changes to your status in 20 seconds and holds back the rest. This shows which of the five are used up
            find: "emitPresenceUpdate(",
            noWarn: true,
            replacement: { match: /(\i)\.length<5\?\(\1\.push\((\i)\+2e4\),/, replace: "$1.length<5?($1.push($2+2e4),$self.seeLimit($1)," }
        },
        {
            // Discord's server sends your activity back a little later, with a date on it, and Discord then shows you that older copy in
            // place of the live one. The copy can lack a detail or two, so the kind and the name decide. You only listen to one thing at a time
            find: 'displayName="SelfPresenceStore"',
            replacement: { match: /\[\.\.\.(\i),\.\.\.(\i)\.filter\((\i)=>\3\.type!==(\i\.\i)\.CUSTOM_STATUS\)\]/, replace: "[...$1,...$2.filter($3=>$3.type!==$4.CUSTOM_STATUS&&!$1.some(o=>o.type===$3.type&&(o.name===$3.name||o.type===2)))]" }
        },
        {
            find: ".PLAYER_DEVICES",
            replacement: [
                // Discord's own way to talk to Spotify can't press "next". The marker makes it easy to find
                { match: /get:(\i)\.bind\(null,(\i\.\i)\.get\)/, replace: "post:$1.bind(null,$2.post),fatalSpotifyMarker:1,$&" },
                // Spotify says 202 when it skips. Discord takes that for a failure and presses again
                { match: /202===\i\.status/, replace: "false" }
            ]
        },
        {
            find: 'repeat:"off"!==',
            replacement: [
                // Discord only passes on whether something repeats, and nothing about shuffle
                { match: /repeat:"off"!==(\i),/, replace: "fatalShuffle:arguments[2]?.shuffle_state??false,fatalRepeat:$1,$&" },
                // Spotify keeps some playlists to itself. Discord then drops the whole song, and not only the playlist's name
                { match: /(404===\i\.status\)return null;)throw \i/, replace: "$1return null" }
            ]
        }
    ],

    seeLimit,
    flux: { SPOTIFY_PLAYER_STATE: onPlayerState, SPOTIFY_SET_DEVICES: onDevices, CONNECTION_OPEN() { check(); again(); } },
    start() { void wakeUp(); check(); again(); },
    stop() { clearTimeout(timer); tries.forEach(clearTimeout); }
});
