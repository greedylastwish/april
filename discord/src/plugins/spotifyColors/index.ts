/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { borrowColors } from "@plugins/lunarLook";
import { now, on } from "@utils/fatalSpotify";
import definePlugin, { OptionType, type PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.FatalSpotifyAPI as PluginNative<typeof import("../_api/fatalSpotify/native")>;
const settings = definePluginSettings({
    paused: { type: OptionType.BOOLEAN, displayName: "Own colors while paused", description: "Go back to your theme's own colors while the music is paused", default: true, onChange: () => { last = ""; update(); } },
    soft: { type: OptionType.SELECT, displayName: "Strength", description: "How strong the colors are", options: [{ label: "As on the cover", value: 1, default: true }, { label: "Softer", value: 0.6 }, { label: "Stronger", value: 1.35 }], onChange: () => { last = ""; found.clear(); update(); } }
});
const found = new Map<string, string[]>();

/** The two colors a cover is remembered by: the strongest, and the strongest one that's clearly different */
export function pickColors(px: Uint8ClampedArray, force = 1): string[] | undefined {
    const bins = Array.from({ length: 24 }, () => ({ weight: 0, x: 0, y: 0, s: 0, l: 0 }));
    let grey = 0, all = 0;
    for (let i = 0; i < px.length; i += 4) {
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
        all++;
        // Black, white and grey aren't what anyone would call its color
        if (s < 0.16 || l < 0.1 || l > 0.94) { grey++; continue; }
        const h = (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6 * 60, w = s * (1 - Math.abs(l - 0.52)), bin = bins[Math.floor(h / 15) % 24];
        bin.weight += w; bin.x += Math.cos(h / 57.2958) * w; bin.y += Math.sin(h / 57.2958) * w; bin.s += s * w; bin.l += l * w;
    }
    const best = bins.map((b, i) => ({ ...b, i })).filter(b => b.weight > 0).sort((a, b) => b.weight - a.weight);
    if (!best.length || grey > all * 0.985) return ["#e8e8ee", "#8f90a0"];
    const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b)), first = best[0], second = best.find(b => apart(b.i, first.i) >= 3 && b.weight > first.weight * 0.12);
    const hex = (b: typeof first, lift: number) => {
        const h = (Math.atan2(b.y, b.x) * 57.2958 + 360) % 360, s = Math.min(1, Math.max(0.34, b.s / b.weight) * force), l = Math.min(0.78, Math.max(0.58, b.l / b.weight) + lift), a = s * Math.min(l, 1 - l);
        return `#${[0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }).join("")}`;
    };
    return [hex(first, 0), second ? hex(second, 0) : hex(first, 0.14)];
}
async function colorsOf(cover: string) {
    const had = found.get(cover);
    if (had) return had;
    const data = await Native.getCover(cover);
    if (!data) return;
    const picture = await createImageBitmap(new Blob([data as any])), canvas = new OffscreenCanvas(40, 40), c = canvas.getContext("2d", { willReadFrequently: true })!;
    c.drawImage(picture, 0, 0, 40, 40);
    picture.close();
    const got = pickColors(c.getImageData(0, 0, 40, 40).data, settings.store.soft as number);
    if (got) { found.set(cover, got); if (found.size > 60) found.delete(found.keys().next().value!); }
    return got;
}

let last = "", stop: (() => void) | undefined, running = false;
async function update() {
    const { song, playing } = now, cover = running && song?.cover && (playing || !settings.store.paused) ? song.cover : "";
    if (cover === last) return;
    last = cover;
    if (!cover) return borrowColors();
    const got = await colorsOf(cover).catch(() => undefined);
    // By now it can be another song already
    if (last === cover) borrowColors(got);
}
export default definePlugin({
    name: "SpotifyColors",
    description: "Your theme takes on the colors of the album cover while a song plays. Your own colors come back afterwards",
    tags: ["Appearance", "Media"],
    searchTerms: ["spotify", "album art", "cover", "accent", "gradient", "adaptive theme"],
    authors: [{ name: "Fatal", id: 0n }],
    dependencies: ["FatalSpotifyAPI"],
    settings,
    start() { running = true; stop = on(["song", "state"], update); void update(); },
    stop() { running = false; stop?.(); last = ""; borrowColors(); }
});
