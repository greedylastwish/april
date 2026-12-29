/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { addProfileBadge, BadgePosition, ProfileBadge, removeProfileBadge } from "@api/Badges";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { Motif } from "@components/lunar/motif";
import { COLORS } from "@plugins/labels";
import { addPanel, removePanel } from "@utils/lunarDock";
import { MOTIFS } from "@utils/lunarMotifs";
import definePlugin, { OptionType } from "@utils/types";
import { chooseFile } from "@utils/web";
import { showToast, Tooltip, useEffect, useReducer, UserStore, useState } from "@webpack/common";

/** Badges on your own profile that only you see. A shape in a color, or a small picture of yours */
interface Mine { id: string; name: string; shape?: string; color: string; back: string; picture?: string; }
const KEY = "FatalMyBadges", MOST = 12;
let list: Mine[] = [];
const watching = new Set<() => void>();
const save = (next: Mine[]) => { list = next; watching.forEach(f => f()); DataStore.set(KEY, list); };
const useBadges = () => { const [, again] = useReducer((n: number) => n + 1, 0); useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []); };

const settings = definePluginSettings({
    inChat: { type: OptionType.BOOLEAN, description: "Show them beside your name in chats too", default: false },
    end: { type: OptionType.BOOLEAN, description: "Put them after Discord's own badges", default: true, onChange: (v: boolean) => { badge.position = v ? BadgePosition.END : BadgePosition.START; } }
});

const Look = ({ b, size = 22 }: { b: Mine; size?: number; }) => b.picture
    ? <img className="fatal-badge" src={b.picture} alt="" style={{ width: size, height: size }} />
    : <span className={`fatal-badge fatal-badge-${b.back}`} style={{ "--c": b.color, width: size, height: size } as any}><Motif name={b.shape ?? "star"} size={Math.round(size * (b.back === "none" ? 0.95 : 0.66))} /></span>;
const badge: ProfileBadge = {
    id: "fatal-mine",
    position: BadgePosition.END,
    getBadges: ({ userId }) => userId !== UserStore.getCurrentUser()?.id ? [] : list.map(b => ({ id: `fatal-mine-${b.id}`, key: `fatal-mine-${b.id}`, description: b.name, component: () => <Tooltip text={b.name || "My badge"}>{p => <span {...p} style={{ display: "inline-flex" }}><Look b={b} /></span>}</Tooltip> }))
};

async function small(file: Blob) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const w = img.naturalWidth || 64, h = img.naturalHeight || 64, by = Math.min(64 / w, 64 / h), c = document.createElement("canvas");
        c.width = c.height = 64;
        c.getContext("2d")!.drawImage(img, (64 - w * by) / 2, (64 - h * by) / 2, w * by, h * by);
        return c.toDataURL("image/webp", 0.92);
    } finally { URL.revokeObjectURL(url); }
}
const SHAPES = Object.keys(MOTIFS).filter(m => !["dot", "ring", "streak", "square", "slash"].includes(m));
function Panel() {
    useBadges();
    const [open, setOpen] = useState("");
    const change = (id: string, v: Partial<Mine>) => save(list.map(b => b.id === id ? { ...b, ...v } : b));
    const add = (v: Partial<Mine>) => { const id = Date.now().toString(36); save([...list, { id, name: "My badge", shape: "crown", color: COLORS[list.length % COLORS.length], back: "round", ...v }]); setOpen(id); };
    const picture = async (use: (p: string) => void) => { const f = await chooseFile("image/*"); if (f) await small(f).then(use, () => showToast({ text: "That picture didn't open", variant: "critical" })); };
    return (
        <div className="lunar-stack">
            <div className="lunar-chips" style={{ margin: 0 }}><button className="lunar-button lunar-button-main" disabled={list.length >= MOST} onClick={() => add({})}>Add a badge</button><button className="lunar-button" disabled={list.length >= MOST} onClick={() => picture(p => add({ picture: p }))}>From a picture</button></div>
            {!list.length && <p className="lunar-empty">They show on your profile, and only you see them.</p>}
            {list.map((b, i) => (
                <div key={b.id} className="fatal-place">
                    <div><Look b={b} size={30} /><span><b>{b.name || "No name"}</b><small>{b.picture ? "Your picture" : b.shape}</small></span>
                        {i > 0 && <button className="lunar-x" aria-label="Move forward" title="Move forward" onClick={() => { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; save(n); }}><LunarIcon name="back" size={16} /></button>}
                        <button className="lunar-mini" aria-expanded={open === b.id} onClick={() => setOpen(open === b.id ? "" : b.id)}>Edit</button><button className="lunar-mini" onClick={() => save(list.filter(x => x.id !== b.id))}>Delete</button></div>
                    {open === b.id && <>
                        <input className="lunar-input" aria-label="What it says when you point at it" placeholder="What it says" maxLength={60} defaultValue={b.name} onBlur={e => change(b.id, { name: e.currentTarget.value.trim() })} />
                        <div className="fatal-badge-shapes" role="group" aria-label="Shape">{SHAPES.map(s => <button key={s} aria-label={s} aria-pressed={!b.picture && b.shape === s} onClick={() => change(b.id, { shape: s, picture: undefined })}><Motif name={s} size={20} /></button>)}</div>
                        {!b.picture && <><div className="fatal-swatches" role="group" aria-label="Color">{COLORS.map(c => <button key={c} aria-label={c} aria-pressed={c === b.color} style={{ background: c, color: c }} onClick={() => change(b.id, { color: c })} />)}</div>
                            <div className="lunar-chips" style={{ margin: 0 }}>{[["none", "Only the shape"], ["round", "Round"], ["square", "Square"], ["shield", "Shield"], ["hex", "Hexagon"], ["ring", "Ring"], ["metal", "Metal"]].map(([v, l]) => <button key={v} className="lunar-chip" aria-pressed={b.back === v} onClick={() => change(b.id, { back: v })}>{l}</button>)}</div></>}
                        <div><button className="lunar-mini" onClick={() => picture(p => change(b.id, { picture: p }))}>Use a picture of mine</button></div>
                    </>}
                </div>
            ))}
        </div>
    );
}

export default definePlugin({
    name: "MyBadges",
    description: "Badges of your own on your profile, from shapes or your pictures. Only you see them",
    tags: ["Appearance", "Fun"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["BadgeAPI"],
    settings,

    renderMessageDecoration({ message }) {
        useBadges();
        const { inChat } = settings.use(["inChat"]);
        return inChat && list.length && message?.author?.id === UserStore.getCurrentUser()?.id ? <span className="fatal-badge-row">{list.slice(0, 5).map(b => <Look key={b.id} b={b} size={17} />)}</span> : null;
    },
    async start() {
        badge.position = settings.store.end ? BadgePosition.END : BadgePosition.START;
        addProfileBadge(badge);
        addPanel({ id: "badges", icon: "shield", name: "My badges", Component: Panel });
        const had = await DataStore.get<Mine[]>(KEY).catch(() => undefined);
        if (Array.isArray(had)) { list = had; watching.forEach(f => f()); }
    },
    stop() {
        removeProfileBadge(badge);
        removePanel("badges");
    }
});
