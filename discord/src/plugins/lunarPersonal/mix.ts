/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PlainSettings } from "@api/Settings";
import { TRAILS } from "@plugins/cursorTrails";
import { FRAMES } from "@plugins/lunarThemes/frames";
import { isLocked } from "@plugins/lunarThemes/groups";
import { OVERLAYS } from "@plugins/lunarThemes/overlay";
import { Values, wear } from "@plugins/lunarThemes/own";
import { allThemes } from "@plugins/lunarThemes/themes";
import { SWITCHED, turn, withUndo } from "@plugins/lunarThemes/undo";
import { TINTS } from "@plugins/lunarThemes/vary";
import { PACKS as CORNERS } from "@plugins/seasonalDecor/packs";
import { TYPING } from "@plugins/typingAnimations";

import { CLICKS, FONTS, PAIRS, PIC_FRAMES, POINTERS, SHAPES } from "./choices";
import { MOVES } from "./motion";
import { PACKS } from "./parts";
import { isRetired, offered } from "./retired";

const ids = (label: string, list: Record<string, any>) => offered(label, list).map(x => x[0]);

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const maybe = (chance: number) => Math.random() < chance;
export const POOLS: [string, string][] = [["Any theme", "all"], ["My favorites", "stars"], ["Lately used", "recent"]];
/** What can be mixed, and how. Each only touches its own settings */
const MIX: Record<string, (pool: string) => Record<string, any>> = {
    theme: pool => {
        const t = PlainSettings.plugins.LunarThemes as any, mine = pool === "stars" ? t?.stars : pool === "recent" ? t?.recent : undefined;
        const ids: string[] = mine?.length ? mine : allThemes().map(x => x.id);
        return { LunarThemes: { theme: pick(ids.filter(i => i !== t?.theme)) ?? t?.theme, backdrop: "own", tint: "none", hue: 0, swap: 0 } };
    },
    background: () => ({ LunarThemes: { overlay: maybe(0.6) ? pick(Object.keys(OVERLAYS).filter(o => !["none", "letterbox", "holo"].includes(o))) : "none", overlayAlpha: 30 + Math.floor(Math.random() * 40), wallTone: "none" } }),
    colors: () => ({ LunarThemes: { tint: pick(Object.keys(TINTS).filter(t => t !== "light")), swap: Math.floor(Math.random() * 3), lineColors: "", boxColors: "", textColor: "", quietColor: "", linkColor: "" }, LunarLook: { colors: "theme" } }),
    fonts: () => { const p = pick(PAIRS); return maybe(0.7) ? { LunarPersonal: { fontFrom: "web", headFont: p[1], font: p[2] }, TypingAnimations: { effect: pick(TYPING.filter(t => !isRetired("Typing animation", t.value))).value, enabled: true } } : { LunarPersonal: { font: pick(FONTS.filter(f => f[2]))[0], fontFrom: "web", headFont: "" }, TypingAnimations: { enabled: false } }; },
    shape: () => ({ LunarThemes: { layout: pick(["theme", "islands", "glass", "outline", "paper", "neon", "velvet", "gilded", "crystal", "chrome"]), frame: pick(ids("Outline", FRAMES)) }, LunarPersonal: { round: pick([-1, 0, 6, 12, 18, 26]), bubble: pick(["", "card", "text", "none"]) } }),
    icons: () => ({ LunarPersonal: { iconPack: pick(["", ...Object.keys(PACKS)]), avatar: pick(Object.keys(SHAPES)), avatarFrame: maybe(0.4) ? pick(ids("Picture frame", PIC_FRAMES)) : "none" } }),
    pointer: () => ({ LunarPersonal: { cursor: pick(ids("Pointer", POINTERS)), cursorFill: "", cursorEdge: "", click: pick(ids("Click effect", CLICKS)) }, CursorTrails: { shape: pick((TRAILS as { value: string; }[]).filter(t => !isRetired("Trail", t.value))).value, enabled: maybe(0.6) } }),
    motion: () => ({ LunarPersonal: { ...MOVES[pick(ids("Sets", MOVES))][1] } }),
    decor: () => ({ LunarThemes: { drift: pick(["none", "few", "few", "lots"]) }, SeasonalDecor: { corner: pick(["none", ...ids("Corner ornaments", CORNERS)]), kind: "none", enabled: true } })
};
export const MIXABLE = Object.keys(MIX);
export function mix(groups: string[], pool: string) {
    const values: Record<string, any> = {};
    for (const g of groups) for (const [p, set] of Object.entries(MIX[g]?.(pool) ?? {})) Object.assign(values[p] ??= {}, set);
    withUndo("Mixed", () => {
        wear(values as Values);
        for (const p of SWITCHED) if (typeof values[p]?.enabled === "boolean" && !isLocked(p, "enabled")) turn(p, values[p].enabled);
    });
}
