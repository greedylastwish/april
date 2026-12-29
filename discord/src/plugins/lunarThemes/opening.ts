/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LOGO } from "@utils/fatalArt";
import { PluginNative } from "@utils/types";

import type { Theme } from "./themes";

const Native = VencordNative.pluginHelpers.LunarThemes as PluginNative<typeof import("./native")>;
const LONGEST = 14_000;
/** When the last of it has landed, and how long the way out takes */
const LANDED = 3500, OUT = 900, DARK = 240;
const ready = () => !!document.querySelector('nav[class*="guilds"], [class*="sidebarList"], [class*="authBox"]');
/** The katana's picture: how big it is, where the hand holds it and how far the point is from there */
const W = 2000, H = 560, GRIP = [300, 300], REACH = 1686;
/** Where the last cut goes, in percent of the height on the left and on the right */
const CUT = [61, 39];

const box = (name: string, ...inside: Node[]) => { const e = document.createElement("div"); e.className = `fatal-o-${name}`; e.append(...inside); return e; };
const canvas = (size: number, name: string) => { const e = document.createElement("canvas"); e.width = e.height = size; e.className = `fatal-o-${name}`; return [e, e.getContext("2d")!] as const; };

const random = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

/** What the edge leaves in the air: a crescent of light, white at the very edge, then red, then gone, with streaks in it */
function crescent() {
    const size = 1200, r = size / 2, [e, c] = canvas(size, "trail"), r01 = random(11), rings = 170, turn = Math.PI * 2;
    c.translate(r, r);
    let streak = 1;
    for (let i = 0; i < rings; i++) {
        // k runs from the outside in; the further in, the shorter it is, which is what makes it a crescent
        const k = i / rings, long = 2.5 * (1 - k ** 1.5) + 0.12, hot = Math.exp(-(((k - 0.03) / 0.045) ** 2)), warm = Math.exp(-(((k - 0.12) / 0.2) ** 2));
        streak = streak * 0.55 + (0.35 + r01() * 0.95) * 0.45;
        const [red, green, blue] = [110 + 130 * warm + 15 * hot, 6 + 34 * warm + 196 * hot, 24 + 44 * warm + 176 * hot].map(v => Math.min(255, Math.round(v))), alpha = Math.min(1, (0.12 + 0.8 * warm + hot) * (1 - k) ** 1.2 * streak);
        const fill = c.createConicGradient(-long, 0, 0), stop = (at: number, a: number, cool = "") => fill.addColorStop(at * long / turn, `rgba(${cool || `${red},${green},${blue}`},${a * alpha})`);
        // It cools as it ages: white only near the blade, red behind it
        stop(0, 0, "120,6,26"); stop(0.35, 0.1, "150,8,32"); stop(0.72, 0.45, `${Math.min(red, 214)},${Math.min(green, 34)},${Math.min(blue, 58)}`); stop(0.93, 0.95); stop(1, 1);
        fill.addColorStop(Math.min(1, long / turn + 0.001), `rgba(${red},${green},${blue},0)`);
        c.strokeStyle = fill;
        c.lineWidth = r * 0.5 / rings + 0.9;
        c.beginPath(); c.arc(0, 0, r * (0.985 - 0.5 * k), -long, 0); c.stroke();
    }
    return e;
}
const copy = (from: HTMLCanvasElement) => { const [e, c] = canvas(from.width, "trail"); c.drawImage(from, 0, 0); return e; };

/** Blood thrown out by the hit: long drops around, small ones between them */
function splash() {
    const size = 900, r = size / 2, [e, c] = canvas(size, "splash");
    c.translate(r, r);
    const next = random(7);
    for (let i = 0; i < 130; i++) {
        const a = next() * Math.PI * 2, far = (0.24 + next() ** 1.4 * 0.7) * r, wide = (1.6 + next() * 8) * (1.2 - far / r), long = wide * (2 + next() * 11);
        c.save();
        c.rotate(a);
        c.fillStyle = i % 5 ? i % 3 ? "#c01530" : "#7d0a1e" : "#ffd9d4";
        c.beginPath(); c.moveTo(far - long, 0); c.quadraticCurveTo(far - wide, -wide * 0.55, far, -wide); c.arc(far, 0, wide, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(far - wide, wide * 0.55, far - long, 0); c.fill();
        c.restore();
    }
    return e;
}

/**
 * A moon the color of blood. Its ground is worked out dot by dot from layered noise wrapped onto a ball, lit from the upper
 * left, with small craters pressed in. Half size is plenty: it's drawn once, softened by scaling up, and then only moved
 */
function moon() {
    const n = 380, [small, c] = canvas(n, "moon"), next = random(77), R = n * 0.4, half = n / 2, grid = Float32Array.from({ length: 65536 }, next), shot = c.createImageData(n, n), px = shot.data;
    const at = (x: number, y: number) => {
        const u = Math.floor(x), v = Math.floor(y), s = x - u, t = y - v, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), g = (i: number, k: number) => grid[(i & 255) + (k & 255) * 256];
        return (g(u, v) * (1 - p) + g(u + 1, v) * p) * (1 - q) + (g(u, v + 1) * (1 - p) + g(u + 1, v + 1) * p) * q;
    };
    const layers = (x: number, y: number, count: number) => { let sum = 0, size = 0.5; for (let i = 0; i < count; i++) { sum += at(x, y) * size; x = x * 2.03 + 17; y = y * 2.03 + 9; size *= 0.52; } return sum; };
    const pits = Array.from({ length: 70 }, () => { const far = Math.sqrt(next()) * 0.93, turn = next() * 6.283; return [Math.cos(turn) * far, Math.sin(turn) * far, 0.008 + next() ** 4 * 0.06]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = (x - half) / R, dy = (y - half) / R, d = dx * dx + dy * dy, i = (y * n + x) * 4;
        if (d >= 1) {
            // Air around it, quickly gone
            const glow = Math.max(0, 1 - (Math.sqrt(d) - 1) / 0.25);
            px[i] = 205; px[i + 1] = 20; px[i + 2] = 44; px[i + 3] = glow ** 3 * 105;
            continue;
        }
        const z = Math.sqrt(Math.max(0, 1 - d)), bend = 1 / (0.55 + z * 0.75), u = dx * bend * 2.1 + 20, v = dy * bend * 2.1 + 40;
        const warp = layers(u + 7, v - 3, 3), seas = Math.min(1, Math.max(0, (layers(u + warp * 1.5, v + warp, 4) - 0.46) * 7)), dust = layers(u * 5, v * 5, 4), fine = layers(u * 17, v * 17, 2);
        let light = (0.24 + 0.86 * Math.max(0, dx * -0.42 + dy * -0.46 + z * 0.78)) * (0.62 + dust * 0.62 + (fine - 0.38) * 0.3) * (1 - seas * 0.5);
        for (const [cx, cy, w] of pits) {
            const ex = dx - cx, ey = dy - cy;
            if (ex > w * 1.4 || ex < -w * 1.4 || ey > w * 1.4 || ey < -w * 1.4) continue;
            const far = Math.sqrt(ex * ex + ey * ey) / w;
            if (far < 1.35) light *= far < 1 ? 1 + (ex + ey) / w * 0.3 - 0.12 : 1 + (1.35 - far) * 0.55;
        }
        const edge = Math.min(1, (1 - d) * 60), rim = Math.max(0, d - 0.86) * 1.7;
        // The last dots melt into the air around it
        px[i] = Math.min(255, 214 * light + 90 * rim) * edge + 205 * (1 - edge); px[i + 1] = (62 * light ** 1.5 + 12 * rim) * edge + 20 * (1 - edge); px[i + 2] = (62 * light ** 1.25 + 20 * rim) * edge + 44 * (1 - edge); px[i + 3] = 105 + 150 * edge;
    }
    c.putImageData(shot, 0, 0);
    return small;
}
/** A long bank of smoke, thicker in some places */
function smoke(seed: number, color: string) {
    const e = document.createElement("canvas"), c = (e.width = 1200, e.height = 340, e.getContext("2d")!), next = random(seed);
    e.className = "fatal-o-smoke";
    for (let i = 0; i < 230; i++) {
        // Clumps along a line that rises and falls, thin between them
        const t = next(), clump = Math.sin(t * 19 + seed) * 0.5 + 0.5, x = 90 + t * 1020, y = 190 + Math.sin(t * 9 + seed) * 42 + (next() - 0.5) * 120 * clump, w = 14 + next() ** 2 * 96 * (0.35 + clump), g = c.createRadialGradient(0, 0, 0, 0, 0, w);
        g.addColorStop(0, `rgba(${color},${(0.03 + next() * 0.1) * (0.25 + clump)})`); g.addColorStop(1, `rgba(${color},0)`);
        c.save(); c.translate(x, y); c.scale(1.7, 0.75); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
    }
    return e;
}
const svgBox = (name: string, view: string, body: string) => { const e = box(name); e.innerHTML = `<svg viewBox="${view}">${body}</svg>`; return e; };
const CROW = [`<path d="M50 30C40 10 22 2 2 6 14 10 20 14 24 20 18 19 14 20 10 23 24 24 36 30 46 38Z"/>`, `<path d="M50 30C60 10 78 2 98 6 86 10 80 14 76 20 82 19 86 20 90 23 76 24 64 30 54 38Z"/>`, `<path d="M50 24Q55 24 55 31L54 46 58 56 50 52 42 56 46 46 45 31Q45 24 50 24Z"/>`];

/**
 * The opening: two cuts across a black screen, the name falls together where they crossed, a katana lands as its T. The
 * hit wakes the night behind it: a red moon comes up, crows scatter, petals and embers fly. Once Discord is there the sky
 * goes dark and a last cut opens the screen. Everything moves by transform and opacity alone and is started in one
 * go, so the graphics card carries it by itself and Discord loading at the same time can't make it stutter.
 * Click or press Escape to skip
 */
export function playOpening(_: Theme) {
    document.querySelector(".fatal-opening")?.remove();
    const el = document.createElement("div");
    el.className = "fatal-opening";
    el.setAttribute("aria-label", "Fatal");
    document.body.append(el);

    const began = performance.now();
    let leaving = false, landed = Infinity, urls: string[] = [], last = () => { }, halves: HTMLElement[] = [];
    const gone = () => { el.remove(); urls.forEach(u => URL.revokeObjectURL(u)); };
    const leave = (skipped: boolean) => {
        if (leaving) return;
        leaving = true;
        clearInterval(timer);
        document.removeEventListener("keydown", key, true);
        el.style.pointerEvents = "none";
        if (!skipped && halves.length) { last(); return void setTimeout(gone, DARK + OUT + 60); }
        el.animate({ opacity: [1, 0] }, { duration: skipped ? 220 : 500, fill: "forwards" });
        setTimeout(gone, skipped ? 240 : 520);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") leave(true); };
    // It holds on the name while Discord is still loading, though never for long
    const timer = setInterval(() => { const now = performance.now(); if (now > landed && ready() || now - began > LONGEST) leave(false); }, 80);
    el.addEventListener("click", () => leave(true));
    document.addEventListener("keydown", key, true);

    const plain = () => {
        const logo = new Image();
        logo.src = LOGO;
        el.replaceChildren(logo);
        logo.animate({ opacity: [0, 1] }, { duration: 500 });
        landed = performance.now() + 1500;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return plain();

    Native.readOpening().then(async data => {
        if (!data) return plain();
        urls = data.map(d => URL.createObjectURL(new Blob([d as BlobPart], { type: "image/webp" })));
        const art = (i: number, name: string) => { const e = new Image(); e.src = urls[i]; e.className = `fatal-o-${name}`; e.draggable = false; return e; };

        const tag = () => { const e = box("tag"); e.textContent = "discord.gg/murdered"; return e; };
        const top = art(0, "a"), low = art(0, "b"), tee = art(1, "t"), link = tag(), glow = box("glow"), [ring, ink] = [box("ring"), splash()];
        const word = box("word", glow, ink, ring, top, low, tee, link), live = box("live", word);

        // One swing: the sword and what it leaves behind turn together around the hand
        const arcs = crescent();
        const swing = (x: number, y: number, size: number, flip = false) => {
            const blade = art(2, "blade"), arc = copy(arcs), turn = box("turn", arc, blade), r = REACH / W * size;
            blade.style.cssText = `width:${size}vmax;left:${-GRIP[0] / W * size}vmax;top:${-GRIP[1] / W * size}vmax`;
            arc.style.cssText = `width:${r * 2}vmax;height:${r * 2}vmax;left:${-r}vmax;top:${-r}vmax`;
            const hand = box("hand", turn);
            hand.style.cssText = `left:${x}%;top:${y}%;${flip ? "scale:-1 1" : ""}`;
            return { hand, turn, blade, arc };
        };
        const one = swing(16, 104, 62), two = swing(86, 100, 62, true), end = swing(-6, 74, 92);
        const line = (name = "") => box(`line ${name}`);
        const cuts = [line(), line()], lastCut = line("fatal-o-last"), flash = box("flash");
        await Promise.all([top, low, tee, one.blade, two.blade, end.blade].map(i => i.decode()));
        if (leaving) return;
        // The last cut splits these two. They wait underneath, already drawn
        halves = ["up", "down"].map(n => { const w = box("word", art(0, "all"), art(1, "t"), tag()); const e = box(`half fatal-o-${n}`, w); e.style.clipPath = n === "up" ? `polygon(0 0,100% 0,100% ${CUT[1]}%,0 ${CUT[0]}%)` : `polygon(0 ${CUT[0]}%,100% ${CUT[1]}%,100% 100%,0 100%)`; return e; });
        halves.forEach(h => { h.style.opacity = "0.001"; }); // not quite nothing, so they do get drawn ahead of time
        const night = box("night"), front = box("front"), far = smoke(5, "150,14,40"), near = smoke(9, "18,4,10"), disc = moon(), r01 = random(31);
        const crows = Array.from({ length: 13 }, () => { const e = svgBox("crow", "0 0 100 60", `<g class="fatal-o-w1">${CROW[0]}</g><g class="fatal-o-w2">${CROW[1]}</g>${CROW[2]}`); e.style.cssText = `width:${3.6 + r01() * 4.6}vmax;left:${44 + r01() * 12}%;top:${44 + r01() * 12}%`; return e; });
        const petals = Array.from({ length: 30 }, () => { const e = box("petal"), w = 0.7 + r01() * 1.3; e.style.cssText = `width:${w}vmax;height:${w * 0.8}vmax;left:${r01() * 110}%;top:${-10 + r01() * 90}%`; return e; });
        const embers = Array.from({ length: 26 }, () => { const e = box("ember"), w = 2 + r01() * 4; e.style.cssText = `width:${w}px;height:${w}px;left:${8 + r01() * 84}%;top:${72 + r01() * 34}%`; return e; });
        night.append(disc, far, ...crows);
        front.append(near, ...embers, ...petals);
        el.append(...halves, night, live, front, cuts[0], cuts[1], one.hand, two.hand, flash);

        const go = (e: Element, frames: Keyframe[], duration: number, delay = 0, easing = "linear") => e.animate(frames, { duration, delay, easing, fill: "both" });
        const cut = (s: typeof one, at: number, from: number, to: number, ms: number) => {
            go(s.turn, [{ transform: `rotate(${from - 9}deg)`, easing: "cubic-bezier(.3,0,.6,1)" }, { transform: `rotate(${from}deg)`, offset: 0.24, easing: "cubic-bezier(.62,.02,.18,1)" }, { transform: `rotate(${to}deg)`, offset: 0.8, easing: "ease-out" }, { transform: `rotate(${to + 5}deg)` }], ms, at);
            go(s.blade, [{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.74 }, { opacity: 0 }], ms, at);
            go(s.arc, [{ opacity: 0 }, { opacity: 0, offset: 0.32 }, { opacity: 1, offset: 0.52 }, { opacity: 0.85, offset: 0.68 }, { opacity: 0 }], ms * 1.12, at);
        };
        const open = (e: Element, deg: number, at: number, ms: number) => {
            const p = `translate(-50%,-50%) rotate(${deg}deg)`;
            go(e, [{ transform: `${p} translateX(-60%) scale(0,1)`, opacity: 1, easing: "cubic-bezier(.2,.8,.2,1)" }, { transform: `${p} translateX(0) scale(1,1)`, opacity: 1, offset: 0.3, easing: "ease-in" }, { transform: `${p} translateX(6%) scale(1,0)`, opacity: 1 }], ms, at);
        };
        cut(one, 120, -168, 12, 620);
        open(cuts[0], 23, 450, 760);
        cut(two, 520, -168, 12, 620);
        open(cuts[1], -23, 850, 620);
        go(flash, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], 420, 1000);

        // The name, in two pieces that slide together along the cut
        const snap = "cubic-bezier(.16,1,.3,1)";
        go(top, [{ transform: "translate(-13%,5.6%)", opacity: 0 }, { transform: "translate(-9%,3.9%)", opacity: 1, offset: 0.12, easing: snap }, { transform: "none", opacity: 1 }], 640, 1010);
        go(low, [{ transform: "translate(13%,-5.6%)", opacity: 0 }, { transform: "translate(9%,-3.9%)", opacity: 1, offset: 0.12, easing: snap }, { transform: "none", opacity: 1 }], 640, 1010);
        // Its T comes down like a sword into the ground, and everything feels it
        go(tee, [{ transform: "translateY(-150%)", opacity: 1, easing: "cubic-bezier(.7,0,1,.7)" }, { transform: "translateY(2.4%)", opacity: 1, offset: 0.62, easing: "ease-out" }, { transform: "translateY(-.8%)", opacity: 1, offset: 0.8 }, { transform: "none", opacity: 1 }], 420, 1330);
        const hit = 1590;
        go(live, [[0, 0], [-0.5, 1.1], [0.45, -0.7], [-0.3, 0.45], [0.18, -0.25], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}vmin,${y}vmin)` })), 330, hit);
        go(ink, [{ transform: "translate(-50%,-50%) scale(.12)", opacity: 0, easing: "cubic-bezier(.08,.8,.2,1)" }, { opacity: 1, offset: 0.02 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.55 }, { transform: "translate(-50%,-47%) scale(1.03)", opacity: 0 }], 900, hit);
        go(ring, [{ transform: "translate(-50%,-50%) scale(.05)", opacity: 0 }, { opacity: 0.9, offset: 0.04 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], 620, hit, "cubic-bezier(.1,.7,.2,1)");
        go(glow, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], 1100, hit);
        go(link, [{ transform: "translate(-50%,40%)", opacity: 0 }, { transform: "translate(-50%,0)", opacity: 1 }], 620, hit + 330, snap);
        // The night wakes up with the hit
        go(disc, [{ transform: "translate(-50%,34%) scale(.82)", opacity: 0, easing: "cubic-bezier(.12,.7,.2,1)" }, { opacity: 1, offset: 0.3 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1 }], 1700, hit - 60);
        go(far, [{ transform: "translate(-58%,-50%)", opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: "translate(-42%,-50%)", opacity: 1 }], 12000, hit);
        go(near, [{ transform: "translate(-42%,-50%)", opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: "translate(-60%,-50%)", opacity: 1 }], 12000, hit);
        crows.forEach((e, i) => {
            const a = (i / crows.length + r01() * 0.1) * Math.PI * 2, far = 46 + r01() * 30, x = Math.cos(a) * far, y = Math.sin(a) * far * 0.62 - 9;
            go(e, [{ transform: `translate(-50%,-50%) scale(.2) rotate(${x > 0 ? -18 : 18}deg)`, opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { transform: `translate(-50%,-50%) translate(${x}vmax,${y}vmax) scale(1) rotate(${x > 0 ? 14 : -14}deg)`, opacity: 0 }], 1900 + r01() * 900, hit + 20 + r01() * 160, "cubic-bezier(.16,.6,.5,1)");
            [...e.querySelectorAll("g")].forEach((w, n) => w.animate([{ transform: "scaleY(1)" }, { transform: `scaleY(-.7) rotate(${n ? 12 : -12}deg)` }], { duration: 120 + r01() * 50, iterations: 24, direction: "alternate", easing: "ease-in-out", delay: hit }));
        });
        // Petals hang in the air until the second cut throws them
        petals.forEach(e => {
            const gust = 30 + r01() * 60, drop = 10 + r01() * 34, spin = 200 + r01() * 700, start = `translate(26vmax,-8vmax) rotate(0deg) rotateX(20deg)`;
            go(e, [{ transform: start, opacity: 0 }, { opacity: 1, offset: 0.08 }, { transform: `translate(${-gust * 0.5}vmax,${drop * 0.35}vmax) rotate(${-spin * 0.6}deg) rotateX(${spin}deg)`, opacity: 1, offset: 0.42, easing: "cubic-bezier(.2,.5,.5,1)" }, { opacity: 0.9, offset: 0.86 }, { transform: `translate(${-gust}vmax,${drop + 14}vmax) rotate(${-spin}deg) rotateX(${spin * 1.8}deg)`, opacity: 0 }], 4200 + r01() * 2600, 640 + r01() * 700, "cubic-bezier(.1,.7,.4,1)");
        });
        embers.forEach(e => {
            const up = 30 + r01() * 50, side = (r01() - 0.5) * 16;
            e.animate([{ transform: "translate(0,0)", opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(${side}vmax,${-up * 0.55}vh)`, opacity: 0.9, offset: 0.55 }, { transform: `translate(${-side * 0.6}vmax,${-up}vh) scale(.3)`, opacity: 0 }], { duration: 2200 + r01() * 2600, delay: hit + r01() * 1500, iterations: 4, fill: "backwards" });
        });
        landed = performance.now() + LANDED;

        last = () => {
            // The night goes out first. Then the two halves, which look exactly like what's left, take over unseen
            for (const e of [night, front]) go(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], DARK, 0, "ease-in");
            setTimeout(open2, DARK);
        };
        const open2 = () => {
            night.remove(); front.remove();
            halves.forEach(h => { h.style.opacity = "1"; });
            live.remove(); cuts.forEach(c => c.remove()); one.hand.remove(); two.hand.remove();
            el.style.background = "none";
            el.append(lastCut, end.hand);
            cut(end, 0, -118, 26, 520);
            open(lastCut, Math.atan2((CUT[1] - CUT[0]) / 100 * innerHeight, innerWidth) * 180 / Math.PI, 190, 400);
            const away = "cubic-bezier(.72,0,.2,1)";
            go(halves[0], [{ transform: "none" }, { transform: "translateY(-64%)" }], OUT - 330, 330, away);
            go(halves[1], [{ transform: "none" }, { transform: "translateY(64%)" }], OUT - 330, 330, away);
        };
    }).catch(plain);
}

/** What the other two openings share: a black page that waits for Discord, leaves in its own way and can be skipped */
function curtain(holds: number, build: (el: HTMLElement, go: (e: Element, frames: Keyframe[], duration: number, delay?: number, easing?: string) => Animation) => (() => number)) {
    document.querySelector(".fatal-opening")?.remove();
    const el = document.createElement("div"), began = performance.now();
    el.className = "fatal-opening";
    el.setAttribute("aria-label", "Fatal");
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
