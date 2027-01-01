/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoVoiceInvites",
    description: "Takes out Invite to Voice, the button with suggested people under your voice channel, and the invite tile in calls",
    tags: ["Voice", "Appearance"],
    searchTerms: ["invite to voice", "suggestions", "voice invite", "call", "tile"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,

    patches: [
        {
            // Everything about it asks here first, the room that's kept free for it included
            find: "getShouldShowPopover(",
            replacement: {
                match: /(?<=getShouldShowPopover\(\i\)\{)/,
                replace: "return false;"
            }
        },
        {
            // While you're alone in a call
            find: '"empty-tile"',
            replacement: {
                match: /(?<=&&(?:1===\i|\i===1)&&)(?=\i&&\i\.push\()/,
                replace: "false&&"
            }
        }
    ]
});
