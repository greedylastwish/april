/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LunarIcon } from "@components/lunar/icons";
import { addPanel, removePanel } from "@utils/lunarDock";
import definePlugin from "@utils/types";
import { ChannelStore, FluxDispatcher, GuildChannelStore, GuildStore, NavigationRouter, MessageStore, ReadStateStore, useReducer, UserStore, useState } from "@webpack/common";

interface Unread { id: string; guild: string; name: string; where: string; pings: number; last: string; text?: string; }

/** The newest message, if Discord has it already. Nothing is asked for */
function said(id: string) {
    const m = (MessageStore as any)?.getLastMessage?.(id);
    return m && `${m.author?.globalName ?? m.author?.username ?? "Someone"}: ${m.content || "a picture or file"}`.slice(0, 120);
}
/** Looked up only when the panel opens. Watching every channel all the time would slow Discord down */
function find(): Unread[] {
    const out: Unread[] = [];
    const add = (id: string, guild: string, name: string, where: string) => {
        if (ReadStateStore.hasUnread(id)) out.push({ id, guild, name, where, pings: (ReadStateStore as any).getMentionCount?.(id) ?? 0, last: ReadStateStore.lastMessageId(id) ?? "0", text: said(id) });
    };
    for (const channel of ChannelStore.getSortedPrivateChannels() as any[]) {
        const user = channel.recipients?.length === 1 && UserStore.getUser(channel.recipients[0]) as any;
        add(channel.id, "@me", channel.name || user && (user.globalName ?? user.username) || "Group chat", "Direct message");
    }
    for (const guild of Object.values(GuildStore.getGuilds()) as any[])
        for (const { channel } of GuildChannelStore.getChannels(guild.id).SELECTABLE as any[]) add(channel.id, guild.id, `#${channel.name}`, guild.name);
    return out.sort((a, b) => b.pings - a.pings || b.last.length - a.last.length || (a.last < b.last ? 1 : -1));
}

function Panel() {
    const [, refresh] = useReducer((n: number) => n + 1, 0);
    const [only, setOnly] = useState("all"), [by, setBy] = useState("pings");
    const everything = find(), list = everything.filter(u => only === "all" || (only === "pings" ? u.pings : only === "dms" ? u.guild === "@me" : u.guild !== "@me"));
    if (by === "new") list.sort((a, b) => b.last.length - a.last.length || (a.last < b.last ? 1 : -1));
    if (by === "place") list.sort((a, b) => a.where.localeCompare(b.where) || b.pings - a.pings);
    const read = (items: Unread[]) => {
        FluxDispatcher.dispatch({ type: "BULK_ACK", context: "APP", channels: items.map(u => ({ channelId: u.id, messageId: u.last, readStateType: 0 })) });
        setTimeout(refresh, 150);
    };
    if (!everything.length) return <p className="lunar-empty">You're all caught up.</p>;
    const quiet = list.filter(u => !u.pings);
    return (
        <div className="lunar-stack">
            <div className="lunar-chips" style={{ margin: 0 }}>{[["all", `All ${everything.length}`], ["pings", "Pings"], ["dms", "DMs"], ["servers", "Servers"]].map(([v, l]) => <button key={v} className="lunar-chip" aria-pressed={only === v} onClick={() => setOnly(v)}>{l}</button>)}</div>
            <div className="lunar-chips" style={{ margin: 0 }}>{[["pings", "Pings first"], ["new", "Newest first"], ["place", "By server"]].map(([v, l]) => <button key={v} className="lunar-chip" aria-pressed={by === v} onClick={() => setBy(v)}>{l}</button>)}</div>
            {!list.length && <p className="lunar-empty">None of these.</p>}
            {!!quiet.length && <div><button className="lunar-chip" onClick={() => read(quiet)}>Mark {quiet.length} without pings as read</button></div>}
            {list.slice(0, 50).map((u, i) => (<div key={u.id}>
                {by === "place" && u.where !== list[i - 1]?.where && <b className="lunar-label" style={{ display: "block", margin: "6px 0" }}>{u.where}</b>}
                <div key={u.id} className="lunar-item">
                    <button onClick={() => NavigationRouter.transitionTo(`/channels/${u.guild}/${u.id}`)}><b>{!!u.pings && <kbd>{u.pings}</kbd>}{u.name}</b><small>{by === "place" ? u.text ?? "" : `${u.where}${u.text ? ` · ${u.text}` : ""}`}</small></button>
                    <button className="lunar-x" aria-label={`Mark ${u.name} as read`} title="Mark as read" onClick={() => read([u])}><LunarIcon name="check" size={16} /></button>
                </div></div>
            ))}
            {list.length > 50 && <p className="lunar-empty">And {list.length - 50} more.</p>}
        </div>
    );
}

export default definePlugin({
    name: "UnreadList",
    description: "Every unread chat in one list, with pings first. Open one or mark it as read without visiting it",
    tags: ["Utility", "Chat"],
    authors: [{ name: "april", id: 0n }],
    start: () => addPanel({ id: "unread", icon: "inbox", name: "Unread", Component: Panel }),
    stop: () => removePanel("unread")
});
