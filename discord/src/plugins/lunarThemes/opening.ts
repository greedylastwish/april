/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LOGO } from "@utils/fatalArt";
import { PluginNative } from "@utils/types";

import type { Theme } from "./themes";

const Native = VencordNative.pluginHelpers.LunarThemes as PluginNative<typeof import("./native")>;
const LONGEST = 14_000;
/** When the last of it has landed, and how long the way out takes */
const LANDED = 5400, OUT = 900;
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

/**
 * The opening: in the dark one petal comes down, and where it lands a blossom opens onto the two of them under the trees. Five
 * notes are played, each one lights up a letter of the name as its piano key goes down, and a
 * blossom drifts down and becomes the dot of the i.
 * Once Discord is there, a gust of petals carries it all away. Everything moves by transform and opacity alone and is started in
 * one go, so the graphics card carries it by itself and Discord loading at the same time can't make it stutter.
 * Click or press Escape to skip
 */
export function playOpening(_: Theme) {
    document.querySelector(".fatal-opening")?.remove();
    const el = document.createElement("div");
    el.className = "fatal-opening fatal-o-spring";
    el.setAttribute("aria-label", "april");
    document.body.append(el);

    const began = performance.now();
    let leaving = false, landed = Infinity, urls: string[] = [], last: (() => void) | undefined;
    const gone = () => { el.remove(); urls.forEach(u => URL.revokeObjectURL(u)); };
    const leave = (skipped: boolean) => {
        if (leaving) return;
        leaving = true;
        clearInterval(timer);
        document.removeEventListener("keydown", key, true);
        el.style.pointerEvents = "none";
        if (!skipped && last) { last(); return void setTimeout(gone, OUT + 60); }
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
        const r01 = random(23), soft = "cubic-bezier(.22,1,.36,1)";
        const pc = (v: number, of: number) => `${v / of * 100}%`;

        const scene = art(6, "view"), veil = box("veil"), dot = art(5, "dot"), link = box("tag"), ring = box("ring"), glow = box("glow");
        const chars = [...LINK].map(c => { const e = document.createElement("span"); e.textContent = c; return e; });
        link.append(...chars);
        dot.style.cssText = `left:${pc(DOT[0] - DOT[2] / 2, SHEET[0])};top:${pc(DOT[1] - DOT[2] / 2, SHEET[1])};width:${pc(DOT[2], SHEET[0])}`;
        ring.style.cssText = `left:${pc(DOT[0], SHEET[0])};top:${pc(DOT[1], SHEET[1])}`;
        const letters = LETTERS.map(([x, y, w, h], i) => { const e = art(i, "letter"); e.style.cssText = `left:${pc(x, SHEET[0])};top:${pc(y, SHEET[1])};width:${pc(w, SHEET[0])};height:${pc(h, SHEET[1])}`; return e; });
        const notes = LETTERS.map(([x, y, w, h], i) => { const e = svgBox("note", "0 0 100 96", NOTES[i % 3]); e.style.cssText = `left:${pc(x + w / 2 - 75, SHEET[0])};top:${pc(y + h * 0.36 - 72, SHEET[1])};width:${pc(150, SHEET[0])};color:${SWEET[i]}`; return e; });
        const pops = LETTERS.map(([x, y, w, h], i) => { const e = box("pop"); e.style.cssText = `left:${pc(x + w / 2, SHEET[0])};top:${pc(y + h * 0.4, SHEET[1])};border-color:${SWEET[i]}`; return e; });
        const petal = (name: string, least = 0.8, more = 1.5) => { const e = box("bloom", box("leaf")), w = least + r01() * more; (e.firstChild as HTMLElement).style.cssText = `width:${w}vmax;height:${w * 0.78}vmax`; e.classList.add(`fatal-o-${name}`); return e; };
        const puffs = LETTERS.map((_, i) => Array.from({ length: 7 }, () => { const e = petal("puff", 0.6, 0.9); e.style.left = pops[i].style.left; e.style.top = pops[i].style.top; return e; }));
        const burst = Array.from({ length: 16 }, () => { const e = petal("puff"); e.style.left = ring.style.left; e.style.top = ring.style.top; return e; });
        const hold = box("hold", glow, ...pops, ...letters, ...notes, ...puffs.flat(), ring, dot, ...burst, link);
        // Each line is its own layer, so they can come in one after the other
        const threads = [0, 1, 2, 3, 4].map(n => svgBox("staff", "0 0 1200 300", `<path d="${staff(n)}"/>`));
        const band = box("band", ...threads);
        const keys = box("keys", ...Array.from({ length: 28 }, (_, i) => { const e = box("key"); e.style.zIndex = `${28 - i}`; if (![2, 6].includes(i % 7) && i < 27) e.append(box("black")); return e; }));
        const falling = Array.from({ length: 24 }, () => { const e = petal("fall"); e.style.left = `${r01() * 112}%`; return e; });
        // The dark is a sheet with a hole in it the shape of a blossom. It turns and grows until it's past the edges
        const dark = svgBox("dark", "-367 -367 734 734", `<path fill-rule="evenodd" d="M-1000000-1000000H1000000V1000000H-1000000ZM-8.2 -11.3C-20.0 -27.5 -21.1 -45.3 -5.5 -44.7L0.0 -38.0L5.5 -44.7C21.1 -45.3 20.0 -27.5 8.2 -11.3C20.0 -27.5 36.6 -34.1 40.8 -19.0L36.1 -11.7L44.2 -8.6C49.6 6.1 32.3 10.5 13.3 4.3C32.3 10.5 43.7 24.2 30.7 32.9L22.3 30.7L21.8 39.4C9.5 49.1 0.0 34.0 0.0 14.0C0.0 34.0 -9.5 49.1 -21.8 39.4L-22.3 30.7L-30.7 32.9C-43.7 24.2 -32.3 10.5 -13.3 4.3C-32.3 10.5 -49.6 6.1 -44.2 -8.6L-36.1 -11.7L-40.8 -19.0C-36.6 -34.1 -20.0 -27.5 -8.2 -11.3Z"/>`), hole = dark.querySelector("path") as unknown as HTMLElement, first = petal("first", 1.5, 0), ripple = box("ripple");
        await Promise.all([scene, dot, ...letters].map(i => i.decode()));
        if (leaving) return;
        // Nothing behind the dark shows until the dark itself has surely been painted
        const world = box("world", scene, veil, band, keys, ...falling, hold);
        el.append(world, dark, ripple, first);
        world.animate([{ visibility: "hidden" }, { visibility: "hidden" }], 520);

        // One petal, down through the dark
        go(first, [{ transform: "translate(16vmax,-34vmax) rotate(-160deg)", opacity: 0, easing: "ease-in-out" }, { opacity: 1, offset: 0.14 }, { transform: "translate(-9vmax,-17vmax) rotate(20deg)", opacity: 1, offset: 0.5, easing: "ease-in-out" }, { transform: "translate(0,0) rotate(200deg)", opacity: 1, offset: 0.94 }, { transform: "translate(0,0) rotate(200deg) scale(.4)", opacity: 0 }], 820);
        go(ripple, [{ transform: "scale(.1)", opacity: 0 }, { opacity: 0.8, offset: 0.06 }, { transform: "scale(1)", opacity: 0 }], 700, 740, "cubic-bezier(.1,.7,.2,1)");
        // It touches the ground, and spring opens
        go(hole, [{ transform: "scale(.004) rotate(-90deg)", easing: "cubic-bezier(.2,.9,.4,1.2)" }, { transform: "scale(3.4) rotate(-14deg)", offset: 0.42, easing: "cubic-bezier(.65,0,.8,.45)" }, { transform: "scale(52) rotate(50deg)" }], 1250, 760);
        go(dark, [{ opacity: 1 }, { opacity: 1, offset: 0.96 }, { opacity: 0 }], 1300, 760);
        go(scene, [{ transform: "scale(1.3)" }, { transform: "scale(1.04)", offset: 0.22, easing: "ease-out" }, { transform: "scale(1)" }], 9000, 760, "cubic-bezier(.2,.7,.2,1)");
        go(veil, [{ opacity: 0 }, { opacity: 1 }], 800, 1500, "ease-in-out");
        threads.forEach((e, n) => {
            go(e, [{ transform: `translateY(${(n - 2) * 34}%) scaleY(.1)`, opacity: 0 }, { transform: "none", opacity: 1 }], 760, 1480 + n * 60, "cubic-bezier(.3,1.5,.5,1)");
            e.animate([{ transform: "translateY(-1.6%)" }, { transform: "translateY(1.6%)" }], { duration: 1900 + n * 160, delay: 2300, iterations: 8, direction: "alternate", easing: "ease-in-out", composite: "add" });
        });
        [...keys.children].forEach((k, i) => go(k, [{ transform: "translateY(112%)" }, { transform: "none" }], 460, 1380 + Math.abs(i - 13.5) * 22, "cubic-bezier(.3,1.35,.5,1)"));

        const beats = [1980, 2150, 2320, 2490, 2660], hits = [6, 10, 13, 17, 21];
        beats.forEach((at, i) => {
            // The note drops onto the lines and lights up its letter, which never moves
            go(notes[i], [{ transform: "translateY(-170%) rotate(-18deg) scale(.7)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.6)" }, { opacity: 1, offset: 0.25 }, { transform: "translateY(10%) scale(1.2,.72)", opacity: 1, offset: 0.78 }, { transform: "translateY(0) scale(.5,1.5)", opacity: 0 }], 330, at - 250);
            go(letters[i], [{ opacity: 0 }, { opacity: 1 }], 300, at, "ease-out");
            go(pops[i], [{ transform: "translate(-50%,-50%) scale(.1)", opacity: 0 }, { opacity: 0.9, offset: 0.06 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], 520, at, "cubic-bezier(.1,.7,.2,1)");
            puffs[i].forEach((e, n) => {
                const a = n / 7 * 6.283 + r01(), far = 4 + r01() * 5, x = Math.cos(a) * far, y = Math.sin(a) * far * 0.8 - 2;
                go(e, [{ transform: "scale(.2)", opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(${x}vmax,${y}vmax) rotate(${220 * r01()}deg)`, opacity: 1, offset: 0.45, easing: "ease-in" }, { transform: `translate(${x * 1.3}vmax,${y + 9}vmax) rotate(${300 + 200 * r01()}deg)`, opacity: 0 }], 1100 + r01() * 400, at, "cubic-bezier(.12,.8,.3,1)");
            });
            const k = keys.children[hits[i]], lit = box("lit");
            lit.style.background = `linear-gradient(transparent, ${SWEET[i]})`;
            k.append(lit);
            k.animate([{ transform: "none" }, { transform: "translateY(4%) scaleY(.97)", offset: 0.3 }, { transform: "none" }], { duration: 300, delay: at, easing: "ease-out" });
            go(lit, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 620, at);
        });

        const lands = 3300;
        // The blossom comes down from side to side, as petals do, and settles
        go(dot, [
            { transform: "translate(210%,-330%) rotate(-250deg) scale(.7)", opacity: 0, easing: "ease-in-out" }, { transform: "translate(-90%,-215%) rotate(-150deg) scale(.85)", opacity: 1, offset: 0.36, easing: "ease-in-out" },
            { transform: "translate(70%,-95%) rotate(-55deg) scale(.95)", opacity: 1, offset: 0.7, easing: "ease-in" }, { transform: "translate(0,6%) rotate(8deg) scale(1.1,.9)", opacity: 1, offset: 0.9, easing: "ease-out" }, { transform: "none", opacity: 1 }
        ], 1450, lands - 1300);
        go(ring, [{ transform: "translate(-50%,-50%) scale(.15)", opacity: 0 }, { opacity: 0.9, offset: 0.05 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], 800, lands, "cubic-bezier(.1,.7,.2,1)");
        go(glow, [{ opacity: 0 }, { opacity: 1 }], 1100, 2100, "ease-in-out");
        burst.forEach((e, i) => {
            const a = i / burst.length * 6.283 + r01() * 0.4, far = 6 + r01() * 11, x = Math.cos(a) * far, y = Math.sin(a) * far * 0.8 - 4;
            go(e, [{ transform: "scale(.2)", opacity: 0 }, { opacity: 1, offset: 0.08 }, { transform: `translate(${x}vmax,${y}vmax) rotate(${200 * r01()}deg)`, opacity: 1, offset: 0.42, easing: "ease-in" }, { transform: `translate(${x * 1.35}vmax,${y + 13}vmax) rotate(${360 + 300 * r01()}deg)`, opacity: 0 }], 1900 + r01() * 700, lands, "cubic-bezier(.12,.8,.3,1)");
        });
        // The invite is played in like the name was, letter by letter. After that color and a small wave keep running through it
        go(link, [{ opacity: 0 }, { opacity: 1 }], 1, lands + 80);
        chars.forEach((e, i) => {
            const at = lands + 100 + i * 38, wave = lands + 1050 + i * 55;
            go(e, [{ transform: "translateY(90%) scale(.2) rotate(-24deg)", opacity: 0, easing: "cubic-bezier(.2,.9,.3,1)" }, { transform: "translateY(-34%) scale(1.2) rotate(6deg)", opacity: 1, offset: 0.5, easing: "ease-in-out" }, { transform: "translateY(6%) scale(.96)", opacity: 1, offset: 0.78, easing: "ease-in-out" }, { transform: "none", opacity: 1 }], 520, at);
            e.animate([{ transform: "none" }, { transform: "translateY(-24%) scale(1.1)", offset: 0.14 }, { transform: "none", offset: 0.3 }, { transform: "none" }], { duration: 1700, delay: wave, iterations: 10, easing: "ease-in-out", composite: "add" });
            e.animate([{ color: "#fff0f8" }, { color: "#ff7ec8", offset: 0.12 }, { color: "#c08bff", offset: 0.24 }, { color: "#74c4ff", offset: 0.36 }, { color: "#fff0f8", offset: 0.52 }, { color: "#fff0f8" }], { duration: 1700, delay: wave, iterations: 10 });
        });
        falling.forEach(e => {
            const time = 5200 + r01() * 5200, side = 8 + r01() * 14, late = -r01() * time * 0.9;
            e.animate([{ transform: "translate(0,-8vh)" }, { transform: `translate(${-side * 1.6}vmax,112vh)` }], { duration: time, delay: late, iterations: 4 });
            e.firstElementChild!.animate([{ transform: "rotate(0) rotateX(20deg)" }, { transform: `rotate(${160 + r01() * 260}deg) rotateX(200deg)` }], { duration: time * 0.6, delay: late, iterations: 7, direction: "alternate", easing: "ease-in-out" });
        });
        landed = performance.now() + LANDED;

        last = () => {
            // A gust from the left takes the petals, and the name goes up with them
            const gust = Array.from({ length: 34 }, () => { const e = petal("gust"); e.style.cssText = `left:-6%;top:${r01() * 100}%`; return e; });
            el.append(...gust);
            gust.forEach(e => go(e, [{ transform: "translate(0,0) rotate(0)" }, { transform: `translate(${116 + r01() * 20}vw,${-26 + r01() * 34}vh) rotate(${400 + r01() * 500}deg)` }], 520 + r01() * 330, r01() * 200, "cubic-bezier(.4,.1,.6,1)"));
            // The name lets go where it is
            [...letters, dot].forEach((e, i) => go(e, [{ opacity: 1 }, { opacity: 0 }], 360, 60 + i * 35, "ease-in"));
            go(link, [{ opacity: 1 }, { opacity: 0 }], 200);
            go(el, [{ opacity: 1 }, { opacity: 0 }], OUT - 330, 330, "ease-in-out");
        };
    }).catch(plain);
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
