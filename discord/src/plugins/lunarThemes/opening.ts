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
const LANDED = 2700, OUT = 900;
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
 * The opening: two cuts across a black screen, the name falls together where they crossed, a katana lands as its T, and
 * once Discord is there a last cut opens the screen. Everything moves by transform and opacity alone and is started in one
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
        if (!skipped && halves.length) { last(); return void setTimeout(gone, OUT + 60); }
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
        el.append(...halves, live, cuts[0], cuts[1], one.hand, two.hand, flash);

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
        go(glow, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.55 }], 900, hit);
        go(link, [{ transform: "translate(-50%,40%)", opacity: 0 }, { transform: "translate(-50%,0)", opacity: 1 }], 620, hit + 330, snap);
        landed = performance.now() + LANDED;

        last = () => {
            // The two halves look exactly like what's on screen, so nobody sees them take over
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
