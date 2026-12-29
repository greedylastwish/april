/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { addPanel, removePanel } from "@utils/lunarDock";
import { LunarIcon } from "@components/lunar/icons";
import { bare, finds } from "@utils/lunarSearch";
import definePlugin from "@utils/types";
import { ChannelStore, GuildChannelStore, GuildStore, NavigationRouter, SelectedChannelStore, showToast, useMemo, useReducer, UserStore, useState } from "@webpack/common";

const KEY = "LunarQuickJump";
let spots: (string | null)[] = Array(9).fill(null);

function nameOf(id: string) {
    const channel = ChannelStore.getChannel(id);
    if (!channel) return ["A chat you can't see now", ""];
    const guild = channel.guild_id && GuildStore.getGuild(channel.guild_id);
    if (guild) return [`#${channel.name}`, guild.name];
    const user = channel.recipients?.length === 1 && UserStore.getUser(channel.recipients[0]) as any;
    return [channel.name || (user && (user.globalName ?? user.username)) || "Group chat", "Direct message"];
}

function go(id: string) {
    const channel = ChannelStore.getChannel(id);
    if (!channel) return false;
    NavigationRouter.transitionTo(`/channels/${channel.guild_id ?? "@me"}/${id}`);
    return true;
}
function jump(i: number) {
    const id = spots[i];
    if (!id || !go(id)) showToast({ text: id ? "You can't see that chat anymore" : `Nothing on ${i + 1} yet. Set it from the april logo in your server list`, variant: "critical" });
}

// ---------- The last chats you opened ----------
const LAST = "LunarQuickJumpLast", KEEP = 12;
let last: string[] = [], saving: ReturnType<typeof setTimeout> | undefined;
function visited(id?: string | null) {
    if (!id || last[0] === id) return;
    last = [id, ...last.filter(x => x !== id)].slice(0, KEEP);
    clearTimeout(saving);
    saving = setTimeout(() => DataStore.set(LAST, last), 3000);
}

/** Looks through every chat you can open. Only runs while you type, and keeps nothing */
function search(query: string) {
    const found: [number, string][] = [], q = bare(query);
    const look = (id: string) => {
        const [name, where] = nameOf(id);
        if (finds(name, query)) found.push([bare(name).startsWith(q) ? 0 : 1, id]);
        else if (where !== "Direct message" && finds(`${where} ${name}`, query)) found.push([2, id]);
    };
    for (const c of ChannelStore.getSortedPrivateChannels()) look(c.id);
    for (const guild of Object.keys(GuildStore.getGuilds())) {
        if (found.length > 200) break;
        const { SELECTABLE = [], VOCAL = [] } = GuildChannelStore.getChannels(guild) as any ?? {};
        for (const { channel } of [...SELECTABLE, ...VOCAL]) look(channel.id);
    }
    return found.sort((a, b) => a[0] - b[0]).slice(0, 14).map(f => f[1]);
}
function put(i: number, id: string | null) {
    spots = spots.map((s, k) => k === i ? id : s);
    DataStore.set(KEY, spots);
}

function onKey(e: KeyboardEvent) {
    // The digit row, and not AltGr, which types symbols on some keyboards
    const digit = /^Digit([1-9])$/.exec(e.code)?.[1];
    if (!digit || !e.ctrlKey || !e.altKey || e.shiftKey || e.getModifierState("AltGraph")) return;
    e.preventDefault();
    e.stopPropagation();
    jump(Number(digit) - 1);
}

function Row({ id, refresh }: { id: string; refresh(): void; }) {
    const [name, where] = nameOf(id), at = spots.indexOf(id), free = spots.indexOf(null);
    return (
        <div className="lunar-item">
            <button onClick={() => go(id)}><b>{at >= 0 && <kbd>{at + 1}</kbd>}{name}</b><small>{where}</small></button>
            {at < 0 && free >= 0 && <span><button className="lunar-x" aria-label={`Put ${name} on ${free + 1}`} onClick={() => { put(free, id); refresh(); }}>Put on {free + 1}</button></span>}
        </div>
    );
}

function Panel() {
    const [, refresh] = useReducer((n: number) => n + 1, 0);
    const [query, setQuery] = useState("");
    const here = SelectedChannelStore.getChannelId();
    const found = useMemo(() => query.trim() ? search(query) : undefined, [query]);
    const recent = last.filter(id => id !== here && ChannelStore.getChannel(id)).slice(0, 6);
    return (
        <div className="lunar-stack">
            <input className="lunar-input" type="search" aria-label="Find a chat" placeholder="Find any chat" value={query} onChange={e => setQuery(e.currentTarget.value)} onKeyDown={e => { if (e.key === "Enter" && found?.length) go(found[0]); }} />
            {found ? found.length ? found.map(id => <Row key={id} id={id} refresh={refresh} />) : <p className="lunar-empty">No chat called that.</p> : <>
                {!!recent.length && <><b>Last opened</b>{recent.map(id => <Row key={id} id={id} refresh={refresh} />)}</>}
                <b>Your nine spots</b>
                <small>Press Ctrl+Alt and a number to go there.</small>
                {spots.map((id, i) => {
                    const [name, where] = id ? nameOf(id) : ["Empty", "Go to a chat, then press Set"];
                    return (
                        <div key={i} className="lunar-item">
                            <button disabled={!id} onClick={() => jump(i)}><b><kbd>{i + 1}</kbd>{name}</b><small>{where}</small></button>
                            <span>
                                {here && id !== here && <button className="lunar-x" aria-label={`Put this chat on ${i + 1}`} onClick={() => { put(i, here); refresh(); }}>Set</button>}
                                {id && <button className="lunar-x" aria-label={`Clear ${i + 1}`} onClick={() => { put(i, null); refresh(); }}><LunarIcon name="close" size={14} /></button>}
                            </span>
                        </div>
                    );
                })}
            </>}
        </div>
    );
}

export default definePlugin({
    name: "QuickJump",
    description: "Find any chat, see the last ones you opened, and put nine on Ctrl+Alt+1 to 9",
    tags: ["Shortcuts", "Utility"],
    authors: [{ name: "april", id: 0n }],

    flux: { CHANNEL_SELECT({ channelId }: any) { visited(channelId); } },

    async start() {
        document.addEventListener("keydown", onKey, true);
        addPanel({ id: "quickjump", icon: "compass", name: "Quick jump", Component: Panel });
        const saved = await DataStore.get<(string | null)[]>(KEY);
        if (Array.isArray(saved)) spots = spots.map((_, i) => saved[i] ?? null);
        const before = await DataStore.get<string[]>(LAST);
        if (Array.isArray(before)) last = [...new Set([...last, ...before])].slice(0, KEEP);
    },
    stop() {
        document.removeEventListener("keydown", onKey, true);
        removePanel("quickjump");
    }
});
