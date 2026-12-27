/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import * as DataStore from "@api/DataStore";
import { addPanel, removePanel } from "@utils/lunarDock";
import definePlugin from "@utils/types";
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { openFatal } from "@components/lunar/window";
import { finds } from "@utils/lunarSearch";
import { ChannelStore, GuildStore, Menu, SelectedChannelStore, showToast, useEffect, UserStore, useState } from "@webpack/common";

const KEY = "LunarQuickNotes";
type Notes = Record<string, string>;

function Note({ id, title, notes }: { id: string; title: string; notes: Notes; }) {
    const [text, setText] = useState(notes[id] ?? "");
    return (
        <label className="lunar-note">
            <strong>{title}</strong>
            <textarea
                className="lunar-input"
                rows={5}
                value={text}
                placeholder="Write anything. It saves by itself"
                onChange={e => {
                    const value = e.currentTarget.value;
                    setText(value);
                    if (value.trim()) notes[id] = value;
                    else delete notes[id];
                    DataStore.set(KEY, notes);
                }}
            />
        </label>
    );
}

/** What a note belongs to, from how it was saved */
function titleOf(id: string) {
    if (id === "everywhere") return "Everywhere";
    if (id.startsWith("g")) return GuildStore.getGuild(id.slice(1))?.name ?? "A server you left";
    if (id.startsWith("u")) { const u = UserStore.getUser(id.slice(1)) as any; return u ? u.globalName ?? u.username : "Someone"; }
    const c = ChannelStore.getChannel(id) as any, u = c?.recipients?.length === 1 && UserStore.getUser(c.recipients[0]) as any;
    return c ? c.guild_id ? `#${c.name} in ${GuildStore.getGuild(c.guild_id)?.name ?? "a server"}` : c.name || u && (u.globalName ?? u.username) || "A chat" : "A chat you can't see now";
}
const KIND = (id: string) => id === "everywhere" ? "Everything else" : id.startsWith("g") ? "Server" : id.startsWith("u") ? "Person" : "Chat";
let showing: string | undefined;
async function addTo(id: string, text: string) {
    const notes = await DataStore.get<Notes>(KEY) ?? {};
    notes[id] = [notes[id]?.trimEnd(), text].filter(Boolean).join("\n");
    await DataStore.set(KEY, notes);
    showToast({ text: `Added to your note for ${titleOf(id)}`, variant: "success" });
}
const messageMenu: NavContextMenuPatchCallback = (children, { message }) => {
    if (message?.content) children.push(<Menu.MenuItem id="fatal-note-message" key="fatal-note-message" label="Add to my notes" action={() => addTo(message.channel_id, `${message.author?.globalName ?? message.author?.username ?? "Someone"}: ${message.content}`)} />);
};
const opener = (id: string, label: string) => <Menu.MenuItem id="fatal-note-open" key="fatal-note-open" label={label} action={() => { showing = id; openFatal("tool:notes"); }} />;
const userMenu: NavContextMenuPatchCallback = (children, { user }) => { if (user) children.push(opener(`u${user.id}`, "My note about them")); };
const guildMenu: NavContextMenuPatchCallback = (children, { guild }) => { if (guild) children.push(opener(`g${guild.id}`, "My note for this server")); };

function NotesPanel() {
    const [notes, setNotes] = useState<Notes>(), [query, setQuery] = useState(""), [one, setOne] = useState(showing);
    useEffect(() => { showing = undefined; }, []);
    useEffect(() => { DataStore.get<Notes>(KEY).then(n => setNotes(n ?? {})); }, []);
    if (!notes) return null;

    const channel = ChannelStore.getChannel(SelectedChannelStore.getChannelId() as string);
    if (one) return <div className="lunar-stack"><div><button className="lunar-chip" onClick={() => setOne(undefined)}>All notes</button></div><Note key={one} id={one} title={titleOf(one)} notes={notes} /></div>;
    const q = query.trim(), rest = Object.keys(notes).filter(id => id !== "everywhere" && id !== channel?.id && (!q || finds(`${titleOf(id)} ${notes[id]}`, q)));
    return (
        <div className="lunar-stack">
            {channel && <Note key={channel.id} id={channel.id} title={channel.name ? `For #${channel.name}` : "For this chat"} notes={notes} />}
            <Note id="everywhere" title="For everywhere" notes={notes} />
            {Object.keys(notes).length > 3 && <input className="lunar-input" type="search" aria-label="Search your notes" placeholder="Search your notes" value={query} onChange={e => setQuery(e.currentTarget.value)} />}
            {rest.slice(0, 40).map(id => <div key={id} className="lunar-item"><button onClick={() => setOne(id)}><b>{titleOf(id)}</b><small>{KIND(id)} · {notes[id].slice(0, 90)}</small></button></div>)}
            <p className="lunar-quiet">Right-click a server or a person for a note of their own, or a message to add it to this chat's note.</p>
        </div>
    );
}

export default definePlugin({
    name: "QuickNotes",
    description: "Private notes for each chat, plus one for everything else. Kept on your PC",
    tags: ["Utility"],
    authors: [{ name: "Fatal", id: 0n }],
    enabledByDefault: true,
    contextMenus: { message: messageMenu, "user-context": userMenu, "guild-context": guildMenu },

    start() {
        addPanel({ id: "notes", icon: "note", name: "Notes", Component: NotesPanel });
    },

    stop() {
        removePanel("notes");
    }
});
