/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { contrast, hexToHsl, hslToHex } from "@utils/lunarColor";

import type { Theme } from "./themes";

const inside = (v: number, least: number, most: number) => Math.max(least, Math.min(most, v));
type Hsl = [number, number, number];
/** What a version does to accents, and to panels */
export const TINTS: Record<string, [name: string, about: string, accent: (c: Hsl) => Hsl, surface: (c: Hsl) => Hsl]> = {
    none: ["As it is", "The theme's own colors", c => c, c => c],
    muted: ["Muted", "Softer, less color", ([h, s, l]) => [h, s * 0.5, l], ([h, s, l]) => [h, s * 0.6, l]],
    vivid: ["Vivid", "Stronger color", ([h, s, l]) => [h, inside(s * 1.4 + 12, 0, 100), inside(l, 42, 72)], ([h, s, l]) => [h, inside(s * 1.35, 0, 90), l]],
    pastel: ["Pastel", "Light and soft accents", ([h, s, l]) => [h, inside(s * 0.8, 0, 75), inside(l + 18, 74, 88)], c => c],
    mono: ["One color", "Every part in the main color's shades", c => c, c => c],
    grey: ["Black and white", "No color at all", ([h, , l]) => [h, 0, inside(l + 12, 55, 92)], ([h, , l]) => [h, 0, l]],
    warm: ["Warmer", "Leans to red and gold", c => c, c => c],
    cold: ["Colder", "Leans to blue", c => c, c => c],
    dark: ["Darker", "Panels close to black", c => c, ([h, s, l]) => [h, s * 0.9, l * 0.42]],
    black: ["Pure black", "Black panels, the same accents", c => c, ([h, s], i = 0) => [h, s * 0.4, i * 3.5] as Hsl],
    light: ["Light", "Bright panels with dark text", ([h, s, l]) => [h, s, inside(l, 30, 48)], c => c]
};
/** Turns a color part of the way to another place on the wheel, the short way round */
const lean = ([h, s, l]: Hsl, to: number, share: number): Hsl => { const d = ((to - h + 540) % 360) - 180; return [(h + d * share + 360) % 360, s, l]; };
const paint = (hex: string, f: (c: Hsl, i: number) => Hsl, i = 0) => { const [h, s, l] = f(hexToHsl(hex) as Hsl, i); return hslToHex((h % 360 + 360) % 360, inside(s, 0, 100), inside(l, 0, 100)); };

const kept = new Map<string, Theme>();
/** The theme in another version. The picture stays the same */
export function vary(theme: Theme, tint = "none", hue = 0, swap = 0): Theme {
    if (!TINTS[tint]) tint = "none";
    if (tint === "none" && !hue && !swap) return theme;
    const key = [theme.id, theme.accent, theme.surface, theme.text, tint, hue, swap].join("|"), had = kept.get(key);
    if (had) return had;
    const [, , accent, surface] = TINTS[tint], base = hexToHsl(theme.accent[0]) as Hsl;
    const a = (c: Hsl): Hsl => {
        let v = accent(c);
        if (tint === "mono") v = [base[0], v[1], v[2]];
        if (tint === "warm") v = lean(v, 18, 0.45);
        if (tint === "cold") v = lean(v, 220, 0.45);
        return [v[0] + hue, v[1], v[2]];
    };
    const s = (c: Hsl, i: number): Hsl => {
        let v = (surface as (c: Hsl, i: number) => Hsl)(c, i);
        if (tint === "mono") v = [base[0], v[1], v[2]];
        if (tint === "warm") v = lean(v, 18, 0.35);
        if (tint === "cold") v = lean(v, 220, 0.35);
        return [v[0] + hue, v[1], v[2]];
    };
    let accents = theme.accent.map(c => paint(c, a)) as Theme["accent"], surfaces = theme.surface.map((c, i) => paint(c, s, i)) as Theme["surface"];
    let { text, muted, light } = theme;
    if (tint === "light" && !light) {
        const [h, sat] = hexToHsl(theme.surface[1]) as Hsl;
        surfaces = [92, 96, 88].map(l => hslToHex((h + hue + 360) % 360, inside(sat, 12, 45), l)) as Theme["surface"];
        text = hslToHex((h + hue + 360) % 360, 30, 12);
        muted = hslToHex((h + hue + 360) % 360, 14, 36);
        light = true;
    }
    if (["dark", "black"].includes(tint) && light) {
        const [h, sat] = hexToHsl(theme.surface[1]) as Hsl;
        surfaces = (tint === "black" ? [0, 3, 8] : [5, 9, 15]).map(l => hslToHex(h, inside(sat, 0, 35), l)) as Theme["surface"];
        text = hslToHex(h, 20, 94);
        muted = hslToHex(h, 12, 68);
        light = undefined;
    }
    if (tint === "grey") { text = paint(text, ([h, , l]) => [h, 0, l]); muted = paint(muted, ([h, , l]) => [h, 0, l]); }
    // Which accent leads: every theme has three, so there are three pairs in it
    if (swap) accents = [0, 1, 2].map(i => accents[(i + swap) % 3]) as Theme["accent"];
    if (contrast(text, surfaces[1]) < 4.5) text = light ? "#141414" : "#f4f4f4";
    if (contrast(muted, surfaces[1]) < 3) muted = light ? "#4d4d4d" : "#a8a8a8";
    const out: Theme = { ...theme, accent: accents, surface: surfaces, text, muted, light };
    if (kept.size > 12) kept.clear();
    kept.set(key, out);
    return out;
}
