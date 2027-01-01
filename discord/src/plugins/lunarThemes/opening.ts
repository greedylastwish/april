/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LOGO } from "@utils/fatalArt";
import { hasFlag } from "@utils/lunarRoot";
import { PluginNative } from "@utils/types";

import type { Theme } from "./themes";
import { holdWall } from "./wall";

const Native = VencordNative.pluginHelpers.LunarThemes as PluginNative<typeof import("./native")>;
const LONGEST = 26_000;
/** How long the way out takes */
const OUT = 620;
/** How fast it all plays, and how long the invite stays up once the color has run through it */
const PACE = 0.8, HOLD = 150;
const ready = () => !!document.querySelector('nav[class*="guilds"], [class*="sidebarList"], [class*="authBox"]');
/** The word's picture, where each letter and the blossom that dots the i belong in it (left, top, width, height), in its own pixels */
const SHEET = [1363, 716], LETTERS = [[25, 252, 342, 289], [316, 247, 372, 443], [671, 239, 272, 307], [931, 249, 173, 290], [1087, 110, 250, 429]], DOT = [1046, 130, 207];
export const LINK = "discord.gg/ylia";

const box = (name: string, ...inside: Node[]) => { const e = document.createElement("div"); e.className = `fatal-o-${name}`; e.append(...inside); return e; };
const random = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const svgBox = (name: string, view: string, body: string) => { const e = box(name); e.innerHTML = `<svg viewBox="${view}">${body}</svg>`; return e; };
const go = (e: Element, frames: Keyframe[], duration: number, delay = 0, easing = "linear") => e.animate(frames, { duration, delay, easing, fill: "both" });

/** Five lines of music that rise and fall together, a little beyond both sides of the screen */
const wave = (x: number) => 26 * Math.sin(x / 210 + 0.4) + 15 * Math.sin(x / 97 + 2);
const staff = (n: number) => Array.from({ length: 51 }, (_, i) => `${i ? "L" : "M"}${i * 24} ${(130 + n * 19 + wave(i * 24)).toFixed(1)}`).join("");
const NOTES = [
    `<path d="M62 8v66"/><ellipse cx="46" cy="76" rx="17" ry="12.500" transform="rotate(-20 46 76)"/><path d="M62 8c3 17 24 19 20 42-1-11-9-17-20-18"/>`,
    `<path d="M34 18v56M86 8v56M34 18 86 8M34 30 86 20" /><ellipse cx="19" cy="76" rx="16" ry="12" transform="rotate(-20 19 76)"/><ellipse cx="71" cy="66" rx="16" ry="12" transform="rotate(-20 71 66)"/>`,
    `<path d="M62 8v66"/><ellipse cx="46" cy="76" rx="17" ry="12.500" transform="rotate(-20 46 76)"/>`
];
const SWEET = ["#ffb3d3", "#ffe1a8", "#a9c6ff", "#d9b8ff", "#ffc9b8"];

/** A blossom, about 90 across, for the hole in the dark that lets the scene in */
const BLOSSOM = "M-8.2 -11.3C-20.0 -27.5 -21.1 -45.3 -5.5 -44.7L0.0 -38.0L5.5 -44.7C21.1 -45.3 20.0 -27.5 8.2 -11.3C20.0 -27.5 36.6 -34.1 40.8 -19.0L36.1 -11.7L44.2 -8.6C49.6 6.1 32.3 10.5 13.3 4.3C32.3 10.5 43.7 24.2 30.7 32.9L22.3 30.7L21.8 39.4C9.5 49.1 0.0 34.0 0.0 14.0C0.0 34.0 -9.5 49.1 -21.8 39.4L-22.3 30.7L-30.7 32.9C-43.7 24.2 -32.3 10.5 -13.3 4.3C-32.3 10.5 -49.6 6.1 -44.2 -8.6L-36.1 -11.7L-40.8 -19.0C-36.6 -34.1 -20.0 -27.5 -8.2 -11.3Z";
type Ctx = CanvasRenderingContext2D;
const clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;
const out = (k: number) => 1 - (1 - k) ** 3, soft = (k: number) => k * k * (3 - 2 * k), over = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
/** How far along something is that starts at `at` and takes `time` */
const part = (t: number, at: number, time: number) => clamp((t - at) / time);
/** Goes through the numbers given for certain moments */
const through = (k: number, ...stops: [at: number, value: number][]) => {
    const i = stops.findIndex(s => s[0] >= k);
    if (i < 1) return stops[i < 0 ? stops.length - 1 : 0][1];
    const [a, from] = stops[i - 1], [b, to] = stops[i];
    return from + (to - from) * soft((k - a) / (b - a));
};
const mixed = (colors: number[][], k: number) => {
    const at = clamp(k) * (colors.length - 1), i = Math.min(colors.length - 2, Math.floor(at)), n = at - i;
    return `rgb(${colors[i].map((c, x) => Math.round(c + (colors[i + 1][x] - c) * n)).join(" ")})`;
};
const surface = (w: number, h: number, draw: (c: Ctx) => void) => { const e = document.createElement("canvas"); e.width = Math.ceil(w); e.height = Math.ceil(h); draw(e.getContext("2d")!); return e; };

/**
 * The opening: in the dark one petal comes down, and where it lands a blossom opens onto the two of them under the stars. Five
 * notes are played, each one lights up a letter of the name as its piano key goes down, and a blossom drifts down and becomes
 * the dot of the i. Then the invite is played in, and once Discord is there a gust carries it all away.
 *
 * It's one picture, drawn anew for every frame, so there is only ever one thing for the graphics card to show. It isn't put
 * on the page before Discord has loaded and runs smoothly, so it can never be a screen that hangs in front of it.
 * Click or press any key to skip. If the page ever stops drawing, it takes itself away.
 */
export function playOpening(_: Theme, settled: () => void = () => { }) {
    document.querySelector(".fatal-opening")?.remove();
    const el = document.createElement("div"), canvas = document.createElement("canvas");
    el.className = "fatal-opening fatal-o-spring";
    el.setAttribute("aria-label", "april");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    el.append(canvas);

    let urls: string[] = [], over_ = false, t = 0, before = 0, calm = 0, away = -1, still = 0, shown = 0;
    const asked = performance.now();
    const gone = () => {
        if (over_) return;
        over_ = true;
        if (shown) holdWall(false);
        clearInterval(guard);
        clearTimeout(limit);
        removeEventListener("keydown", skip, true);
        removeEventListener("pointerdown", skip, true);
        el.remove();
        urls.forEach(u => URL.revokeObjectURL(u));
        canvas.width = canvas.height = 1;
        settled();
    };
    // Taken away on the spot. Nothing here waits for an animation to end, and a click meant for the window itself doesn't count
    const skip = (e: Event) => { if (!shown || performance.now() - shown < 400) return; e.stopPropagation(); e.preventDefault(); gone(); };
    // Once it's up: two and a half seconds of a running page without one new frame, and it goes. Time the page itself stood still isn't counted
    const guard = setInterval(() => { if (shown && !document.hidden && (++still > 5 || performance.now() - shown > 16_000)) gone(); }, 500);
    // Discord never got ready for it. Then there's no opening this time, and nothing was ever in the way
    const limit = setTimeout(() => { if (!shown) gone(); }, 40_000);
    addEventListener("keydown", skip, true);
    addEventListener("pointerdown", skip, true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return gone();

    Native.readOpening().then(async data => {
        if (!data || over_) return gone();
        urls = data.map(d => URL.createObjectURL(new Blob([d as BlobPart], { type: "image/webp" })));
        const art = await Promise.all(urls.map(async u => { const i = new Image(); i.src = u; await i.decode(); return i; }));
        if (over_) return;
        const W = Math.max(320, innerWidth), H = Math.max(240, innerHeight), sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt((hasFlag("thrifty") ? 1_100_000 : 2_100_000) / (W * H)));
        canvas.width = Math.round(W * sharp);
        canvas.height = Math.round(H * sharp);
        const c = canvas.getContext("2d", { alpha: false })!, big = Math.max(W, H) / 100, r01 = random(23), { PI } = Math;
        // Sized down once, here. Doing that well for every frame is what made it stutter
        const fit = async (i: HTMLImageElement, most: number) => { const k = Math.min(1, most / i.naturalWidth); return createImageBitmap(i, { resizeWidth: Math.max(1, Math.round(i.naturalWidth * k)), resizeQuality: "high" }); };
        c.imageSmoothingQuality = "low";
        const scene0 = art[6], cover0 = Math.max(W / scene0.naturalWidth, H / scene0.naturalHeight), scene = await fit(scene0, scene0.naturalWidth * cover0 * 1.06 * sharp), cover = Math.max(W / scene.width, H / scene.height);
        const w = Math.min(W * 0.52, H * 0.88, 900), one = w / SHEET[0], h = SHEET[1] * one, left = (W - w) / 2, top = (H * 0.98 - h) / 2, X = (x: number) => left + x * one, Y = (y: number) => top + y * one;
        const signs = await Promise.all(LETTERS.map(([, , lw], i) => fit(art[i], lw * one * sharp))), bloom = await fit(art[5], DOT[2] * one * sharp);
        if (over_) return;
        const veil = surface(W / 4, H / 4, g => {
            const a = g.createRadialGradient(W / 8, H * 0.12, 0, W / 8, H * 0.12, W * 0.16);
            a.addColorStop(0, "rgb(12 14 60 / 62%)"); a.addColorStop(0.62, "rgb(14 14 62 / 38%)"); a.addColorStop(1, "rgb(8 10 44 / 14%)");
            g.fillStyle = a; g.fillRect(0, 0, W / 4, H / 4);
            const b = g.createLinearGradient(0, H * 0.14, 0, H / 4);
            b.addColorStop(0, "rgb(10 10 48 / 0%)"); b.addColorStop(1, "rgb(10 10 48 / 66%)");
            g.fillStyle = b; g.fillRect(0, 0, W / 4, H / 4);
        });
        const petal = (tone: string[]) => surface(64, 50, g => {
            const f = g.createLinearGradient(8, 4, 54, 46);
            tone.forEach((x, i) => f.addColorStop(i / (tone.length - 1), x));
            g.fillStyle = f;
            g.beginPath(); g.moveTo(3, 25); g.bezierCurveTo(18, 2, 46, 1, 61, 16); g.lineTo(54, 25); g.lineTo(61, 34); g.bezierCurveTo(46, 49, 18, 48, 3, 25); g.fill();
        });
        const petals = [petal(["#fff0f6", "#ffc2da", "#ff93bd"]), petal(["#fff6fb", "#ffd3e8", "#f3a6d8"]), petal(["#ffe3f1", "#ffabd2", "#e08bd0"])];
        const drop = (kind: number, x: number, y: number, size: number, turn: number, flat: number, alpha: number) => {
            if (alpha <= 0.01) return;
            c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(turn); c.scale(1, flat);
            c.drawImage(petals[kind % 3], -size / 2, -size * 0.39, size, size * 0.78);
            c.restore();
        };
        const notes = NOTES.map(n => [...n.matchAll(/<path d="([^"]+)"|<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/g)].map(m => { const q = new Path2D(m[1]); if (!m[1]) q.ellipse(+m[2], +m[3], +m[4], +m[5], -0.35, 0, PI * 2); return [q, !m[1]] as const; }));

        const fallen = Array.from({ length: 24 }, () => ({ x: r01() * 1.12, time: 5200 + r01() * 5200, at: r01(), side: (8 + r01() * 14) * 1.6 * big, size: (0.8 + r01() * 1.5) * big, turn: 3 + r01() * 5, kind: Math.floor(r01() * 3) }));
        const throwing = (n: number, from: number, far: number, up: number, down: number, long: number) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + r01() * 0.6, d = (from + r01() * far) * big; return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 - up * big, down: down * big, time: long * (1 + r01() * 0.36), size: (0.6 + r01()) * big, turn: r01() * 7, kind: i }; });
        type Thrown = ReturnType<typeof throwing>;
        const throwOut = (list: Thrown, x: number, y: number, since: number) => { for (const b of list) { const k = part(since, 0, b.time); if (k > 0 && k < 1) { const f = out(Math.min(1, k / 0.45)); drop(b.kind, x + b.x * f, y + b.y * f + b.down * Math.max(0, k - 0.4) ** 2 * 2.8, b.size, b.turn + k * 5, 0.6 + 0.4 * Math.cos(k * 9 + b.turn), Math.min(1, k * 12) * (1 - k) ** 0.6); } } };
        const puffs = LETTERS.map(() => throwing(7, 4, 5, 2, 9, 1100)), burst = throwing(16, 6, 11, 4, 13, 1900);
        const gust = Array.from({ length: 34 }, () => ({ y: r01(), rise: -0.26 + r01() * 0.34, at: r01() * 120, time: 360 + r01() * 220, size: (0.8 + r01() * 1.5) * big, turn: 5 + r01() * 9, kind: Math.floor(r01() * 3) }));

        const beats = [1980, 2150, 2320, 2490, 2660], hits = [6, 10, 13, 17, 21], lands = 3300, dotX = X(DOT[0]), dotY = Y(DOT[1]), dotW = DOT[2] * one;
        const keyH = H * 0.13, keyW = W / 28;
        // The invite, letter by letter, under the middle of the name
        const size = Math.min(Math.max(24, Math.min(W * 0.03, H * 0.052)), 52), face = `800 ${size}px Nunito, Quicksand, "Segoe UI Rounded", "Segoe UI", system-ui, sans-serif`;
        c.font = face;
        let at = 0;
        const chars = [...LINK].map(ch => { const wide = c.measureText(ch).width + size * 0.02, o = { ch, x: at + wide / 2 }; at += wide; return o; });
        const linkX = X(SHEET[0] * 0.496) - at / 2, linkY = Y(SHEET[1]) + size * 0.55;
        const halo = surface(at + size * 3, size * 4, g => { g.font = face; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ff8fd0"; for (const [blur, color] of [[size * 0.35, "#ff8fd0"], [size * 0.9, "#b88cff"]] as const) { g.shadowBlur = blur; g.shadowColor = color; chars.forEach(o => g.fillText(o.ch, size * 1.5 + o.x, size * 2)); } });
        const shades = [[255, 240, 248], [255, 126, 200], [192, 139, 255], [116, 196, 255], [255, 240, 248]];
        const shownAt = lands + 100 + chars.length * 38 + 520, wavesAt = lands + 900, waved = wavesAt + (chars.length - 1) * 55 + 700, flower = new Path2D(BLOSSOM);

        const paint = () => {
            c.setTransform(sharp, 0, 0, sharp, 0, 0);
            c.globalAlpha = 1;
            const open = part(t, 760, 1250), leaving = away < 0 ? 0 : t - away, stay = 1 - part(leaving, 0, 300);
            if (open > 0) {
                const zoom = through(part(t, 760, 6000), [0, 1.3], [0.24, 1.04], [1, 1]) * cover, sw = scene.width * zoom, sh = scene.height * zoom;
                c.drawImage(scene, (W - sw) / 2, (H - sh) / 2, sw, sh);
                c.globalAlpha = soft(part(t, 1500, 800));
                c.drawImage(veil, 0, 0, W, H);

                // Lines of music
                c.lineWidth = Math.max(1, H / 640); c.strokeStyle = "#fff";
                for (let n = 0; n < 5; n++) {
                    const k = part(t, 1480 + n * 60, 760);
                    if (!k) continue;
                    c.globalAlpha = 0.5 * Math.min(1, k * 1.6) * stay;
                    c.beginPath();
                    for (let x = 0; x <= 40; x++) { const q = x * 30, y = H * 0.46 + (wave(q) + (n - 2) * 19 * over(k) + Math.sin(t / 620 + n * 0.5 + x / 9) * 3) * W / 1200; c[x ? "lineTo" : "moveTo"](q * W / 1200, y); }
                    c.stroke();
                }

                // The piano comes up from the middle outwards
                c.globalAlpha = 1;
                const lift = (i: number) => (1 - over(part(t, 1380 + Math.abs(i - 13.5) * 22, 460))) * keyH * 1.12;
                for (let i = 0; i < 28; i++) {
                    const hit = hits.indexOf(i), pressed = hit < 0 ? 0 : part(t, beats[hit], 620), y = H - keyH + lift(i) + (pressed && pressed < 0.5 ? Math.sin(pressed * 2 * PI) * keyH * 0.04 : 0);
                    c.fillStyle = "#f6eefb"; c.fillRect(i * keyW + 1, y, keyW - 2, keyH + 4);
                    if (pressed && pressed < 1) { const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, "#fff0"); g.addColorStop(1, SWEET[hit]); c.globalAlpha = Math.sin(pressed * PI); c.fillStyle = g; c.fillRect(i * keyW + 1, y, keyW - 2, keyH + 4); c.globalAlpha = 1; }
                }
                c.fillStyle = "#1d1538";
                for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) { c.beginPath(); c.roundRect((i + 0.7) * keyW, H - keyH + lift(i), keyW * 0.6, keyH * 0.58, [0, 0, 4, 4]); c.fill(); }

                for (const f of fallen) { const k = (t / f.time + f.at) % 1; drop(f.kind, f.x * W - f.side * k, -0.08 * H + 1.2 * H * k, f.size, f.turn * k, 0.55 + 0.45 * Math.cos(k * f.turn * 2.4), 0.95); }

                // The name. Each note lights its letter up where it is
                const lit = soft(part(t, 2100, 1100)) * stay;
                if (lit) { const g = c.createRadialGradient(W / 2, top + h * 0.55, 0, W / 2, top + h * 0.55, w * 0.6); g.addColorStop(0, "rgb(255 150 214 / 26%)"); g.addColorStop(1, "rgb(190 140 255 / 0%)"); c.globalAlpha = lit; c.fillStyle = g; c.fillRect(0, 0, W, H); }
                LETTERS.forEach(([x, y, lw, lh], i) => {
                    const mx = X(x + lw / 2), my = Y(y + lh * 0.4), ring = part(t, beats[i], 520);
                    c.globalAlpha = out(part(t, beats[i], 300)) * stay;
                    if (c.globalAlpha) c.drawImage(signs[i], X(x), Y(y), lw * one, lh * one);
                    if (ring && ring < 1) { c.globalAlpha = 0.9 * (1 - ring); c.strokeStyle = SWEET[i]; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, w * 0.13 * out(ring), 0, PI * 2); c.stroke(); }
                    const n = part(t, beats[i] - 250, 330);
                    if (n && n < 1) {
                        const s = 150 * one / 100, fall = through(n, [0, -1.7], [0.78, 0.1], [1, 0]);
                        c.save(); c.globalAlpha = n < 0.25 ? n * 4 : n > 0.78 ? (1 - n) / 0.22 : 1; c.translate(mx, my + fall * 96 * s); c.rotate(-0.3 * (1 - n)); c.scale(s, s); c.translate(-50, -48);
                        c.fillStyle = c.strokeStyle = SWEET[i]; c.lineWidth = 6; c.lineCap = "round";
                        for (const [q, solid] of notes[i % 3]) solid ? c.fill(q) : c.stroke(q);
                        c.restore();
                    }
                    throwOut(puffs[i], mx, my, t - beats[i]);
                });

                // The blossom drifts from side to side and settles on the i
                const d = part(t, lands - 1300, 1450);
                if (d) {
                    c.save(); c.globalAlpha = Math.min(1, d * 5) * stay;
                    c.translate(dotX + through(d, [0, 2.1], [0.36, -0.9], [0.7, 0.7], [0.9, 0], [1, 0]) * dotW, dotY + through(d, [0, -3.3], [0.36, -2.15], [0.7, -0.95], [0.9, 0.06], [1, 0]) * dotW);
                    c.rotate(through(d, [0, -4.4], [0.36, -2.6], [0.7, -0.96], [0.9, 0.14], [1, 0])); const s = through(d, [0, 0.7], [0.7, 0.95], [1, 1]) * dotW;
                    c.drawImage(bloom, -s / 2, -s / 2, s, s * bloom.height / bloom.width);
                    c.restore();
                }
                const ring = part(t, lands, 800);
                if (ring && ring < 1) { c.globalAlpha = 0.9 * (1 - ring); c.strokeStyle = "#ffd0e8"; c.lineWidth = 3; c.beginPath(); c.arc(dotX, dotY, w * 0.17 * out(ring), 0, PI * 2); c.stroke(); }
                throwOut(burst, dotX, dotY, t - lands);

                // The invite
                const glow = part(t, shownAt - 500, 500) * stay;
                if (glow) { c.globalAlpha = glow * (0.8 + 0.2 * Math.sin(t / 260)); c.drawImage(halo, linkX - size * 1.5, linkY - size * 2); }
                c.font = face; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
                chars.forEach((o, i) => {
                    const k = part(t, lands + 100 + i * 38, 520);
                    if (!k) return;
                    const hop = part(t, wavesAt + i * 55, 1700), up = hop < 0.3 ? Math.sin(hop / 0.3 * PI) : 0;
                    c.save(); c.globalAlpha = Math.min(1, k * 3) * stay;
                    c.translate(linkX + o.x, linkY + size * (through(k, [0, 0.9], [0.5, -0.34], [0.78, 0.06], [1, 0]) - up * 0.26)); c.rotate(through(k, [0, -0.42], [0.5, 0.1], [1, 0])); const s = through(k, [0, 0.2], [0.5, 1.2], [0.78, 0.96], [1, 1]) + up * 0.1; c.scale(s, s);
                    c.strokeStyle = "#0b0716"; c.lineWidth = size * 0.13; c.strokeText(o.ch, 0, 0);
                    c.fillStyle = mixed(shades, hop / 0.52); c.fillText(o.ch, 0, 0);
                    c.restore();
                });
            }

            // The dark on top of it all, until the blossom in it has grown past the edges
            c.globalAlpha = 1; c.fillStyle = "#070a24";
            if (!open) c.fillRect(0, 0, W, H);
            else if (open < 1) {
                const grow = open < 0.42 ? 0.02 + 3.4 * over(open / 0.42) : 3.4 + 48 * ((open - 0.42) / 0.58) ** 2.6, turn = (-90 + 140 * soft(open)) * PI / 180, s = grow * big * 0.15, hole = new Path2D();
                hole.rect(0, 0, W, H);
                hole.addPath(flower, new DOMMatrix().translate(W / 2, H * 0.46).rotate(turn * 180 / PI).scale(s, s));
                c.fill(hole, "evenodd");
            }
            const first = part(t, 0, 820);
            if (first < 1) drop(0, W / 2 + through(first, [0, 16], [0.5, -9], [0.94, 0], [1, 0]) * big, H * 0.46 + through(first, [0, -34], [0.5, -17], [0.94, 0], [1, 0]) * big, 1.6 * big, through(first, [0, -2.8], [0.5, 0.35], [1, 3.5]), 1, Math.min(1, first * 7) * (first > 0.94 ? (1 - first) / 0.06 : 1));
            const landing = part(t, 740, 700);
            if (landing && landing < 1) { c.globalAlpha = 0.8 * (1 - landing); c.strokeStyle = "#ffc6da"; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H * 0.46, 16 * big * out(landing), 0, PI * 2); c.stroke(); }

            if (away >= 0) {
                for (const g of gust) { const k = part(leaving, g.at, g.time); if (k > 0 && k < 1) drop(g.kind, (-0.06 + 1.2 * soft(k)) * W, (g.y + g.rise * k) * H, g.size, g.turn * k, 0.7, 1); }
                el.style.opacity = `${1 - soft(part(leaving, OUT - 380, 380))}`;
            }
        };

        const frame = (now: number) => {
            if (over_) return;
            const took = before ? now - before : 0;
            before = now;
            still = 0;
            if (!shown) {
                // Nothing covers Discord until Discord is there, on screen and running smoothly
                calm = took && took < 36 && !document.hidden && ready() ? calm + 1 : 0;
                if (calm < 40 && !(ready() && !document.hidden && performance.now() - asked > 9000 && took < 120)) return void requestAnimationFrame(frame);
                shown = performance.now();
                // What's behind it can't be seen, and moving it takes time away from this
                holdWall(true);
                document.body.append(el);
                el.animate({ opacity: [0, 1] }, { duration: 160 });
            } else t += Math.min(120, took) * PACE;
            if (away < 0 && t > waved + HOLD * PACE) away = t;
            if (away >= 0 && t - away > OUT) return gone();
            try { paint(); } catch { return gone(); }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }).catch(gone);
}

/** What the other two openings share: a black page that waits for Discord, leaves in its own way and can be skipped */
function curtain(holds: number, build: (el: HTMLElement, go: (e: Element, frames: Keyframe[], duration: number, delay?: number, easing?: string) => Animation) => (() => number)) {
    document.querySelector(".fatal-opening")?.remove();
    const el = document.createElement("div"), began = performance.now();
    el.className = "fatal-opening";
    el.setAttribute("aria-label", "april");
    document.body.append(el);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.remove(); return; }
    const out = build(el, (e, frames, duration, delay = 0, easing = "linear") => e.animate(frames, { duration, delay, easing, fill: "both" }));
    let leaving = false;
    const leave = (skipped: boolean) => {
        if (leaving) return;
        leaving = true;
        clearInterval(timer);
        document.removeEventListener("keydown", key, true);
        el.style.pointerEvents = "none";
        if (!skipped) return void setTimeout(() => el.remove(), out() + 40);
        el.animate({ opacity: [1, 0] }, { duration: 220, fill: "forwards" });
        setTimeout(() => el.remove(), 240);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") leave(true); };
    const timer = setInterval(() => { const past = performance.now() - began; if (past > holds && ready() || past > LONGEST) leave(false); }, 80);
    el.addEventListener("click", () => leave(true));
    document.addEventListener("keydown", key, true);
}
const words = (theme: Theme) => theme.name.split(" — ");
const mark = () => { const e = new Image(); e.src = LOGO; e.className = "fatal-o-mark"; return e; };
/** The name, one letter at a time */
const letters = (text: string, name: string) => { const e = box(name); for (const c of text) { const s = document.createElement("span"); s.textContent = c === " " ? "\u00a0" : c; e.append(s); } return e; };

/** Your background, broken: the pieces fly in out of the dark, lock together, and burst apart when Discord is ready */
export function playGlass(theme: Theme, picture?: string) {
    curtain(3600, (el, go) => {
        const [a, b] = theme.accent, W0 = innerWidth, H0 = innerHeight, cols = Math.max(4, Math.round(W0 / 260)), rows = Math.max(3, Math.round(H0 / 230)), next = random(41), snap = "cubic-bezier(.16,1,.3,1)";
        el.style.perspective = "1100px";
        const dot = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols + 1 }, (_, x) => [(x + (x && x < cols ? (next() - 0.5) * 0.66 : 0)) / cols * W0, (y + (y && y < rows ? (next() - 0.5) * 0.66 : 0)) / rows * H0]));
        const pieces: { e: HTMLElement; x: number; y: number; }[] = [], holder = box("shards");
        const paint = picture ? `url("${picture}") center / cover` : `linear-gradient(135deg, ${a}, ${theme.surface[0]} 55%, ${b})`;
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const q = [dot[y][x], dot[y][x + 1], dot[y + 1][x + 1], dot[y + 1][x]];
            for (const t of (x + y) % 2 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) {
                // Each piece is only as big as it has to be, with a window onto its own bit of the picture
                const l = Math.min(...t.map(p => p[0])), u = Math.min(...t.map(p => p[1])), w = Math.max(...t.map(p => p[0])) - l, h = Math.max(...t.map(p => p[1])) - u, e = box("shard"), inner = document.createElement("i");
                e.style.cssText = `left:${l}px;top:${u}px;width:${w}px;height:${h}px;clip-path:polygon(${t.map(p => `${p[0] - l}px ${p[1] - u}px`).join()})`;
                inner.style.cssText = `left:${-l}px;top:${-u}px;width:${W0}px;height:${H0}px;background:${paint}`;
                const shine = document.createElement("b");
                shine.style.background = `linear-gradient(${Math.round(next() * 360)}deg, rgb(255 255 255 / ${(0.04 + next() * 0.2).toFixed(2)}), transparent 60%)`;
                e.append(inner, shine);
                holder.append(e);
                pieces.push({ e, x: (t[0][0] + t[1][0] + t[2][0]) / 3 - W0 / 2, y: (t[0][1] + t[1][1] + t[2][1]) / 3 - H0 / 2 });
                go(shine, [{ opacity: 1 }, { opacity: 0 }], 500, 1500);
            }
        }
        const cracks = svgBox("cracks", `0 0 ${W0} ${H0}`, `<path d="${dot.flatMap((row, y) => row.flatMap(([x0, y0], x) => [row[x + 1] && `M${x0} ${y0}L${row[x + 1].join(" ")}`, dot[y + 1] && `M${x0} ${y0}L${dot[y + 1][x].join(" ")}`])).filter(Boolean).join("")}" fill="none" stroke="#fff" stroke-width="1.6"/>`);
        const shade = box("shade"), title = letters(words(theme)[0], "title"), sub = box("sub"), logo = mark(), flash = box("flash");
        sub.textContent = words(theme)[1] !== words(theme)[0] ? words(theme)[1] ?? "" : "";
        flash.style.background = `radial-gradient(circle, #fff, ${a}99 30%, transparent 70%)`;
        el.style.setProperty("--oa", a);
        const block = box("block", logo, title, sub);
        el.append(holder, cracks, shade, flash, block);
        for (const { e, x, y } of pieces) {
            const far = 1.4 + next() * 1.8, late = Math.hypot(x / W0, y / H0) * 420;
            go(e, [{ transform: `translate3d(${x * far}px,${y * far}px,${-900 + next() * 1500}px) rotate3d(${next()},${next()},${next()},${240 * (next() - 0.5) + 200}deg)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], 1150, 40 + late, "cubic-bezier(.3,.1,.1,1)");
        }
        go(cracks, [{ opacity: 0 }, { opacity: 0.95, offset: 0.12 }, { opacity: 0 }], 900, 1440);
        go(flash, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 0.85, offset: 0.16 }, { opacity: 0, transform: "scale(1.5)" }], 620, 1440);
        go(holder, [{ transform: "scale(1)" }, { transform: "scale(1.012)", offset: 0.4 }, { transform: "scale(1)" }], 260, 1450);
        go(shade, [{ opacity: 0 }, { opacity: 1 }], 700, 1500);
        go(logo, [{ transform: "scale(1.5)", opacity: 0 }, { transform: "none", opacity: 1 }], 620, 1540, snap);
        [...title.children].forEach((c, i) => go(c, [{ transform: "translateY(70%) rotate(8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 620, 1760 + i * 34, snap));
        go(sub, [{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 0.85 }], 600, 2150, snap);
        return () => {
            el.style.background = "none";
            go(block, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.12)" }], 260);
            go(shade, [{ opacity: 1 }, { opacity: 0 }], 260);
            go(cracks, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], 420);
            for (const { e, x, y } of pieces) go(e, [{ transform: "none", opacity: 1, easing: "cubic-bezier(.5,0,.8,.5)" }, { opacity: 1, offset: 0.6 }, { transform: `translate3d(${x * 1.5}px,${y * 1.3 + 260}px,${300 + next() * 500}px) rotate3d(${next()},${next()},${next()},${140 + next() * 260}deg)`, opacity: 0 }], 820, 180 + Math.hypot(x / W0, y / H0) * 170);
            return 1190;
        };
    });
}

/** Like the first seconds of a film: black bars, your background moving slowly behind them, light across it, and the title */
export function playFilm(theme: Theme, picture?: string) {
    curtain(4200, (el, go) => {
        const [a, b] = theme.accent, next = random(17), snap = "cubic-bezier(.16,1,.3,1)", [name, from] = words(theme);
        el.style.setProperty("--oa", a); el.style.setProperty("--ob", b);
        const scene = box("scene"), still = box("still"), tint = box("tint"), leak = box("leak"), leak2 = box("leak"), up = box("bar fatal-o-barup"), low = box("bar fatal-o-barlow"), rule = box("rule"), title = letters(name, "title"), sub = letters(from && from !== name ? from : "", "sub"), logo = mark(), dark = box("dark");
        still.style.background = picture ? `url("${picture}") center / cover` : `radial-gradient(circle at 30% 30%, ${a}, transparent 60%), radial-gradient(circle at 75% 70%, ${b}, transparent 60%), ${theme.surface[0]}`;
        const dust = Array.from({ length: 28 }, () => { const e = box("dust"), w = 2 + next() ** 2 * 12; e.style.cssText = `width:${w}px;height:${w}px;left:${next() * 100}%;top:${next() * 100}%;opacity:0`; return e; });
        scene.append(still, tint, leak, leak2, ...dust);
        const block = box("credits", logo, rule, title, sub);
        el.append(scene, dark, up, low, block);
        go(still, [{ transform: "scale(1.24) translate(3%,2%)" }, { transform: "scale(1.06) translate(-2%,-1%)" }], 14000, 0, "cubic-bezier(.2,.5,.6,1)");
        go(dark, [{ opacity: 1 }, { opacity: 0 }], 1500, 150, "ease-in-out");
        // The bars start closed, like an eye, and settle at a film's shape
        go(up, [{ transform: "translateY(0)" }, { transform: "translateY(-76%)" }], 1300, 200, "cubic-bezier(.7,0,.15,1)");
        go(low, [{ transform: "translateY(0)" }, { transform: "translateY(76%)" }], 1300, 200, "cubic-bezier(.7,0,.15,1)");
        go(leak, [{ transform: "translateX(-80%) rotate(14deg)", opacity: 0 }, { opacity: 0.9, offset: 0.35 }, { transform: "translateX(140%) rotate(20deg)", opacity: 0 }], 2600, 700);
        go(leak2, [{ transform: "translateX(120%) rotate(-24deg)", opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { transform: "translateX(-110%) rotate(-12deg)", opacity: 0 }], 5200, 1700);
        dust.forEach(e => go(e, [{ transform: "none", opacity: 0 }, { opacity: 0.25 + next() * 0.5, offset: 0.3 }, { transform: `translate(${(next() - 0.5) * 24}vw,${-6 - next() * 26}vh)`, opacity: 0 }], 4200 + next() * 5000, 400 + next() * 1800));
        go(logo, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], 900, 1300, snap);
        go(rule, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 900, 1500, snap);
        [...title.children].forEach((c, i) => go(c, [{ transform: "translateY(105%)", opacity: 0 }, { transform: "none", opacity: 1 }], 800, 1640 + i * 40, snap));
        [...sub.children].forEach((c, i) => go(c, [{ opacity: 0 }, { opacity: 0.85 }], 420, 2200 + i * 24));
        return () => {
            go(block, [{ opacity: 1 }, { opacity: 0 }], 300);
            // A blink, and Discord is there when the eye opens again
            go(up, [{ transform: "translateY(-76%)" }, { transform: "translateY(0)" }], 380, 60, "cubic-bezier(.6,0,.4,1)");
            go(low, [{ transform: "translateY(76%)" }, { transform: "translateY(0)" }], 380, 60, "cubic-bezier(.6,0,.4,1)");
            setTimeout(() => {
                scene.remove(); dark.remove(); el.style.background = "none";
                go(up, [{ transform: "translateY(0)" }, { transform: "translateY(-101%)" }], 560, 40, "cubic-bezier(.7,0,.2,1)");
                go(low, [{ transform: "translateY(0)" }, { transform: "translateY(101%)" }], 560, 40, "cubic-bezier(.7,0,.2,1)");
            }, 460);
            return 1080;
        };
    });
}
