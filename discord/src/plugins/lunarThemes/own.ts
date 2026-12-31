/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { plugins } from "@api/PluginManager";
import { PlainSettings, Settings } from "@api/Settings";
import { readColor } from "@utils/lunarColor";
import { motifName } from "@utils/lunarMotifs";

import { checkStyles } from "@plugins/lunarPersonal/sections";
import { PACKS, PARTS } from "@plugins/lunarPersonal/parts";
import { SELECTS } from "./select";
import { BOOK, byId, CLASSIC, ENGRAVED, HUMANIST, MONO, MOVED, NARROW, OWN, ROUND, SERIF, standIn, Theme } from "./themes";

export const SHAPES: Record<Theme["layout"], [string, string]> = {
    islands: ["Islands", "Floating panels with round corners"], glass: ["Glass", "See-through panels with a bright edge"], bubbles: ["Bubbles", "Messages in bubbles, very round corners"],
    outline: ["Outline", "Thin lines and small corners"], paper: ["Paper", "Flat and quiet"], neon: ["Neon", "Glowing edges and tight corners"], pixel: ["Pixel", "Hard corners with a stepped shadow"],
    velvet: ["Velvet", "Soft, deep shading"], gilded: ["Gilded", "A double frame"], crystal: ["Crystal", "Cut corners"], brutal: ["Poster", "Solid panels, thick borders, hard shadows"],
    terminal: ["Terminal", "Solid black, square, dashed lines and fixed-width text"], chrome: ["Chrome", "Polished metal borders and buttons"]
};
export const TRIMS: Record<Theme["trim"], string> = { none: "None", scallop: "Scallops", drip: "Drips", icicle: "Icicles", stripe: "Stripes", stitch: "Stitches", zigzag: "Zigzag", lace: "Lace", blooms: "Blossoms", thorns: "Thorns", beads: "Beads", arches: "Arches" };
export const PATTERNS: Record<Theme["pattern"], string> = { plain: "None", stars: "Stars", dots: "Dots", hearts: "Hearts", waves: "Waves", clouds: "Clouds", snow: "Snow" };
export const MOVES: Record<Theme["drift"][1], string> = { fall: "Fall down", rise: "Rise up", float: "Float around", twinkle: "Twinkle in place" };
export const TYPEFACES: Record<string, string> = { "": "Discord's own", [ROUND]: "Round, friendly letters", [SERIF]: "Georgia, a classic serif", [BOOK]: "Constantia, a soft book serif", [ENGRAVED]: "Palatino, an engraved serif", [NARROW]: "Bahnschrift, a road-sign sans", [HUMANIST]: "Candara, a warm sans", [CLASSIC]: "Tahoma, from old Windows", [MONO]: "Fixed width" };

const store = () => Settings.plugins.LunarThemes as any;
export function loadOwn() {
    const list = (PlainSettings.plugins.LunarThemes as any)?.own;
    OWN.splice(0, OWN.length, ...(Array.isArray(list) ? list : []).map(t => check(t, t?.id)).filter(t => t !== undefined));
}
const save = (list: Theme[]) => {
    store().own = JSON.parse(JSON.stringify(list));
    loadOwn();
};
const freshId = () => `own${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Makes sure a theme from a file or a friend has everything, and nothing that could break out of the CSS it ends up in */
export function check(t: any, id = freshId()): Theme | undefined {
    if (!t || typeof t !== "object") return;
    const base = byId("fatal");
    const word = (v: any, usual: string, most: number) => (typeof v === "string" ? v : usual).replace(/[<>{}"\\;]/g, "").slice(0, most).trim() || usual;
    const three = (v: any, usual: string[]) => usual.map((u, i) => readColor(String(v?.[i] ?? "")) ?? u) as Theme["accent"];
    const one = <T extends string>(v: any, from: Record<T, any>, usual: T) => Object.hasOwn(from, v) ? v as T : usual;
    const [glyphs, move] = Array.isArray(t.drift) ? t.drift : base.drift;
    if (!Array.isArray(t.accent) || !Array.isArray(t.surface)) return;
    return {
        ...base, id: /^own[a-z\d]{1,30}$/.test(id) ? id : freshId(), group: "Made by me",
        name: word(t.name, "My theme", 40), mark: motifName(String(t.mark ?? t.emoji ?? "")) ?? "blossom", blurb: word(t.blurb, "Made by you", 240),
        accent: three(t.accent, base.accent), surface: three(t.surface, base.surface),
        text: readColor(String(t.text)) ?? base.text, muted: readColor(String(t.muted)) ?? base.muted, light: t.light === true || undefined,
        layout: one(t.layout, SHAPES, "islands"), select: one(t.select, SELECTS, "pill"), trim: one(t.trim, TRIMS, "none"), pattern: one(t.pattern, PATTERNS, "plain"),
        scene: /^[a-z]{2,14}$/.test(t.scene) ? t.scene : base.scene, edge: /^[a-z]{2,12}$/.test(t.edge) ? t.edge : base.edge,
        drift: [(Array.isArray(glyphs) ? glyphs : []).slice(0, 4).map(g => motifName(String(g)) ?? "dot").concat("dot").slice(0, 4), one(move, MOVES, "float")],
        intro: ["eclipse", "bloom", "curtain", "fall", "glitch", "rise"].includes(t.intro) ? t.intro : "bloom",
        font: TYPEFACES[t.font] ? t.font : undefined, picture: /^[a-z\d]{1,30}$/.test(t.picture ?? "") ? t.picture : undefined
    };
}

export const copyOf = (t: Theme, name = `${t.name} (copy)`): Theme => check({ ...t, name, blurb: t.id.startsWith("own") ? t.blurb : `Made from ${t.name.split(" — ")[0]}` })!;
export function put(theme: Theme) {
    const at = OWN.findIndex(t => t.id === theme.id);
    save(at < 0 ? [theme, ...OWN] : OWN.map(t => t.id === theme.id ? theme : t));
    // It's the one in use, so it's drawn again
    if (store().theme === theme.id) store().redrawn = Date.now();
}
export function remove(id: string) {
    save(OWN.filter(t => t.id !== id));
    if (store().theme === id) store().theme = "fatal";
}

const pack = (v: any) => btoa(unescape(encodeURIComponent(JSON.stringify(v))));
const unpack = (s: string) => JSON.parse(decodeURIComponent(escape(atob(s))));
export const codeFor = ({ id, group, ...t }: Theme) => `APRILTHEME:${pack(t)}`;
export function readTheme(text: string) {
    try {
        const t = text.trim();
        return check(/^(?:APRIL|FATAL|LUNAR)THEME:/.test(t) ? unpack(t.slice(11)) : JSON.parse(t));
    } catch { /* Not a theme */ }
}

// ---------- Whole looks: the theme plus fonts, pointer, outlines and trails ----------
export const SHARED: Record<string, string[]> = { LunarThemes: ["theme", "drift", "backdrop", "layout", "trim", "fonts", "statuses", "dim", "clear", "frame", "frameSpeed", "frameWidth", "lineColors", "lineAlpha", "boxColors", "textColor", "quietColor", "linkColor", "tint", "hue", "swap", "focusX", "focusY", "wallZoom", "wallTone", "overlay", "overlayAlpha", "weather", "weatherAlpha", "parallax", "floaters"], LunarLook: ["colors", "customColors", "edge", "messageEdge", "edgeSpeed"], LunarPersonal: ["font", "fontFrom", "headFont", "pace", "fontWeight", "textSize", "lineGap", "corners", "round", "chatWidth", "avatar", "cursor", "click", "codeFont", "letterGap", "sections", "parts", "clickRight", "enter", "enterTime", "enterDelay", "hoverButtons", "hoverRows", "hoverServers", "hoverMessages", "pressed", "force", "iconPack", "iconPaint", "iconMove", "avatarFrame", "cursorFill", "cursorEdge", "cursorLight", "clickColors", "clickSize", "clickTime", "clickAlpha", "clickAmount", "cursorSize", "follow", "bubble", "bubbleFill", "bubbleColor", "bubbleLine", "bubbleWidth", "bubbleLineColor", "bubbleRound", "bubblePad", "bubbleGap"], CursorTrails: ["shape", "amount", "size", "length", "speed", "alpha", "color", "extra"], TypingAnimations: ["effect", "duration", "caret", "blink", "glide", "wait", "way", "shine", "pieces"], SeasonalDecor: ["kind", "garlandSize", "garlandCount", "garlandMove"] };
export type Values = Record<string, Record<string, string | number | boolean>>;
export interface Look { id: string; name: string; star?: boolean; at: number; values: Values; }

/** The least and the most each number can be, the same as its slider */
const RANGES: Record<string, [number, number]> = {
    "LunarThemes.dim": [0, 90], "LunarThemes.clear": [-1, 100], "LunarThemes.frameSpeed": [2, 20], "LunarThemes.frameWidth": [1, 6], "LunarThemes.lineAlpha": [10, 100], "LunarThemes.hue": [-180, 180], "LunarThemes.swap": [0, 2], "LunarThemes.focusX": [0, 100], "LunarThemes.focusY": [0, 100], "LunarThemes.wallZoom": [100, 250], "LunarThemes.overlayAlpha": [5, 100], "LunarThemes.weatherAlpha": [10, 100], "LunarThemes.parallax": [0, 40],
    "LunarPersonal.enterTime": [60, 900], "LunarPersonal.enterDelay": [0, 400], "LunarPersonal.force": [20, 250], "LunarLook.edgeSpeed": [1, 8],
    "LunarPersonal.pace": [0, 200], "LunarPersonal.fontWeight": [0, 900], "LunarPersonal.textSize": [80, 160], "LunarPersonal.lineGap": [80, 180], "LunarPersonal.round": [-1, 40], "LunarPersonal.chatWidth": [0, 1600], "LunarPersonal.letterGap": [-4, 16], "LunarPersonal.cursorSize": [20, 64],
    "LunarPersonal.bubbleFill": [-1, 100], "LunarPersonal.bubbleLine": [-1, 100], "LunarPersonal.bubbleWidth": [-1, 5], "LunarPersonal.bubbleRound": [-1, 40], "LunarPersonal.bubblePad": [-1, 24], "LunarPersonal.bubbleGap": [-1, 24],
    "LunarPersonal.clickSize": [0.5, 2], "LunarPersonal.clickTime": [0.4, 2], "LunarPersonal.clickAlpha": [0.2, 1], "LunarPersonal.clickAmount": [0.4, 2], "TypingAnimations.wait": [0, 300], "TypingAnimations.shine": [0, 200], "TypingAnimations.pieces": [25, 200],
    "CursorTrails.amount": [1, 5], "CursorTrails.size": [0.4, 2], "CursorTrails.length": [0.3, 2.5], "CursorTrails.speed": [0, 2.5], "CursorTrails.alpha": [10, 100],
    "TypingAnimations.duration": [150, 1200], "TypingAnimations.glide": [0, 200], "SeasonalDecor.garlandSize": [60, 180], "SeasonalDecor.garlandCount": [10, 44]
};
const COLORS = /^(theme|#[\da-f]{6}(\s*,\s*#[\da-f]{6}){0,5})?$/i, FONT = /^[\p{L}\p{N} _-]{0,60}$/u, ID = /^([a-z\d][a-z\d-]{0,30})?$/i;
/** What a text can be. Unknown pointers, frames and the like are only names, and those already fall back to the plain one */
const WORDS: Record<string, RegExp> = {
    lineColors: COLORS, boxColors: COLORS, customColors: COLORS, textColor: COLORS, quietColor: COLORS, linkColor: COLORS, cursorFill: COLORS, cursorEdge: COLORS, frameTint: COLORS, clickColors: COLORS, cursorLight: COLORS, tints: COLORS, spot: /^(behind|front|window|list|members|all)$/, color: COLORS, bubbleColor: COLORS, bubbleLineColor: COLORS, bubble: /^(card|text|none)?$/,
    font: FONT, headFont: FONT, codeFont: FONT, fontFrom: /^(web|pc|file)$/, corners: /^(theme|sharp|soft|round)$/
};
/** The value if that setting can be it, with numbers brought inside their slider. Nothing if it can't */
export function fits(plugin: string, key: string, value: any) {
    const def = (plugins[plugin]?.settings?.def as any)?.[key], range = RANGES[`${plugin}.${key}`];
    if (!def) return;
    if (key === "parts") return value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k, v]) => Object.hasOwn(PARTS, k) && PARTS[k].looks.some(l => l[0] === v))) as any : undefined;
    if (key === "sections") return value && typeof value === "object" ? checkStyles(value) as any : undefined;
    if (key === "iconPaint") return value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k, v]) => (k === "all" || Object.hasOwn(PACKS, k)) && Array.isArray(v)).map(([k, v]) => [k, (v as any[]).slice(0, 12).map(x => typeof x === "string" && /^#[\da-f]{6}$/i.test(x) ? x : "")])) as any : undefined;
    if (range) return typeof value === "number" && Number.isFinite(value) ? Math.max(range[0], Math.min(range[1], value)) : undefined;
    // Gradients from before are still understood, though they aren't offered any more
    if (def.options && plugin + key !== "LunarLookcolors") return def.options.some((o: any) => o.value === value) ? value : undefined;
    if (typeof value === "string") return (WORDS[key] ?? ID).test(value) && !(value in {}) ? value : undefined;
    if (typeof value === "boolean" && typeof def.default === "boolean") return value;
}
/** Puts back whatever a look from somewhere else left in the settings that can't be there */
export function mend() {
    for (const [plugin, keys] of Object.entries(SHARED)) {
        const now = PlainSettings.plugins[plugin] as any, store = Settings.plugins[plugin] as any;
        for (const key of keys) {
            if (key === "theme" || now?.[key] === undefined) continue;
            const right = fits(plugin, key, now[key]);
            if (right === undefined) delete store[key];
            else if (right !== now[key] && JSON.stringify(right) !== JSON.stringify(now[key])) store[key] = right;
        }
    }
}
const themeFor = (id: any): string | undefined => typeof id === "string" ? (Object.hasOwn(MOVED, id) ? MOVED[id] : undefined) ?? standIn(id) ?? undefined : undefined;

export const lookNow = (): Values => Object.fromEntries(Object.entries(SHARED).map(([plugin, keys]) => [plugin, Object.fromEntries(keys.map(k => [k, (Settings.plugins[plugin] as any)?.[k]]).filter(([, v]) => v !== undefined))]));
/** Pieces you locked stay as they are, unless the whole of your own look is being put back */
export function wear(look: any, whole = false) {
    for (const [plugin, keys] of Object.entries(SHARED)) {
        const s = Settings.plugins[plugin] as any;
        for (const key of keys) {
            const from = look[plugin]?.[key];
            if (from === undefined) continue;
            // Only what that setting can really be
            const value = key === "theme" ? themeFor(from) ?? (byId(from)?.id === from ? from : undefined) : fits(plugin, key, from);
            if (value !== undefined && s[key] !== value && (typeof value !== "object" || JSON.stringify(s[key]) !== JSON.stringify(value))) s[key] = value;
        }
    }
}
export const lookCode = (v: Values) => {
    const theme = OWN.find(t => t.id === v.LunarThemes?.theme);
    return `APRIL:${pack(theme ? { ...v, own: theme } : v)}`;
};
export function readLook(code: string): Values | undefined {
    try {
        const { own, ...look } = unpack(code.trim().replace(/^(?:APRIL|FATAL|LUNAR):/, ""));
        if (!Object.keys(SHARED).some(p => look[p] && typeof look[p] === "object")) return;
        // A look that uses someone's own theme brings that theme along
        const theme = own && check(own, own.id);
        if (theme) {
            if (!OWN.some(t => t.id === theme.id)) put(theme);
            (look.LunarThemes ??= {}).theme = theme.id;
        }
        // What isn't a setting, or can't be that setting, is left behind
        return Object.fromEntries(Object.entries(SHARED).filter(([p]) => look[p] && typeof look[p] === "object").map(([p, keys]) => [p, Object.fromEntries(keys.map(k => [k, k === "theme" ? themeFor(look[p][k]) ?? (byId(look[p][k])?.id === look[p][k] ? look[p][k] : undefined) : fits(p, k, look[p][k])]).filter(([, v]) => v !== undefined))]));
    } catch { /* Not a look */ }
}
export const looks = (): Look[] => (PlainSettings.plugins.LunarThemes as any)?.looks ?? [];
export const saveLooks = (list: Look[]) => { store().looks = JSON.parse(JSON.stringify(list)); };

const LABELS: Record<string, string> = {
    bubble: "Message bubbles", bubbleFill: "Bubble strength", bubbleColor: "Bubble color", bubbleLine: "Bubble edge", bubbleWidth: "Bubble edge thickness", bubbleLineColor: "Bubble edge color", bubbleRound: "Bubble roundness", bubblePad: "Room inside bubbles", bubbleGap: "Room between bubbles",
    tint: "Version of the theme", hue: "Color shift", swap: "Which color leads", focusX: "Background left and right", focusY: "Background up and down", wallZoom: "Background zoom", wallTone: "Background color", overlay: "Overlay", overlayAlpha: "Overlay strength", weather: "Effect over the background", weatherAlpha: "Effect strength", parallax: "Background moves with the cursor", floaters: "What floats by",
    enter: "How menus appear", enterTime: "How long that takes", enterDelay: "Wait before that", hoverButtons: "Pointing at buttons", hoverRows: "Pointing at rows", hoverServers: "Pointing at servers", hoverMessages: "Pointing at messages", pressed: "Pressing buttons", force: "Animation strength", clickRight: "Right-click effect", clickSize: "Click effect size", clickTime: "Click effect length", clickAlpha: "Click effect strength", clickAmount: "Click effect pieces", extra: "Added to the trail", wait: "Wait before each letter", way: "Which way letters come in", shine: "Glow while typing", pieces: "Pieces while typing",
    theme: "Theme", drift: "Floating things", backdrop: "Background", layout: "Shape", trim: "Trim", fonts: "Theme fonts", statuses: "Status colors", dim: "Dimming", clear: "See-through panels", frame: "Outline", frameSpeed: "Outline speed", frameWidth: "Outline thickness", lineColors: "Outline colors", lineAlpha: "Outline strength", boxColors: "Message box colors", textColor: "Text color", quietColor: "Quiet text color", linkColor: "Link color",
    colors: "Gradient", customColors: "Gradient colors", edge: "Light on hover", messageEdge: "Light on messages", edgeSpeed: "Light speed", font: "Font", fontFrom: "Font source", fontWeight: "Text weight", textSize: "Text size", lineGap: "Line spacing", corners: "Corners", round: "Roundness", chatWidth: "Chat width", avatar: "Picture shape", avatarFrame: "Picture frame", cursorFill: "Cursor color", cursorEdge: "Cursor outline", cursorSize: "Cursor size", follow: "Cursor follower", length: "Trail length", speed: "Trail speed", alpha: "Trail strength", color: "Trail color", caret: "Text cursor", blink: "Blinking", glide: "Text cursor glide", corner: "Corner ornament", cornerSize: "Ornament size", cornerAlpha: "Ornament strength", kind: "Garland", cursor: "Cursor", click: "Click effect", codeFont: "Code font", letterGap: "Letter spacing", iconPack: "Icon pack", shape: "Trail", amount: "Trail amount", size: "Trail size", effect: "Typing effect", duration: "Typing effect length"
};
/** What one setting is called and what it's on, in words */
export const inWords = (plugin: string, key: string, v: any): string | undefined => {
    if (!LABELS[key]) return;
    const option = (plugins[plugin]?.settings?.def as any)?.[key]?.options?.find((o: any) => o.value === v)?.label;
    return `${LABELS[key]}: ${key === "theme" ? byId(v).name.split(" — ")[0] : option ?? (v === "" || v === null || v === undefined ? "theme's own" : v === true ? "on" : v === false ? "off" : typeof v === "object" ? "changed" : `${v}`)}`;
};
/** What would be different after putting on `next` */
export function differences(next: Values, now = lookNow()) {
    const show = (key: string, v: any) => key === "theme" ? byId(v).name : v === "" || v === undefined ? "theme's own" : v === true ? "on" : v === false ? "off" : `${v}`;
    return Object.entries(next).flatMap(([plugin, values]) => Object.entries(values).filter(([k, v]) => LABELS[k] && now[plugin]?.[k] !== v).map(([k, v]) => [LABELS[k], show(k, now[plugin]?.[k]), show(k, v)] as const));
}
