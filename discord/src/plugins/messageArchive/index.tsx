/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import { LogIcon } from "@components/Icons";
import SettingsPlugin from "@plugins/_core/settings";
import MessageLogger from "@plugins/messageLogger";
import { Logger } from "@utils/Logger";
import { addPanel, removePanel } from "@utils/lunarDock";
import { removeFromArray } from "@utils/misc";
import { openFatal } from "@components/lunar/window";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { ChannelStore, FluxDispatcher, GuildStore, MessageStore, SelectedChannelStore, UserStore } from "@webpack/common";

import ArchiveTab from "./ArchiveTab";
import * as kept from "./kept";
import type { Saved } from "./kept";
import type { ArchiveEntry } from "./native";

const Native = VencordNative.pluginHelpers.MessageArchive as PluginNative<typeof import("./native")>;
const logger = new Logger("MessageArchive", "#818cf8");

const settings = definePluginSettings({
    saveImages: {
        type: OptionType.SELECT,
        description: "When to save images. Discord removes them after a delete, so saving early catches more",
        options: [
            { label: "DMs as they arrive, everything else when deleted", value: "dms", default: true },
            { label: "Everything as it arrives (uses more data)", value: "all" },
            { label: "Only when deleted", value: "deleted" },
            { label: "Never", value: "off" }
        ]
    },
    maxImageMb: {
        type: OptionType.NUMBER,
        description: "Largest image to save, in MB",
        default: 8
    },
    totalImageMb: {
        type: OptionType.NUMBER,
        description: "Most space for images saved early that nobody deleted, in MB. Images from deleted messages are always kept",
        default: 500
    },
    inChat: {
        type: OptionType.BOOLEAN,
        description: "Show deleted messages in their chat again, even after a restart",
        default: true
    }
});

/** A slim copy of recent messages. Discord itself doesn't keep messages for channels you haven't opened */
interface Recent {
    channelId: string;
    guildId?: string;
    author: any;
    text: string;
    attachments: { url: string; name: string; }[];
    raw: Record<string, any>;
}

const RECENT_MAX = 3000;
const recent = new Map<string, Recent>();
let pruneTimer: ReturnType<typeof setInterval> | undefined;

/** Only plain data. Messages from Discord's memory hold dates and helpers that can't be saved */
function slim(m: any) {
    try {
        return JSON.parse(JSON.stringify({
            type: m.type,
            attachments: m.attachments?.length ? m.attachments : undefined,
            // Embeds from memory have a different shape, so only ones straight from Discord are kept
            embeds: typeof m.timestamp === "string" && m.embeds?.length ? m.embeds : undefined,
            message_reference: m.message_reference ?? m.messageReference ?? undefined,
            sticker_items: m.sticker_items ?? m.stickerItems ?? undefined,
            username: m.author.username
        }));
    } catch {
        return {};
    }
}

function remember(m: any) {
    if (!m?.author || (m.flags & 64) === 64) return;

    recent.set(m.id, {
        channelId: m.channel_id,
        guildId: m.guild_id ?? ChannelStore.getChannel(m.channel_id)?.guild_id ?? undefined,
        author: { id: m.author.id, bot: m.author.bot, avatar: m.author.avatar ?? undefined, name: m.author.global_name ?? m.author.globalName ?? m.author.username },
        text: m.content ?? "",
        attachments: (m.attachments ?? []).map((a: any) => ({ url: a.url, name: a.filename })),
        raw: slim(m)
    });
    if (recent.size > RECENT_MAX) recent.delete(recent.keys().next().value!);
}

function lookUp(channelId: string, id: string): Recent | undefined {
    if (!recent.has(id)) remember(MessageStore.getMessage(channelId, id));
    return recent.get(id);
}

function ignored(m: Recent, isEdit: boolean) {
    return MessageLogger.shouldIgnore({ author: m.author, channel_id: m.channelId }, isEdit);
}

function where({ channelId, guildId }: Recent) {
    const channel = ChannelStore.getChannel(channelId);
    if (guildId) return `${GuildStore.getGuild(guildId)?.name ?? "Server"} / #${channel?.name ?? "unknown"}`;
    const names = channel?.recipients?.map((r: string) => UserStore.getUser(r)).filter(Boolean).map((u: any) => u.globalName ?? u.username);
    return `DM: ${channel?.name || names?.join(", ") || "unknown"}`;
}

function save(id: string, kind: ArchiveEntry["kind"], m: Recent, extra: Partial<ArchiveEntry> = {}) {
    const entry: ArchiveEntry = {
        id, kind,
        time: Date.now(),
        channelId: m.channelId,
        guildId: m.guildId,
        where: where(m),
        author: m.author.name,
        authorId: m.author.id,
        avatar: m.author.avatar,
        text: m.text,
        ...extra
    };
    if (kind === "deleted") kept.index({ ...entry, images: [] });
    Native.add(entry).then(() => { kept.health.trouble = ""; }, e => { kept.health.trouble = String(e?.message ?? e); logger.error("Could not save a message", e); });
}

function saveImages(id: string, m: Recent) {
    m.attachments.forEach((a, i) =>
        Native.saveImage(a.url, id, i, settings.store.maxImageMb).then(name => {
            const saved = name && kept.chats.get(m.channelId)?.get(id);
            if (saved && !saved.images.includes(name)) saved.images.push(name);
        }).catch(e => logger.warn("Could not save an image", e))
    );
}

function onDelete(channelId: string, id: string) {
    const m = lookUp(channelId, id);
    if (!m || ignored(m, false)) return;

    recent.delete(id);
    save(id, "deleted", m, { files: m.attachments.map(a => a.name), raw: m.raw });
    if (settings.store.saveImages !== "off") saveImages(id, m);
}

// ---------- Deleted messages, back where they were ----------
/** The message as Discord would have sent it, using the saved copies of its pictures */
function rebuild({ id, channelId, author, authorId, avatar, text, raw, images }: Saved) {
    const local = (i: number) => images.find(f => f.startsWith(`${id}-${i}.`));
    const attachments = (raw?.attachments ?? images.map((_, i) => ({ id: `${BigInt(id) + BigInt(i + 1)}`, filename: `image-${i}.png`, size: 0, content_type: "image/png", width: 480, height: 360 }))).map((a: any, i: number) => {
        const file = local(i);
        return { ...a, deleted: true, ...file && { url: `vencord:///archive/${file}`, proxy_url: `vencord:///archive/${file}` } };
    });
    return {
        ...raw, id, attachments,
        type: raw?.type ?? 0,
        channel_id: channelId,
        content: text,
        author: { id: authorId, username: raw?.username ?? author, global_name: author, avatar: avatar ?? null, discriminator: "0", public_flags: 0 },
        timestamp: new Date(Number((BigInt(id) >> 22n) + 1420070400000n)).toISOString(),
        edited_timestamp: null,
        embeds: raw?.embeds ?? [], mentions: [], mention_roles: [], mention_everyone: false, pinned: false, tts: false, flags: 0, components: [],
        deleted: true
    };
}

/** Runs before Discord sees what happens. Deleted messages are read while they're still there, and put back into the pages they belong on */
function putBack(action: any) {
    if (active && (action.type === "MESSAGE_DELETE" || action.type === "MESSAGE_DELETE_BULK") && !action.mlDeleted)
        try { for (const id of action.ids ?? [action.id]) lookUp(action.channelId, id); } catch (e) { logger.error("Could not read a message before it went", e); }
    if (action.type !== "LOAD_MESSAGES_SUCCESS" || !active || !settings.store.inChat || !isPluginEnabled("MessageLogger")) return false;
    // Its messages are still being read, which takes a moment the first time a chat is opened. This page comes back right after
    if (!kept.isReady(action.channelId) && !waited.has(action)) {
        waited.add(action);
        const again = () => { FluxDispatcher.dispatch(action); }, page = [...action.messages ?? []];
        let late = false;
        const wait = setTimeout(() => { late = true; again(); }, 60);
        kept.ready(action.channelId).then(() => {
            if (!late) { clearTimeout(wait); return again(); }
            // Discord didn't have to wait for it. The page goes in once more with the deleted ones, if you're still there and there are any
            if (SelectedChannelStore.getChannelId() === action.channelId && kept.chats.get(action.channelId)?.size) FluxDispatcher.dispatch({ ...action, messages: page });
        }, () => { if (!late) { clearTimeout(wait); again(); } });
        return true;
    }
    const saved = kept.chats.get(action.channelId);
    if (!saved?.size || !Array.isArray(action.messages)) return false;
    try {
        const { messages, hasMoreBefore, hasMoreAfter, isBefore, isAfter, before, after } = action;
        const have = new Set(messages.map((m: any) => m.id));
        const ids = messages.map((m: any) => BigInt(m.id));
        const least = (list: bigint[]) => list.reduce((a, b) => a < b ? a : b), most = (list: bigint[]) => list.reduce((a, b) => a > b ? a : b);
        // From the oldest message on this page to the newest, or open at an end with nothing more to load
        const from = !hasMoreBefore && !isAfter || !ids.length ? 0n : isAfter && after ? BigInt(after) : least(ids);
        const to = isBefore && before ? BigInt(before) : hasMoreAfter && ids.length ? most(ids) : 1n << 63n;
        const extra = [...saved.values()].filter(e => {
            const id = BigInt(e.id);
            return id > from && id < to && !have.has(e.id);
        }).map(rebuild);
        if (extra.length) action.messages = [...messages, ...extra].sort((a, b) => BigInt(a.id) < BigInt(b.id) ? 1 : -1);
    } catch (e) {
        logger.error("Could not put deleted messages back", e);
    }
    return false;
}
const waited = new WeakSet<object>();
let active = false, listening = false;

const entry = {
    key: "lunar_archive",
    title: "Message History",
    Component: ArchiveTab,
    Icon: LogIcon
};

export default definePlugin({
    name: "MessageArchive",
    description: "Keeps deleted and edited messages for good, with images. They stay in the chat after a restart, and you can search them",
    searchTerms: ["Message History", "Archive", "deleted messages", "edited messages", "save messages"],
    tags: ["Chat", "Utility"],
    authors: [{ name: "april", id: 0n }],
    settings,

    flux: {
        MESSAGE_CREATE({ message, optimistic }: any) {
            if (optimistic || !message) return;
            remember(message);

            const m = recent.get(message.id);
            const { saveImages: mode } = settings.store;
            if (m?.attachments.length && !ignored(m, false) && (mode === "all" || mode === "dms" && !m.guildId))
                saveImages(message.id, m);
        },
        MESSAGE_UPDATE({ message }: any) {
            if (typeof message?.content !== "string" || !message.edited_timestamp) return;

            const known = recent.get(message.id);
            const current = MessageStore.getMessage(message.channel_id, message.id) as any;
            const before: string | undefined = known?.text ?? current?.editHistory?.at(-1)?.content;
            const m = known ?? lookUp(message.channel_id, message.id);
            if (!m) return;

            m.text = message.content;
            if (before && before !== message.content && !ignored(m, true))
                save(message.id, "edited", m, { before });
        },
        MESSAGE_DELETE({ channelId, id, mlDeleted }: any) {
            if (!mlDeleted) return onDelete(channelId, id);
            // You cleared it yourself, so it stays out of the chat
            kept.chats.get(channelId)?.delete(id);
            if (kept.has(channelId)) Native.hide(id).catch(e => logger.error("Could not hide a message", e));
        },
        // Reads what belongs in a chat while Discord is still asking for its messages
        LOAD_MESSAGES({ channelId }: any) {
            if (channelId && settings.store.inChat) kept.ready(channelId).catch(e => logger.error("Could not read the archive", e));
        },
        CHANNEL_SELECT({ channelId }: any) {
            if (channelId && settings.store.inChat) kept.ready(channelId).catch(e => logger.error("Could not read the archive", e));
        },
        MESSAGE_DELETE_BULK({ channelId, ids }: any) {
            ids?.forEach((id: string) => onDelete(channelId, id));
        }
    },

    start() {
        active = true;
        if (!listening) {
            listening = true;
            FluxDispatcher.addInterceptor(putBack);
        }
        kept.health.since = Date.now();
        kept.health.trouble = "";
        kept.start().catch(e => { kept.health.trouble = String(e?.message ?? e); logger.error("Could not read the archive", e); });
        SettingsPlugin.customEntries.push(entry);
        addPanel({ id: "archive", icon: "archive", name: "Archive", open: () => openFatal("lunar_archive") });
        const prune = () => Native.prune(settings.store.totalImageMb).catch(e => logger.warn("Could not tidy images", e));
        setTimeout(prune, 30_000);
        pruneTimer = setInterval(prune, 15 * 60_000);
    },

    stop() {
        active = false;
        kept.stop();
        removePanel("archive");
        removeFromArray(SettingsPlugin.customEntries, e => e.key === entry.key);
        clearInterval(pruneTimer);
        recent.clear();
    }
});
