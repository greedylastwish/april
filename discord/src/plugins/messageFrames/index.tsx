/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import definePlugin, { OptionType } from "@utils/types";
import { Menu, useEffect, useReducer, UserStore } from "@webpack/common";

const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)}")`;
const A = "var(--lunar-a, #ff9fdc)", B = "var(--lunar-b, #8d8d96)";
/** A mark in all four corners, from one drawing for the top left. The color comes from behind it */
const corners = (size: number, body: string, two = false) => { const at = ([[0, "0 0"], [90, "100% 0"], [180, "100% 100%"], [270, "0 100%"]] as const).filter((_, i) => !two || i % 2 === 0).map(([r, p]) => `${svg(size, size, `<g transform="rotate(${r} ${size / 2} ${size / 2})">${body}</g>`)} ${p} / ${size}px ${size}px no-repeat`).join(", "); return `background: linear-gradient(120deg, ${A}, ${B}); -webkit-mask: ${at};`; };
/** What the message gets, and what is drawn over it. Nothing here moves */
export const FRAMES: Record<string, [name: string, box: string, over: string]> = {
    line: ["Fine line", `box-shadow: inset 0 0 0 1.5px ${A}; border-radius: 10px;`, ""],
    double: ["Double line", `box-shadow: inset 0 0 0 1.5px ${A}; outline: 1px solid color-mix(in srgb, ${A} 60%, transparent); outline-offset: -5px; border-radius: 6px;`, ""],
    neon: ["Neon", `box-shadow: inset 0 0 0 1.5px ${A}, inset 0 0 14px color-mix(in srgb, ${A} 45%, transparent), 0 0 10px color-mix(in srgb, ${A} 40%, transparent); border-radius: 10px;`, ""],
    brackets: ["Brackets", "", corners(16, '<path d="M1 14V1h13" fill="none" stroke="#000" stroke-width="2"/>')],
    gothic: ["Gothic corners", `box-shadow: inset 0 0 0 1px color-mix(in srgb, ${A} 40%, transparent);`, corners(26, '<path d="M1 25V6Q1 1 6 1H25M4 19V8Q4 4 8 4H19" fill="none" stroke="#000" stroke-width="1.3"/><path d="M7 7q7 0 8 7-5.5-1.5-8 0 1.5-3 0-7Z"/>', true)],
    blade: ["Blade cut", `background: linear-gradient(100deg, color-mix(in srgb, ${A} 26%, transparent), transparent 62%); clip-path: polygon(0 0, 100% 0, calc(100% - 18px) 100%, 0 100%);`, `background: linear-gradient(90deg, ${A}, transparent 70%) 0 100% / 100% 2px no-repeat;`],
    ribbon: ["Ribbon", `background: linear-gradient(90deg, color-mix(in srgb, ${A} 30%, transparent), color-mix(in srgb, ${B} 16%, transparent)); clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 50%, 100% 100%, 0 100%, 10px 50%);`, ""],
    torn: ["Torn paper", `background: color-mix(in srgb, ${A} 16%, transparent); clip-path: polygon(0 6%, 4% 0, 9% 7%, 15% 1%, 22% 8%, 30% 2%, 37% 7%, 45% 0, 52% 6%, 60% 1%, 68% 8%, 75% 2%, 83% 7%, 90% 0, 96% 6%, 100% 2%, 100% 95%, 95% 100%, 88% 94%, 80% 99%, 73% 93%, 65% 100%, 57% 95%, 49% 100%, 41% 93%, 33% 99%, 25% 94%, 17% 100%, 10% 95%, 4% 99%, 0 94%);`, ""],
    film: ["Film strip", "background: rgb(0 0 0 / 38%); padding-block: 13px !important;", `background: ${A}; -webkit-mask: ${svg(16, 9, '<rect x="4" y="2" width="8" height="5" rx="1.5"/>')} 0 1px / 16px 9px repeat-x, ${svg(16, 9, '<rect x="4" y="2" width="8" height="5" rx="1.5"/>')} 0 calc(100% - 1px) / 16px 9px repeat-x;`],
    stitch: ["Stitched", `background: color-mix(in srgb, ${A} 10%, transparent); outline: 2px dashed color-mix(in srgb, ${A} 75%, transparent); outline-offset: -5px; border-radius: 10px;`, ""],
    ticket: ["Ticket", `background: color-mix(in srgb, ${A} 20%, transparent); -webkit-mask: radial-gradient(circle 7px at 0 50%, transparent 97%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle 7px at 100% 50%, transparent 97%, #000) 100% 0 / 51% 100% no-repeat; border-radius: 8px;`, ""],
    thorns: ["Thorns", `box-shadow: inset 0 -1.5px 0 ${A};`, `background: ${A}; -webkit-mask: ${svg(48, 10, '<path d="M0 9.2h48v.8H0ZM7 9.500 10 1l2 8.500ZM27 9.500l5-6.500 0 6.500ZM40 9.500l1-5 3 5Z"/>'.replaceAll(".500", ".5"))} 0 100% / 48px 10px repeat-x;`]
};
const KINDS: Record<string, string> = { mine: "My messages", pinged: "Messages that ping me", replies: "Replies to me", bots: "Bots" };
const options = (off: string) => [{ label: off, value: "none", default: true }, ...Object.entries(FRAMES).map(([value, [label]]) => ({ label, value }))];

const settings = definePluginSettings({
    ...Object.fromEntries(Object.entries(KINDS).map(([key, name]) => [key, { type: OptionType.SELECT as const, description: name, options: options("No frame") }])) as Record<"mine" | "pinged" | "replies" | "bots", any>
});
const KEY = "FatalMessageFrames";
let chosen: Record<string, string> = {}, style: HTMLStyleElement | undefined;
const watching = new Set<() => void>();
function put(id: string, frame?: string) {
    const { [id]: _, ...rest } = chosen;
    // Only the newest 500 are kept
    chosen = frame ? Object.fromEntries([...Object.entries(rest).slice(-499), [id, frame]]) : rest;
    DataStore.set(KEY, chosen);
    watching.forEach(f => f());
}
function frameOf(m: any): string | undefined {
    const me = UserStore.getCurrentUser()?.id, s = settings.store, on = (v: string) => v && v !== "none" ? v : undefined;
    return chosen[m.id] ?? (m.author?.id === me ? on(s.mine) : undefined) ?? (m.mentioned || m.mentions?.includes?.(me) ? on(s.pinged) : undefined)
        ?? (m.messageReference && m.mentions?.includes?.(me) ? on(s.replies) : undefined) ?? (m.author?.bot ? on(s.bots) : undefined);
}
const menu: NavContextMenuPatchCallback = (children, { message }) => {
    if (!message) return;
    const now = chosen[message.id];
    children.push(<Menu.MenuItem id="fatal-frame" key="fatal-frame" label="Frame">
        {Object.entries(FRAMES).map(([id, [name]]) => <Menu.MenuRadioItem key={id} group="fatal-frame" id={`fatal-frame-${id}`} label={name} checked={now === id} action={() => put(message.id, now === id ? undefined : id)} />)}
        {now && <Menu.MenuItem id="fatal-frame-off" label="Take it off" action={() => put(message.id)} />}
    </Menu.MenuItem>);
};
export const framesCss = () => Object.entries(FRAMES).map(([id, [, box, over]]) => { const at = `li[id^="chat-messages-"]:has(.fatal-frame-${id}) > [class*="message_"]`; return `${box ? `${at} { ${box.replace(/([^;!]+);/g, (r, x) => x.includes("important") ? r : `${x} !important;`)} }` : ""}${over ? ` ${at} { position: relative; } ${at}::after { content: ""; position: absolute; inset: 0; pointer-events: none; ${over} }` : ""}`; }).join("\n");

export default definePlugin({
    name: "MessageFrames",
    description: "Frames around single messages, or around yours, pings, replies and bots",
    tags: ["Chat", "Appearance"],
    authors: [{ name: "april", id: 0n }],
    settings,
    contextMenus: { message: menu },

    renderMessageAccessory({ message }) {
        const [, again] = useReducer((n: number) => n + 1, 0);
        settings.use(["mine", "pinged", "replies", "bots"]);
        useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []);
        const frame = message && frameOf(message);
        return frame && FRAMES[frame] ? <i className={`fatal-mark fatal-frame-${frame}`} style={{ display: "none" }} /> : null;
    },
    async start() {
        style = document.createElement("style");
        style.textContent = framesCss();
        managedStyleRootNode.append(style);
        chosen = await DataStore.get<Record<string, string>>(KEY).catch(() => undefined) ?? {};
        watching.forEach(f => f());
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
