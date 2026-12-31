/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { motifPath } from "@utils/lunarMotifs";

/* Small shaded pictures for trails and typing animations. Each is drawn once per color, then only copied */

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const at = (color: string, shift: number) => parseInt(color.slice(1), 16) >> shift & 255;
export const blend2 = (a: string, b: string, k: number) => `#${[16, 8, 0].map(n => Math.round(at(a, n) * (1 - k) + at(b, n) * k).toString(16).padStart(2, "0")).join("")}`;
const sprites = new Map<string, HTMLCanvasElement>();
const SIDE = 72;
function sprite(name: string, color: string, paint: (ctx: Ctx, color: string) => void) {
    const key = name + color;
    let made = sprites.get(key);
    if (!made) {
        if (sprites.size > 140) sprites.clear();
        made = document.createElement("canvas");
        made.width = made.height = SIDE;
        const ctx = made.getContext("2d")!;
        ctx.translate(SIDE / 2, SIDE / 2);
        paint(ctx, color);
        sprites.set(key, made);
    }
    return made;
}
export { sprite as pictureOf };
/** Draws a picture that's "s" big from its middle to its edge */
export const stamp = (ctx: Ctx, picture: HTMLCanvasElement, s: number) => ctx.drawImage(picture, -s, -s, s * 2, s * 2);
const soft = (stops: [number, string][]) => (ctx: Ctx) => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 36);
    for (const [k, c] of stops) g.addColorStop(k, c);
    ctx.fillStyle = g;
    ctx.fillRect(-36, -36, 72, 72);
};
export const glowOf = (color: string) => sprite("glow", color, (ctx, c) => soft([[0, "#ffffff"], [0.12, blend2(c, "#ffffff", 0.6)], [0.3, `${c}99`], [0.62, `${c}2e`], [1, `${c}00`]])(ctx));
export const hazeOf = (color: string) => sprite("haze", color, (ctx, c) => soft([[0, `${c}8c`], [0.45, `${c}52`], [0.8, `${c}14`], [1, `${c}00`]])(ctx));
/** Light from the top left, shade on the other side and a thin dark edge that keeps it clear on light pages */
function shaded(ctx: Ctx, path: Path2D, color: string, scale: number, rule: CanvasFillRule = "evenodd") {
    ctx.scale(scale, scale);
    ctx.translate(-12, -12);
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = blend2(color, "#120818", 0.72);
    ctx.stroke(path);
    const g = ctx.createLinearGradient(5, 2, 18, 22);
    g.addColorStop(0, blend2(color, "#ffffff", 0.62));
    g.addColorStop(0.42, color);
    g.addColorStop(1, blend2(color, "#2a0f3a", 0.36));
    ctx.fillStyle = g;
    ctx.fill(path, rule);
}
export const shapeOf = (glyph: string, color: string) => sprite(glyph, color, (ctx, c) => {
    // The shared shapes are drawn around their middle, these pictures from the corner
    const path = new Path2D();
    path.addPath(motifPath(glyph), new DOMMatrix([1, 0, 0, 1, 12, 12]));
    shaded(ctx, path, c, 2.7);
});

/** A cherry blossom petal: a notch at the tip, and deeper color where it was attached */
const PETAL = "M12 22C6.500 18.5 4 13.5 5 8.5 5.7 5 7.7 2.8 9.8 2c.6 1.7 1.3 2.8 2.2 3.600.9-.8 1.6-1.9 2.2-3.6 2.100.8 4.1 3 4.8 6.5 1 5-1.5 10-7 13.500Z";
export const petalOf = (color: string) => sprite("sakura", color, (ctx, c) => {
    const path = new Path2D(PETAL);
    shaded(ctx, path, blend2(c, "#ffffff", 0.34), 2.7);
    const g = ctx.createRadialGradient(12, 22, 0, 12, 20, 15);
    g.addColorStop(0, `${blend2(c, "#d8267a", 0.35)}d0`);
    g.addColorStop(1, `${c}00`);
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.strokeStyle = "#ffffff70";
    ctx.lineWidth = 0.5;
    for (const x of [-3.2, 0, 3.2]) { ctx.beginPath(); ctx.moveTo(12, 20); ctx.quadraticCurveTo(12 + x * 0.7, 14, 12 + x, 9); ctx.stroke(); }
});
/** One side of a butterfly. The other is the same, turned over, so the wings can close */
export const wingOf = (color: string, other: string) => sprite(`wing${other}`, color, (ctx, c) => {
    ctx.scale(2.9, 2.9);
    const upper = new Path2D("M0 0C1.500-5 5-10.5 9.5-10.5 12-10.5 12-7 10.8-4 9.5-1 5 .8 0 1Z"), lower = new Path2D("M0 .5C4 .8 8.5 1.5 8.8 4.5 9 7.5 6.5 10 4.5 9.5 2.5 9 .8 5 0 3Z");
    ctx.lineJoin = "round";
    for (const [path, tone] of [[lower, blend2(c, other, 0.75)], [upper, c]] as const) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 13);
        g.addColorStop(0, blend2(tone, "#ffffff", 0.65));
        g.addColorStop(0.6, tone);
        g.addColorStop(1, blend2(tone, "#1a0b2a", 0.6));
        ctx.fillStyle = g;
        ctx.fill(path);
        ctx.strokeStyle = blend2(tone, "#120818", 0.78);
        ctx.lineWidth = 0.9;
        ctx.stroke(path);
    }
    ctx.fillStyle = "#ffffffcc";
    for (const [x, y, r] of [[9.3, -8, 0.7], [10, -5.8, 0.5], [7, 6.8, 0.7]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
});
/** Six arms with side branches, a different set of branches for each of three flakes */
export const flakeOf = (color: string, which: number) => sprite(`snow${which}`, color, (ctx, c) => {
    ctx.lineCap = "round";
    for (const [wide, ink] of [[5.5, blend2(c, "#0b1030", 0.7)], [2.7, blend2(c, "#ffffff", 0.72)]] as const) {
        ctx.lineWidth = wide;
        ctx.strokeStyle = ink;
        for (let i = 0; i < 6; i++) {
            ctx.save();
            ctx.rotate(i * TAU / 6);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -29);
            for (const [y, l] of [[[11, 7], [20, 9]], [[14, 10]], [[9, 5], [16, 8], [23, 5]]][which]) { ctx.moveTo(-l, -y - l * 0.7); ctx.lineTo(0, -y); ctx.lineTo(l, -y - l * 0.7); }
            ctx.stroke();
            ctx.restore();
        }
    }
});
export const bubbleOf = (color: string, other: string) => sprite(`soap${other}`, color, (ctx, c) => {
    const g = ctx.createRadialGradient(0, 0, 14, 0, 0, 31);
    g.addColorStop(0, `${c}05`);
    g.addColorStop(0.72, `${c}30`);
    g.addColorStop(0.92, `${other}8c`);
    g.addColorStop(1, `${blend2(c, "#ffffff", 0.5)}e6`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, TAU);
    ctx.fill();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ffffffe6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 22, -2.75, -1.9);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff80";
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0.5, 1.1);
    ctx.stroke();
});
/** The same picture as a CSS background */
const urls = new WeakMap<HTMLCanvasElement, string>();
export function pictureUrl(picture: HTMLCanvasElement) {
    let url = urls.get(picture);
    if (!url) urls.set(picture, url = `url(${picture.toDataURL()})`);
    return url;
}
export const forgetPictures = () => sprites.clear();
