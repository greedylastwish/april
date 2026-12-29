/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { FAMILIES } from "./families.data";
import { GLASS } from "./icons";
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
/** The symbol with a line around it */
const edged = (d: string, size: number, x: number, y: number, color: string, w: number) => symbol(d, size, x, y, color, w);
/** Two copies a little apart leave a lit and a dark rim, the way light falls on something raised */
const raised = (d: string, size: number, x: number, y: number, light: string, dark: string, face: string, by: number) => symbol(d, size, x - by, y - by, light) + symbol(d, size, x + by, y + by, dark) + symbol(d, size, x, y, face);
const HEADS = [
    // Cat, bear, bunny, fox
    '<path d="M12 6 34 22Q50 17 66 22L88 6Q96 34 92 56 88 94 50 97 12 94 8 56 4 34 12 6Z"/>', '<circle cx="21" cy="22" r="17"/><circle cx="79" cy="22" r="17"/><ellipse cx="50" cy="56" rx="45" ry="42"/>',
    '<path d="M24 46Q10 2 26 2 42 4 43 30 50 28 57 30 58 4 74 2 90 2 76 46Z"/><ellipse cx="50" cy="63" rx="42" ry="35"/>', '<path d="M5 4 36 26Q50 22 64 26L95 4Q100 40 88 60L50 98 12 60Q0 40 5 4Z"/>'
];
const HEAD_AT: [number, number][] = [[50, 58], [50, 57], [66, 64], [50, 52]];

const FINISH: Record<string, Finish> = {
    // Polished: a bright sky, a hard horizon and the glow of the ground, with a dark line around it
    gold: { from: "stars", colors: [["Shine", "#fff6c9"], ["Gold", "#f0b429"], ["Shade", "#8a4b08"]], body: (d, [a, b, c]) => `${fade([[0, a], [0.4, b], [0.5, c], [0.56, b], [0.86, a], [1, b]], "x2='0' y2='1'")}<mask id="m">${symbol(d, 92, 50, 50, "#fff")}</mask>${edged(d, 92, 50, 50, mix(c, "#000000", 0.5), 7)}<rect x="4" y="8" width="92" height="84" ${G} mask="url(#m)"/>` },
    // Pressed out of a brushed plate with a rivet in every corner
    silver: { from: "geometric", colors: [["Light", "#ffffff"], ["Silver", "#aab4c4"], ["Shade", "#3f4859"]], body: (d, [a, b, c]) => `${fade([[0, mix(a, b, 0.25)], [0.3, b], [0.5, mix(b, a, 0.6)], [0.72, b], [1, mix(b, c, 0.5)]], "x2='1' y2='0.4'")}<path d="M14 2H86L98 14V86L86 98H14L2 86V14Z" fill="${c}"/><path d="M15 5H85L95 15V85L85 95H15L5 85V15Z" ${G}/>${[[14, 14], [86, 14], [14, 86], [86, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/><circle cx="${x - 1}" cy="${y - 1}" r="2.4" fill="${a}"/>`).join("")}${symbol(d, 62, 51.6, 51.8, a)}${symbol(d, 62, 50, 50, mix(c, "#000000", 0.35))}` },
    // Struck on an old coin
    bronze: { from: "solid", colors: [["Light", "#ffd9ab"], ["Bronze", "#b5692f"], ["Shade", "#431f0e"]], body: (d, [a, b, c]) => `${two(mix(b, a, 0.3), mix(b, c, 0.4))}<circle cx="50" cy="50" r="49" fill="${c}"/><circle cx="49.4" cy="49.2" r="46.5" fill="${mix(b, a, 0.55)}"/><circle cx="50.2" cy="50.2" r="45.5" ${G}/><circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="1.9" stroke-dasharray="0.6 3.6" stroke-linecap="round"/>${raised(d, 56, 50, 50, a, c, mix(a, b, 0.22), 1.7)}` },
    // Two shades on a heart, with a spot of light
    cute: { from: "solid", colors: [["Heart, top", "#ffc2e2"], ["Heart, bottom", "#ff7fb6"], ["Edge", "#ffffff"], ["Symbol", "#ffffff"], ["Line", "#a83a78"]], body: (d, [a, b, c, e, f]) => `${two(a, b)}<path d="M50 94C18 72 5 54 5 34 5 17 17 7 30 7 40 7 46 12 50 20 54 12 60 7 70 7 83 7 95 17 95 34 95 54 82 72 50 94Z" ${G} stroke="${c}" stroke-width="6" stroke-linejoin="round"/><path d="M17 30Q19 18 30 17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.85"/>${symbol(d, 50, 50, 45, f, 6)}${symbol(d, 50, 50, 45, e)}` },
    // Icing on a biscuit someone has already bitten
    bakery: { from: "stars", colors: [["Biscuit", "#e8b06a"], ["Baked edge", "#a8642c"], ["Chocolate", "#5a2f18"], ["Icing", "#fff6ee"]], body: (d, [a, b, c, e]) => `<mask id="m"><rect width="100" height="100" fill="#fff"/><circle cx="96" cy="9" r="13" fill="#000"/><circle cx="80" cy="1" r="9" fill="#000"/><circle cx="101" cy="28" r="8" fill="#000"/></mask><g mask="url(#m)"><circle cx="50" cy="51" r="48" fill="${b}"/><circle cx="49" cy="48.5" r="44.5" fill="${a}"/>${[[16, 34, 5], [24, 74, 4.4], [80, 74, 5], [84, 45, 3.6], [38, 12, 4], [52, 91, 3.6], [64, 15, 3.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("")}</g>${symbol(d, 58, 50, 53, b, 5)}${symbol(d, 58, 50, 51, e)}` },
    // A daisy
    garden: { from: "solid", colors: [["Petals", "#ffffff"], ["Petals, near the middle", "#c9dcff"], ["Middle", "#ffd34d"], ["Leaves", "#58a85a"], ["Symbol", "#4a3208"]], body: (d, [a, b, c, e, f]) => `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="50"><stop offset="0.5" stop-color="${b}"/><stop offset="0.85" stop-color="${a}"/></radialGradient>${[40, 220].map(r => `<path transform="rotate(${r} 50 50)" d="M50 24C64 14 62 2 50 -4 38 2 36 14 50 24Z" fill="${e}"/>`).join("")}${Array.from({ length: 10 }, (_, i) => `<ellipse transform="rotate(${i * 36} 50 50)" cx="50" cy="17" rx="12.5" ry="17" ${G} stroke="${mix(b, "#000000", 0.25)}" stroke-width="1"/>`).join("")}<circle cx="50" cy="50" r="31" fill="${mix(c, "#7a4a00", 0.35)}"/><circle cx="50" cy="49" r="29.5" fill="${c}"/>${symbol(d, 43, 50, 49.5, f)}` },
    // A cat, a bear, a bunny and a fox take turns
    beasts: { from: "solid", colors: [["Cat", "#6f6a7d"], ["Bear", "#a86b3c"], ["Bunny", "#e9dccf"], ["Fox", "#ee7f35"], ["Light symbol", "#ffffff"], ["Dark symbol", "#4a3328"]], body: (d, c, i) => { const k = i % 4, x = c[k], [size, y] = HEAD_AT[k].length ? [k === 3 ? 46 : 52, HEAD_AT[k][1]] : [50, 50]; return `${two(mix(x, "#ffffff", 0.16), mix(x, "#000000", 0.2))}<g ${G}>${HEADS[k]}</g>${symbol(d, size, 50, y, k === 2 ? c[5] : c[4])}`; } },
    // A drop of sea with a wave in it
    sea: { from: "stars", colors: [["Surface", "#8ff0ea"], ["Deep", "#1767b8"], ["Wave", "#36b6e0"], ["Symbol", "#ffffff"]], body: (d, [a, b, c, e]) => `${two(a, b)}<clipPath id="c"><path d="M50 1C52 6 93 40 93 62A43 37 0 0 1 7 62C7 40 48 6 50 1Z"/></clipPath><g clip-path="url(#c)"><rect width="100" height="100" ${G}/><path d="M0 60Q12 50 25 60T50 60 75 60 100 60V100H0Z" fill="${c}" opacity="0.55"/><path d="M0 76Q12 67 25 76T50 76 75 76 100 76V100H0Z" fill="${b}" opacity="0.7"/></g><path d="M20 55Q24 42 34 32" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>${symbol(d, 52, 50, 62, mix(b, "#000000", 0.45), 5)}${symbol(d, 52, 50, 62, e)}` },
    // Held by a crescent, with two stars
    sky: { from: "stars", colors: [["Moon", "#fff3c9"], ["Moon, shaded side", "#b9a7ff"], ["Stars", "#ffffff"], ["Symbol", "#dfe3ff"]], body: (d, [a, b, c, e]) => `${two(a, b)}<path d="M46 2A48 48 0 1 0 96 66 40 40 0 0 1 46 2Z" ${G}/>${[[88, 14, 9], [70, 4, 5]].map(([x, y, r]) => `<path d="M${x} ${y - r}Q${x + 1} ${y - 1} ${x + r} ${y} ${x + 1} ${y + 1} ${x} ${y + r} ${x - 1} ${y + 1} ${x - r} ${y} ${x - 1} ${y - 1} ${x} ${y - r}Z" fill="${c}"/>`).join("")}${symbol(d, 54, 63, 46, "#15142b", 9)}${symbol(d, 54, 63, 46, e)}` },
    // Ivory on a red sun, over the sea
    samurai: { from: "geometric", colors: [["Sun", "#ec3b4c"], ["Sea", "#1d3f73"], ["Foam and symbol", "#fff4e0"]], body: (d, [a, b, c]) => `<clipPath id="c"><circle cx="50" cy="50" r="49"/></clipPath><g clip-path="url(#c)"><rect width="100" height="100" fill="${a}"/><path d="M-4 100V84Q6 70 17 82 22 72 34 82 40 72 51 82 57 72 68 82 74 72 85 82 92 70 104 84V100Z" fill="${b}" stroke="${c}" stroke-width="3"/></g>${symbol(d, 57, 50, 45, c)}` },
    // Seen through a brass window with a pointed arch
    gothic: { from: "geometric", colors: [["Brass, light", "#f6dfa4"], ["Brass, dark", "#8a5a24"], ["Behind it", "#1d1116"], ["Symbol", "#ffe9bd"]], body: (d, [a, b, c, e]) => `${two(a, b)}<path d="M8 98V46Q10 14 50 1 90 14 92 46V98Z" ${G}/><path d="M15 91V48Q17 22 50 9 83 22 85 48V91Z" fill="${c}"/><path d="M15 48Q36 40 50 9 64 40 85 48" fill="none" ${'stroke="url(#g)"'} stroke-width="4"/><circle cx="50" cy="22" r="0" />${symbol(d, 53, 50, 64, e)}` },
    // On the lid of a coffin
    bones: { from: "solid", colors: [["Lid", "#efe6d0"], ["Side", "#8c8168"], ["Symbol", "#2b241b"]], body: (d, [a, b, c]) => `<path d="M31 5H75L97 33 79 99H27L9 33Z" fill="${b}"/><path d="M28 1H72L93 31 76 95H24L7 31Z" fill="${a}"/><path d="M31 6H69L87 32 72 90H28L13 32Z" fill="none" stroke="${b}" stroke-width="2.4"/>${symbol(d, 52, 50, 44, c)}` },
    // Nearly black, seen only by its edge, and dripping
    crimson: { from: "solid", colors: [["Edge", "#ff2a45"], ["Inside", "#1c0508"]], body: (d, [a, b]) => `${symbol(d, 80, 50, 43, a, 10)}<path d="M28 74Q30 74 30.500 82 31 92 28 92 25 92 25.500 82 26 74 28 74ZM52 78Q54.500 78 55 88 55.500 99 52 99 48.500 99 49 88 49.500 78 52 78ZM74 72Q76 72 76.500 79 77 88 74 88 71 88 71.500 79 72 72 74 72Z" fill="${a}"/>${symbol(d, 80, 50, 43, b)}` },
    // A screen whose colors don't line up
    arcade: { from: "pixel", colors: [["Front", "#ffffff"], ["Left", "#ff2d8a"], ["Right", "#19e3ff"]], body: (d, [a, b, c]) => symbol(d, 92, 44, 52, b, 2) + symbol(d, 92, 56, 48, c, 2) + symbol(d, 92, 50, 50, a, 2) },
    stars: { from: "solid", colors: [["Star", "#ffe066"], ["Star, lower half", "#ffae1a"], ["Symbol", "#4a2a00"]], body: (d, [a, b, c]) => `${two(a, b)}<path d="M50 3 63 30 93 34 72 56 77 86 50 72 23 86 28 56 7 34 37 30Z" fill="url(#g)" stroke="url(#g)" stroke-width="11" stroke-linejoin="round"/>${symbol(d, 45, 50, 51, c)}` },
    tiles: { box: "0 0 100 100", colors: [["Tile 1", "#ff5d73"], ["Tile 2", "#ff9f40"], ["Tile 3", "#34c98e"], ["Tile 4", "#3d9bff"], ["Tile 5", "#8a6bff"], ["Tile 6", "#4b5570"], ["Symbol", "#ffffff"]], body: (d, c, i) => { const x = c[[0, 4, 5, 3, 1, 2, 0, 4, 2, 3, 1, 1, 4, 0, 5, 0, 3, 4][i]]; return `${two(mix(x, "#ffffff", 0.28), mix(x, "#000000", 0.14))}<path d="M50 2C88 2 98 12 98 50S88 98 50 98 2 88 2 50 12 2 50 2Z" fill="url(#g)"/>${symbol(d, 62, 50, 50, c[6])}`; } },
    neon: { box: "-3 -3 30 30", colors: [["Tube 1", "#ff3d9a"], ["Tube 2", "#36e0ff"], ["Tube 3", "#b48cff"], ["Core", "#ffffff"]], body: (d, c, i) => { const x = c[i % 3], line = (color: string, w: number, more = "") => symbol(d, 24, 12, 12, color).replace(/stroke-width="[^"]*"/g, `stroke-width="${w}"`).replace("<g ", `<g ${more} `); return `<filter id="f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>${line(x, 4, 'filter="url(#f)"')}${line(x, 2.6)}${line(c[3], 0.95)}`; } },

    // Lead and glass
    glass: { box: "0 0 48 48", colors: [["Lead", "#14151b"], ["Yellow", "#f7cf52"], ["Sky", "#2f78c9"], ["Blue", "#25459a"], ["Red", "#d2374a"], ["Teal", "#2aa5a8"], ["Orange", "#ee8b34"], ["Cream", "#f6f1df"], ["Green", "#3fa56c"], ["Violet", "#7d4cc0"], ["Pink", "#ee7fa8"]], body: (_, c, i) => { const own = FINISH.glass.colors.map(x => x[1]); return GLASS[i].replace(/#[\da-f]{6}/gi, h => c[own.indexOf(h.toLowerCase())] ?? h); } },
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
