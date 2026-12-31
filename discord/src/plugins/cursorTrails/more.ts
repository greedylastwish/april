/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { blend2, bubbleOf, flakeOf, glowOf, hazeOf, petalOf, pictureOf, shapeOf, stamp, wingOf } from "@utils/lunarPictures";

import type { Bit, Ctx, Kind, Spot } from ".";

/** What the trails in this file borrow from the drawing code */
export interface Tools {
    curve(now: number): Spot[][];
    band(ctx: Ctx, runs: Spot[][], from: (p: Spot) => number, to: (p: Spot) => number, color: (left: number) => string, alpha?: number): void;
    taper(ctx: Ctx, runs: Spot[][], width: number, color: (left: number) => string, alpha?: number, beside?: (p: Spot) => number): void;
    bits(): Bit[]; life(): number; strength(): number; size(): number; colors(): string[]; some(n: number, k?: number): number; blend(left: number): string;
    twinkle(ctx: Ctx, s: number, color: string): void;
}
const TAU = Math.PI * 2, SPECTRUM = ["#ff5f7a", "#ffa04a", "#ffe45c", "#5fe89c", "#56b8ff", "#a77bff", "#ff6fd2"];
const hue = (n: number) => { const at = ((n % 7) + 7) % 7, i = Math.floor(at); return blend2(SPECTRUM[i], SPECTRUM[(i + 1) % 7], at - i); };
/** Comes in quickly without jumping */
const grow = (left: number) => { const k = Math.min(1, (1 - left) * 7); return 1 - (1 - k) ** 3; };
const ball = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const poly = (c: Ctx, points: [number, number][], fill?: string, line?: string, w = 1.5) => { c.beginPath(); for (const [x, y] of points) c.lineTo(x, y); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); } };

// ---------- Small drawings, 72 wide around their middle ----------
const teddy = (color: string) => pictureOf("teddy", color, (c, f) => {
    const dark = blend2(f, "#2a130a", 0.62), light = blend2(f, "#fff3e0", 0.6);
    for (const x of [-17, 17]) { ball(c, x, -17, 11, dark); ball(c, x, -17, 9, f); ball(c, x, -17, 5, light); }
    ball(c, 0, 3, 26, dark); ball(c, 0, 3, 24, f);
    c.fillStyle = light; c.beginPath(); c.ellipse(0, 11, 12, 9.5, 0, 0, TAU); c.fill();
    ball(c, -9, -2, 2.8, "#1c0f0a"); ball(c, 9, -2, 2.8, "#1c0f0a");
    c.fillStyle = "#1c0f0a"; c.beginPath(); c.ellipse(0, 7, 4, 2.8, 0, 0, TAU); c.fill();
    c.strokeStyle = "#1c0f0a"; c.lineWidth = 1.8; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 9); c.lineTo(0, 13); c.moveTo(-5, 14); c.quadraticCurveTo(0, 18, 5, 14); c.stroke();
});
const daisy = () => pictureOf("daisy", "#ffffff", c => {
    for (let i = 0; i < 11; i++) { c.save(); c.rotate(i * TAU / 11); c.fillStyle = "#ffffff"; c.strokeStyle = "#a9aec4"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -19, 6, 12.5, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
    ball(c, 0, 0, 10, "#c98412"); ball(c, 0, -1, 8.8, "#ffc93a"); ball(c, -2.5, -3.5, 3, "#ffe58c");
});
const cherries = () => pictureOf("cherries", "#e02a48", c => {
    c.strokeStyle = "#3f7a35"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(-13, 6); c.quadraticCurveTo(-8, -16, 8, -29); c.moveTo(14, 11); c.quadraticCurveTo(15, -12, 8, -29); c.stroke();
    c.fillStyle = "#5fb04c"; c.beginPath(); c.ellipse(-3, -27, 12, 5, 0.35, 0, TAU); c.fill();
    for (const [x, y] of [[-14, 16], [15, 20]]) { ball(c, x, y, 13.5, "#7a0f26"); ball(c, x, y, 12, "#e02a48"); ball(c, x - 4, y - 4.5, 3.2, "#ffb3c0"); }
});
const ladybug = () => pictureOf("ladybug", "#e2342d", c => {
    ball(c, 0, -20, 10, "#1b1216"); c.strokeStyle = "#1b1216"; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(-4, -28); c.quadraticCurveTo(-8, -33, -12, -33); c.moveTo(4, -28); c.quadraticCurveTo(8, -33, 12, -33); c.stroke();
    c.fillStyle = "#5e0d10"; c.beginPath(); c.ellipse(0, 4, 23, 25, 0, 0, TAU); c.fill(); c.fillStyle = "#e2342d"; c.beginPath(); c.ellipse(0, 4, 21, 23, 0, 0, TAU); c.fill();
    c.strokeStyle = "#1b1216"; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 27); c.stroke();
    for (const [x, y, r] of [[-10, -4, 4.5], [10, -4, 4.5], [-11, 11, 4], [11, 11, 4], [-4.5, 20, 2.6], [4.5, 20, 2.6]]) ball(c, x, y, r, "#1b1216");
    c.fillStyle = "#ffffff70"; c.beginPath(); c.ellipse(-8, -11, 5, 2.5, -0.6, 0, TAU); c.fill();
});
const bentHeart = (color: string) => pictureOf("bentheart", color, (c, f) => {
    // One stroke, open on one side, like a crescent bent into a heart
    c.lineCap = "round"; c.lineJoin = "round";
    for (const [w, ink] of [[13, blend2(f, "#1a0818", 0.7)], [8.5, f], [2.6, blend2(f, "#ffffff", 0.7)]] as const) { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); c.moveTo(19, 4); c.quadraticCurveTo(8, 16, 0, 25); c.bezierCurveTo(-34, -2, -26, -24, -12, -23); c.quadraticCurveTo(-3, -22, 0, -12); c.quadraticCurveTo(3, -22, 13, -22); c.stroke(); }
});
const shard = (color: string, which: number) => pictureOf(`shard${which}`, color, (c, f) => {
    const p = ([[[-6, -28], [15, -9], [6, 27], [-16, 8]], [[0, -25], [20, 12], [-19, 18]], [[-18, -16], [12, -24], [20, 6], [-4, 25]]] as [number, number][][])[which];
    poly(c, p, `${blend2(f, "#ffffff", 0.45)}66`, "#ffffffd9", 2.2); poly(c, [p[0], p[1], [0, 0]], "#ffffff8c"); poly(c, [p[1], p[2], [0, 0]], `${f}73`);
});
const jewel = (color: string) => pictureOf("jewel", color, (c, f) => {
    const [a, b, d] = [blend2(f, "#ffffff", 0.82), blend2(f, "#ffffff", 0.4), blend2(f, "#14304a", 0.35)];
    poly(c, [[-14, -18], [14, -18], [28, -4], [0, 28], [-28, -4]], b, blend2(f, "#0a1020", 0.7), 2.4);
    poly(c, [[-14, -18], [0, -4], [-28, -4]], a); poly(c, [[-14, -18], [14, -18], [0, -4]], "#ffffff"); poly(c, [[14, -18], [28, -4], [0, -4]], a); poly(c, [[-28, -4], [0, -4], [0, 28]], f); poly(c, [[0, -4], [28, -4], [0, 28]], d); poly(c, [[-9, -4], [9, -4], [0, 28]], b);
});
const coin = () => pictureOf("coin", "#ffc52e", c => { ball(c, 0, 0, 29, "#7c4a08"); ball(c, 0, 0, 26.5, "#ffc52e"); ball(c, 0, 0, 20, "#d98e12"); ball(c, 0, 1, 18.5, "#ffb21e"); c.fillStyle = "#fff0b0"; c.fillRect(-4, -11, 8, 22); c.fillStyle = "#b87410"; c.fillRect(4, -11, 2.5, 22); c.strokeStyle = "#fff6d0"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 23.5, 3.5, 4.6); c.stroke(); });
const PIPS = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (color: string, n: number) => pictureOf(`die${n}`, color, (c, f) => { c.lineWidth = 2.6; c.strokeStyle = blend2(f, "#140a1c", 0.75); const g = c.createLinearGradient(-20, -24, 20, 24); g.addColorStop(0, "#ffffff"); g.addColorStop(1, blend2(f, "#ffffff", 0.62)); c.fillStyle = g; c.beginPath(); c.roundRect(-24, -24, 48, 48, 11); c.fill(); c.stroke(); for (const p of PIPS[n]) ball(c, (p % 3 - 1) * 13, (Math.floor(p / 3) - 1) * 13, 4.6, blend2(f, "#1a0c26", 0.72)); });
const cube = (color: string) => pictureOf("cube", color, (c, f) => { poly(c, [[0, -28], [25, -14], [0, 0], [-25, -14]], blend2(f, "#ffffff", 0.55), blend2(f, "#140a1c", 0.7), 1.6); poly(c, [[-25, -14], [0, 0], [0, 29], [-25, 15]], f, blend2(f, "#140a1c", 0.7), 1.6); poly(c, [[25, -14], [0, 0], [0, 29], [25, 15]], blend2(f, "#140a1c", 0.38), blend2(f, "#140a1c", 0.7), 1.6); });
const plus = (color: string) => pictureOf("plus", color, (c, f) => { c.lineCap = "round"; for (const [w, ink] of [[13, blend2(f, "#140a1c", 0.72)], [8, f]] as const) { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, 20); c.moveTo(-20, 0); c.lineTo(20, 0); c.stroke(); } });
/** Eight steps from new to full and back */
const phase = (n: number) => pictureOf(`phase${n}`, "#f4efd8", c => {
    ball(c, 0, 0, 27, "#2b2a48"); c.strokeStyle = "#b9b6da"; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke();
    if (!n) return;
    const waxing = n <= 4, k = (waxing ? n : 8 - n) / 4, bulge = 27 * (1 - 2 * k);
    c.fillStyle = "#f7f1d6"; c.beginPath(); c.arc(0, 0, 26.5, -Math.PI / 2, Math.PI / 2, !waxing); c.ellipse(0, 0, Math.abs(bulge), 26.5, 0, Math.PI / 2, -Math.PI / 2, waxing ? bulge > 0 : bulge < 0); c.fill();
    c.globalCompositeOperation = "source-atop"; for (const [x, y, r] of [[7, -9, 4], [-8, 5, 5.5], [6, 11, 3]]) ball(c, x, y, r, "#0000001f");
});
/** Drawn as lines, so they look the same on every PC */
const SIGNS = ["M-15 13C-22-14-4-22 0-2V21M0-2C4-22 22-14 15 13", "M-15-20C-11-4 11-4 15-20M0-8a13.5 13.5 0 1 0 .1 0", "M-15-19Q0-12 15-19M-15 19Q0 12 15 19M-7-15V15M7-15V15", "M17-10C6-20-14-18-17-8a6 6 0 1 0 8-3M-17 10C-6 20 14 18 17 8a6 6 0 1 0-8 3", "M-9 6a6 6 0 1 0-1 8C-6 8-14-4-9-13-2-24 14-18 11-5 9 4 4 12 7 18Q11 22 16 16", "M-18-16V15M-18-10Q-9-22-8-8V15M-8-10Q1-22 2-8V13Q3 20 9 21M2-8Q16-16 13 0 9 12-2 20", "M-18 18H18M-18 8H-7C-18-2-10-19 0-19S18-2 7 8H18", "M-19-16V14M-19-10Q-10-22-9-8V14M-9-10Q0-22 1-8V12Q2 20 13 17M8 11 14 17 8 22", "M-16 17 17-17M1-17H17V-1M-13-1 1 14", "M-17-16-10 8-4-14Q3-20 3-6V12Q2 21-6 21M3 6C8-3 18 0 16 8 13 16 5 13 3 6", "M-18-4-11-11-3-4 4-11 12-4 18-10M-18 10-11 3-3 10 4 3 12 10 18 4", "M-13-20Q0 0-13 20M13-20Q0 0 13 20M-15 0H15"].map(d => d.replace(/(\.\d)00/g, "$1"));
const sign = (color: string, n: number) => pictureOf(`sign${n}`, color, (c, f) => { const p = new Path2D(SIGNS[n]); c.lineCap = c.lineJoin = "round"; for (const [w, ink] of [[8, "#120a22b3"], [3.6, blend2(f, "#ffffff", 0.55)]] as const) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(p); } });
const seed = () => pictureOf("seed", "#ffffff", c => { c.strokeStyle = "#ffffff"; c.lineCap = "round"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -4); for (let i = -5; i <= 5; i++) { const a = i * 0.27 - Math.PI / 2; c.moveTo(0, -4); c.lineTo(Math.cos(a) * 26, -4 + Math.sin(a) * 24); } c.stroke(); for (let i = -5; i <= 5; i++) { const a = i * 0.27 - Math.PI / 2; ball(c, Math.cos(a) * 26, -4 + Math.sin(a) * 24, 1.7, "#ffffff"); } c.fillStyle = "#a9824f"; c.beginPath(); c.ellipse(0, 28, 2.6, 6, 0, 0, TAU); c.fill(); });
const drop = (color: string) => pictureOf("drop", color, (c, f) => { const g = c.createLinearGradient(-14, -24, 14, 26); g.addColorStop(0, "#ffffff"); g.addColorStop(0.45, `${blend2(f, "#cfeaff", 0.55)}cc`); g.addColorStop(1, `${blend2(f, "#1c5fa8", 0.45)}e6`); c.fillStyle = g; c.strokeStyle = "#ffffffb3"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(8, -12, 19, -2, 19, 11); c.arc(0, 11, 19, 0, Math.PI); c.bezierCurveTo(-19, -2, -8, -12, 0, -30); c.fill(); c.stroke(); c.fillStyle = "#ffffffd9"; c.beginPath(); c.ellipse(-8, 12, 3, 6.5, 0.4, 0, TAU); c.fill(); });
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const pixelHeart = (color: string) => pictureOf("pixelheart", color, (c, f) => { const s = 9; HEART.forEach((row, y) => [...row].forEach((on, x) => { if (on === "0") return; c.fillStyle = y < 2 && (x === 1 || x === 4) ? blend2(f, "#ffffff", 0.75) : y > 2 ? blend2(f, "#2a0818", 0.22) : f; c.fillRect((x - 3.5) * s, (y - 3) * s, s + 0.4, s + 0.4); })); });
const pearl = (color: string) => pictureOf("pearl", color, (c, f) => { const g = c.createRadialGradient(-9, -10, 2, 0, 0, 28); g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, blend2("#f6f0ff", f, 0.14)); g.addColorStop(0.75, blend2("#d9d0ea", f, 0.4)); g.addColorStop(1, blend2("#8f86a8", f, 0.35)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.fill(); ball(c, -10, -11, 4.4, "#ffffff"); });
const metal = (light: string) => pictureOf("metal", light, (c, f) => { const g = c.createLinearGradient(-20, -24, 16, 24); [[0, "#ffffff"], [0.3, f], [0.48, "#5b606e"], [0.55, "#f3f5fa"], [1, "#7b8190"]].forEach(([k, x]) => g.addColorStop(k as number, x as string)); c.fillStyle = g; c.strokeStyle = "#2a2d38"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.stroke(); });
const star5 = (color: string) => shapeOf("star", color);

/** Every trail in here. `size` in a bit is already the person's own size */
export function moreTrails(t: Tools): Record<string, Kind> {
    const even = (b: Bit) => 7 * t.size() * (0.88 + t.some(b.n, 7) * 0.24);
    /** One small picture for each step, all nearly the same size and swinging a little instead of spinning anyhow */
    const swing = (picture: (b: Bit) => HTMLCanvasElement, k = 1.5, far = 0.35) => (ctx: Ctx, _: number, b: Bit, left: number) => { ctx.rotate(Math.sin(b.turn * 1.4 + b.n) * far); stamp(ctx, picture(b), even(b) * k * grow(left)); };
    const loose = (ctx: Ctx, b: Bit, far: number) => ctx.translate((t.some(b.n) - 0.5) * far * t.size(), (t.some(b.n, 2) - 0.5) * far * t.size());
    const age = (b: Bit, now: number) => Math.min(1, (now - b.born) / t.life());
    return {
        // ---------- Lines and light ----------
        neon: { name: "Neon", group: "Lines and light", gap: 5, life: 700, line(ctx, now) { const r = t.curve(now), [a] = t.colors(); t.taper(ctx, r, 16, t.blend, 0.14); t.taper(ctx, r, 9, t.blend, 0.32); t.taper(ctx, r, 4.4, () => a, 0.9); t.taper(ctx, r, 1.7, () => "#ffffff", 0.95); } },
        laser: { name: "Laser", group: "Lines and light", gap: 5, life: 300, glow: true, line(ctx, now) { const r = t.curve(now), [a] = t.colors(), tip = t.bits().at(-1); t.band(ctx, r, () => -2.2 * t.size(), () => 2.2 * t.size(), l => `${a}${Math.round(l * 200).toString(16).padStart(2, "0")}`); t.band(ctx, r, () => -0.8 * t.size(), () => 0.8 * t.size(), l => `#ffffff${Math.round(l * 255).toString(16).padStart(2, "0")}`); if (tip) { ctx.save(); ctx.globalAlpha = (1 - age(tip, now)) * t.strength(); ctx.translate(tip.x, tip.y); stamp(ctx, glowOf(a), 13 * t.size()); ctx.restore(); } } },
        beam: { name: "Light beam", group: "Lines and light", gap: 6, life: 620, glow: true, line(ctx, now) { const r = t.curve(now), [a] = t.colors(); for (const [w, k] of [[30, 0.1], [20, 0.16], [11, 0.24], [4, 0.6]]) t.taper(ctx, r, w, l => blend2(a, "#fffbe8", 0.4 + l * 0.6), k); } },
        holo: { name: "Holographic", group: "Lines and light", gap: 6, life: 950, line(ctx, now) { const r = t.curve(now), w = 6 * t.size(), shift = now / 500; for (const run of r) for (let i = 0; i < run.length - 1; i += 3) { const part = [run.slice(i, i + 5)]; t.band(ctx, part, p => -w * p.left, p => w * p.left, () => blend2(hue(run[i].n * 0.22 + shift), "#ffffff", 0.32)); } t.band(ctx, r, p => -w * 0.75 * p.left, p => -w * 0.35 * p.left, () => "#ffffff", 0.65); t.taper(ctx, r, 1, () => "#ffffff", 0.5, p => w * 0.7 * p.left); } },
        electric: { name: "Electric", group: "Lines and light", gap: 7, life: 480, glow: true, line(ctx, now) {
            const r = t.curve(now), [a, b] = t.colors(), beat = Math.floor(now / 80); t.taper(ctx, r, 8, () => a, 0.22); t.taper(ctx, r, 2.4, () => blend2(a, "#ffffff", 0.65), 1);
            ctx.lineCap = "round";
            for (const p of t.bits()) { const k = age(p, now), f = t.some(p.n + beat * 7, 4); if (k > 0.8 || f < 0.84) continue; const w = t.some(p.n + beat) * TAU, s = (9 + 12 * t.some(p.n + beat, 2)) * t.size(); ctx.globalAlpha = (1 - k) * t.strength(); ctx.strokeStyle = blend2(b, "#ffffff", 0.5); ctx.lineWidth = 1.3 * t.size(); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(w + 0.5) * s * 0.5, p.y + Math.sin(w + 0.5) * s * 0.5); ctx.lineTo(p.x + Math.cos(w) * s, p.y + Math.sin(w) * s); ctx.stroke(); }
        } },
        inkline: { name: "Ink", group: "Lines and light", gap: 5, life: 1100, line(ctx, now) { const [a] = t.colors(), ink = blend2(a, "#0a0a18", 0.35), r = t.curve(now); t.band(ctx, r, p => -(2.2 + 2.6 * Math.abs(Math.sin(p.n * 0.13))) * t.size() * Math.min(1, p.left * 1.6), p => (2.2 + 2 * Math.abs(Math.cos(p.n * 0.17))) * t.size() * Math.min(1, p.left * 1.6), () => ink, 0.92); for (const b of t.bits()) { if (b.n % 9) continue; const k = age(b, now); ctx.globalAlpha = Math.min(1, (1 - k) * 2) * t.strength(); ball(ctx, b.x + (t.some(b.n) - 0.5) * 24, b.y + (t.some(b.n, 2) - 0.5) * 24 + k * 6, (0.8 + 1.8 * t.some(b.n, 3)) * t.size(), ink); } } },
        aurora: { name: "Northern lights", group: "Lines and light", gap: 7, life: 1500, glow: true, line(ctx, now) { const r = t.curve(now), tones = ["#3df0a8", "#38c8e8", "#8f6bff"]; tones.forEach((c, i) => t.band(ctx, r, p => (Math.sin(p.n * 0.16 + now / 600 + i * 2) * 8 + i * 5 - 24) * t.size() * (0.3 + p.left * 0.7), p => (Math.sin(p.n * 0.16 + now / 600 + i * 2) * 8 + i * 6) * t.size() * (0.3 + p.left * 0.7), l => `${c}${Math.round(l * 120).toString(16).padStart(2, "0")}`)); } },
        wave: { name: "Waveform", group: "Lines and light", gap: 7, life: 900, line(ctx, now) { ctx.lineCap = "round"; for (const b of t.bits()) { const left = 1 - age(b, now), h = (3 + 15 * Math.abs(Math.sin(now / 130 + b.n * 0.9) * Math.sin(b.n * 0.37 + 1))) * t.size() * left; ctx.globalAlpha = Math.min(1, left * 2) * t.strength(); ctx.strokeStyle = t.blend(left); ctx.lineWidth = 3 * t.size(); ctx.beginPath(); ctx.moveTo(b.x, b.y - h); ctx.lineTo(b.x, b.y + h); ctx.stroke(); } } },
        scanline: { name: "Scanline", group: "Digital", gap: 8, life: 700, glow: true, draw(ctx, _, b, left) { const w = (16 + 30 * t.some(b.n)) * t.size() * (0.4 + left * 0.6), y = Math.round((t.some(b.n, 2) - 0.5) * 22) * t.size(), g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, `${b.color}00`); g.addColorStop(0.5, blend2(b.color, "#ffffff", 0.5)); g.addColorStop(1, `${b.color}00`); ctx.fillStyle = g; ctx.fillRect(-w, y, w * 2, 1.7 * t.size()); } },
        // ---------- Dust and gems ----------
        glitter: { name: "Glitter", group: "Dust and gems", gap: 5, life: 800, fall: 0.5, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 24); const flash = Math.max(0, Math.sin(b.turn * 9 + b.n * 2.3)) ** 6; ctx.globalAlpha *= 0.7 + flash * 0.3; ball(ctx, 0, 0, (1.1 + t.some(b.n, 3) * 1.5) * t.size(), blend2(b.color, "#ffffff", 0.35 + flash * 0.6)); if (flash > 0.5) t.twinkle(ctx, 5.5 * flash * t.size() * Math.min(1, left * 2), b.color); } },
        stardust: { name: "Stardust", group: "Dust and gems", gap: 5, life: 1300, fall: 0.35, sway: 0.8, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 30); stamp(ctx, glowOf(blend2(b.color, "#fff1c4", b.n % 3 ? 0.2 : 0.7)), (3 + 4 * t.some(b.n, 3) ** 2) * t.size() * (0.5 + left * 0.5)); } },
        moondust: { name: "Moon dust", group: "Sky and magic", gap: 6, life: 1500, fall: 0.25, sway: 1, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 26); stamp(ctx, glowOf(b.n % 2 ? "#d9dcec" : "#b9a5f2"), (3 + 3.4 * t.some(b.n, 3)) * t.size() * (0.4 + left * 0.6)); } },
        magic: { name: "Magic dust", group: "Sky and magic", gap: 6, life: 1100, fall: 0.6, sway: 1.4, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 24); const c = hue(b.n * 0.55); if (b.n % 9 === 0) { const f = Math.max(0, Math.sin((1 - left) * 9)); return t.twinkle(ctx, (3 + 5 * f) * t.size() * Math.min(1, left * 3), c); } stamp(ctx, glowOf(c), (3 + 3 * t.some(b.n, 3)) * t.size() * (0.4 + left * 0.6)); } },
        chromedust: { name: "Chrome dust", group: "Dust and gems", gap: 8, life: 900, fall: 0.9, draw(ctx, _, b, left) { loose(ctx, b, 20); stamp(ctx, metal("#c9cedb"), (2 + 2.4 * t.some(b.n, 3)) * 1.5 * t.size() * grow(left) * (0.4 + left * 0.6)); } },
        glassy: { name: "Glassy", group: "Dust and gems", gap: 18, life: 1100, fall: 0.8, spin: 0.4, draw: (ctx, _, b, left) => stamp(ctx, shard(b.color, b.n % 3), even(b) * (0.9 + t.some(b.n) * 0.5) * grow(left)) },
        diamond: { name: "Diamond dust", group: "Dust and gems", gap: 17, life: 1100, fall: 0.6, draw(ctx, _, b, left) { loose(ctx, b, 14); ctx.rotate(Math.sin(b.turn + b.n) * 0.3); stamp(ctx, jewel(blend2(b.color, "#dff4ff", 0.35)), even(b) * 0.95 * grow(left)); const f = Math.sin(b.turn * 4 + b.n * 1.7); if (f > 0.9) { ctx.globalCompositeOperation = "lighter"; ctx.translate(-2, -4); t.twinkle(ctx, 5 * t.size(), "#ffffff"); } } },
        pearls: { name: "Pearls", group: "Dust and gems", gap: 13, life: 1000, draw: (ctx, _, b, left) => stamp(ctx, pearl(b.color), (b.n % 4 ? 5.2 : 7.6) * t.size() * grow(left) * (0.35 + left * 0.65)) },
        prism: { name: "Prism", group: "Dust and gems", gap: 13, life: 850, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 16); ctx.rotate(0.5 + (t.some(b.n) - 0.5) * 0.5); const w = (7 + 8 * t.some(b.n, 3)) * t.size() * grow(left), g = ctx.createLinearGradient(-w, 0, w, 0); SPECTRUM.slice(0, 6).forEach((c, i) => g.addColorStop(i / 5, i === 0 || i === 5 ? `${c}00` : c)); ctx.fillStyle = g; ctx.fillRect(-w, -2.4 * t.size(), w * 2, 4.8 * t.size() * (0.4 + left * 0.6)); } },
        // ---------- Cute ----------
        rosepetals: { name: "Rose petals", group: "Flowers and leaves", gap: 24, life: 1500, fall: 0.9, sway: 2.2, draw(ctx, _, b, left) { ctx.rotate(b.turn * 0.7 + b.n); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b.turn * 1.5 + b.n))); stamp(ctx, petalOf(["#d3203f", "#f0668a", "#a8142f", "#ff9ab4"][b.n % 4]), even(b) * 1.45 * grow(left)); } },
        sakura: { name: "Sakura", group: "Flowers and leaves", gap: 30, life: 1700, fall: 0.7, sway: 1.8, draw(ctx, _, b, left) { if (b.n % 3) { ctx.rotate(b.turn * 0.55 + b.n); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(b.turn * 1.2 + b.n))); return stamp(ctx, petalOf("#ffb7d3"), even(b) * 1.3 * grow(left)); } ctx.rotate(b.turn * 0.25 + b.n); stamp(ctx, shapeOf("blossom", "#ffaacb"), even(b) * 1.45 * grow(left)); } },
        daisy: { name: "Daisies", group: "Flowers and leaves", gap: 32, life: 1300, fall: 0.5, spin: 0.35, draw: (ctx, _, b, left) => stamp(ctx, daisy(), even(b) * 1.25 * grow(left)) },
        maple: { name: "Maple leaves", group: "Flowers and leaves", gap: 34, life: 1600, fall: 1, sway: 2.8, draw(ctx, _, b, left) { ctx.rotate(Math.sin(b.turn + b.n) * 0.8); ctx.scale(0.45 + 0.55 * Math.abs(Math.cos(b.turn * 0.9 + b.n)), 1); stamp(ctx, shapeOf("maple", ["#d8391f", "#ef7a26", "#b8251c"][b.n % 3]), even(b) * 1.65 * grow(left)); } },
        dandelion: { name: "Dandelion", group: "Flowers and leaves", gap: 28, life: 2000, fall: -0.5, sway: 2, draw: swing(() => seed(), 1.55, 0.4) },
        teddy: { name: "Teddy bears", group: "Cute", gap: 38, life: 1200, fall: 0.3, draw: swing(b => teddy(["#b97a45", "#d9a26a"][b.n % 2]), 1.4, 0.2) },
        cherries: { name: "Cherries", group: "Cute", gap: 36, life: 1200, fall: 0.8, draw: swing(() => cherries(), 1.4) },
        ladybug: { name: "Ladybugs", group: "Cute", gap: 40, life: 1500, draw(ctx, _, b, left) { ctx.rotate(b.dir + Math.PI / 2 + Math.sin(b.turn * 4) * 0.12); ctx.translate(0, (left - 1) * 18 * t.size()); stamp(ctx, ladybug(), even(b) * 1.05 * grow(left)); } },
        bentheart: { name: "Crescent hearts", group: "Cute", gap: 32, life: 1200, fall: -0.7, draw: swing(b => bentHeart(b.color), 1.35, 0.3) },
        pixelheart: { name: "Pixel hearts", group: "Digital", gap: 32, life: 1200, fall: -0.8, draw: (ctx, _, b, left) => { ctx.imageSmoothingEnabled = false; stamp(ctx, pixelHeart(b.color), even(b) * 1.15 * grow(left)); ctx.imageSmoothingEnabled = true; } },
        wings: { name: "Butterfly wings", group: "Cute", gap: 32, life: 1600, fall: 0.35, sway: 2.4, draw(ctx, _, b, left) { const [x, y] = t.colors(); ctx.rotate(Math.sin(b.turn + b.n) * 0.9); ctx.scale(b.n % 2 ? 1 : -1, 1); stamp(ctx, wingOf(b.color, b.color === x ? y : x), even(b) * 1.35 * grow(left)); } },
        flutter: { name: "Butterfly dust", group: "Cute", gap: 26, life: 1000, fall: -0.7, sway: 1.8, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 14); ctx.scale(0.35 + 0.65 * Math.abs(Math.sin(b.turn * 6 + b.n)), 1); stamp(ctx, shapeOf("butterfly", blend2(b.color, "#ffffff", 0.35)), 6 * t.size() * grow(left) * (0.6 + left * 0.4)); } },
        // ---------- Sky and magic ----------
        ministars: { name: "Mini stars", group: "Sky and magic", gap: 20, life: 900, draw(ctx, _, b, left) { loose(ctx, b, 18); ctx.rotate(Math.sin(b.n) * 0.4); stamp(ctx, star5(b.color), (b.n % 3 ? 5.5 : 8) * t.size() * grow(left) * Math.min(1, left * 2.5)); } },
        shooting: { name: "Shooting stars", group: "Sky and magic", gap: 44, life: 900, glow: true, draw(ctx, _, b, left) { const a = Math.PI * 0.8 + (t.some(b.n) - 0.5) * 0.3, go = (1 - left) * 34 * t.size(), len = 26 * t.size() * Math.min(1, (1 - left) * 4) * left; ctx.translate(Math.cos(a) * go, Math.sin(a) * go); const g = ctx.createLinearGradient(0, 0, -Math.cos(a) * len, -Math.sin(a) * len); g.addColorStop(0, "#ffffff"); g.addColorStop(1, `${b.color}00`); ctx.strokeStyle = g; ctx.lineCap = "round"; ctx.lineWidth = 2 * t.size(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-Math.cos(a) * len, -Math.sin(a) * len); ctx.stroke(); t.twinkle(ctx, 6 * t.size() * left, b.color); } },
        meteors: { name: "Meteor shower", group: "Sky and magic", gap: 14, life: 800, glow: true, draw(ctx, _, b, left) { loose(ctx, b, 30); const go = (1 - left) * 40 * t.size(), len = (9 + 13 * t.some(b.n, 4)) * t.size() * left; ctx.translate(-go * 0.5, go); const g = ctx.createLinearGradient(0, 0, len * 0.45, -len); g.addColorStop(0, "#fff4d8"); g.addColorStop(0.3, "#ff9a3d"); g.addColorStop(1, "#ff4d2e00"); ctx.strokeStyle = g; ctx.lineCap = "round"; ctx.lineWidth = 2.2 * t.size(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.45, -len); ctx.stroke(); } },
        planets: { name: "Planet rings", group: "Sky and magic", gap: 38, life: 1500, draw(ctx, _, b, left) { const s = even(b) * grow(left), tones = [["#e8b27a", "#8a4a2e"], ["#8fb8ff", "#3a4aa8"], ["#d7a0ff", "#6a349e"], ["#8fe6c8", "#24786a"]][b.n % 4]; ctx.rotate(-0.4); const ring = (from: number, to: number) => { ctx.strokeStyle = blend2(tones[0], "#ffffff", 0.5); ctx.lineWidth = 2 * t.size(); ctx.beginPath(); ctx.ellipse(0, 0, s * 1.5, s * 0.48, 0, from, to); ctx.stroke(); }; ring(Math.PI, TAU); const g = ctx.createRadialGradient(-s * 0.3, -s * 0.3, 1, 0, 0, s); g.addColorStop(0, blend2(tones[0], "#ffffff", 0.5)); g.addColorStop(1, tones[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 0.82, 0, TAU); ctx.fill(); ring(0, Math.PI); const m = b.turn * 2.4; ball(ctx, Math.cos(m) * s * 1.5, Math.sin(m) * s * 0.48, 1.8 * t.size(), "#ffffff"); } },
        zodiac: { name: "Zodiac", group: "Sky and magic", gap: 40, life: 1700, draw: (ctx, _, b, left) => stamp(ctx, sign(b.color, b.n % 12), even(b) * 1.4 * grow(left)) },
        phases: { name: "Moon phases", group: "Sky and magic", gap: 30, life: 1700, draw: (ctx, _, b, left) => stamp(ctx, phase(b.n % 8), even(b) * 1.15 * grow(left)) },
        orbits: { name: "Orbit", group: "Sky and magic", gap: 15, life: 1000, draw(ctx, _, b, left) { const a = b.turn * 5 + b.n * 2.1, r = 11 * t.size() * Math.min(1, (1 - left) * 5); ball(ctx, Math.cos(a) * r, Math.sin(a) * r, (1.5 + (b.n % 3) * 0.7) * t.size() * (0.4 + left * 0.6), b.color); } },
        firework: { name: "Firework", group: "Sky and magic", gap: 60, life: 950, glow: true, draw(ctx, _, b, left) { const out = 1 - left ** 2.4, c = hue(b.n * 1.7); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + b.n, r = 25 * t.size() * out * (0.75 + 0.25 * (i % 2)); ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r + (1 - left) ** 2 * 10); stamp(ctx, glowOf(i % 3 ? c : "#fff3c8"), 3.8 * t.size() * left); ctx.restore(); } } },
        // ---------- Digital ----------
        digital: { name: "Digital", group: "Digital", gap: 9, life: 750, draw(ctx, _, b, left) { const go = (1 - left) * 22 * t.size(), a = t.some(b.n) * TAU, s = (2 + 3 * t.some(b.n, 3)) * t.size() * (0.4 + left * 0.6); ctx.fillStyle = b.color; ctx.fillRect(Math.round(Math.cos(a) * go), Math.round(Math.sin(a) * go), s, s); } },
        eightbit: { name: "8-bit", group: "Digital", gap: 11, life: 620, draw(ctx, _, b, left) { const s = Math.round(11 * t.size() * Math.ceil(left * 4) / 4), at = (v: number) => Math.round(v / 11) * 11 - v; ctx.translate(at(b.x), at(b.y)); ctx.fillStyle = blend2(b.color, "#000000", 0.45); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.fillStyle = b.color; ctx.fillRect(-s / 2, -s / 2, s - 2, s - 2); ctx.fillStyle = "#ffffff99"; ctx.fillRect(-s / 2, -s / 2, s - 2, 2); } },
        glitch: { name: "Glitch", group: "Digital", gap: 11, life: 460, glow: true, draw(ctx, _, b, left) { const beat = Math.floor(b.turn * 6), w = (6 + 20 * t.some(b.n + beat)) * t.size(), h = (1.5 + 3.5 * t.some(b.n, 2)) * t.size(), y = (t.some(b.n + beat, 5) - 0.5) * 20 * t.size(), off = 4 * t.size() * left; for (const [c, x] of [["#ff2a4d", -off], ["#1fe6ff", off], ["#5dff7a", 0]] as const) { ctx.fillStyle = c; ctx.fillRect(x - w / 2, y, w, h); } } },
        coins: { name: "Game coins", group: "Digital", gap: 34, life: 1000, draw(ctx, _, b, left) { ctx.translate(0, -26 * t.size() * (1 - left) * left * 2); ctx.scale(Math.cos(b.turn * 4) || 0.05, 1); stamp(ctx, coin(), even(b) * 1.05 * grow(left)); } },
        dice: { name: "Dice", group: "Digital", gap: 40, life: 1200, fall: 0.6, spin: 0.5, draw: (ctx, _, b, left) => stamp(ctx, die(b.color, b.n * 5 % 6), even(b) * 1.15 * grow(left)) },
        crosses: { name: "Crosses", group: "Digital", gap: 18, life: 900, fall: 0.3, draw(ctx, _, b, left) { loose(ctx, b, 14); stamp(ctx, plus(b.color), (b.n % 3 ? 4.5 : 7) * t.size() * grow(left) * (0.4 + left * 0.6)); } },
        blocks: { name: "Mini blocks", group: "Digital", gap: 24, life: 1100, fall: 1.1, sway: 1, draw: (ctx, _, b, left) => stamp(ctx, cube(hue(b.n * 1.1)), even(b) * 0.95 * grow(left)) },
        rain: { name: "Digital rain", group: "Digital", gap: 17, life: 1000, draw(ctx, _, b, left) { ctx.font = `700 ${11 * t.size()}px Consolas, monospace`; ctx.textAlign = "center"; const go = (1 - left) * 34 * t.size(); for (let i = 0; i < 4; i++) { ctx.globalAlpha = Math.min(1, left * 1.8) * (1 - i * 0.24) * t.strength(); ctx.fillStyle = i ? "#2fe06f" : "#d9ffe6"; ctx.fillText("01<>7#$%+=XZ"[Math.floor(t.some(b.n * 9 + i + Math.floor(b.turn * 5), 3) * 12)], 0, go - i * 11 * t.size()); } } },
        // ---------- Weather and sea ----------
        snowdust: { name: "Snow dust", group: "Weather and sea", gap: 7, life: 1500, fall: 0.8, sway: 1.8, draw(ctx, _, b, left) { loose(ctx, b, 22); ctx.globalAlpha *= 0.85; stamp(ctx, glowOf("#e6f3ff"), (3 + 3.4 * t.some(b.n, 3)) * t.size() * (0.5 + left * 0.5)); } },
        snowfall: { name: "Snowfall", group: "Weather and sea", gap: 20, life: 1700, fall: 1.3, sway: 1.8, draw(ctx, _, b, left) { loose(ctx, b, 20); ctx.rotate(b.turn * 0.4); stamp(ctx, flakeOf("#cfe6ff", b.n % 3), (3.5 + 3.4 * t.some(b.n)) * t.size() * grow(left)); } },
        seafoam: { name: "Seafoam", group: "Weather and sea", gap: 10, life: 1200, fall: -0.4, sway: 1, draw(ctx, _, b, left) { loose(ctx, b, 24); stamp(ctx, b.n % 3 ? bubbleOf("#bff3ee", "#e8fffb") : hazeOf("#d8fff8"), (2.2 + 4.4 * t.some(b.n, 3)) * t.size() * grow(left) * (0.6 + left * 0.4)); } },
        raindrops: { name: "Raindrops", group: "Weather and sea", gap: 22, life: 900, draw(ctx, _, b, left) { if (left > 0.3) { ctx.translate(0, (1 - left) ** 2 * 44 * t.size()); return stamp(ctx, drop("#6fb9ff"), even(b) * 0.85 * grow(left)); } const k = 1 - left / 0.3; ctx.globalAlpha = (1 - k) * t.strength(); ctx.strokeStyle = "#bfe2ff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, 22 * t.size(), 9 * k * t.size(), 3 * k * t.size(), 0, 0, TAU); ctx.stroke(); } },
        shells: { name: "Seashells", group: "Weather and sea", gap: 36, life: 1400, fall: 0.4, draw: swing(b => shapeOf("shell", ["#ffc9a8", "#ffd9e2", "#e6c8ff"][b.n % 3]), 1.4, 0.5) }
    };
}
