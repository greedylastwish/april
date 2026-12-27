/*
 * Fatal for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, NavigationRouter, SelectedChannelStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    keywords: {
        type: OptionType.STRING,
        description: "Words or phrases to watch for, separated by commas",
        default: ""
    },
    whole: {
        type: OptionType.BOOLEAN,
        description: "Only whole words, so \"art\" doesn't go off for \"start\"",
        default: true
    },
    skipPeople: { type: OptionType.STRING, description: "People to skip, as IDs with commas between them", default: "" },
    skipPlaces: { type: OptionType.STRING, description: "Channels and servers to skip, as IDs with commas between them", default: "" },
    color: { type: OptionType.SELECT, description: "Color of the notification", options: [{ label: "Your theme's", value: "", default: true }, { label: "Red", value: "#e0233f" }, { label: "Orange", value: "#f2762e" }, { label: "Yellow", value: "#e8b423" }, { label: "Green", value: "#3fae5f" }, { label: "Blue", value: "#4d7df2" }, { label: "Purple", value: "#9a5cf0" }, { label: "Pink", value: "#e05aa8" }] },
    stay: { type: OptionType.BOOLEAN, description: "Keep the notification until you close it", default: false },
    ignoreBots: {
        type: OptionType.BOOLEAN,
        description: "Ignore messages from bots",
        default: true
    }
});

/** Letters and numbers of any alphabet count as part of a word */
const has = (text: string, word: string) => !settings.store.whole ? text.includes(word)
    : new RegExp(`(?<![\\p{L}\\p{N}_])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])`, "u").test(text);

export default definePlugin({
    name: "KeywordAlerts",
    description: "Notifies you when a message contains one of your words",
    tags: ["Notifications", "Chat"],
    authors: [{ name: "Fatal", id: 0n }],
    settings,

    flux: {
        MESSAGE_CREATE({ message, optimistic }: any) {
            if (optimistic || !message?.content || !settings.store.keywords) return;

            const { author, content, channel_id, id } = message;
            if (!author || author.id === UserStore.getCurrentUser()?.id || author.bot && settings.store.ignoreBots) return;
            if (document.hasFocus() && SelectedChannelStore.getChannelId() === channel_id) return;

            const place = ChannelStore.getChannel(channel_id), { skipPeople, skipPlaces } = settings.store;
            if (skipPeople.includes(author.id) || skipPlaces && (skipPlaces.includes(channel_id) || place?.guild_id && skipPlaces.includes(place.guild_id))) return;

            const text = content.toLowerCase();
            const word = settings.store.keywords.split(",").map(w => w.trim().toLowerCase()).find(w => w && has(text, w));
            if (!word) return;

            const channel = ChannelStore.getChannel(channel_id);
            const guild = channel?.guild_id ? GuildStore.getGuild(channel.guild_id) : null;

            showNotification({
                title: `${author.global_name ?? author.username} said "${word}"${guild ? ` in ${guild.name}` : ""}`,
                body: content.slice(0, 300),
                color: settings.store.color || undefined,
                permanent: settings.store.stay,
                onClick: () => NavigationRouter.transitionTo(`/channels/${channel?.guild_id ?? "@me"}/${channel_id}/${id}`)
            });
        }
    }
});
