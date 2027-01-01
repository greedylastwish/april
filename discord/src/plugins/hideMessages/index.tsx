/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { get, set } from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { LunarIcon } from "@components/lunar/icons";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { Menu, useEffect, useLayoutEffect, useReducer, useRef } from "@webpack/common";

// Only which messages, on this computer. Nothing of what's in them, and nobody else can tell
const KEY = "AprilHiddenMessages", MOST = 5000;
let hidden = new Set<string>();
/** The messages on screen, so one can change without drawing the chat again */
const shown = new Map<string, Set<() => void>>();
const everyone = new Set<() => void>();

function toggle(id: string, hide: boolean) {
    hidden.delete(id);
    if (hide) hidden.add(id);
    // The oldest ones go first, if there are ever that many
    while (hidden.size > MOST) hidden.delete(hidden.values().next().value!);
    void set(KEY, hidden);
    shown.get(id)?.forEach(f => f());
    everyone.forEach(f => f());
}
function showAll() {
    const ids = [...hidden];
    hidden.clear();
    void set(KEY, hidden);
    for (const id of ids) shown.get(id)?.forEach(f => f());
    everyone.forEach(f => f());
}

function Line({ message }: { message: Message; }) {
    const box = useRef<HTMLDivElement>(null), [, again] = useReducer((n: number) => n + 1, 0), { id } = message, on = hidden.has(id);
    useEffect(() => {
        const all = shown.get(id) ?? new Set();
        shown.set(id, all.add(again));
        return () => { all.delete(again); if (!all.size) shown.delete(id); };
    }, [id]);
    // Before it's drawn, so a hidden one never shows for a moment
    useLayoutEffect(() => {
        const whole = on && box.current?.closest('[id^="message-accessories-"]')?.parentElement;
        if (!whole) return;
        whole.setAttribute("data-april-hidden", "");
        return () => whole.removeAttribute("data-april-hidden");
    }, [on, id]);
    if (!on) return null;
    const author = message.author as any;
    return (
        <div className="lunar-hidden-line" ref={box}>
            <LunarIcon name="hidden" />
            <span>Hidden message{author ? ` from ${author.globalName ?? author.username}` : ""}</span>
            <button onClick={() => toggle(id, false)}>Show</button>
        </div>
    );
}

function All() {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { everyone.add(again); return () => void everyone.delete(again); }, []);
    return <Button size="small" variant="secondary" disabled={!hidden.size} onClick={showAll}>{hidden.size ? `Show all ${hidden.size} again` : "Nothing is hidden"}</Button>;
}
const settings = definePluginSettings({
    all: { type: OptionType.COMPONENT, description: "Hidden messages", component: All }
});

const Eye = () => <LunarIcon name="eye" size={18} />, Closed = () => <LunarIcon name="hidden" size={18} />;
const menu: NavContextMenuPatchCallback = (children, { message }: { message?: Message; }) => {
    if (!message?.id) return;
    const on = hidden.has(message.id), item = (
        <Menu.MenuItem
            id="april-hide-message"
            key="april-hide-message"
            label={on ? "Show message" : "Hide message"}
            icon={on ? Eye : Closed}
            action={() => toggle(message.id, !on)}
        />
    );
    const group = findGroupChildrenByChildId("copy-text", children) ?? findGroupChildrenByChildId("mark-unread", children);
    if (group) group.push(item);
    else children.push(<Menu.MenuGroup>{item}</Menu.MenuGroup>);
};

export default definePlugin({
    name: "HideMessages",
    description: "Right-click a message to hide it, just for you. A small line stays in its place to bring it back",
    tags: ["Chat", "Privacy"],
    searchTerms: ["hide message", "unhide", "collapse"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    settings,
    contextMenus: { message: menu },
    renderMessageAccessory: ({ message }: { message?: Message; }) => message ? <Line message={message} /> : null,

    async start() {
        try {
            const saved = await get(KEY);
            // Ones hidden while this was loading stay that way
            if (saved instanceof Set) hidden = new Set([...saved, ...hidden]);
            for (const id of hidden) shown.get(id)?.forEach(f => f());
        } catch (e) { new Logger("HideMessages").error("Could not load what's hidden", e); }
    },
    stop() {
        const ids = [...hidden];
        hidden = new Set();
        for (const id of ids) shown.get(id)?.forEach(f => f());
    }
});
