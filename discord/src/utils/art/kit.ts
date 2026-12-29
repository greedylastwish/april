/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * The drawing tools behind april's frames, corners, pointers and charms. Two ideas carry most of it: a line is a shape that
 * swells and tapers like an engraver's cut, and every material has a light side, a body and a dark side
 */
export type Pt = [x: number, y: number];
/** Light, body, shade, deep line, stone or flower, leaf */
export interface Pal { hi: string; mid: string; lo: string; ink: string; gem: string; leaf: string; }
export const PALS: Record<string, Pal> = {
    gilt: { hi: "#fff3c4", mid: "#d9a743", lo: "#7a4e16", ink: "#3a230a", gem: "#2f8f83", leaf: "#8d9a4a" },
    silver: { hi: "#ffffff", mid: "#aeb7c6", lo: "#566074", ink: "#232936", gem: "#6fa3e0", leaf: "#8fa79b" },
    pewter: { hi: "#d5d8dc", mid: "#7d848c", lo: "#3b4147", ink: "#15181b", gem: "#a13a4a", leaf: "#6d7a62" },
    iron: { hi: "#8f939e", mid: "#474b57", lo: "#1f222b", ink: "#0b0c10", gem: "#c23246", leaf: "#4e5c48" },
    bronze: { hi: "#f3cfa0", mid: "#a8693a", lo: "#54301a", ink: "#28150a", gem: "#4fa08a", leaf: "#6f9a86" },
    rose: { hi: "#ffe9e2", mid: "#dd9f8e", lo: "#91564c", ink: "#47231f", gem: "#f7f1ea", leaf: "#93a586" },
    china: { hi: "#ffffff", mid: "#e9eef6", lo: "#b4c3dc", ink: "#1f4b9c", gem: "#2f66c4", leaf: "#4d7fd0" },
    ivory: { hi: "#fffdf4", mid: "#ece0c4", lo: "#a8946c", ink: "#4c3f29", gem: "#b5563f", leaf: "#7f8a5c" },
    ice: { hi: "#ffffff", mid: "#a6def5", lo: "#4a86c5", ink: "#1f3f74", gem: "#d6b6ff", leaf: "#8fd8d2" },
    amethyst: { hi: "#f8ecff", mid: "#b78af0", lo: "#5a35a0", ink: "#2a1557", gem: "#7ee0e8", leaf: "#7fb79a" },
    night: { hi: "#fdf3cf", mid: "#e2c06b", lo: "#8a6a34", ink: "#1a1f4b", gem: "#37459a", leaf: "#6f86c9" },
    garden: { hi: "#d8ecb0", mid: "#7ea653", lo: "#3c6035", ink: "#1b3320", gem: "#f0a3b4", leaf: "#5f8d48" },
    briar: { hi: "#a9b08a", mid: "#5d6a45", lo: "#2f3826", ink: "#161b12", gem: "#a5182f", leaf: "#4b6a3c" },
    lace: { hi: "#ffffff", mid: "#f6efe8", lo: "#d8c8bd", ink: "#8b776b", gem: "#f3c6cf", leaf: "#d8dcc8" },
    neon: { hi: "#e8ffff", mid: "#3de0e6", lo: "#13707c", ink: "#062a33", gem: "#ff4fa3", leaf: "#b6ff5c" }
};
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`; };
/** The same drawing in two colors of yours. Light and shade are worked out from them */
export const palFrom = (a: string, b: string): Pal => ({ hi: mix(a, "#ffffff", 0.72), mid: a, lo: mix(a, "#08080c", 0.55), ink: mix(a, "#050508", 0.82), gem: b, leaf: mix(b, "#101014", 0.25) });

const n = (v: number) => +v.toFixed(1);
export const at = (x: number, y: number, r: number, deg: number): Pt => [x + r * Math.cos(deg * Math.PI / 180), y + r * Math.sin(deg * Math.PI / 180)];
export const poly = (p: Pt[]) => `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
export const P = (d: string, fill: string, more = "") => `<path d='${d}' fill='${fill}' ${more}/>`;
export const S = (d: string, color: string, w: number, more = "") => `<path d='${d}' fill='none' stroke='${color}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' ${more}/>`;
export const C = (x: number, y: number, r: number, fill: string, more = "") => `<circle cx='${n(x)}' cy='${n(y)}' r='${n(r)}' fill='${fill}' ${more}/>`;
export const G = (body: string, t: string) => `<g transform='${t}'>${body}</g>`;
/** Left and right the same, around a line down the middle */
export const twin = (body: string, middle = 50) => body + G(body, `translate(${middle * 2} 0) scale(-1 1)`);
export const round = (count: number, body: (i: number) => string, from = 0, x = 50, y = 50) => Array.from({ length: count }, (_, i) => G(body(i), `rotate(${n(from + i * 360 / count)} ${x} ${y})`)).join("");

/** Points along a smooth line through all of these */
export function along(p: Pt[], per = 9): Pt[] {
    const out: Pt[] = [];
    for (let i = 0; i < p.length - 1; i++) {
        const [a, b, c, d] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
        for (let k = 0; k < per; k++) {
            const t = k / per, t2 = t * t, t3 = t2 * t;
            out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)) as Pt);
        }
    }
    out.push(p[p.length - 1]);
    return out;
}
/** A line as a shape: `w` says how thick it is at each point from start to end */
export function swell(points: Pt[], w: (t: number) => number, smooth = true) {
    const p = smooth ? along(points) : points, left: Pt[] = [], right: Pt[] = [];
    p.forEach(([x, y], i) => {
        const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, h = w(i / (p.length - 1)) / 2;
        left.push([x - (by - ay) / l * h, y + (bx - ax) / l * h]);
        right.push([x + (by - ay) / l * h, y - (bx - ax) / l * h]);
    });
    return poly([...left, ...right.reverse()]);
}
export const belly = (thick: number, thin = 0.2) => (t: number) => thin + (thick - thin) * Math.sin(Math.PI * t) ** 0.8;
export const taper = (thick: number, thin = 0.2) => (t: number) => thick + (thin - thick) * t;
/** A scroll that curls into itself and ends in a ball. `dir` is 1 for clockwise */
export function curl(x: number, y: number, r: number, turns: number, from: number, dir = 1): Pt[] {
    return Array.from({ length: Math.round(turns * 16) + 1 }, (_, i) => { const t = i / Math.round(turns * 16); return at(x, y, r * (1 - t * 0.86), from + dir * turns * 360 * t); });
}
/** Something cast in metal: the dark edge, the body, and light along one side */
export const cast = (d: string, c: Pal, edge = 0.9) => `${P(d, c.mid, `stroke='${c.ink}' stroke-width='${edge}' stroke-linejoin='round'`)}`;
export const volute = (x: number, y: number, r: number, c: Pal, { turns = 1.35, from = 180, dir = 1, w = 0.42, ball = true } = {}) => {
    const p = curl(x, y, r, turns, from, dir), end = p[p.length - 1], wide = r * w;
    return P(swell(p, taper(wide + 1, wide * 0.4 + 0.8), false), c.ink) + P(swell(p, taper(wide, wide * 0.4), false), c.mid) + P(swell(p.map(([a, b]) => [a - wide * 0.14, b - wide * 0.16] as Pt), taper(wide * 0.36, 0.1), false), c.hi)
        + (ball ? C(end[0], end[1], wide * 0.52 + 0.4, c.ink) + C(end[0], end[1], wide * 0.52, c.mid) + C(end[0] - wide * 0.14, end[1] - wide * 0.16, wide * 0.18, c.hi) : "");
};
/** A stem or arm that bends through these points, lit from the upper left */
export const arm = (p: Pt[], thick: number, c: Pal, shape: (t: number) => number = belly(thick)) => P(swell(p, t => shape(t) + 0.9), c.ink) + P(swell(p, shape), c.mid) + P(swell(p.map(([x, y]) => [x - thick * 0.16, y - thick * 0.16] as Pt), t => shape(t) * 0.3), c.hi);
/** Acanthus: a leaf with lobes that turns at its tip, half of it in shade */
export function acanthus(x: number, y: number, deg: number, k: number, c: Pal, flip = 1) {
    const out = "M0 0C-3-2-7-3-8-7-5-7-4-6-3.500-6-6-9-9-11-9-15-5.500-14-4-12-3-11-4.500-15-6-18-4.500-22-1-20 0-17 .5-15 1-19 2-23 6-26 8-22 6-17 4-13 7-14 9-14 10-12 8-9 5-8 3-7 5-6 7-6 7-4 5-1 2-1 0 0Z".replace(/(\.5)00/g, "$1");
    return G(P(out, c.mid, `stroke='${c.ink}' stroke-width='.9' stroke-linejoin='round'`) + P("M0 0C1-8 0-14 6-26 8-22 6-17 4-13 7-14 9-14 10-12 8-9 5-8 3-7 5-6 7-6 7-4 5-1 2-1 0 0Z", c.lo) + S("M0-1C.5-9 0-15 5.500-24M-.5-5-6-6M-.5-9-7-13.500M1-6 6-4.500M1.500-11 8-12".replace(/(\.5)00/g, "$1"), c.hi, 0.55), `translate(${n(x)} ${n(y)}) rotate(${n(deg)}) scale(${n(k * flip * 100) / 100} ${n(k * 100) / 100})`);
}
/** A plain leaf with a rib, veins and a dark half */
export const leaf = (x: number, y: number, deg: number, long: number, c: { leaf: string; ink: string; }, wide = 0.42) => {
    const w = long * wide;
    return G(P(`M0 0C${n(-w)} ${n(-long * 0.3)} ${n(-w * 0.8)} ${n(-long * 0.75)} 0 ${n(-long)} ${n(w * 0.8)} ${n(-long * 0.75)} ${n(w)} ${n(-long * 0.3)} 0 0Z`, c.leaf, `stroke='${c.ink}' stroke-width='.6'`) + P(`M0 0C${n(w)} ${n(-long * 0.3)} ${n(w * 0.8)} ${n(-long * 0.75)} 0 ${n(-long)}Z`, mix(c.leaf, "#0a0f0a", 0.38))
        + S(`M0 ${n(-long * 0.05)}V${n(-long * 0.9)}${[0.25, 0.45, 0.65].map(t => `M0 ${n(-long * t)}L${n(-w * 0.55)} ${n(-long * (t + 0.14))}M0 ${n(-long * t)}L${n(w * 0.55)} ${n(-long * (t + 0.14))}`).join("")}`, mix(c.leaf, "#ffffff", 0.45), 0.4), `translate(${n(x)} ${n(y)}) rotate(${n(deg)})`);
};
/** A garden rose, petal over petal, each with its own shade */
export function rose(x: number, y: number, r: number, color: string, ink = "#2a0c12") {
    const petal = (a: number, far: number, size: number, tone: string) => { const [px, py] = at(0, 0, far, a); return G(P("M-1 .2C-1.050-.5-.6-1 0-.95.6-1 1.050-.5 1 .2.7.8-.7.8-1 .2Z".replace(/(\.05)0/g, "$1"), tone, `stroke='${ink}' stroke-width='${n(0.55 / size * 10) / 10}' stroke-linejoin='round'`) + S("M-.72-.42C-.35-.78.35-.78.72-.42", mix(tone, "#ffffff", 0.45), 0.09), `translate(${n(px)} ${n(py)}) rotate(${n(a + 90)}) scale(${n(size)})`); };
    let body = "";
    [[5, 0.62, 0.62, -0.42, 0], [5, 0.46, 0.5, -0.2, 36], [4, 0.3, 0.42, 0.02, 10], [3, 0.17, 0.32, 0.2, 40]].forEach(([count, far, size, tone, from]) => {
        for (let i = 0; i < count; i++) body += petal(from + i * 360 / count, far * r, size * r, tone < 0 ? mix(color, "#12040a", -tone) : mix(color, "#ffffff", tone));
    });
    return G(body + C(0, 0, r * 0.16, mix(color, "#12040a", 0.5)) + S(`M${n(-r * 0.1)} 0a${n(r * 0.1)} ${n(r * 0.1)} 0 1 1 ${n(r * 0.14)} ${n(r * 0.08)}`, mix(color, "#ffffff", 0.35), r * 0.05), `translate(${n(x)} ${n(y)})`);
}
/** An open flower with pointed or round petals and a heart of stamens */
export const bloom = (x: number, y: number, r: number, count: number, color: string, heart: string, ink: string, pointed = false, turn = 0) => G(Array.from({ length: count }, (_, i) => G(P(pointed ? "M0 0C-.42-.35-.36-.75 0-1 .36-.75.42-.35 0 0Z" : "M0 0C-.55-.3-.5-.95-.14-.96L0-.84.14-.96C.5-.95.55-.3 0 0Z", i % 2 ? color : mix(color, "#ffffff", 0.18), `stroke='${ink}' stroke-width='${n(0.6 / r * 100) / 100}'`) + S("M0-.18V-.62", mix(color, ink, 0.45), 0.05), `rotate(${n(i * 360 / count)}) scale(${n(r)})`)).join("") + C(0, 0, r * 0.2, heart, `stroke='${ink}' stroke-width='.5'`) + round(6, () => C(0, -r * 0.3, r * 0.05, heart), 0, 0, 0), `translate(${n(x)} ${n(y)}) rotate(${turn})`);
/** A cut stone in a setting */
export const gem = (x: number, y: number, r: number, color: string, c: Pal, sides = 8) => {
    const o = Array.from({ length: sides }, (_, i) => at(x, y, r, i * 360 / sides + 180 / sides)), t = o.map(([a, b]) => [x + (a - x) * 0.55, y + (b - y) * 0.55] as Pt);
    return C(x, y, r * 1.32, c.ink) + C(x, y, r * 1.18, c.mid) + o.map((p, i) => P(poly([p, o[(i + 1) % sides], t[(i + 1) % sides], t[i]]), mix(color, i < sides / 2 ? "#0a0a14" : "#ffffff", 0.18 + 0.3 * Math.abs(Math.sin(i * 1.9))))).join("") + P(poly(t), mix(color, "#ffffff", 0.22)) + P(poly([t[Math.floor(sides * 0.6)], t[Math.floor(sides * 0.85)], [x, y]]), "#ffffff", "opacity='.6'");
};
/** Beads that follow a line */
export const beads = (p: Pt[], r: number, c: Pal) => p.map(([x, y]) => C(x, y, r + 0.35, c.ink) + C(x, y, r, c.mid) + C(x - r * 0.3, y - r * 0.35, r * 0.35, c.hi)).join("");
/** Points on a circle, or an oval when it's taller */
export const ringOf = (count: number, x: number, y: number, rx: number, ry = rx, from = 0): Pt[] => Array.from({ length: count }, (_, i) => { const a = (from + i * 360 / count) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
/** A molded band between two circles or ovals, in five tones */
export const band = (x: number, y: number, inner: number, outer: number, c: Pal, tall = 0) => {
    const w = outer - inner, ring = (a: number, b: number, color: string) => P(oval(x, y, inner + w * b, inner + w * b + tall) + oval(x, y, inner + w * a, inner + w * a + tall), color, "fill-rule='evenodd'");
    return ring(-0.06, 1.06, c.ink) + ring(0, 1, c.lo) + ring(0.12, 0.9, c.mid) + ring(0.3, 0.52, c.hi) + ring(0.62, 0.7, c.lo);
};
let ids = 0;
/** Light from the upper left to the lower right. Returns what to put first and what to fill with */
export const sheen = (...stops: string[]): [string, string] => { const id = `s${ids++}`; return [`<linearGradient id='${id}' x1='.1' y1='0' x2='.9' y2='1'>${stops.map((s, i) => `<stop offset='${n(i / (stops.length - 1))}' stop-color='${s}'/>`).join("")}</linearGradient>`, `url(#${id})`]; };
export const svgUrl = (body: string, box: string, size = "") => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' ${size}>${body}</svg>`)}")`;
