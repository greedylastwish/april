/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import { LunarIcon } from "@components/lunar/icons";
import { addPanel, removePanel } from "@utils/lunarDock";
import { finds } from "@utils/lunarSearch";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, Menu, NavigationRouter, showToast, useReducer, useEffect, UserStore, useState } from "@webpack/common";

/*
 * Labels you put on single messages and on people, and words that light up. All of it stays on this PC, and nobody else sees it
 */
export interface Label { id: string; name: string; color: string; }
interface Tagged { label: string; text: string; who: string; where: string; link: string; at: number; }
interface Kept { messages: Record<string, Tagged>; people: Record<string, { label: string; name: string; }>; words: { word: string; color: string; }[]; labels: Label[]; }
export const COLORS = ["#e0233f", "#f2762e", "#e8b423", "#3fae5f", "#2fa7b8", "#4d7df2", "#9a5cf0", "#e05aa8", "#9aa0ab"];
const KEY = "FatalLabels", MOST = 1000;
const START: Label[] = [["important", "Important", 0], ["later", "Look at later", 1], ["question", "Question", 5], ["done", "Done", 3], ["funny", "Funny", 7], ["friend", "Friend", 4], ["teammate", "Teammate", 6], ["seller", "Seller", 2]].map(([id, name, c]) => ({ id: id as string, name: name as string, color: COLORS[c as number] }));
let kept: Kept = { messages: {}, people: {}, words: [], labels: START };
let style: HTMLStyleElement | undefined, saving: ReturnType<typeof setTimeout> | undefined;
const watching = new Set<() => void>();
const labelOf = (id?: string) => kept.labels.find(l => l.id === id);
function changed() {
    watching.forEach(f => f());
    draw();
    clearTimeout(saving);
    saving = setTimeout(() => DataStore.set(KEY, kept), 300);
}
const useLabels = () => { const [, again] = useReducer((n: number) => n + 1, 0); useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []); };

const settings = definePluginSettings({
    look: { type: OptionType.SELECT, description: "How a labelled or highlighted message stands out", options: [{ label: "A line at the side", value: "line", default: true }, { label: "Filled with its color", value: "fill" }, { label: "Framed", value: "frame" }, { label: "Only the label", value: "none" }], onChange: () => draw() },
    inChat: { type: OptionType.BOOLEAN, description: "Show people's labels beside their names in chats", default: true },
    inLists: { type: OptionType.BOOLEAN, description: "Show people's labels in member lists and DMs", default: true },
    peopleGlow: { type: OptionType.BOOLEAN, description: "Color the messages of people with a label", default: false, onChange: () => draw() },
    whole: { type: OptionType.BOOLEAN, description: "Only light up whole words", default: true }
});

/** Each color is one rule, whatever it's for. The marks themselves are empty and hidden */
function draw() {
    if (!style) return;
    const { look } = settings.store, people = settings.store.peopleGlow ? Object.values(kept.people) : [], used = new Set([...Object.values(kept.messages), ...people].map(x => x.label));
    // Only the colors that are in use. Each one has the browser look inside every message again when anything in it changes
    const all = new Set([...kept.labels.filter(l => used.has(l.id)).map(l => l.color), ...kept.words.map(w => w.color)]);
    style.textContent = look === "none" ? "" : [...all].filter(c => /^#[\da-f]{6}$/i.test(c)).map(c => `li[id^="chat-messages-"]:has(.fatal-mark-${c.slice(1)}) > [class*="message_"] { ${look === "line" ? `box-shadow: inset 4px 0 0 ${c}; background: linear-gradient(90deg, ${c}26, transparent 60%)` : look === "fill" ? `background: ${c}38` : `box-shadow: inset 0 0 0 1.5px ${c}; border-radius: 8px`} !important; }`).join("\n");
}

const escaped = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let finder: { from: any; whole: boolean; list: [RegExp, string][]; } | undefined;
function wordColor(text?: string) {
    if (!text || !kept.words.length) return;
    // The words are only prepared again after one changes
    if (finder?.from !== kept.words || finder.whole !== settings.store.whole) finder = { from: kept.words, whole: settings.store.whole, list: kept.words.filter(w => w.word.trim()).map(w => [new RegExp(settings.store.whole ? `(?<![\\p{L}\\p{N}_])${escaped(w.word.trim())}(?![\\p{L}\\p{N}_])` : escaped(w.word.trim()), "iu"), w.color]) };
    return finder.list.find(([r]) => r.test(text))?.[1];
}
const Chip = ({ label, message }: { label: Label; message?: boolean; }) => <span className={`fatal-label${message ? " fatal-label-message" : ""}`} style={{ "--c": label.color } as any}>{label.name}</span>;

function put(message: any, id?: string) {
    const { [message.id]: _, ...rest } = kept.messages;
    if (id) {
        const channel = ChannelStore.getChannel(message.channel_id) as any, guild = channel?.guild_id && GuildStore.getGuild(channel.guild_id);
        rest[message.id] = {
            label: id, at: Date.now(), text: (message.content || "A picture or file").slice(0, 200), who: message.author?.globalName ?? message.author?.username ?? "Someone",
            where: guild ? `#${channel.name} in ${guild.name}` : channel?.name || "Direct message", link: `/channels/${channel?.guild_id ?? "@me"}/${message.channel_id}/${message.id}`
        };
        const ids = Object.keys(rest);
        if (ids.length > MOST) delete rest[ids.sort((a, b) => rest[a].at - rest[b].at)[0]];
    }
    kept = { ...kept, messages: rest };
    changed();
}
function putPerson(user: any, id?: string) {
    const { [user.id]: _, ...rest } = kept.people;
    if (id) rest[user.id] = { label: id, name: user.globalName ?? user.username };
    kept = { ...kept, people: rest };
    changed();
}
const menu = (key: string, now: string | undefined, set: (id?: string) => void) => (
    <Menu.MenuItem id={key} key={key} label="Label">
        {kept.labels.map(l => <Menu.MenuRadioItem key={l.id} group={key} id={`${key}-${l.id}`} label={l.name} checked={now === l.id} action={() => set(now === l.id ? undefined : l.id)} />)}
        {now && <Menu.MenuItem id={`${key}-off`} label="Take it off" action={() => set()} />}
    </Menu.MenuItem>
);
const messageMenu: NavContextMenuPatchCallback = (children, { message }) => { if (message) children.push(menu("fatal-label-message", kept.messages[message.id]?.label, id => put(message, id))); };
const userMenu: NavContextMenuPatchCallback = (children, { user }) => { if (user && user.id !== UserStore.getCurrentUser()?.id) children.push(menu("fatal-label-user", kept.people[user.id]?.label, id => putPerson(user, id))); };

const Swatches = ({ value, set, label }: { value: string; set(c: string): void; label: string; }) => <div className="fatal-swatches" role="group" aria-label={label}>{COLORS.map(c => <button key={c} aria-label={c} aria-pressed={c === value} style={{ background: c, color: c }} onClick={() => set(c)} />)}</div>;
function Panel() {
    useLabels();
    const [page, setPage] = useState("Messages"), [query, setQuery] = useState(""), [only, setOnly] = useState(""), [word, setWord] = useState(""), [name, setName] = useState("");
    const messages = Object.entries(kept.messages).filter(([, m]) => (!only || m.label === only) && (!query.trim() || finds(`${m.text} ${m.who} ${m.where}`, query))).sort((a, b) => b[1].at - a[1].at);
    const people = Object.entries(kept.people).filter(([, p]) => !only || p.label === only), used = new Set((page === "Messages" ? Object.values(kept.messages) : Object.values(kept.people)).map(x => x.label));
    const setLabels = (labels: Label[]) => { kept = { ...kept, labels }; changed(); };
    const setWords = (words: Kept["words"]) => { kept = { ...kept, words }; changed(); };
    return (
        <div className="lunar-stack">
            <div className="lunar-tabs" role="tablist">{["Messages", "People", "Words", "My labels"].map(t => <button key={t} role="tab" aria-selected={t === page} onClick={() => { setPage(t); setOnly(""); }}>{t}</button>)}</div>
            {(page === "Messages" || page === "People") && used.size > 1 && <div className="lunar-chips" style={{ margin: 0 }}>{["", ...used].map(id => <button key={id} className="lunar-chip" aria-pressed={only === id} onClick={() => setOnly(id)}>{id ? labelOf(id)?.name ?? "Deleted label" : "All"}</button>)}</div>}
            {page === "Messages" && <>
                {Object.keys(kept.messages).length > 5 && <input className="lunar-input" type="search" aria-label="Search labelled messages" placeholder="Search" value={query} onChange={e => setQuery(e.currentTarget.value)} />}
                {!messages.length && <p className="lunar-empty">{Object.keys(kept.messages).length ? "Nothing matches." : "Right-click a message and choose Label."}</p>}
                {messages.slice(0, 60).map(([id, m]) => { const l = labelOf(m.label); return <div key={id} className="lunar-item"><button title={m.text} onClick={() => NavigationRouter.transitionTo(m.link)}><b>{m.text}</b><small>{l && <Chip label={l} />} {m.who} · {m.where}</small></button><button className="lunar-x" aria-label="Take the label off" title="Take the label off" onClick={() => { const { [id]: _, ...rest } = kept.messages; kept = { ...kept, messages: rest }; changed(); }}><LunarIcon name="close" size={16} /></button></div>; })}
            </>}
            {page === "People" && <>
                {!people.length && <p className="lunar-empty">Right-click a person and choose Label. Only you see it.</p>}
                {people.map(([id, p]) => { const l = labelOf(p.label); return <div key={id} className="lunar-line"><div>{p.name} {l && <Chip label={l} />}</div><button className="lunar-chip" onClick={() => putPerson({ id })}>Take off</button></div>; })}
            </>}
            {page === "Words" && <>
                <div className="lunar-wall-link"><input className="lunar-input" aria-label="A word to light up" placeholder="A word or a few" maxLength={60} value={word} onChange={e => setWord(e.currentTarget.value)} /><button className="lunar-button lunar-button-main" disabled={!word.trim() || kept.words.length >= 30} onClick={() => { setWords([...kept.words, { word: word.trim(), color: COLORS[kept.words.length % COLORS.length] }]); setWord(""); }}>Add</button></div>
                {!kept.words.length && <p className="lunar-empty">Messages with these words get their color, whoever writes them.</p>}
                {kept.words.map((w, i) => <div key={i} className="lunar-line"><div>{w.word}</div><Swatches label={`Color of ${w.word}`} value={w.color} set={color => setWords(kept.words.map((x, k) => k === i ? { ...x, color } : x))} /><button className="lunar-x" aria-label={`Remove ${w.word}`} onClick={() => setWords(kept.words.filter((_, k) => k !== i))}><LunarIcon name="close" size={16} /></button></div>)}
            </>}
            {page === "My labels" && <>
                <div className="lunar-wall-link"><input className="lunar-input" aria-label="Name of a new label" placeholder="New label" maxLength={24} value={name} onChange={e => setName(e.currentTarget.value)} /><button className="lunar-button lunar-button-main" disabled={!name.trim() || kept.labels.length >= 20} onClick={() => { setLabels([...kept.labels, { id: `l${Date.now().toString(36)}`, name: name.trim(), color: COLORS[kept.labels.length % COLORS.length] }]); setName(""); }}>Add</button></div>
                {kept.labels.map((l, i) => <div key={l.id} className="lunar-line"><input className="lunar-input" aria-label="Label name" defaultValue={l.name} maxLength={24} onBlur={e => { const v = e.currentTarget.value.trim(); if (v && v !== l.name) setLabels(kept.labels.map((x, k) => k === i ? { ...x, name: v } : x)); }} /><Swatches label={`Color of ${l.name}`} value={l.color} set={color => setLabels(kept.labels.map((x, k) => k === i ? { ...x, color } : x))} /><button className="lunar-x" aria-label={`Delete ${l.name}`} onClick={() => { const before = kept; kept = { ...kept, labels: kept.labels.filter(x => x.id !== l.id), messages: Object.fromEntries(Object.entries(kept.messages).filter(([, m]) => m.label !== l.id)), people: Object.fromEntries(Object.entries(kept.people).filter(([, p]) => p.label !== l.id)) }; changed(); showToast({ text: `Deleted ${l.name}${Object.keys(before.messages).length !== Object.keys(kept.messages).length ? " and took it off your messages" : ""}`, variant: "success" }); }}><LunarIcon name="trash" size={16} /></button></div>)}
            </>}
        </div>
    );
}

export default definePlugin({
    name: "Labels",
    description: "Your own labels for messages and people, and words that light up in chats. Only you see them",
    tags: ["Chat", "Utility"],
    authors: [{ name: "april", id: 0n }],
    settings,
    contextMenus: { message: messageMenu, "user-context": userMenu },

    renderMessageAccessory({ message }) {
        useLabels();
        const own = labelOf(kept.messages[message?.id]?.label), person = settings.store.peopleGlow ? labelOf(kept.people[message?.author?.id]?.label) : undefined, color = own?.color ?? wordColor(message?.content) ?? person?.color;
        if (!color) return null;
        return <><i className={`fatal-mark fatal-mark-${color.slice(1)}`} />{own && <Chip label={own} message />}</>;
    },
    renderMessageDecoration({ message }) {
        useLabels();
        const l = settings.store.inChat && labelOf(kept.people[message?.author?.id]?.label);
        return l ? <Chip label={l} /> : null;
    },
    renderMemberListDecorator({ user }) {
        useLabels();
        const l = settings.store.inLists && labelOf(kept.people[user?.id]?.label);
        return l ? <Chip label={l} /> : null;
    },

    async start() {
        managedStyleRootNode.append(style = document.createElement("style"));
        addPanel({ id: "labels", icon: "ticket", name: "Labels", Component: Panel });
        const had = await DataStore.get<Kept>(KEY).catch(() => undefined);
        if (had?.labels) kept = { ...kept, ...had };
        changed();
    },
    stop() {
        style?.remove();
        style = undefined;
        removePanel("labels");
    }
});
