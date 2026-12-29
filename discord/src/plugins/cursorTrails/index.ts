/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { blend2, bubbleOf, flakeOf, forgetPictures, glowOf, hazeOf, petalOf, shapeOf, stamp, wingOf } from "@utils/lunarPictures";
import { accents, hasFlag } from "@utils/lunarRoot";
import definePlugin, { OptionType } from "@utils/types";

interface Bit { x: number; y: number; vx: number; vy: number; size: number; color: string; born: number; turn: number; glyph: string; dir: number; n: number; }
type Ctx = CanvasRenderingContext2D;
type Draw = (ctx: Ctx, s: number, b: Bit, left: number) => void;

/** How bits of a trail move: how fast they rise or fall, how much they sway and spin, how far apart they are */
interface Kind { name: string; shapes?: string; draw?: Draw; line?: (ctx: Ctx, now: number) => void; fall?: number; sway?: number; spin?: number; gap?: number; size?: number; life?: number; glow?: boolean; }

const TAU = Math.PI * 2;
const star = (points: number, inner: number) => (ctx: Ctx, s: number) => {
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 ? s * inner : s, a = i * Math.PI / points - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
};
/** Your two colors mixed, from the tail to the tip */
const blend = (left: number) => { const [a, b] = colors(); return blend2(b, a, left); };

// ---------- Lines: one smooth curve through the pointer's path, with its sideways direction, so bands can have an edge ----------
interface Spot { x: number; y: number; nx: number; ny: number; left: number; n: number; }
function curve(now: number): Spot[][] {
    const runs: Spot[][] = [];
    let run: Spot[] = [];
    const span = life();
    for (let i = 1; i < bits.length - 1; i++) {
        const [a, b, c] = [bits[i - 1], bits[i], bits[i + 1]];
        // The pointer left the window and came back somewhere else
        if (Math.hypot(a.x - b.x, a.y - b.y) > 260 || Math.hypot(b.x - c.x, b.y - c.y) > 260) { if (run.length > 1) runs.push(run); run = []; continue; }
        const [sx, sy, ex, ey] = [(a.x + b.x) / 2, (a.y + b.y) / 2, (b.x + c.x) / 2, (b.y + c.y) / 2];
        const parts = Math.min(8, Math.max(2, Math.ceil(Math.hypot(ex - sx, ey - sy) / 7)));
        for (let k = 0; k < parts; k++) {
            const t = k / parts, u = 1 - t;
            const dx = 2 * u * (b.x - sx) + 2 * t * (ex - b.x), dy = 2 * u * (b.y - sy) + 2 * t * (ey - b.y), d = Math.hypot(dx, dy) || 1;
            const born = u * u * (a.born + b.born) / 2 + 2 * u * t * b.born + t * t * (b.born + c.born) / 2;
            run.push({ x: u * u * sx + 2 * u * t * b.x + t * t * ex, y: u * u * sy + 2 * u * t * b.y + t * t * ey, nx: -dy / d, ny: dx / d, left: Math.max(0, 1 - (now - born) / span), n: b.n + t });
        }
    }
    if (run.length > 1) runs.push(run);
    return runs;
}
/** Fills the space between two edges, given as distances from the middle. Neighbours share a color, so no seams show */
function band(ctx: Ctx, runs: Spot[][], from: (p: Spot) => number, to: (p: Spot) => number, color: (left: number) => string, alpha = 1) {
    ctx.globalAlpha = alpha * strength();
    for (const run of runs) for (let i = 0; i < run.length - 1; i += 6) {
        const part = run.slice(i, i + (alpha === 1 && strength() === 1 ? 8 : 7));
        ctx.fillStyle = color(part[part.length >> 1].left);
        ctx.beginPath();
        for (const p of part) { const o = from(p); ctx.lineTo(p.x + p.nx * o, p.y + p.ny * o); }
        for (const p of part.reverse()) { const o = to(p); ctx.lineTo(p.x + p.nx * o, p.y + p.ny * o); }
        ctx.fill();
    }
}
/** A tapered line in the middle of the path, or beside it */
const taper = (ctx: Ctx, runs: Spot[][], width: number, color: (left: number) => string, alpha = 1, beside: (p: Spot) => number = () => 0) => {
    const w = width * settings.store.size / 2;
    band(ctx, runs, p => beside(p) - w * p.left, p => beside(p) + w * p.left, color, alpha);
};
const size = () => settings.store.size;
/** The same "random" number for the same bit every time, so nothing jitters */
const some = (n: number, k = 1) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

const twinkle = (ctx: Ctx, s: number, color: string) => {
    stamp(ctx, glowOf(color), s * 1.9);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    star(4, 0.11)(ctx, s * 1.5);
    ctx.fill();
};
/** Turned towards you and away again as it falls */
const tumble = (ctx: Ctx, b: Bit, depth = 0.75) => ctx.scale(1, 1 - depth + depth * Math.abs(Math.cos(b.turn * 1.7 + b.n)));

/** Trails that were taken out, and what they became */
const MOVED: Record<string, string> = {
    kitty: "paw", bunny: "paw", sweets: "berry", xmas: "snow", cloud: "smoke", moon: "sparkle", pixel: "sparkle", confetti: "petal", ghost: "fade", dots: "fade", triangles: "sparkle", squares: "sparkle", spooky: "smoke", ocean: "bubble", cards: "heart", space: "stars"
};

const KINDS: Record<string, Kind> = {
    petal: { name: "Cherry blossom petals", fall: 0.8, sway: 2.2, spin: 0.8, life: 1500, gap: 26, draw(ctx, _, b, left) { tumble(ctx, b); stamp(ctx, petalOf(b.color), b.size * 1.6 * Math.min(1, (1 - left) * 9) * (0.75 + left * 0.25)); } },
    melody: { name: "Melody", gap: 9, life: 1500, line(ctx, now) {
        const runs = curve(now), wave = (p: Spot) => Math.sin(p.n * 0.35) * 2.5;
        for (let i = -2; i <= 2; i++) taper(ctx, runs, 1.5, blend, 0.8, p => (i * 4.6 + wave(p)) * size() * (0.45 + p.left * 0.55));
        for (const b of bits) {
            if (b.n % 7) continue;
            const left = Math.max(0, 1 - (now - b.born) / life()), up = (some(b.n) - 0.5) * 16 * size();
            ctx.save();
            ctx.translate(b.x, b.y + up);
            ctx.rotate(Math.sin(b.n) * 0.2);
            ctx.globalAlpha = Math.min(1, left * 2) * strength();
            stamp(ctx, shapeOf("note", b.n % 2 ? colors()[0] : colors()[1]), 12 * size() * Math.min(1, (1 - left) * 14));
            ctx.restore();
        }
    } },
    sparkle: { name: "Sparkles", fall: 0.3, gap: 13, life: 950, glow: true, draw(ctx, _, b, left) {
        const pulse = 0.62 + 0.38 * Math.sin(b.turn * 5 + b.n), big = b.n % 3 ? 0.45 : 1.1;
        ctx.translate((some(b.n) - 0.5) * 20, (some(b.n, 2) - 0.5) * 20);
        twinkle(ctx, b.size * big * pulse * Math.min(1, (1 - left) * 7) * (0.3 + left * 0.7), b.color);
    } },
    comet: { name: "Comet", gap: 6, life: 700, glow: true, line(ctx, now) {
        const runs = curve(now), [a] = colors();
        taper(ctx, runs, 26, blend, 0.2);
        taper(ctx, runs, 14, blend, 0.5);
        taper(ctx, runs, 6, left => blend2(a, "#ffffff", 0.3 + left * 0.7), 0.95);
        for (const b of bits) {
            const age = (now - b.born) / life();
            if (b.n % 2 || age > 1) continue;
            const side = some(b.n) * TAU, far = 22 * age * (0.4 + some(b.n, 3)) * size();
            ctx.save();
            ctx.globalAlpha = (1 - age) * strength();
            ctx.translate(b.x + Math.cos(side) * far, b.y + Math.sin(side) * far + age * 10);
            stamp(ctx, glowOf(b.color), (2 + 4 * some(b.n, 5)) * size());
            ctx.restore();
        }
        const tip = bits.at(-1);
        if (tip) { const left = Math.max(0, 1 - (now - tip.born) / life()); ctx.save(); ctx.globalAlpha = left * strength(); ctx.translate(tip.x, tip.y); stamp(ctx, glowOf(a), 21 * left * size()); ctx.restore(); }
    } },
    ribbon: { name: "Silk ribbon", gap: 7, life: 1150, line(ctx, now) {
        // It turns over as it goes: the band gets thin, and comes back with its darker side
        const runs = curve(now), w = (p: Spot) => Math.sin(p.n * 0.3) * 9 * size() * Math.min(1, p.left * 1.7), mid = (p: Spot) => Math.sin(p.n * 0.15) * 4 * size();
        const front = (k: number) => (p: Spot) => mid(p) + Math.max(0, w(p)) * k, back = (k: number) => (p: Spot) => mid(p) + Math.min(0, w(p)) * k;
        band(ctx, runs, back(-1), back(1), l => blend2(blend(l), "#1a0a2a", 0.42));
        band(ctx, runs, front(-1), front(1), blend);
        band(ctx, runs, front(-0.7), front(-0.15), l => blend2(blend(l), "#ffffff", 0.55), 0.75);
        taper(ctx, runs, 1.2, l => blend2(blend(l), "#ffffff", 0.35), 0.8, mid);
    } },
    rainbow: { name: "Rainbow", gap: 6, life: 950, line(ctx, now) {
        const runs = curve(now), tones = ["#ff5f6d", "#ff9f45", "#ffe15a", "#5be39a", "#4fb8ff", "#a274ff"], w = 3.1 * size();
        tones.forEach((c, i) => band(ctx, runs, p => (i - 3) * w * p.left - 0.4, p => (i - 2) * w * p.left, () => c, 0.95));
        band(ctx, runs, p => -2.7 * w * p.left, p => -2.2 * w * p.left, () => "#ffffff", 0.45);
    } },
    helix: { name: "Helix", gap: 6, life: 1050, line(ctx, now) {
        const runs = curve(now), [a, b] = colors(), wide = 11 * size(), pos = (d: number) => (p: Spot) => Math.sin(p.n * 0.42) * wide * d * (0.35 + p.left * 0.65);
        ctx.strokeStyle = blend2(a, b, 0.5);
        for (const run of runs) for (let i = 0; i < run.length; i += 7) {
            const p = run[i], o = pos(1)(p);
            ctx.globalAlpha = p.left * 0.55 * strength();
            ctx.lineWidth = 1.4 * size();
            ctx.beginPath();
            ctx.moveTo(p.x + p.nx * o, p.y + p.ny * o);
            ctx.lineTo(p.x - p.nx * o, p.y - p.ny * o);
            ctx.stroke();
        }
        // The strand that's in front is thicker and lighter
        for (const [d, c] of [[1, a], [-1, b]] as const) { const near = (p: Spot) => (1.6 + 1.1 * Math.cos(p.n * 0.42) * d) * size() * (0.25 + p.left * 0.75); band(ctx, runs, p => pos(d)(p) - near(p), p => pos(d)(p) + near(p), l => l > 0.02 ? c : `${c}00`); band(ctx, runs, p => pos(d)(p) - near(p) * 0.6, p => pos(d)(p) - near(p) * 0.1, () => blend2(c, "#ffffff", 0.7), 0.8); }
    } },
    stars: { name: "Constellation", gap: 38, life: 1600, glow: true, line: (ctx, now) => {
        for (let i = 1; i < bits.length; i++) {
            const a = bits[i - 1], b = bits[i], far = Math.hypot(a.x - b.x, a.y - b.y);
            if (far > 200 || far < 20) continue;
            const left = Math.max(0, 1 - (now - a.born) / life()), dx = (b.x - a.x) / far * 9, dy = (b.y - a.y) / far * 9;
            // Drawn from one star to the next, and clear of both
            const k = Math.min(1, (now - b.born) / 180), ex = a.x + dx + (b.x - a.x - dx * 2) * k, ey = a.y + dy + (b.y - a.y - dy * 2) * k;
            ctx.globalAlpha = left * 0.7 * strength();
            ctx.strokeStyle = blend2(b.color, "#ffffff", 0.35);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(a.x + dx, a.y + dy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
    }, draw(ctx, _, b, left) { twinkle(ctx, b.size * (b.n % 4 ? 0.62 : 1.15) * (0.85 + 0.15 * Math.sin(b.turn * 4)) * Math.min(1, (1 - left) * 9) * (0.4 + left * 0.6), b.color); } },
    lightning: { name: "Lightning", gap: 15, life: 420, glow: true, line(ctx, now) {
        // The bolt keeps its shape and only flickers, with a branch here and there
        const beat = Math.floor(now / 70);
        ctx.lineJoin = ctx.lineCap = "round";
        for (let i = 1; i < bits.length; i++) {
            const a = bits[i - 1], b = bits[i], far = Math.hypot(a.x - b.x, a.y - b.y);
            if (far > 190) continue;
            const left = Math.max(0, 1 - (now - a.born) / life()), nx = -(b.y - a.y) / (far || 1), ny = (b.x - a.x) / (far || 1);
            const path = new Path2D();
            path.moveTo(a.x, a.y);
            for (const k of [0.3, 0.65]) { const o = (some(b.n + beat * 0.13, k * 9) - 0.5) * 17 * size(); path.lineTo(a.x + (b.x - a.x) * k + nx * o, a.y + (b.y - a.y) * k + ny * o); }
            path.lineTo(b.x, b.y);
            if (b.n % 4 === 0) { const o = (some(b.n) > 0.5 ? 1 : -1) * size(); path.moveTo(a.x, a.y); path.lineTo(a.x + nx * 9 * o + (b.x - a.x) * 0.5, a.y + ny * 9 * o + (b.y - a.y) * 0.5); path.lineTo(a.x + nx * 21 * o + (b.x - a.x) * 0.8, a.y + ny * 21 * o + (b.y - a.y) * 0.8); }
            for (const [w, c, alpha] of [[9, b.color, 0.2], [4, b.color, 0.6], [1.5, "#ffffff", 1]] as const) { ctx.globalAlpha = left * alpha * strength(); ctx.strokeStyle = c; ctx.lineWidth = w * size(); ctx.stroke(path); }
        }
    } },
    ring: { name: "Ripples", gap: 42, life: 1100, draw(ctx, _, b, left) {
        const age = 1 - left;
        for (const [late, k] of [[0, 1], [0.2, 0.7]]) {
            const t = Math.max(0, age - late) / (1 - late);
            if (!t) continue;
            ctx.globalAlpha = (1 - t) ** 1.5 * k * strength();
            ctx.lineWidth = 0.4 + 2.6 * (1 - t);
            ctx.beginPath();
            ctx.ellipse(0, 0, b.size * 3.9 * Math.sqrt(t), b.size * 3.9 * Math.sqrt(t), 0, 0, TAU);
            ctx.stroke();
        }
    } },
    bubble: { name: "Bubbles", fall: -1, sway: 1.2, gap: 24, life: 1300, draw(ctx, _, b, left) {
        const s = b.size * (0.7 + some(b.n) * 0.75) * Math.min(1, (1 - left) * 6), [x, y] = colors();
        if (left > 0.12) { const wobble = Math.sin(b.turn * 5) * 0.05; ctx.scale(1 + wobble, 1 - wobble); return stamp(ctx, bubbleOf(b.color, b.color === x ? y : x), s * 1.15); }
        // It pops: six drops fly off
        const out = 1 - left / 0.12;
        ctx.globalAlpha = (1 - out) * strength();
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * TAU / 6) * s * (1 + out * 0.7), Math.sin(i * TAU / 6) * s * (1 + out * 0.7), 1.4 * (1 - out) + 0.2, 0, TAU); ctx.fill(); }
    } },
    firefly: { name: "Fireflies", fall: -0.35, sway: 2.6, life: 1900, gap: 34, glow: true, draw(ctx, _, b, left) {
        const lit = 0.25 + 0.75 * Math.max(0, Math.sin(b.turn * 3 + b.n * 2)) ** 2;
        ctx.globalAlpha *= lit;
        stamp(ctx, glowOf(b.color), b.size * 1.9 * Math.min(1, (1 - left) * 8));
    } },
    smoke: { name: "Smoke", fall: -0.8, sway: 0.7, gap: 12, life: 1300, draw(ctx, _, b, left) { ctx.globalAlpha *= 0.55 * Math.min(1, (1 - left) * 5); ctx.rotate(b.n); ctx.scale(1, 0.82); stamp(ctx, hazeOf(blend2(b.color, "#c9c4d6", 0.45)), b.size * (1.3 + (1 - left) * 3.2)); } },
    flame: { name: "Flames", gap: 6, life: 640, glow: true, line(ctx, now) {
        for (const run of curve(now)) for (const p of run) {
            const age = 1 - p.left, k = Math.round(p.n * 8), lick = Math.sin(now * 0.012 + p.n * 1.3) * 5 * age, s = (22 - 13 * age) * (0.75 + some(k) * 0.4) * size();
            ctx.globalAlpha = 0.3 * p.left * strength();
            const x = p.x + lick + (some(k, 2) - 0.5) * 5, y = p.y - age * age * 46 * (0.5 + some(k, 3));
            ctx.drawImage(glowOf(age < 0.25 ? "#ffd76a" : age < 0.6 ? "#ff8a2b" : "#e2362b"), x - s, y - s * 1.5, s * 2, s * 3);
        }
    } },
    glow: { name: "Soft glow", gap: 6, life: 620, line(ctx, now) {
        for (const run of curve(now)) for (const p of run) {
            const r = 25 * size() * (0.35 + p.left * 0.65);
            ctx.globalAlpha = p.left * 0.32 * strength();
            ctx.drawImage(hazeOf(blend(Math.round(p.left * 12) / 12)), p.x - r, p.y - r, r * 2, r * 2);
        }
    } },
    fade: { name: "Fine line", gap: 5, life: 560, line(ctx, now) { taper(ctx, curve(now), 3.2, blend); } },
    heart: { name: "Hearts", shapes: "heart", fall: -1, sway: 1.2, gap: 30, life: 1200 },
    paw: { name: "Paw prints", gap: 34, life: 1700, draw(ctx, _, b, left) {
        // Left, right, left, pointing where you're going
        ctx.rotate(b.dir + Math.PI / 2);
        ctx.translate((b.n % 2 ? 1 : -1) * 8 * size(), 0);
        stamp(ctx, shapeOf("paw", b.color), 8.5 * size() * (1 + 0.5 * Math.max(0, 1 - (1 - left) * 14)));
    } },
    butterfly: { name: "Butterflies", fall: -0.8, sway: 3, life: 1700, gap: 46, draw(ctx, _, b, left) {
        const [x, y] = colors(), wing = wingOf(b.color, b.color === x ? y : x), s = b.size * 1.7 * Math.min(1, (1 - left) * 8), open = 0.25 + 0.75 * Math.abs(Math.sin(b.turn * 7 + b.n));
        ctx.rotate(Math.sin(b.turn + b.n) * 0.45);
        for (const side of [-1, 1]) { ctx.save(); ctx.scale(side * open, 1); stamp(ctx, wing, s); ctx.restore(); }
        ctx.fillStyle = "#1a0f24";
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.05, s * 0.26, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#1a0f24";
        ctx.lineWidth = Math.max(0.6, s * 0.03);
        ctx.beginPath();
        for (const side of [-1, 1]) { ctx.moveTo(0, -s * 0.2); ctx.quadraticCurveTo(side * s * 0.05, -s * 0.42, side * s * 0.2, -s * 0.52); }
        ctx.stroke();
    } },
    bow: { name: "Bows", shapes: "bow", fall: 0.6, sway: 1.6, gap: 38, life: 1200 },
    berry: { name: "Strawberries", fall: 0.8, spin: 0.5, gap: 36, life: 1200, draw(ctx, _, b, left) { const fruit = b.n % 2; stamp(ctx, shapeOf(fruit ? "berry" : "blossom", fruit ? "#ee3d5c" : "#ffc4dc"), b.size * (fruit ? 1.6 : 1.2) * Math.min(1, (1 - left) * 9)); } },
    leaf: { name: "Autumn leaves", fall: 1, sway: 3, spin: 0.9, life: 1500, gap: 34, draw(ctx, _, b, left) { tumble(ctx, b, 0.65); stamp(ctx, shapeOf(b.n % 2 ? "leaf" : "maple", ["#e2792c", "#c8452d", "#e8b23a", "#a8562a"][b.n % 4]), b.size * 1.45 * Math.min(1, (1 - left) * 9)); } },
    snow: { name: "Snowflakes", fall: 0.8, sway: 2, spin: 0.35, life: 1500, gap: 26, draw(ctx, _, b, left) { stamp(ctx, flakeOf(blend2(b.color, "#dff1ff", 0.5), b.n % 3), b.size * (0.75 + some(b.n) * 0.75) * Math.min(1, (1 - left) * 9)); } },
    note: { name: "Music notes", shapes: "note", fall: -1.1, sway: 1.7, gap: 32, life: 1300 },
    feather: { name: "Feathers", fall: 0.45, sway: 3, life: 1800, gap: 44, draw(ctx, _, b, left) { ctx.rotate(Math.sin(b.turn * 1.5) * 0.7); stamp(ctx, shapeOf("feather", blend2(b.color, "#ffffff", 0.55)), b.size * 1.8 * Math.min(1, (1 - left) * 9)); } }
};

export const TRAILS = Object.entries(KINDS).map(([value, { name }]) => ({ label: name, value, default: value === "sparkle" }));

const settings = definePluginSettings({
    shape: { type: OptionType.SELECT, description: "What follows your cursor", options: TRAILS, onChange: () => { bits = []; } },
    amount: { type: OptionType.SLIDER, description: "How close together", markers: [1, 2, 3, 4, 5], default: 3 },
    size: { type: OptionType.SLIDER, description: "Size", markers: [0.6, 0.8, 1, 1.4, 1.8], default: 1, stickToMarkers: false },
    length: { type: OptionType.SLIDER, description: "How long it stays before it's gone. 1 is normal", markers: [0.4, 0.7, 1, 1.5, 2.2], default: 1, stickToMarkers: false },
    speed: { type: OptionType.SLIDER, description: "How fast pieces drift and turn. 1 is normal", markers: [0, 0.5, 1, 1.5, 2.5], default: 1, stickToMarkers: false },
    alpha: { type: OptionType.SLIDER, description: "How solid it is, in percent", markers: [20, 40, 60, 80, 100], default: 100, stickToMarkers: false },
    color: { type: OptionType.STRING, description: "One hex code or two with a comma. Empty follows your theme", default: "" }
});

let canvas: HTMLCanvasElement | undefined;
let bits: Bit[] = [];
let drawing = false;
let lastX = 0, lastY = 0;
let step = 0, heading = 0;
let lastDraw = 0;

const kind = () => KINDS[preview ?? settings.store.shape] ?? KINDS[MOVED[settings.store.shape]] ?? KINDS.sparkle;
const life = () => (kind().life ?? 800) * (preview ? Math.max(1, settings.store.length ?? 1) : settings.store.length ?? 1);
const strength = () => (settings.store.alpha ?? 100) / 100;
/** Your own colors, or the theme's */
const colors = () => {
    const own = (settings.store.color ?? "").match(/#[\da-f]{6}\b/gi);
    return own ? [own[0], own[1] ?? own[0]] : accents();
};

let restTimer: ReturnType<typeof setTimeout> | undefined;
function fit() {
    if (canvas && canvas.width) [canvas.width, canvas.height] = [innerWidth, innerHeight];
}
/** A canvas as big as the window sits in the graphics card's memory even when it's empty. So it's only there while it's used */
function rest() {
    if (!canvas || drawing) return;
    canvas.style.display = "none";
    canvas.width = canvas.height = 0;
}
function wake() {
    clearTimeout(restTimer);
    if (!canvas || canvas.width) return;
    [canvas.width, canvas.height] = [innerWidth, innerHeight];
    canvas.style.display = "";
}

function drawBits(ctx: Ctx, now: number, k: Kind, passed = 1) {
    const { line, draw: drawBit, shapes, sway = 0, spin = 0, glow, fall = 0 } = k;
    const span = life(), pace = (settings.store.speed ?? 1) * passed;
    bits = bits.filter(b => now - b.born < span);
    ctx.globalCompositeOperation = glow ? "lighter" : "source-over";
    if (bits.length) line?.(ctx, now);

    for (const b of bits) {
        const left = Math.max(0, 1 - (now - b.born) / span);
        b.turn += 0.05 * pace;
        b.x += b.vx * pace + Math.sin(b.turn) * sway * 0.35 * pace;
        b.y += b.vy * pace + fall * 0.35 * pace;
        if (!drawBit && !shapes) continue;

        ctx.save();
        ctx.translate(b.x, b.y);
        if (spin) ctx.rotate(b.turn * spin);
        // Pops in, then shrinks away
        const grow = Math.min(1, (1 - left) * 9);
        ctx.globalAlpha = Math.min(1, left * 1.8) * strength();
        ctx.fillStyle = ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.600;
        ctx.beginPath();
        if (shapes) {
            stamp(ctx, shapeOf(b.glyph, b.color), b.size * 1.450 * grow * (0.6 + left * 0.4));
        } else {
            drawBit!(ctx, b.size * grow * left, b, left);
        }
        ctx.restore();
    }
    return bits;
}

function draw() {
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Only clear around the trail. Wiping the whole window every frame is slow on big screens
    if (dirty) ctx.clearRect(...dirty);
    dirty = undefined;

    // How many sixtieths of a second went by, so it's as fast on every screen
    const now = performance.now(), passed = lastDraw ? Math.min(4, (now - lastDraw) * 0.06) : 1;
    lastDraw = now;
    bits = drawBits(ctx, now, kind(), passed);
    if (bits.length) {
        const xs = bits.map(b => b.x), ys = bits.map(b => b.y), x = Math.min(...xs), y = Math.min(...ys);
        dirty = [x - 60, y - 60, Math.max(...xs) - x + 120, Math.max(...ys) - y + 120];
    }

    // Stops completely when there's nothing left, so an idle cursor costs nothing
    drawing = !!dirty;
    if (drawing) requestAnimationFrame(draw);
    else restTimer = setTimeout(rest, 2500);
}
/** Runs one trail along a figure on a small canvas, with the same drawing code as the real one. Gives back a way to stop it */
export function previewTrail(target: HTMLCanvasElement, shape: string, moving: boolean) {
    const ctx = target.getContext("2d")!, { width: w, height: h } = target;
    const spot = (t: number): [number, number] => still ? [w * (0.08 + t * 0.84), h * (0.5 - Math.sin(t * 6.28) * 0.24)] : [w / 2 + Math.cos(t) * w * 0.36, h / 2 + Math.sin(t * 2) * h * 0.26];
    let mine: Bit[] = [], frame = 0, before = 0, last = [NaN, 0];
    const paint = (now: number, t: number) => {
        // The kinds read the shared list, so it's lent to them for one drawing
        const kept = [bits, preview] as const;
        [bits, preview] = [mine, shape];
        const k = kind(), [x, y] = spot(t), gap = k.gap && k.gap < 10 ? k.gap : (k.gap ?? 22) * 0.8;
        if (!(Math.hypot(x - last[0], y - last[1]) < gap)) {
            heading = Math.atan2(y - last[1], x - last[0]) || 0;
            last = [x, y];
            bits.push(makeBit(x, y, k, now));
        }
        mine = drawBits(ctx, now, k, moving && before ? Math.min(4, (now - before) * 0.06) : 1);
        before = now;
        [bits, preview] = kept;
    };
    if (moving) {
        const step = (now: number) => {
            ctx.clearRect(0, 0, w, h);
            paint(now, now / 700);
            frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    } else {
        // A still: one wave from edge to edge, with the whole trail still there
        const end = performance.now(), kept = preview;
        preview = shape;
        const time = life() * 0.92;
        preview = kept;
        still = true;
        for (let i = 0; i <= 90; i++) {
            ctx.clearRect(0, 0, w, h);
            paint(end - (90 - i) / 90 * time, i / 90);
        }
        still = false;
    }
    return () => cancelAnimationFrame(frame);
}
let preview: string | undefined, still = false;
let dirty: [number, number, number, number] | undefined;

function makeBit(x: number, y: number, k: Kind, now: number): Bit {
    const glyphs = k.shapes?.split(" ");
    const drifts = !k.line && (k.fall !== undefined);
    return {
        x, y,
        vx: drifts ? (Math.random() - 0.5) * 0.9 : 0,
        vy: drifts ? (k.fall ?? 0) * Math.random() * 0.6 : 0,
        size: (5 + Math.random() * 5) * settings.store.size,
        color: colors()[step % 2],
        born: now,
        n: step++,
        dir: heading,
        turn: glyphs ? Math.random() - 0.5 : Math.random() * 6,
        glyph: glyphs ? glyphs[Math.floor(Math.random() * glyphs.length)] : ""
    };
}

function onMove(e: PointerEvent) {
    if (hasFlag("no-cursor") || hasFlag("calm")) return;
    const { amount } = settings.store;
    const k = kind();
    const gap = k.gap && k.gap < 10 ? k.gap : (k.gap ?? 22) * (1.6 - amount * 0.2);
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < gap) return;
    heading = Math.atan2(e.clientY - lastY, e.clientX - lastX);
    [lastX, lastY] = [e.clientX, e.clientY];
    bits.push(makeBit(e.clientX, e.clientY, k, performance.now()));
    if (bits.length > 180) bits.shift();
    if (!drawing) {
        drawing = true;
        lastDraw = 0;
        wake();
        requestAnimationFrame(draw);
    }
}

export default definePlugin({
    name: "CursorTrails",
    hidden: true,
    description: `${TRAILS.length} trails for your cursor, from one fine line to petals, a melody and lightning. You choose the length, size, speed and color`,
    tags: ["Fun", "Appearance"],
    authors: [{ name: "april", id: 0n }],
    settings,

    start() {
        canvas = document.createElement("canvas");
        canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9998";
        document.body.append(canvas);
        rest();
        window.addEventListener("resize", fit);
        document.addEventListener("pointermove", onMove, { passive: true });
    },

    stop() {
        clearTimeout(restTimer);
        window.removeEventListener("resize", fit);
        document.removeEventListener("pointermove", onMove);
        canvas?.remove();
        canvas = undefined;
        bits = [];
        forgetPictures();
        dirty = undefined;
        drawing = false;
    }
});
