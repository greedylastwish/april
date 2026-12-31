/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { flakeOf, forgetPictures, petalOf, pictureUrl, shapeOf } from "@utils/lunarPictures";
import { accents, hasFlag } from "@utils/lunarRoot";
import definePlugin, { OptionType } from "@utils/types";

interface Caret { x: number; y: number; height: number; font: string; }
interface Extra { text?: string; tint?: string; delay?: number; longer?: number; ease?: string; style?: string; }

let layer: HTMLElement | undefined, frozen = false;
/** What an effect does a moment later still belongs to the place it started in. In a still it's there at once */
function later(f: () => void, wait: number) {
    const mine = layer;
    if (frozen) return f();
    setTimeout(() => { const was = layer; layer = mine; f(); layer = was; }, wait);
}
const EASE = "cubic-bezier(.3,.1,.5,1)";
const BOUNCE = "cubic-bezier(.3,1.7,.5,1)";
const spread = (n: number) => (Math.random() - 0.5) * n;
const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];

function spawn(at: Caret, className: string, frames: Keyframe[], { text, tint, delay = 0, longer = 1, ease = EASE, style = "" }: Extra = {}) {
    if (!layer || layer.childElementCount > 90) return;
    const el = document.createElement("i");
    el.className = className;
    el.style.cssText = `left:${at.x}px;top:${at.y}px;height:${at.height}px;${style}`;
    if (className === "lunar-type-glyph") {
        const size = at.height * 0.95;
const tone = tint ?? accents()[Math.random() > 0.55 ? 1 : 0];
        el.style.cssText += `;width:${size}px;height:${size}px;background:${pictureUrl(text === "petal" ? petalOf(tone) : text === "flake" ? flakeOf("#cfeaff", Math.floor(Math.random() * 3)) : shapeOf(text!, tone))} center / contain no-repeat`;
    } else if (text) {
        el.textContent = text;
        el.style.font = className === "lunar-type-letter" ? at.font : `${at.height * 0.72}px sans-serif`;
        el.style.lineHeight = `${at.height}px`;
    }
    layer.append(el);
    const animation = el.animate(frames, { duration: settings.store.duration * longer, delay, easing: ease, fill: "both" });
    animation.onfinish = animation.oncancel = () => el.remove();
}

const letter = (at: Caret, text: string, frames: Keyframe[], extra: Extra = {}) => spawn(at, "lunar-type-letter", frames, { ...extra, text });

/** Throws small things out from the letter. They leave fast, slow down in the air and then fall, like real ones */
function burst(at: Caret, count: number, far: number, { glyphs, className = "lunar-type-dot", up = 0, spin = 0, fall = 14, tints }: { glyphs?: string[]; className?: string; up?: number; spin?: number; fall?: number; tints?: string[]; } = {}) {
    const y = glyphs ? 0 : at.height / 2, first = Math.random() * 6.28;
    for (let i = 0; i < count; i++) {
        const angle = first + i / count * 6.28 + spread(0.7), reach = far * (0.55 + Math.random() * 0.7);
        const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach * 0.8 - up, turn = spin * (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.7), big = 0.6 + Math.random() * 0.6;
        spawn(at, glyphs ? "lunar-type-glyph" : className, [
            { opacity: 0, transform: `translate(0, ${y}px) scale(0.1)`, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
            { opacity: 1, transform: `translate(${dx * 0.55}px, ${y + dy * 0.6}px) scale(${big}) rotate(${turn * 0.35}deg)`, offset: 0.16, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
            { opacity: 1, transform: `translate(${dx}px, ${y + dy}px) scale(${big}) rotate(${turn * 0.7}deg)`, offset: 0.55, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
            { opacity: 0, transform: `translate(${dx * 1.15}px, ${y + dy + fall}px) scale(${big * 0.7}) rotate(${turn}deg)` }
        ], { text: glyphs ? pick(glyphs) : undefined, tint: tints && pick(tints), longer: 1.35 + Math.random() * 0.5, ease: "linear" });
    }
}

type Effect = [string, (at: Caret, key: string, box: Element) => void];
const EFFECTS: Record<string, Effect> = {
    fade: ["Fade: each letter settles in softly", (at, k) => letter(at, k, [{ opacity: 0.9, filter: "blur(3px)", transform: "translateY(3px)" }, { opacity: 0, filter: "blur(0)", transform: "none" }], { longer: 0.8 })],
    slide: ["Slide: letters glide in from the right", (at, k) => [0, 1, 2].forEach(i => letter(at, k, [{ opacity: 0, transform: `translateX(${22 + i * 9}px) skewX(-14deg)` }, { opacity: 0.85 - i * 0.3, transform: `translateX(${3 + i * 4}px) skewX(-4deg)`, offset: 0.5 }, { opacity: 0, transform: "none" }], { longer: 0.85, ease: "cubic-bezier(0.1, 0.8, 0.2, 1)" }))],
    focus: ["Focus: out of focus, then sharp", (at, k) => letter(at, k, [{ opacity: 0.7, filter: "blur(9px)", transform: "scale(1.5)" }, { opacity: 0.8, filter: "blur(1px)", transform: "scale(1.04)", offset: 0.6 }, { opacity: 0, filter: "blur(0)", transform: "none" }], { longer: 0.9 })],
    ink: ["Ink: the letter soaks in and dries", (at, k) => {
        letter(at, k, [{ opacity: 0.9, filter: "blur(3px)", transform: "scale(1.2)" }, { opacity: 0.8, filter: "blur(0.6px)", transform: "scale(1.03)", offset: 0.45 }, { opacity: 0, filter: "blur(0)", transform: "none" }], { longer: 1.5 });
        spawn(at, "lunar-type-blot", [{ opacity: 0.4, transform: "scale(0.2)" }, { opacity: 0.24, transform: "scale(1.5) rotate(20deg)", offset: 0.4 }, { opacity: 0, transform: "scale(1.9) rotate(30deg)" }], { longer: 1.5 });
    }],
    terminal: ["Terminal: a solid block passes under each letter", at => spawn(at, "lunar-type-block", [{ opacity: 0.85 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }], { longer: 0.7, ease: "linear" })],
    typewriter: ["Typewriter: letters strike the page", (at, k, box) => {
        letter(at, k, [{ opacity: 0, transform: "translateY(-16px) scale(1.5)" }, { opacity: 1, transform: "translateY(1px) scale(0.96)", offset: 0.14 }, { opacity: 1, transform: "none", offset: 0.3 }, { opacity: 0, transform: "none" }], { longer: 0.8, ease: "ease-out" });
        spawn(at, "lunar-type-under", [{ opacity: 0, transform: "scaleX(0.2)" }, { opacity: 0.9, transform: "scaleX(1.3)", offset: 0.2 }, { opacity: 0, transform: "scaleX(1.6)" }], { longer: 0.6 });
        box.animate([{ transform: "translateY(1.2px)" }, { transform: "none" }], { duration: 80 });
    }],
    underline: ["Underline: a line draws itself below", at => spawn(at, "lunar-type-under", [{ opacity: 1, transform: "scaleX(0)" }, { opacity: 1, transform: "none", offset: 0.3 }, { opacity: 0, transform: "none" }], { longer: 1.3 })],
    signal: ["Signal: flickers through symbols first", (at, k) => ["/", "#", "+"].forEach((c, i) => letter(at, c, [{ opacity: 0.85 }, { opacity: 0 }], { delay: i * 45, longer: 0.12, ease: "steps(1)" })) ?? letter(at, k, [{ opacity: 0.9 }, { opacity: 0 }], { delay: 135, longer: 0.5 })],
    bounce: ["Bounce: letters drop in and bounce", (at, k) => letter(at, k, [{ opacity: 0, transform: "translateY(-30px) scale(1.5)" }, { opacity: 1, transform: "translateY(0) scale(1.1, .8)", offset: 0.45 }, { transform: "translateY(-9px) scale(1)", offset: 0.65 }, { opacity: 1, transform: "none", offset: 0.85 }, { opacity: 0, transform: "none" }], { longer: 1.3 })],
    rise: ["Moonrise: letters float up under a small moon", (at, k) => {
        letter(at, k, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0.8, transform: "translateY(-18px) scale(1.12)", filter: "blur(0)", offset: 0.55 }, { opacity: 0, transform: "translateY(-32px) scale(1.25)", filter: "blur(3px)" }], { longer: 1.7 });
        spawn(at, "lunar-type-glow", [{ opacity: 0, transform: "scale(.4)" }, { opacity: 0.25, transform: "translateY(-12px)", offset: 0.35 }, { opacity: 0, transform: "translateY(-28px) scale(1.4)" }], { longer: 1.7 });
        spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(6px, -6px) rotate(-30deg) scale(.4)" }, { opacity: 1, transform: "translate(9px, -24px) rotate(-8deg) scale(.7)", offset: 0.45 }, { opacity: 0, transform: "translate(11px, -38px) rotate(6deg) scale(.6)" }], { text: "moon", tint: "#ffe9b0", longer: 1.7 });
    }],
    pop: ["Pop: letters swell and burst", (at, k) => { letter(at, k, [{ opacity: 1, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1.45)", offset: 0.35 }, { opacity: 0, transform: "scale(2.3)", filter: "blur(2px)" }], { longer: 0.8, ease: "cubic-bezier(0.2, 1.3, 0.4, 1)" }); spawn(at, "lunar-type-ring", [{ opacity: 0, transform: "scale(.4)" }, { opacity: 0.9, transform: "scale(.9)", offset: 0.3 }, { opacity: 0, transform: "scale(1.7)", borderWidth: "0.5px" }], { longer: 0.9 }); burst(at, 4, 28, { up: 4 }); }],
    spin: ["Spin: letters twirl in", (at, k) => letter(at, k, [{ opacity: 0, transform: "rotate(-400deg) scale(2.6)" }, { opacity: 1, transform: "none", offset: 0.75 }, { opacity: 0, transform: "none" }], { longer: 1.2 })],
    flip: ["Flip: letters turn over like cards", (at, k) => letter(at, k, [{ opacity: 1, transform: "perspective(200px) rotateY(-180deg) scale(1.5)" }, { opacity: 1, transform: "perspective(200px) rotateY(0)", offset: 0.7 }, { opacity: 0, transform: "perspective(200px) rotateY(0)" }], { longer: 1.3 })],
    stamp: ["Stamp: letters slam down and shake the line", (at, k, box) => {
        letter(at, k, [{ opacity: 0, transform: "scale(3.4) rotate(-9deg)", filter: "blur(2px)" }, { opacity: 1, transform: "scale(.88)", filter: "blur(0)", offset: 0.28, easing: "ease-out" }, { opacity: 1, transform: "none", offset: 0.5 }, { opacity: 0 }], { ease: "cubic-bezier(0.6, 0, 0.9, 0.4)" });
        const delay = settings.store.duration * 0.26;
        spawn(at, "lunar-type-ring", [{ opacity: 0.9, transform: "scale(.5, .2)" }, { opacity: 0, transform: "scale(2.3, .75)" }], { delay, longer: 0.7, style: `margin-top:${at.height * 0.4}px` });
        later(() => burst({ ...at, y: at.y + at.height * 0.35 }, 3, 26, { up: 3, fall: 5 }), delay);
        box.animate([{ transform: "none" }, { transform: "translateY(2px)" }, { transform: "translateY(-0.5px)" }, { transform: "none" }], { duration: 150, delay });
    }],
    key: ["Keycap: a key pops up and presses", (at, k) => spawn(at, "lunar-type-key", [{ opacity: 0, transform: "translateY(4px) scale(.7)" }, { opacity: 1, transform: "translateY(-34px)", offset: 0.35 }, { opacity: 1, transform: "translateY(-30px) scale(1, .92)", offset: 0.55 }, { opacity: 0, transform: "translateY(-46px)" }], { text: k.toUpperCase(), longer: 1.6, ease: BOUNCE })],
    echo: ["Echo: copies trail behind", (at, k) => [0, 55, 110, 165].forEach((delay, i) => letter(at, k, [{ opacity: 0.8 - i * 0.17, transform: "none" }, { opacity: 0, transform: `translate(${-14 - i * 13}px, ${-i * 4}px) scale(${1 + i * 0.12})` }], { delay }))],
    glow: ["Glow: a soft light behind each letter", at => spawn(at, "lunar-type-glow", [{ opacity: 0, transform: "scale(.4)" }, { opacity: 0.34, transform: "scale(1)", offset: 0.25 }, { opacity: 0, transform: "scale(1.7)" }], { longer: 1.6 })],
    neon: ["Neon: letters flicker on like a sign", (at, k) => { const lit = [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0.15, offset: 0.12 }, { opacity: 0.8, offset: 0.18 }, { opacity: 0.1, offset: 0.24 }, { opacity: 1, offset: 0.32 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }]; letter(at, k, lit, { longer: 1.7, style: "filter:drop-shadow(0 0 2px var(--lunar-a)) drop-shadow(0 0 9px var(--lunar-a))" }); spawn(at, "lunar-type-glow", lit.map(f => ({ ...f, opacity: f.opacity * 0.2 })), { longer: 1.7 }); }],
    rainbow: ["Rainbow: every letter a new color", (at, k) => { hue += 26; letter(at, k, [{ opacity: 1, transform: "translateY(6px) scale(.6)" }, { opacity: 1, transform: "translateY(-7px) scale(1.25)", offset: 0.35 }, { opacity: 1, transform: "translateY(0)", offset: 0.6 }, { opacity: 0, transform: "none" }], { longer: 1.3, style: `background:linear-gradient(100deg, hsl(${hue % 360} 95% 68%), hsl(${(hue + 40) % 360} 95% 66%));background-clip:text` }); spawn(at, "lunar-type-under", [{ opacity: 0, transform: "scaleX(0)" }, { opacity: 1, transform: "none", offset: 0.35 }, { opacity: 0, transform: "none" }], { longer: 1.9, style: `background:hsl(${hue % 360} 95% 66%);height:2px;margin-top:${at.height - 2}px` }); }],
    ripple: ["Ripple: rings spread out", at => [0, 120, 240].forEach(delay => spawn(at, "lunar-type-ring", [{ opacity: 0.9, transform: "scale(.15)" }, { opacity: 0, transform: "scale(2.1)" }], { delay, longer: 1.2 }))],
    dust: ["Stardust: sparks fly off", at => { spawn(at, "lunar-type-glow", [{ opacity: 0.55, transform: "scale(.3)" }, { opacity: 0, transform: "scale(1.2)" }], { longer: 0.9 }); burst(at, 4, 34, { up: 14, fall: 20 }); burst(at, 1, 26, { glyphs: ["spark"], up: 10, spin: 90, tints: ["#fff3c4", "#ffffff"] }); }],
    firework: ["Fireworks: a rocket goes up and bursts", at => {
        const up = 46 + Math.random() * 24;
        spawn(at, "lunar-type-dot", [{ opacity: 1, transform: "translateY(0)" }, { opacity: 1, transform: `translateY(${-up}px)` }], { longer: 0.6 });
        later(() => burst({ ...at, y: at.y - up }, 12, 40), settings.store.duration * 0.55);
    }],
    streak: ["Shooting star: a streak along the line", at => { spawn(at, "lunar-type-streak", [{ opacity: 0, transform: "translate(-110px, -20px) rotate(10deg) scaleX(.2)" }, { opacity: 1, transform: "rotate(10deg)", offset: 0.4 }, { opacity: 0, transform: "translate(26px, 5px) rotate(10deg) scaleX(.1)" }], { ease: "cubic-bezier(0.4, 0, 0.6, 1)" }); spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(-110px, -20px) scale(.4)" }, { opacity: 1, transform: "rotate(180deg) scale(.95)", offset: 0.4 }, { opacity: 0, transform: "translate(26px, 5px) rotate(300deg) scale(.2)" }], { text: "star", tint: "#fff0b8", ease: "cubic-bezier(0.4, 0, 0.6, 1)" }); later(() => burst(at, 5, 20), settings.store.duration * 0.38); }],
    blots: ["Ink blots: they spread and dry up", at => { for (let i = 0; i < 4; i++) { const place = `translate(${spread(28)}px, ${Math.random() * at.height * 0.6}px)`; spawn(at, "lunar-type-blot", [{ opacity: 0.75, transform: `${place} scale(.1)` }, { opacity: 0.6, transform: `${place} scale(1)`, offset: 0.4 }, { opacity: 0, transform: `${place} scale(1.5)` }], { longer: 1.6 }); } }],
    hearts: ["Hearts: they float up from every letter", at => { for (let i = 0; i < 3; i++) { const dx = spread(34), sway = 7 * (i % 2 ? 1 : -1), big = 0.5 + Math.random() * 0.5; spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "scale(.1)" }, { opacity: 1, transform: `translate(${dx * 0.5 + sway}px, -14px) scale(${big}) rotate(${sway}deg)`, offset: 0.3 }, { opacity: 1, transform: `translate(${dx - sway}px, -32px) scale(${big}) rotate(${-sway}deg)`, offset: 0.7 }, { opacity: 0, transform: `translate(${dx + sway}px, -48px) scale(${big * 0.8}) rotate(${sway}deg)` }], { text: "heart", delay: i * 70, longer: 1.9, ease: "linear" }); } }],
    petals: ["Petals: blossom petals drift down", at => { for (let i = 0; i < 4; i++) { const dx = spread(56), side = Math.random() > 0.5 ? 1 : -1, big = 0.45 + Math.random() * 0.45; spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translateY(-6px) scale(.1)" }, { opacity: 1, transform: `translate(${dx * 0.7}px, ${-20 - Math.random() * 12}px) rotate(${side * 60}deg) scale(${big})`, offset: 0.25 }, { opacity: 1, transform: `translate(${dx + side * 9}px, -6px) rotate3d(1, .6, .4, ${side * 170}deg) scale(${big})`, offset: 0.62 }, { opacity: 0, transform: `translate(${dx - side * 5}px, 20px) rotate3d(1, .6, .4, ${side * 300}deg) scale(${big})` }], { text: "petal", longer: 2.2, ease: "ease-in-out", delay: i * 40 }); } }],
    snow: ["Snow: flakes settle around the letter", at => { for (let i = 0; i < 4; i++) { const dx = spread(56), big = 0.35 + Math.random() * 0.5, turn = spread(200); spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: `translate(${dx * 0.6}px, -34px) scale(${big})` }, { opacity: 1, transform: `translate(${dx}px, -18px) rotate(${turn / 2}deg) scale(${big})`, offset: 0.3 }, { opacity: 0, transform: `translate(${dx * 0.8}px, 18px) rotate(${turn}deg) scale(${big})` }], { text: "flake", delay: i * 60, longer: 2.1, ease: "linear" }); } }],
    bubbles: ["Bubbles: they float up and pop", at => { for (let i = 0; i < 4; i++) { const dx = spread(40), size = 0.4 + Math.random() * 0.8; spawn(at, "lunar-type-bubble", [{ opacity: 0, transform: "translateY(10px) scale(.1)" }, { opacity: 0.9, transform: `translate(${dx * 0.6}px, -14px) scale(${size})`, offset: 0.4 }, { opacity: 0.9, transform: `translate(${dx}px, -40px) scale(${size})`, offset: 0.92 }, { opacity: 0, transform: `translate(${dx}px, -42px) scale(${size * 1.6})` }], { delay: i * 50, longer: 1.7 }); } }],
    paws: ["Paws: a cat walks across your message", at => spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(-6px, 14px) rotate(80deg) scale(1.4)" }, { opacity: 1, transform: `translate(-6px, ${side = -side}px) rotate(80deg) scale(.72)`, offset: 0.12 }, { opacity: 1, transform: `translate(-6px, ${side}px) rotate(80deg) scale(.8)`, offset: 0.6 }, { opacity: 0, transform: `translate(-6px, ${side}px) rotate(80deg) scale(.8)` }], { text: "paw", longer: 2.6 })],
    sweets: ["Sweets: candy and berries pop out", at => burst(at, 3, 34, { glyphs: ["candy", "berry"], up: 18, spin: 160, fall: 26, tints: ["#ff5d7e", "#ff9fdc", "#8ad6ff", "#ffd166"] })],
    spooky: ["Spooky: bats, ghosts and pumpkins", at => burst(at, 2, 34, { glyphs: ["bat", "ghost", "pumpkin"], up: 22 })],
    cozy: ["Festive: gifts, stars and bells", at => burst(at, 3, 30, { glyphs: ["tree", "star", "gift", "bell", "flake"], up: 12, spin: 40 })],
    fire: ["Fire: letters burn away", (at, k) => { letter(at, k, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0.9, transform: "translateY(-5px) scale(1.03, 1.2) skewX(4deg)", filter: "blur(0.4px)", offset: 0.35 }, { opacity: 0, transform: "translateY(-18px) scale(.9, 1.7) skewX(-6deg)", filter: "blur(3px)" }], { style: "background:linear-gradient(0deg,#fff1a8,#fdb43c 35%,#ef4a2f 75%,#8f1d1d);background-clip:text", longer: 1.4 }); spawn(at, "lunar-type-glow", [{ opacity: 0.7, transform: "scale(.6)" }, { opacity: 0, transform: "translateY(-14px) scale(1.1)" }], { longer: 1.2, style: "background:radial-gradient(closest-side,#ff8a2bcc,transparent)" }); burst(at, 5, 16, { className: "lunar-type-dot lunar-type-hot", up: 26, fall: -16 }); }],
    piano: ["Piano: a key goes down and a note rises", at => {
        const black = Math.random() > 0.6;
        spawn(at, black ? "lunar-type-ivory lunar-type-ebony" : "lunar-type-ivory", [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)", offset: 0.12 }, { opacity: 1, transform: "translateY(3px) scaleY(.94)", offset: 0.26 }, { opacity: 1, transform: "none", offset: 0.5 }, { opacity: 0, transform: "none" }], { longer: 1.3, style: `margin-top:${at.height + 1}px` });
        const way = Math.random() > 0.5 ? 1 : -1;
        spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translateY(4px) scale(.3)" }, { opacity: 1, transform: `translate(${way * 5}px, -16px) rotate(${way * 9}deg) scale(.8)`, offset: 0.3 }, { opacity: 1, transform: `translate(${-way * 2}px, -30px) rotate(${-way * 7}deg) scale(.8)`, offset: 0.68 }, { opacity: 0, transform: `translate(${way * 5}px, -46px) rotate(${way * 8}deg) scale(.7)` }], { text: "note", longer: 1.9, ease: "linear" });
    }],
    bloom: ["Bloom: a blossom opens behind each letter", at => {
        spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "rotate(-90deg) scale(.1)" }, { opacity: 0.95, transform: "rotate(8deg) scale(1.3)", offset: 0.35 }, { opacity: 0.35, transform: "rotate(14deg) scale(1.3)", offset: 0.65 }, { opacity: 0, transform: "rotate(24deg) scale(1.5)" }], { text: "blossom", longer: 1.7, ease: "cubic-bezier(0.2, 0.9, 0.3, 1)", style: "z-index:-1" });
        later(() => burst(at, 2, 30, { glyphs: ["petal"], up: 4, spin: 200, fall: 26 }), settings.store.duration * 0.6);
    }],
};
let hue = 0;
let side = 5;

/** Looks for the blinking cursor in the message box */
export const CARETS: Record<string, string> = { line: "Line", thick: "Thick line", block: "Block", under: "Underscore", beam: "I-beam", glow: "Lit line", drop: "Drop" };

const settings = definePluginSettings({
    effect: {
        type: OptionType.SELECT,
        description: "What happens when you type a letter",
        options: [
            ...Object.entries(EFFECTS).map(([value, [label]]) => ({ label, value, default: value === "fade" }))
        ]
    },
    duration: { type: OptionType.SLIDER, description: "How long each one lasts, in milliseconds", markers: [250, 400, 600, 900, 1200], default: 600, stickToMarkers: false },
    letters: { type: OptionType.BOOLEAN, description: "Animate the letters you type. Off keeps only the text cursor below", default: true },
    caret: { type: OptionType.SELECT, description: "The blinking cursor in the message box", options: [{ label: "Discord's own", value: "none", default: true }, ...Object.entries(CARETS).map(([value, label]) => ({ value, label }))], onChange: () => caret() },
    blink: { type: OptionType.SELECT, description: "How that cursor blinks", options: [{ label: "Smooth fade", value: "smooth", default: true }, { label: "Hard blink", value: "blink" }, { label: "Shrinks and grows", value: "expand" }, { label: "Doesn't blink", value: "solid" }], onChange: () => caret() },
    glide: { type: OptionType.SLIDER, description: "How fast it glides to the next letter, in milliseconds. 0 jumps", markers: [0, 50, 90, 140, 200], default: 90, stickToMarkers: false, onChange: () => caret() }
});

// ---------- The text cursor ----------
let bar: HTMLElement | undefined;
let resting: ReturnType<typeof setTimeout> | undefined;
let waiting = false;
const BOX = '[class*="channelTextArea_"] [role="textbox"]';

function moveCaret() {
    waiting = false;
    const { caret: look, blink, glide } = settings.store, selection = getSelection();
    const box = document.activeElement?.closest?.(BOX);
    // Only while you're typing in a message box and nothing is selected
    const at = box && selection?.isCollapsed ? caretOf(box) ?? startOf(box) : undefined;
    if (!bar || !at) {
        bar?.style.setProperty("opacity", "0");
        box?.removeAttribute("data-lunar-caret");
        return;
    }
    box!.setAttribute("data-lunar-caret", "");
    const hidden = bar.style.opacity !== "1";
    bar.className = `lunar-caret lunar-caret-${look} lunar-caret-still`;
    bar.style.cssText = `opacity:1;height:${at.height}px;transform:translate(${at.x}px, ${at.y}px);transition:${hidden || !glide || hasFlag("calm") ? "none" : `transform ${glide}ms cubic-bezier(0.23, 1, 0.32, 1)`}`;
    clearTimeout(resting);
    // It holds still while you type, blinks when you stop, and gives up after ten seconds so it costs nothing
    resting = setTimeout(() => {
        bar?.classList.remove("lunar-caret-still");
        if (blink !== "solid" && !hasFlag("calm")) bar?.classList.add(`lunar-blink-${blink}`);
    }, 420);
}
const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(moveCaret);
};
/** An empty box has no letters to measure, so the first line is used */
function startOf(box: Element): Caret | undefined {
    const first = box.querySelector("[data-slate-node='element']") ?? box, r = first.getBoundingClientRect(), css = getComputedStyle(box), height = parseFloat(css.lineHeight) || 22;
    return r.width ? { x: r.left + 1, y: r.top + (first === box ? parseFloat(css.paddingTop) : 0), height, font: css.font } : undefined;
}
function caret() {
    const on = running && settings.store.caret !== "none";
    if (on === !!bar) return void (bar && soon());
    if (on) {
        bar = document.createElement("div");
        bar.style.opacity = "0";
        document.body.append(bar);
        document.addEventListener("selectionchange", soon);
        document.addEventListener("scroll", soon, { capture: true, passive: true });
        addEventListener("resize", soon);
        document.addEventListener("focusout", soon);
    } else {
        document.removeEventListener("selectionchange", soon);
        document.removeEventListener("scroll", soon, true);
        removeEventListener("resize", soon);
        document.removeEventListener("focusout", soon);
        clearTimeout(resting);
        bar?.remove();
        bar = undefined;
        document.querySelectorAll("[data-lunar-caret]").forEach(b => b.removeAttribute("data-lunar-caret"));
    }
}
let running = false;

/** A preview at rest: the word, with its last letters caught in the middle of the effect */
export function stillType(host: HTMLElement, effect: string, word = "say it") {
    const box = host.querySelector<HTMLElement>("span")!, stage = document.createElement("div"), was = layer;
    box.textContent = word;
    stage.className = "lunar-type lunar-type-still";
    host.append(stage);
    const from = host.getBoundingClientRect(), text = box.firstChild!, font = getComputedStyle(box).font;
    // The window may be shown at another size, and the stage is measured before that
    const zoom = from.width / (host.offsetWidth || from.width) || 1;
    layer = stage;
    frozen = true;
    for (const i of [word.length - 4, word.length - 2, word.length - 1]) {
        const range = document.createRange();
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const { right, top, height } = range.getBoundingClientRect(), before = stage.childElementCount;
        (EFFECTS[effect] ?? EFFECTS.fade)[1]({ x: (right - from.left) / zoom, y: (top - from.top) / zoom, height: height / zoom, font }, word[i], box);
        const late = i === word.length - 1 ? 0.3 : i === word.length - 2 ? 0.42 : 0.55;
        [...stage.children].slice(before).forEach(el => el.getAnimations().forEach(a => { a.pause(); const t = a.effect!.getComputedTiming(); a.currentTime = (t.delay ?? 0) * 0.5 + (t.duration as number) * (el.className === "lunar-type-key" ? late * 0.3 : late); }));
    }
    box.getAnimations().forEach(a => a.cancel());
    frozen = false;
    layer = was;
    // What flies up needs the room above it
    const tile = (host.parentElement ?? host).getBoundingClientRect(), high = Math.min(...[...stage.children].map(c => c.getBoundingClientRect().top));
    host.style.translate = `0 ${Math.max(0, Math.min(26, (tile.top + 5 - high) / zoom)) || 0}px`;
    return () => { stage.remove(); host.style.translate = ""; };
}
/** Types a word in a preview with one effect, again and again until you look away. It draws inside the preview: on the page itself it would be under april's window */
export function demoType(host: HTMLElement, effect: string, word = "say it") {
    const box = host.querySelector<HTMLElement>("span")!, stage = document.createElement("div"), pause = Math.ceil(settings.store.duration * 1.7 / 150);
    stage.className = "lunar-type lunar-type-still";
    // The word keeps its width, so the letters don't move while more of them come
    box.style.cssText = `display:inline-block;min-width:${box.offsetWidth}px;text-align:left`;
    host.append(stage);
    let i = 0;
    const step = () => {
        if (!host.isConnected) return;
        if (i >= word.length) { if (++i > word.length + pause) i = 0; return; }
        if (!i) box.textContent = "";
        const c = word[i++];
        box.append(c);
        if (c === " ") return;
        const range = document.createRange(), text = box.lastChild!, from = host.getBoundingClientRect(), zoom = from.width / (host.offsetWidth || from.width) || 1;
        range.setStart(text, 0);
        range.setEnd(text, 1);
        const { right, top, height } = range.getBoundingClientRect(), was = layer;
        layer = stage;
        (EFFECTS[effect] ?? EFFECTS.fade)[1]({ x: (right - from.left) / zoom, y: (top - from.top) / zoom, height: height / zoom, font: getComputedStyle(box).font }, c, box);
        layer = was;
    };
    step();
    const timer = setInterval(step, 150);
    return () => {
        clearInterval(timer);
        stage.remove();
        box.style.cssText = "";
        box.textContent = word;
    };
}
export const TYPING = Object.entries(EFFECTS).map(([value, [label]]) => { const [name, about] = label.split(": "); return { value, name, about: about ? about[0].toUpperCase() + about.slice(1) : "" }; });

function caretOf(box: Element): Caret | undefined {
    const selection = getSelection();
    if (!selection?.rangeCount) return;
    let { right, top, height } = selection.getRangeAt(0).getBoundingClientRect();

    // An empty selection sometimes has no size, so measure the letter just before it instead
    if (!height) {
        let node = selection.focusNode;
        let offset = selection.focusOffset;
        while (node && node.nodeType !== Node.TEXT_NODE) {
            node = node.childNodes[Math.max(0, offset - 1)] ?? null;
            offset = node?.textContent?.length ?? 0;
        }
        if (!node || !offset) return;
        const range = document.createRange();
        range.setStart(node, offset - 1);
        range.setEnd(node, offset);
        ({ right, top, height } = range.getBoundingClientRect());
    }
    return height ? { x: right, y: top, height, font: getComputedStyle(box).font } : undefined;
}

// The key is only used to draw the effect, then it's gone
function onKeyDown(e: KeyboardEvent) {
    if (!settings.store.letters || hasFlag("calm")) return;
    if (e.key.length !== 1 || e.key === " " || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const box = (e.target as Element)?.closest?.("[class*=channelTextArea_] [role=textbox]");
    if (!box) return;

    // Wait until Discord has put the letter in, so the position is right and typing isn't held up
    requestAnimationFrame(() => requestAnimationFrame(() => {
        const at = caretOf(box);
        if (at) (EFFECTS[settings.store.effect as string] ?? EFFECTS.fade)[1](at, e.key, box);
    }));
}

export default definePlugin({
    name: "TypingAnimations",
    hidden: true,
    description: `${Object.keys(EFFECTS).length} animations for the letters you type, and seven text cursors that glide from letter to letter`,
    tags: ["Fun", "Chat"],
    authors: [{ name: "april", id: 0n }],
    settings,

    start() {
        running = true;
        caret();
        layer = document.createElement("div");
        layer.className = "lunar-type";
        document.body.append(layer);
        document.addEventListener("keydown", onKeyDown, true);
    },

    stop() {
        running = false;
        caret();
        document.removeEventListener("keydown", onKeyDown, true);
        layer?.remove();
        layer = undefined;
        forgetPictures();
    }
});
