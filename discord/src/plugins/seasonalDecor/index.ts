/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { CHARM_SETS, charmUrl } from "@utils/art/charms";
import { motifUrl } from "@utils/lunarMotifs";
import { setVar } from "@utils/lunarRoot";
import definePlugin, { OptionType } from "@utils/types";

import { borderArt, BORDERS, packArt, PACKS } from "./packs";

/** What hangs from the top of the window: a name, the shapes on the string and their colors. No colors means your theme's */
export const GARLANDS: Record<string, [string, string[], string[]?]> = {
    lights: ["Fairy lights", []], lanterns: ["Paper lanterns", ["lantern"], ["#e9694a", "#f0a63f", "#dd4f58"]], flowers: ["Blossoms", ["blossom", "petal", "blossom"]], stars: ["Moons and stars", ["moon", "star", "spark"]], hearts: ["Hearts", ["heart"], ["#e5667f", "#f0a0ae"]],
    leaves: ["Autumn leaves", ["maple", "leaf"], ["#d9822b", "#b8452d", "#e0b04a"]], bows: ["Bows", ["bow"]], bats: ["Bats and pumpkins", ["bat", "pumpkin", "bat", "ghost"], ["#8d6bb8", "#e88a35", "#6f5a93", "#d8d4ea"]], flakes: ["Snowflakes", ["flake"]], gems: ["Crystals", ["gem", "diamond"]], bells: ["Bells and stars", ["bell", "star"], ["#e0b04a", "#d9544f"]],
    ...Object.fromEntries(Object.entries(CHARM_SETS).map(([id, [name, ids]]) => [id, [name, ids] as [string, string[]]]))
};
const MOVED: Record<string, string> = { spooky: "bats", moons: "stars" };

const settings = definePluginSettings({
    corner: {
        type: OptionType.SELECT, description: "Corner ornaments",
        options: [{ label: "None", value: "none", default: true }, ...Object.entries(PACKS).map(([value, [label]]) => ({ label, value }))], onChange: () => draw()
    },
    spot: {
        type: OptionType.SELECT, description: "Where the corners sit", onChange: () => draw(),
        options: [{ label: "Behind the chat", value: "behind", default: true }, { label: "In front of the chat", value: "front" }, { label: "Around the whole window", value: "window" }, { label: "On the channel list", value: "list" }, { label: "On the member list", value: "members" }, { label: "Window and chat", value: "all" }]
    },
    tints: { type: OptionType.STRING, description: "Two hex colors for corners and strips, with a comma between. Empty keeps their own", default: "", onChange: () => draw() },
    cornerSize: { type: OptionType.SLIDER, description: "How big the corners are, in pixels", markers: [60, 100, 140, 200, 260], default: 160, stickToMarkers: false, onChange: () => tune() },
    cornerAlpha: { type: OptionType.SLIDER, description: "How visible the corners are, in percent", markers: [10, 25, 45, 70, 100], default: 85, stickToMarkers: false, onChange: () => tune() },
    border: { type: OptionType.SELECT, description: "A strip along the top of the chat, behind the text", options: [{ label: "None", value: "none", default: true }, ...Object.entries(BORDERS).map(([value, [label]]) => ({ label, value }))], onChange: () => draw() },
    borderSize: { type: OptionType.SLIDER, description: "How tall that strip is, in pixels", markers: [14, 20, 26, 36, 48], default: 26, stickToMarkers: false, onChange: () => tune() },
    themed: { type: OptionType.BOOLEAN, description: "Paint corners and strips in your theme's colors instead of their own", default: false, onChange: () => draw() },
    corners: { type: OptionType.SELECT, description: "Which corners", options: [{ label: "All four", value: "all", default: true }, { label: "Top two", value: "top" }, { label: "Bottom two", value: "bottom" }, { label: "Right side", value: "right" }, { label: "Two across from each other", value: "cross" }], onChange: () => draw() },
    kind: {
        type: OptionType.SELECT, description: "What hangs from the top of the window",
        options: [{ label: "Nothing", value: "none" }, { label: "Whatever suits the time of year", value: "auto", default: true }, ...Object.entries(GARLANDS).map(([value, [label]]) => ({ label, value }))], onChange: () => draw()
    }
});

const BULBS = ["#e86a5e", "#eebf57", "#62bb7d", "#5aa7de", "#b088d6"];
let running = false;
let string: HTMLElement | undefined;
let timer: ReturnType<typeof setInterval> | undefined;

export function season(month = new Date().getMonth() + 1) {
    return month === 12 || month === 1 ? "lights" : month === 2 ? "hearts" : month === 10 ? "bats" : month >= 3 && month <= 5 ? "flowers" : month === 9 || month === 11 ? "leaves" : "stars";
}

export function garland(kind: string, count: number) {
    const [, shapes, colors] = GARLANDS[kind] ?? GARLANDS[MOVED[kind]] ?? GARLANDS.lights, el = document.createElement("div");
    el.className = `lunar-decor lunar-decor-${shapes.length ? "shapes" : "lights"}`;
    for (let i = 0; i < count; i++) {
        const bit = document.createElement("i");
        bit.style.cssText = `--drop:${[4, 11, 14, 11][i % 4]}px;--bulb:${BULBS[i % BULBS.length]};animation-delay:${i % 4 * -0.6}s`;
        if (CHARM_SETS[kind]) bit.style.cssText += `;width:22px;height:22px;background:${charmUrl(shapes[i % shapes.length])} center / contain no-repeat`;
        else if (shapes.length) {
            const art = motifUrl(shapes[i % shapes.length]);
            bit.style.cssText += `;background:${colors?.[i % colors.length] ?? `var(--lunar-${i % 2 ? "b" : "a"})`};mask:${art} center / contain no-repeat`;
        }
        el.append(bit);
    }
    return el;
}

/** Where the corners can sit: whose corners, and whether they go behind what's in there */
const CHAT = '[class*="page_"][data-collapsed]';
const SPOTS: Record<string, [at: string, front?: true][]> = {
    behind: [[CHAT]], front: [[CHAT, true]], window: [["body", true]], list: [['[class*="sidebarList_"]', true]], members: [['[class*="membersWrap_"]', true]], all: [[CHAT], ["body", true]]
};
/** Discord swaps its panels when you move around, so this looks again now and then */
function place() {
    const { corner = "none", corners: which, border = "none", spot = "behind" } = settings.store, strip = running && BORDERS[border] ? border : "", art = running && PACKS[corner];
    const want = new Map<Element, string>();
    if (art) for (const [at, front] of SPOTS[spot] ?? SPOTS.behind) for (const host of document.querySelectorAll(at)) want.set(host, `${front ? "front" : "behind"}${host === document.body ? " window" : at === CHAT ? "" : " list"}`);
    // The strip always belongs to the chat
    if (strip) for (const host of document.querySelectorAll(CHAT)) if (!want.has(host)) want.set(host, "strip");
    for (const old of document.querySelectorAll<HTMLElement>(".lunar-corners")) if (!want.has(old.parentElement!)) old.remove();
    for (const [host, way] of want) {
        const own = [...host.children].find(c => c.classList.contains("lunar-corners")) as HTMLElement | undefined, chat = strip && host.matches(CHAT), now = [corner, which, way, chat && strip].join();
        if (own?.dataset.kind === now) continue;
        own?.remove();
        const el = document.createElement("div");
        el.className = "lunar-corners";
        el.dataset.kind = now;
        el.dataset.way = way;
        el.setAttribute("aria-hidden", "true");
        if (chat) el.append(document.createElement("b"));
        if (art && way !== "strip") for (const at of which === "top" ? ["tl", "tr"] : which === "bottom" ? ["bl", "br"] : which === "right" ? ["tr", "br"] : which === "cross" ? ["tl", "br"] : ["tl", "tr", "bl", "br"]) {
            const piece = document.createElement("i");
            piece.dataset.at = at;
            el.append(piece);
        }
        // Lists aren't always a frame for what's placed inside them
        if (host !== document.body && getComputedStyle(host).position === "static") (host as HTMLElement).style.position = "relative";
        if (way.startsWith("front")) host.append(el); else host.prepend(el);
    }
}
function tune() {
    setVar("--lunar-corner-size", running ? `${settings.store.cornerSize}px` : null);
    setVar("--lunar-border-size", running ? `${settings.store.borderSize ?? 26}px` : null);
    setVar("--lunar-corner-alpha", running ? `${settings.store.cornerAlpha / 100}` : null);
}
function draw() {
    string?.remove();
    string = undefined;
    clearInterval(timer);
    timer = undefined;
    const { kind = "auto", corner = "none", border = "none", themed = false, tints = "" } = settings.store, paint = themed || tints;
    setVar("--lunar-corner-art", running && PACKS[corner] ? packArt(corner, paint)! : null);
    setVar("--lunar-border-art", running && BORDERS[border] ? borderArt(border, paint)! : null);
    tune();
    place();
    if (!running) return;
    if (PACKS[corner] || BORDERS[border]) timer = setInterval(() => { if (!document.hidden) place(); }, 1500);
    if (kind !== "none") document.body.append(string = garland(kind === "auto" ? season() : kind, 26));
}

const recolor = () => { if (settings.store.themed) draw(); };

export default definePlugin({
    name: "SeasonalDecor",
    hidden: true,
    description: `Decorations: ${Object.keys(PACKS).length} sets of corner ornaments and ${Object.keys(BORDERS).length} borders that sit behind the chat, and garlands along the top of the window`,
    tags: ["Fun", "Appearance"],
    authors: [{ name: "Fatal", id: 0n }],
    enabledByDefault: true,
    settings,

    start() {
        running = true;
        draw();
        window.addEventListener("lunar-colors", recolor);
    },

    stop() {
        running = false;
        window.removeEventListener("lunar-colors", recolor);
        draw();
    }
});
