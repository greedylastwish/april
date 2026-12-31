/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { CHARM_SETS, charmUrl } from "@utils/art/charms";
import { motifUrl } from "@utils/lunarMotifs";
import definePlugin, { OptionType } from "@utils/types";

/** What hangs from the top of the window: a name, the shapes on the string and their colors. No colors means your theme's */
export const GARLANDS: Record<string, [string, string[], string[]?]> = {
    lights: ["Fairy lights", []], lanterns: ["Paper lanterns", ["lantern"], ["#e9694a", "#f0a63f", "#dd4f58"]], flowers: ["Blossoms", ["blossom", "petal", "blossom"]], stars: ["Moons and stars", ["moon", "star", "spark"]], hearts: ["Hearts", ["heart"], ["#e5667f", "#f0a0ae"]],
    leaves: ["Autumn leaves", ["maple", "leaf"], ["#d9822b", "#b8452d", "#e0b04a"]], bows: ["Bows", ["bow"]], bats: ["Bats and pumpkins", ["bat", "pumpkin", "bat", "ghost"], ["#8d6bb8", "#e88a35", "#6f5a93", "#d8d4ea"]], flakes: ["Snowflakes", ["flake"]], gems: ["Crystals", ["gem", "diamond"]], bells: ["Bells and stars", ["bell", "star"], ["#e0b04a", "#d9544f"]],
    ...Object.fromEntries(Object.entries(CHARM_SETS).map(([id, [name, ids]]) => [id, [name, ids] as [string, string[]]]))
};
const MOVED: Record<string, string> = { spooky: "bats", moons: "stars" };

const settings = definePluginSettings({
    kind: {
        type: OptionType.SELECT, description: "What hangs from the top of the window",
        options: [{ label: "Nothing", value: "none" }, { label: "Whatever suits the time of year", value: "auto", default: true }, ...Object.entries(GARLANDS).map(([value, [label]]) => ({ label, value }))], onChange: () => draw()
    },
    garlandSize: { type: OptionType.SLIDER, description: "How big each piece is, in percent", markers: [60, 100, 140, 180], default: 100, stickToMarkers: false, onChange: () => draw() },
    garlandCount: { type: OptionType.SLIDER, description: "How many pieces are on it", markers: [10, 18, 26, 34, 44], default: 26, stickToMarkers: false, onChange: () => draw() },
    garlandMove: { type: OptionType.BOOLEAN, description: "Sway gently", default: true, onChange: () => draw() }
});

const BULBS = ["#e86a5e", "#eebf57", "#62bb7d", "#5aa7de", "#b088d6"];
let running = false;
let string: HTMLElement | undefined;

export function season(month = new Date().getMonth() + 1) {
    return month === 12 || month === 1 ? "lights" : month === 2 ? "hearts" : month === 10 ? "bats" : month >= 3 && month <= 5 ? "flowers" : month === 9 || month === 11 ? "leaves" : "stars";
}

export function garland(kind: string, count: number) {
    const [, shapes, colors] = GARLANDS[kind] ?? GARLANDS[MOVED[kind]] ?? GARLANDS.lights, el = document.createElement("div");
    el.className = `lunar-decor lunar-decor-${shapes.length ? "shapes" : "lights"}`;
    // Every piece hangs where the string is: the string dips between two pins, and pieces follow it
    for (let i = 0; i < count; i++) {
        const bit = document.createElement("i"), dip = Math.sin((i % 4 + 0.5) / 4 * Math.PI);
        bit.style.cssText = `--drop:${(dip * 11 - 1).toFixed(1)}px;--tilt:${((i % 4 - 1.5) * -4).toFixed(0)}deg;--bulb:${BULBS[i % BULBS.length]};--wait:${(i * -0.73 % 4).toFixed(2)}s`;
        if (CHARM_SETS[kind]) bit.style.cssText += `;width:calc(22px * var(--gs, 1));height:calc(22px * var(--gs, 1));background:${charmUrl(shapes[i % shapes.length])} center / contain no-repeat`;
        else if (shapes.length) {
            const art = motifUrl(shapes[i % shapes.length]);
            bit.style.cssText += `;background:${colors?.[i % colors.length] ?? `var(--lunar-${i % 2 ? "b" : "a"})`};mask:${art} center / contain no-repeat`;
        }
        el.append(bit);
    }
    el.style.setProperty("--span", `${400 / count}%`);
    return el;
}

function draw() {
    string?.remove();
    string = undefined;
    if (!running) return;
    const { kind = "auto", garlandSize = 100, garlandCount = 26, garlandMove = true } = settings.store;
    if (kind === "none") return;
    string = garland(kind === "auto" ? season() : kind, garlandCount);
    string.style.setProperty("--gs", `${garlandSize / 100}`);
    if (!garlandMove) string.dataset.still = "";
    document.body.append(string);
}

export default definePlugin({
    name: "SeasonalDecor",
    hidden: true,
    description: "Garlands along the top of the window",
    tags: ["Fun", "Appearance"],
    authors: [{ name: "april", id: 0n }],
    settings,

    start() {
        running = true;
        draw();
    },

    stop() {
        running = false;
        draw();
    }
});
