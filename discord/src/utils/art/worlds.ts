/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { FAMILIES } from "./families.data";
import { mix } from "./kit";

/*
 * What each painted pack is made of, and every color in it. The symbol in the middle is always the usual one for that
 * button, a phone for calls and a camera for video, so nothing has to be guessed. The pack is in the shape, the
 * material and the color around it
 */
export interface Finish { colors: [name: string, hex: string][]; box?: string; body(d: string, c: string[], i: number): string; /** Whose symbols it uses */ from?: string; }
type Stops = [at: number, color: string][];
const fade = (stops: Stops, angle = "x2='0.35' y2='1'", id = "g") => `<linearGradient id="${id}" x1="0" y1="0" ${angle}>${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join("")}</linearGradient>`;
const two = (a: string, b: string, id?: string) => fade([[0, a], [1, b]], undefined, id);
const G = 'fill="url(#g)"';
/** The symbol itself cut out of a material, with a line around it so it holds on any background. All but a few packs are made like this */
const made = (d: string, inside: string, edge: string, { size = 86, x = 50, y = 50, w = 6 }: { size?: number; x?: number; y?: number; w?: number; } = {}) =>
    `${symbol(d, size, x, y, edge, w)}<mask id="m">${symbol(d, size, x, y, "#fff")}</mask><g mask="url(#m)">${inside}</g>`;
const ALL = `<rect width="100" height="100" ${G}/>`;
/** The same scattered spots for the same button every time */
const spots = (n: number, i: number, draw: (x: number, y: number, k: number) => string) => Array.from({ length: n }, (_, j) => { const r = (q: number) => { const v = Math.sin((i + 1) * 12.9898 + j * 78.233 + q * 37.719) * 43758.5453; return v - Math.floor(v); }; return draw(Math.round(8 + r(1) * 84), Math.round(8 + r(2) * 84), r(3)); }).join("");
const HEART = "M0 9C-9 3-10-2-10-4-10-8-7-10-4-10-2-10 0-8 0-6 0-8 2-10 4-10 7-10 10-8 10-4 10-2 9 3 0 9Z", SPARK = "M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z";
const put = (path: string, x: number, y: number, k: number, fill: string, more = "") => `<path d="${path}" transform="translate(${x} ${y}) scale(${k})" fill="${fill}" ${more}/>`;
/** Polished metal: a bright sky, a hard horizon and the glow of the ground, with light along the top edge */
const metal = (a: string, b: string, c: string): Finish["body"] => (d, [x = a, y = b, z = c]) => fade([[0, x], [0.36, y], [0.5, z], [0.56, y], [0.84, x], [1, y]], "x2='0.12' y2='1'") + made(d, `${ALL}<g opacity="0.75">${symbol(d, 86, 50, 51.6, x)}</g><g>${symbol(d, 86, 50, 53.4, "url(#g)")}</g>`, mix(z, "#000000", 0.55));
/** A cut stone: flat faces, each catching the light its own way */
const jewel: Finish["body"] = (d, [a, b, c], i) => made(d, [[0, 0, 38, 0, 30, 34, 0, 26], [38, 0, 74, 0, 62, 30, 30, 34], [74, 0, 100, 0, 100, 30, 62, 30], [0, 26, 30, 34, 22, 66, 0, 70], [30, 34, 62, 30, 72, 62, 22, 66], [62, 30, 100, 30, 100, 64, 72, 62], [0, 70, 22, 66, 34, 100, 0, 100], [22, 66, 72, 62, 66, 100, 34, 100], [72, 62, 100, 64, 100, 100, 66, 100]]
    .map((q, k) => `<path d="M${q.join(" ")}Z" fill="${[mix(a, b, 0.25), a, mix(b, a, 0.4), b, mix(a, b, 0.55), mix(b, c, 0.35), mix(b, c, 0.6), b, c][(k + i) % 9]}"/>`).join("") + '<path d="M30 34 62 30 72 62 22 66Z" fill="#fff" opacity="0.16"/>', mix(c, "#000000", 0.45)) + put(SPARK, 80, 18, 1.1, "#ffffff");
/** Ears that fit on top of anything */
const eared = (ears: string, inner: string): Finish["body"] => (d, [a, b, c, e], i) => `${two(mix(a, "#ffffff", 0.35), a)}<g stroke="${e}" stroke-width="4" stroke-linejoin="round"><path d="${ears}" fill="${a}"/></g><path d="${inner}" fill="${b}"/>` + made(d, `${ALL}${spots(3, i, (x, y, k) => `<circle cx="${x}" cy="${y}" r="${6 + k * 7}" fill="${c}" opacity="0.55"/>`)}`, e, { size: 74, y: 61 });
const FLOWERS = ["#ff8fc0", "#ffd45e", "#a58bff", "#ff8a6b", "#7cc7ff", "#ffffff"];

const FINISH: Record<string, Finish> = {
    gold: { from: "stars", colors: [["Shine", "#fff3b8"], ["Gold", "#f2b632"], ["Shade", "#8d4f0a"]], body: metal("", "", "") },
    silver: { from: "stars", colors: [["Shine", "#ffffff"], ["Silver", "#b4bdcb"], ["Shade", "#4c5668"]], body: metal("", "", "") },
    bronze: { from: "stars", colors: [["Shine", "#ffd7a8"], ["Bronze", "#c1733a"], ["Shade", "#55260f"]], body: metal("", "", "") },
    ruby: { from: "solid", colors: [["Light", "#ff8fa3"], ["Ruby", "#e0193f"], ["Deep", "#75061f"]], body: jewel },
    emerald: { from: "solid", colors: [["Light", "#9bf5c4"], ["Emerald", "#17b46b"], ["Deep", "#04563a"]], body: jewel },
    sapphire: { from: "solid", colors: [["Light", "#a5cdff"], ["Sapphire", "#2a6be8"], ["Deep", "#0c2a7d"]], body: jewel },
    amethyst: { from: "solid", colors: [["Light", "#e3c4ff"], ["Amethyst", "#9a4bea"], ["Deep", "#46138a"]], body: jewel },
    // Milky, with every color drifting through
    opal: { from: "solid", colors: [["Milk", "#f6f3ff"], ["Pink", "#ffb3d9"], ["Blue", "#9fdcff"], ["Green", "#b9f7d0"]], body: (d, [a, b, c, e], i) => `<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>` + made(d, `<rect width="100" height="100" fill="${a}"/><g filter="url(#f)">${spots(9, i, (x, y, k) => `<circle cx="${x}" cy="${y}" r="${13 + k * 9}" fill="${[b, c, e, "#ffe9a8", "#cdb6ff"][Math.floor(k * 5)]}"/>`)}</g>${spots(6, i + 3, (x, y) => put(SPARK, x, y, 0.45, "#ffffff"))}`, "#6a5f8c", { w: 5 }) },
    // A night sky inside, and a star that got out
    stars: { from: "solid", colors: [["Star", "#ffe37a"], ["Star, lower half", "#ffb01f"], ["Line", "#5b3200"]], body: (d, [a, b, c], i) => two(a, b) + made(d, `${ALL}${spots(7, i, (x, y, k) => put(SPARK, x, y, 0.5 + k * 0.7, "#ffffff"))}`, c) + `<path d="M84 1 89 11 100 12.5 92 20 94 31 84 25.5 74 31 76 20 68 12.5 79 11Z" fill="${a}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>` },
    hearts: { from: "solid", colors: [["Pink", "#ffa9d0"], ["Deeper pink", "#ff5f9f"], ["Small hearts", "#ffffff"], ["Line", "#8e1f56"]], body: (d, [a, b, c, e], i) => two(a, b) + made(d, `${ALL}${spots(6, i, (x, y, k) => put(HEART, x, y, 0.55 + k * 0.35, c, 'opacity="0.85"'))}`, e) + put(HEART, 85, 15, 1.35, b, `stroke="${e}" stroke-width="2.6" stroke-linejoin="round"`) },
    // Baked, with chocolate chips and a bite taken out
    cookies: { from: "solid", colors: [["Dough", "#f0bd74"], ["Baked edge", "#b8702f"], ["Chocolate", "#4a2412"]], body: (d, [a, b, c], i) => `<radialGradient id="g" cx="0.45" cy="0.4" r="0.7"><stop stop-color="${mix(a, "#ffffff", 0.25)}"/><stop offset="0.6" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>` + made(d, `${ALL}${spots(15, i, (x, y, k) => `<circle cx="${x}" cy="${y}" r="${3.4 + k * 3}" fill="${c}"/><circle cx="${x - 1}" cy="${y - 1.4}" r="1" fill="#ffffff" opacity="0.5"/>`)}`, mix(b, "#2a1005", 0.55)) },
    // A leafy green symbol, each with a flower of its own
    garden: { from: "solid", colors: [["Leaves, light", "#b8ec92"], ["Leaves, dark", "#3f9d58"], ["Middle of the flowers", "#ffcf3f"], ["Line", "#174a2a"]], body: (d, [a, b, c, e], i) => { const f = FLOWERS[i % 6], n = [5, 6, 8, 5, 7, 9][i % 6]; return two(a, b) + made(d, `${ALL}<path d="M-5 76Q30 60 52 84T105 70M-5 44Q26 30 50 50T105 34" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.4"/>`, e) + `<g transform="translate(80 21)" stroke="${e}" stroke-width="2">${Array.from({ length: n }, (_, k) => `<ellipse cy="-11" rx="${28 / n + 1.6}" ry="8.5" transform="rotate(${k * 360 / n})" fill="${f}"/>`).join("")}<circle r="5.5" fill="${c}"/></g>`; } },
    bunny: { from: "solid", colors: [["Fur", "#fff1f6"], ["Ears and nose", "#ffb0cb"], ["Patches", "#ffd9e6"], ["Line", "#7a4a63"]], body: eared("M36 34Q18 4 30 2 43 2 46 32ZM54 32Q57 2 70 2 82 4 64 34Z", "M38 28Q27 9 32 7.5 38 8 42 27ZM58 27Q62 8 68 7.5 73 9 62 28Z") },
    cat: { from: "solid", colors: [["Fur", "#8d8798"], ["Ears", "#ffb3c7"], ["Patches", "#c9c4d3"], ["Line", "#26222f"]], body: eared("M20 38 24 5 46 26ZM54 26 76 5 80 38Z", "M27 28 29 14 38 23ZM62 23 71 14 73 28Z") },
    // Wet, with drops running down and falling off
    rain: { from: "solid", colors: [["Sky", "#c8ecff"], ["Water", "#3d8fe0"], ["Line", "#123a6b"]], body: (d, [a, b, c], i) => two(a, b) + made(d, `${ALL}${spots(9, i, (x, y, k) => `<path d="M${x} ${y - 9}Q${x + 5} ${y} ${x + 4} ${y + 2} ${x} ${y + 7} ${x - 4} ${y + 2} ${x - 5} ${y} ${x} ${y - 9}Z" fill="#ffffff" opacity="${(0.35 + k * 0.5).toFixed(2)}"/>`)}`, c, { size: 76, y: 42 }) + [[24, 86, 1], [52, 91, 1.2], [79, 84, 0.9]].map(([x, y, k]) => `<path d="M0-10Q7 0 5 4 0 9-5 4-7 0 0-10Z" transform="translate(${x} ${y}) scale(${k})" fill="${b}" stroke="${c}" stroke-width="2.2"/>`).join("") },
    // Moon rock, and the moon behind it
    lunar: { from: "solid", colors: [["Moonlight", "#f7f1ff"], ["Shade", "#9d8fd6"], ["Craters", "#8274bf"], ["Line", "#211a45"]], body: (d, [a, b, c, e], i) => `<path d="M70 2A27 27 0 1 0 98 38 23 23 0 0 1 70 2Z" transform="translate(4 -1)" fill="#ffe08a" stroke="${e}" stroke-width="3"/>${fade([[0, a], [0.55, mix(a, b, 0.4)], [1, b]])}` + made(d, `${ALL}${spots(8, i, (x, y, k) => `<circle cx="${x}" cy="${y}" r="${3 + k * 6}" fill="${c}" opacity="0.5"/><path d="M${x - 3 - k * 6} ${y}a${3 + k * 6} ${3 + k * 6} 0 0 0 ${6 + k * 12} 0" fill="#ffffff" opacity="0.4"/>`)}`, e, { size: 74, x: 41, y: 60 }) },
    // Lacquer with gold rivets, before a rising sun
    samurai: { from: "geometric", colors: [["Sun", "#e8283c"], ["Lacquer", "#2a2f45"], ["Gold", "#f3c766"], ["Line", "#0c0e18"]], body: (d, [a, b, c, e]) => `<circle cx="50" cy="50" r="49" fill="${a}"/>${two(mix(b, "#ffffff", 0.24), b)}` + symbol(d, 74, 50, 50, c, 11) + made(d, `${ALL}${Array.from({ length: 4 }, (_, k) => `<path d="M0 ${20 + k * 21}H100" stroke="${c}" stroke-width="3"/>`).join("")}`, e, { size: 74, w: 4 }) },
    // Old stone with cracks, moss and grass at its foot
    graveyard: { from: "solid", colors: [["Stone", "#b9bcc4"], ["Shade", "#62666f"], ["Moss", "#6f9b4e"], ["Line", "#1d2025"]], body: (d, [a, b, c, e], i) => two(a, b) + made(d, `${ALL}${spots(4, i, (x, y, k) => `<path d="M${x} ${y}l6 9-4 8 8 11" fill="none" stroke="${e}" stroke-width="${1.6 + k}" opacity="0.75"/>`)}${spots(8, i + 5, (x, y, k) => `<ellipse cx="${x}" cy="${y * 0.5 + 48}" rx="${5 + k * 8}" ry="${3 + k * 4}" fill="${c}" opacity="0.8"/>`)}`, e, { size: 82, y: 47 }) + `<path d="M4 99 9 84 14 95 19 80 25 96 34 86 38 97 47 83 52 96 61 85 66 97 74 81 80 96 87 86 91 96 96 83 98 99Z" fill="${c}" stroke="${e}" stroke-width="2.6" stroke-linejoin="round"/>` },
    // Nearly black, seen only by its edge, and dripping
    crimson: { from: "solid", colors: [["Edge", "#ff2a45"], ["Inside", "#1c0508"]], body: (d, [a, b]) => `${symbol(d, 80, 50, 43, a, 10)}<path d="M28 74Q30 74 30.5 82 31 92 28 92 25 92 25.5 82 26 74 28 74ZM52 78Q54.5 78 55 88 55.5 99 52 99 48.5 99 49 88 49.5 78 52 78ZM74 72Q76 72 76.5 79 77 88 74 88 71 88 71.5 79 72 72 74 72Z" fill="${a}"/>${symbol(d, 80, 50, 43, b)}` },
    // A sprite: lit from above, with a hard shadow
    arcade: { from: "pixel", colors: [["Top", "#ffef5a"], ["Middle", "#ff9b2f"], ["Bottom", "#f0356b"], ["Shadow", "#2a0f5c"]], body: (d, [a, b, c, e]) => `<linearGradient id="g" x2="0" y2="1">${[[0, a], [0.38, a], [0.38, b], [0.68, b], [0.68, c], [1, c]].map(([o, x]) => `<stop offset="${o}" stop-color="${x}"/>`).join("")}</linearGradient>${symbol(d, 88, 57, 57, e, 3)}` + made(d, ALL, e, { size: 88, x: 48, y: 48, w: 7 }) },
    // One half each, changing places in the middle
    mono: { from: "solid", colors: [["White", "#ffffff"], ["Black", "#101114"]], body: (d, [a, b]) => `<clipPath id="l"><path d="M0 0H100L0 100Z"/></clipPath><clipPath id="r"><path d="M100 0V100H0Z"/></clipPath><g clip-path="url(#l)">${symbol(d, 84, 50, 50, a, 9)}${symbol(d, 84, 50, 50, b)}</g><g clip-path="url(#r)">${symbol(d, 84, 50, 50, b, 9)}${symbol(d, 84, 50, 50, a)}</g>` },
    rainbow: { from: "solid", colors: [["First", "#ff4f6a"], ["Second", "#ffa234"], ["Third", "#ffe34d"], ["Fourth", "#3fd98b"], ["Fifth", "#3aa8ff"], ["Sixth", "#a466ff"]], body: (d, c) => fade(c.map((x, k) => [k / (c.length - 1), x]), "x2='1' y2='0.35'") + made(d, `${ALL}<path d="M0 0H100V34Q50 52 0 34Z" fill="#ffffff" opacity="0.24"/>`, "#241a3d", { w: 5 }) },
    // Clear, and only its lit edges say it's there
    glass: { from: "solid", colors: [["Glass", "#d9ecff"], ["Edge", "#ffffff"]], body: (d, [a, b]) => `${fade([[0, `${a}cc`], [0.45, `${a}3d`], [1, `${a}8c`]])}<mask id="e"><rect width="100" height="100" fill="#000"/>${symbol(d, 86, 50, 50, "#fff", 6)}${symbol(d, 80, 50, 50, "#000")}</mask><mask id="m">${symbol(d, 86, 50, 50, "#fff")}</mask><g mask="url(#m)">${ALL}<path d="M-6 58 60-8 86-8 -6 84Z" fill="${b}" opacity="0.5"/></g><rect width="100" height="100" fill="${b}" opacity="0.85" mask="url(#e)"/>` },
    // White and gold, under a halo
    heavenly: { from: "solid", colors: [["Light", "#ffffff"], ["Warm light", "#ffe9b0"], ["Halo", "#ffc93d"], ["Line", "#a8761a"]], body: (d, [a, b, c, e]) => fade([[0, a], [0.55, a], [1, b]]) + `<ellipse cx="50" cy="12" rx="31" ry="8.5" fill="none" stroke="${e}" stroke-width="9"/><ellipse cx="50" cy="12" rx="31" ry="8.5" fill="none" stroke="${c}" stroke-width="5"/>` + made(d, `${ALL}<path d="M50 20 38 100H62ZM50 20 4 92 20 100ZM50 20 96 92 80 100Z" fill="${c}" opacity="0.2"/>`, e, { size: 74, y: 61, w: 5 }) },
    // Folded paper: every crease changes its shade
    origami: { from: "geometric", colors: [["Paper", "#ff8f7a"], ["Fold", "#e2543f"], ["Back of the paper", "#ffe0d6"], ["Line", "#6e1d12"]], body: (d, [a, b, c, e], i) => made(d, [[0, 0, 100, 0, 50, 46], [100, 0, 100, 100, 50, 46], [0, 0, 50, 46, 0, 100], [0, 100, 50, 46, 58, 100], [58, 100, 50, 46, 100, 100]].map((q, k) => `<path d="M${q.join(" ")}Z" fill="${[mix(a, "#ffffff", 0.22), a, b, c, mix(a, b, 0.55)][(k + i) % 5]}"/>`).join(""), e, { w: 5 }) },
    // A signal that doesn't line up
    glitch: { from: "solid", colors: [["Front", "#ffffff"], ["Left", "#ff1f6d"], ["Right", "#12e6ff"]], body: (d, [a, b, c], i) => { const cut = 26 + i * 7 % 22; return `<clipPath id="t"><path d="M0 0H100V${cut}H0ZM0 ${cut + 16}H100V100H0Z"/></clipPath><clipPath id="s"><path d="M0 ${cut}H100V${cut + 16}H0Z"/></clipPath>${[["t", 0], ["s", 7]].map(([id, by]) => `<g clip-path="url(#${id})">${symbol(d, 80, 45 + +by, 51, b)}${symbol(d, 80, 55 + +by, 49, c)}${symbol(d, 80, 50 + +by, 50, a)}</g>`).join("")}`; } },
    neon: { box: "-3 -3 30 30", colors: [["Tube 1", "#ff3d9a"], ["Tube 2", "#36e0ff"], ["Tube 3", "#b48cff"], ["Core", "#ffffff"]], body: (d, c, i) => { const x = c[i % 3], line = (color: string, w: number, more = "") => symbol(d, 24, 12, 12, color).replace(/stroke-width="[^"]*"/g, `stroke-width="${w}"`).replace("<g ", `<g ${more} `); return `<filter id="f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>${line(x, 4, 'filter="url(#f)"')}${line(x, 2.6)}${line(c[3], 0.95)}`; } }
};
/** One of the ordinary symbols, `size` wide with its middle at x, y */
function symbol(d: string, size: number, x: number, y: number, color: string, line = 0) {
    const [box, ...body] = d.split("|"), [l, t, w, h] = box.split(" ").map(Number), k = size / Math.max(w, h);
    return `<g transform="translate(${x - (l + w / 2) * k} ${y - (t + h / 2) * k}) scale(${k})" fill="${color}"${line ? ` stroke="${color}" stroke-width="${line / k}" stroke-linejoin="round"` : ""}>${body.join("|").replace(/#000\b/g, color)}</g>`;
}
/** Only the line around a filled symbol, with nothing inside */
export const contour = (d: string) => {
    const [box, ...body] = d.split("|"), b = body.join("|");
    return `<mask id="m"><rect x="-24" y="-24" width="304" height="304" fill="#000"/><g stroke="#fff" stroke-width="27" stroke-linejoin="round">${b.replace(/#000\b/g, "#fff")}</g>${b}</mask><rect x="-24" y="-24" width="304" height="304" mask="url(#m)"/>|${box}`;
};
export const finishOf = (id: string): Finish | undefined => FINISH[id];
/** Drawn in its own colors. Anything you picked takes the place of that one color */
export const paintedIcon = (id: string, i: number, mine: string[] = []): [box: string, body: string] => {
    const f = FINISH[id], d = FAMILIES[f.from ?? id]?.[i] ?? "";
    return [f.box ?? "0 0 100 100", f.body(d, f.colors.map(([, hex], n) => mine[n] || hex), i)];
};
