/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import "./styles.css";

import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { classNameFactory } from "@utils/css";
import { useTimer } from "@utils/react";
import { formatDuration } from "@utils/text";
import definePlugin, { OptionType } from "@utils/types";
import type { Channel, User } from "@vencord/discord-types";
import { useStateFromStores, VoiceStateStore } from "@webpack/common";

import alignedChatInputFix from "./alignedChatInputFix.css?managed";

const cl = classNameFactory("vc-callTimer-");

const settings = definePluginSettings({
    format: {
        type: OptionType.SELECT,
        description: "The timer format. This can be any valid moment.js format",
        options: [
            {
                label: "30d 23:00:42",
                value: "stopwatch",
                default: true
            },
            {
                label: "30d 23h 00m 42s",
                value: "human"
            }
        ] as const
    },
    seconds: { type: OptionType.BOOLEAN, description: "Count the seconds too", default: true },
    place: {
        type: OptionType.SELECT,
        description: "Where your own timer goes",
        options: [{ label: "On its own line", value: "below", default: true }, { label: "Beside the channel's name", value: "beside" }]
    },
    look: {
        type: OptionType.SELECT,
        description: "How your own timer looks",
        options: [{ label: "Plain", value: "plain", default: true }, { label: "In a pill", value: "pill" }, { label: "With a dot", value: "dot" }]
    },
    showInHoverCard: {
        type: OptionType.BOOLEAN,
        description: "Show how long a user has been connected when hovering over them in a voice channel",
        default: true,
        restartNeeded: true
    }
});

function useConnectedAt(channelId: string, userId?: string) {
    const connectedAt = useStateFromStores(
        [VoiceStateStore],
        () => VoiceStateStore.getVoiceStateForChannel(channelId, userId)?.connectedAt,
        [channelId, userId]
    );
    return connectedAt ? connectedAt * 1000 : null;
}

function ElapsedTime({ channelId, connectedAt }: { channelId: string; connectedAt: number | null; }) {
    const time = useTimer({ deps: [channelId] });
    const elapsed = connectedAt === null ? time : Math.max(0, Date.now() - connectedAt);
    const { format, seconds } = settings.use(["format", "seconds"]), text = formatDuration(elapsed, format === "human");
    // The seconds are always the last part
    if (seconds || elapsed < 60_000) return text;
    const short = text.replace(format === "human" ? /\s*\d+s$/ : /:\d\d$/, "");
    return /^\d+$/.test(short) ? `${Number(short)} min` : short;
}

export default definePlugin({
    name: "CallTimer",
    description: "Shows how long you've been in a voice call",
    tags: ["Voice", "Utility"],
    authors: [Devs.Ven],
    managedStyle: alignedChatInputFix,
    settings,

    startTime: 0,
    interval: void 0 as NodeJS.Timeout | undefined,

    patches: [
        {
            find: '"RTCConnectionMenu"',
            replacement: {
                match: /("RTCConnectionMenu".{0,300}?lineClamp:1,children:)(\i)(?=,|}\))/,
                replace: "$1[$2,$self.renderTimer({ channelId: this?.props?.channel?.id })]"
            }
        },
        // Show timer in VC member hover card
        {
            find: '"VoiceUserActivities"',
            predicate: () => settings.store.showInHoverCard,
            replacement: [
                {
                    // Show the hover card even when the user has no activities.
                    // if (useEffect(...), !hasHoverActions) return null; return React.createElement(HoverCard)
                    match: /!\i(?=\)return null;.{0,200}?stream:\i,streamActivity:)/,
                    replace: "false"
                },
                // Insert the hover timer into the children array of the hover card.
                {
                    match: /children:\[(?=.{0,50}?{stream:\i,streamActivity:)/,
                    replace: "$&$self.renderHoverTimer(arguments[0]),"
                }
            ]
        }
    ],

    renderHoverTimer: ErrorBoundary.wrap(({ channel, user }: { channel: Channel; user: User; }) => {
        const connectedAt = useConnectedAt(channel.id, user.id);
        if (connectedAt === null) {
            return null;
        }

        return (
            <Paragraph className={cl("timer")}>
                In voice for <ElapsedTime channelId={channel.id} connectedAt={connectedAt} />
            </Paragraph>
        );
    }, { noop: true }),

    renderTimer: ErrorBoundary.wrap(({ channelId }: { channelId: string; }) => {
        const connectedAt = useConnectedAt(channelId), { place, look } = settings.use(["place", "look"]);

        return (
            <Paragraph className={cl("timer")} data-place={place} data-look={look}>
                <ElapsedTime channelId={channelId} connectedAt={connectedAt} />
            </Paragraph>
        );
    }, { noop: true }),
});
