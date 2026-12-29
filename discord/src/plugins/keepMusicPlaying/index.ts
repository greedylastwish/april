/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

export default definePlugin({
    name: "KeepMusicPlaying",
    description: "Stops Discord from pausing your Spotify while you talk or share your screen in a call",
    tags: ["Voice", "Utility"],
    searchTerms: ["spotify", "music", "pause", "auto pause", "screenshare", "stream"],
    authors: [{ name: "april", id: 0n }],

    patches: [
        {
            find: "}getPlayableComputerDevices(){",
            replacement: {
                // The function that pauses it and then shows the "Spotify playback paused" bar. It now stops right at its start
                match: /(?<=function \i\(\i?\)\{)(?=(?:(?!function[ (]).){0,400}\.SPOTIFY_AUTO_PAUSED\))/,
                replace: "return;"
            }
        }
    ]
});
