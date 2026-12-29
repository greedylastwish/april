/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./themes";

type Colors = Pick<Theme, "accent" | "surface" | "text" | "muted" | "light">;
const clamp = (v: number, least = 0, most = 1) => Math.max(least, Math.min(most, v));
/** Hue in turns, the rest from 0 to 1 */
function hex(h: number, s: number, v: number) {
    const f = (n: number) => { const k = (n + (((h % 1) + 1) % 1) * 6) % 6; return Math.round(clamp(v - v * clamp(s) * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0"); };
    return `#${f(5)}${f(3)}${f(1)}`;
}

/** The colors for a theme, taken from the pixels of a small copy of its picture. The same way the themes that come with april got theirs */
export function colorsFrom(data: Uint8ClampedArray): Colors {
    const BINS = 36, seen = new Float64Array(BINS), px: [h: number, s: number, v: number, weight: number][] = [];
    let total = 0, bright = 0, vivid = 0;
    for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255], v = Math.max(r, g, b), d = v - Math.min(r, g, b), s = v ? d / v : 0;
        const h = d ? ((v === r ? (g - b) / d + 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) / 6 : 0, weight = s ** 1.3 * v ** 0.8;
        px.push([h, s, v, weight]);
        seen[Math.min(BINS - 1, Math.floor(h * BINS))] += weight;
        total += weight; bright += v; vivid += s;
    }
    const n = px.length || 1, near = (a: number, b: number) => Math.min(Math.abs(a - b), BINS - Math.abs(a - b));
    const smooth = Array.from(seen, (_, i) => [0.4, 0.8, 1, 0.8, 0.4].reduce((t, k, j) => t + k * seen[(i + j - 2 + BINS) % BINS], 0));
    /** The middle of the colors around one of the bins, and how strong they are */
    const around = (bin: number): [number, number] => {
        let x = 0, y = 0, sum = 0, strong = 0;
        for (const [h, s, , w] of px) if (near(h * BINS, bin + 0.5) < 1.6) { x += w * Math.cos(h * 2 * Math.PI); y += w * Math.sin(h * 2 * Math.PI); sum += w; strong += w * s; }
        return sum ? [Math.atan2(y, x) / (2 * Math.PI), strong / sum] : [(bin + 0.5) / BINS, 0];
    };
    const first = smooth.indexOf(Math.max(...smooth)), rest = smooth.map((v, i) => near(i, first) < 5 ? 0 : v), second = rest.indexOf(Math.max(...rest));
    let [ha, sa] = around(first), [hb, sb] = around(second);
    if (rest[second] < 0.07 * smooth[first]) [hb, sb] = [ha + 0.09, sa * 0.8];
    const gray = total / n < 0.035, light = bright / n > 0.74 && vivid / n < 0.45;
    sa = gray ? 0.05 : clamp(sa * 0.9, 0.36, 0.78);
    sb = gray ? 0.05 : clamp(sb * 0.8, 0.28, 0.7);
    ha = ((ha % 1) + 1) % 1;
    const accent: Theme["accent"] = [hex(ha, sa, light ? 0.62 : 1), hex(hb, sb, light ? 0.55 : 0.86), hex(ha, sa * 0.3, light ? 0.85 : 1)];
    if (light) return { accent, surface: [hex(ha, 0.07, 0.94), hex(ha, 0.035, 0.975), "#ffffff"], text: hex(ha, 0.45, 0.22), muted: hex(ha, 0.25, 0.45), light: true };
    // The panels lean toward whatever color the picture's shadows have
    let x = 0, y = 0, depth = 0, dark = 0;
    for (const [h, s, v] of px) if (v < 0.45) { x += s * Math.cos(h * 2 * Math.PI); y += s * Math.sin(h * 2 * Math.PI); depth += s; dark++; }
    const hd = depth > 5 ? Math.atan2(y, x) / (2 * Math.PI) : ha, sd = gray ? 0.08 : Math.min(0.62, depth / Math.max(dark, 1) * 0.85 + 0.06);
    return { accent, surface: [hex(hd, sd, 0.055), hex(hd, sd * 0.92, 0.095), hex(hd, sd * 0.8, 0.165)], text: hex(ha, 0.04, 0.97), muted: hex(ha, 0.13, 0.72), light: undefined };
}
