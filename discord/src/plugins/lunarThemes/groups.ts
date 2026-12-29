/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PlainSettings } from "@api/Settings";

/** What a look is made of, in the pieces people think in. Locks, mixing, saved pieces and looks for one place all use these */
export const GROUPS: Record<string, [name: string, icon: string, keys: Record<string, string[]>]> = {
    theme: ["Theme", "palette", { LunarThemes: ["theme", "tint", "hue", "swap"] }],
    background: ["Background", "image", { LunarThemes: ["backdrop", "dim", "focusX", "focusY", "wallZoom", "wallTone", "overlay", "overlayAlpha", "weather", "weatherAlpha", "parallax"] }],
    colors: ["Colors", "brush", { LunarThemes: ["lineColors", "boxColors", "textColor", "quietColor", "linkColor", "statuses"], LunarLook: ["colors", "customColors"] }],
    fonts: ["Fonts and text", "type", { LunarThemes: ["fonts"], LunarPersonal: ["font", "fontFrom", "headFont", "fontWeight", "textSize", "lineGap", "letterGap", "codeFont", "chatWidth"], TypingAnimations: ["effect", "duration", "caret", "blink", "glide"] }],
    shape: ["Shape and outlines", "panel", { LunarThemes: ["layout", "clear", "frame", "frameSpeed", "frameWidth", "lineAlpha"], LunarPersonal: ["corners", "round", "bubble", "bubbleFill", "bubbleColor", "bubbleLine", "bubbleWidth", "bubbleLineColor", "bubbleRound", "bubblePad", "bubbleGap"] }],
    parts: ["Part by part", "sliders", { LunarPersonal: ["sections", "parts"] }],
    icons: ["Icons and pictures", "face", { LunarPersonal: ["iconPack", "iconPaint", "iconMove", "avatar", "avatarFrame", "frameTint"] }],
    pointer: ["Pointer", "pointer", { LunarPersonal: ["cursor", "cursorFill", "cursorEdge", "cursorLight", "clickColors", "cursorSize", "follow", "click", "clickRight"], CursorTrails: ["shape", "amount", "size", "length", "speed", "alpha", "color"] }],
    motion: ["Movement", "sparkle", { LunarPersonal: ["pace", "enter", "enterTime", "enterDelay", "hoverButtons", "hoverRows", "hoverServers", "hoverMessages", "pressed", "force"], LunarLook: ["edge", "messageEdge", "edgeSpeed"] }],
    decor: ["Decorations", "star", { LunarThemes: ["trim", "drift", "floaters"], SeasonalDecor: ["spot", "border", "borderSize", "themed", "tints", "corner", "cornerSize", "cornerAlpha", "corners", "kind"] }]
};
export const groupOf = (plugin: string, key: string) => Object.keys(GROUPS).find(g => GROUPS[g][2][plugin]?.includes(key));
const WHOLE: Record<string, string> = { CursorTrails: "pointer", TypingAnimations: "fonts", SeasonalDecor: "decor" };
/** Which piece the on and off switch of a whole plugin goes with */
export const switchGroup = (plugin: string) => WHOLE[plugin];

export const locks = () => ((PlainSettings.plugins.LunarThemes as any)?.locks ?? []) as string[];
/** Whether a look, a mix or a code may change this. What you change by hand always works */
export const isLocked = (plugin: string, key: string) => {
    const now = locks();
    return !!now.length && now.includes(key === "enabled" ? switchGroup(plugin) : groupOf(plugin, key) ?? "");
};
/** Only the chosen pieces of a look */
export const only = <T extends Record<string, any>>(values: T, groups: string[]): T => Object.fromEntries(Object.entries(values).map(([p, set]) => [p, Object.fromEntries(Object.entries(set ?? {}).filter(([k]) => groups.includes(k === "enabled" ? switchGroup(p) : groupOf(p, k) ?? "")))]).filter(([, set]) => Object.keys(set as any).length)) as T;
