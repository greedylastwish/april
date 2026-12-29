/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Keeps hover text readable. A theme, a look, transparency and your own colors can each change the box or the letters, so
 * no fixed pair of colors is right for all of them. Each label is looked at once, when it appears: its box is made nearly
 * solid, and letters that don't stand out from what's really behind them get a color that does.
 */

type Rgba = [r: number, g: number, b: number, a: number];
/** Easy to read by the usual rule. Below it, the letters are changed */
const ENOUGH = 4.5;
const DARK: Rgba = [16, 17, 20, 1], WHITE: Rgba = [255, 255, 255, 1];
const COLOR = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^()]*\)|#[\da-f]{3,8}\b/gi;

let probe: CanvasRenderingContext2D | null | undefined;
function read(color: string): Rgba {
    const plain = /^rgba?\(([^)]+)\)$/.exec(color)?.[1].match(/[\d.]+/g)?.map(Number);
    if (plain) return [plain[0], plain[1], plain[2], plain[3] ?? 1];
    const mixed = /^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([\d.]+))?\)$/.exec(color);
    if (mixed) return [+mixed[1] * 255, +mixed[2] * 255, +mixed[3] * 255, +(mixed[4] ?? 1)].map((v, i) => i < 3 ? Math.min(255, Math.max(0, v)) : v) as Rgba;
    // Anything else is painted on one dot and read back
    probe ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    if (!probe) return [0, 0, 0, 0];
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#0000";
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
}
const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
const light = (c: Rgba) => [0, 1, 2].reduce((sum, i) => { const v = c[i] / 255; return sum + (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]; }, 0);
const apart = (a: Rgba, b: Rgba) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Against the worst spot, since a gradient can be light on one side and dark on the other */
const worst = (ink: Rgba, spots: Rgba[]) => Math.min(...spots.map(s => apart(over(ink, s), s)));

/** Every color a box can have, over what's under it. Pictures can't be read, so they don't count */
function spotsOf(css: CSSStyleDeclaration, under: Rgba[]): Rgba[] {
    const flat = read(css.backgroundColor), base = under.map(u => over(flat, u));
    const drawn = css.backgroundImage.includes("gradient") && css.backgroundClip !== "text" ? (css.backgroundImage.match(COLOR) ?? []).slice(0, 12).map(read) : [];
    return drawn.length ? drawn.flatMap(d => base.map(b => over(d, b))).slice(0, 24) : base;
}
const written = (el: Element) => [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.nodeValue!.trim());

export function makeReadable(tip: HTMLElement) {
    const css = getComputedStyle(tip), page = getComputedStyle(document.documentElement);
    const behind = read(page.getPropertyValue("--t-solid").trim() || page.getPropertyValue("--background-surface-high").trim() || "#1e1f24");
    const floor: Rgba = behind[3] ? [behind[0], behind[1], behind[2], 1] : [30, 31, 36, 1];

    // april's own blossom label has no box on purpose, and brings its own edge
    if (tip.querySelector(".fatal-april-tip")) return;
    const flat = read(css.backgroundColor);
    if (flat[3] < 0.94) {
        // A box that's mostly its own color keeps it. A nearly clear one takes the theme's
        const [r, g, b] = (flat[3] > 0.4 ? flat : over(flat, floor)).map(Math.round);
        tip.style.setProperty("background-color", `rgb(${r} ${g} ${b} / 96%)`, "important");
    }

    const seen = new Map<Element, Rgba[]>([[tip, spotsOf(getComputedStyle(tip), [floor])]]);
    const under = (el: Element): Rgba[] => {
        const known = seen.get(el);
        if (known) return known;
        const spots = spotsOf(getComputedStyle(el), under(el.parentElement!));
        seen.set(el, spots);
        return spots;
    };
    for (const el of [tip, ...tip.querySelectorAll<HTMLElement>("*")].slice(0, 80)) {
        if (!written(el)) continue;
        const own = getComputedStyle(el), spots = under(el);
        // Letters filled with a gradient are clear themselves
        if (own.backgroundClip === "text" || own.webkitTextFillColor !== own.color) continue;
        if (worst(read(own.color), spots) >= ENOUGH) continue;
        const [dark, white] = [worst(DARK, spots), worst(WHITE, spots)], ink = dark > white ? "#101114" : "#ffffff";
        el.style.setProperty("color", ink, "important");
        // On a gradient that runs from light to dark neither is right everywhere, so the letters get an edge
        if (Math.max(dark, white) < ENOUGH) el.style.setProperty("text-shadow", dark > white ? "0 0 3px #fff, 0 0 2px #fff" : "0 0 3px #000, 0 0 2px #000, 0 1px 2px #000", "important");
    }
}

/** lunar.css starts an animation that does nothing on each label, so there's nothing to watch while none is open */
function onStart(e: AnimationEvent) {
    if (e.animationName !== "april-label" || !(e.target instanceof HTMLElement)) return;
    const tip = e.target.closest<HTMLElement>('[class*="tooltip_"]');
    if (tip) try { makeReadable(tip); } catch { /* It stays as the theme has it */ }
}
export const watchTips = () => document.addEventListener("animationstart", onStart, true);
export const leaveTips = () => document.removeEventListener("animationstart", onStart, true);
