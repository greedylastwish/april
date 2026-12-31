/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { flakeOf, forgetPictures, petalOf, pictureUrl, shapeOf } from "@utils/lunarPictures";
import { accents, hasFlag } from "@utils/lunarRoot";
import { type Effect, moreTyping } from "./more";
import definePlugin, { OptionType } from "@utils/types";

export interface Caret { x: number; y: number; height: number; font: string; color: string; }
export interface Extra { text?: string; tint?: string; delay?: number; longer?: number; ease?: string; style?: string; }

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
    if (!layer || layer.childElementCount > 120) return;
    delay += settings.store.wait ?? 0;
    const el = document.createElement("i");
    el.className = className;
    el.style.cssText = `left:${at.x}px;top:${at.y}px;height:${at.height}px;${style}`;
    if (className === "lunar-type-glyph") {
        const size = at.height * 0.95;
const tone = tint ?? accents()[Math.random() > 0.55 ? 1 : 0];
        el.style.cssText += `;width:${size}px;height:${size}px;background:${pictureUrl(text === "petal" ? petalOf(tone) : text === "flake" ? flakeOf("#cfeaff", Math.floor(Math.random() * 3)) : shapeOf(text!, tone))} center / contain no-repeat`;
    } else if (text) {
        el.textContent = text;
        el.style.font = className.startsWith("lunar-type-letter") ? at.font : `${at.height * 0.72}px sans-serif`;
        el.style.lineHeight = `${at.height}px`;
    }
    layer.append(el);
    const animation = el.animate(frames, { duration: settings.store.duration * longer, delay, easing: ease, fill: "both" });
    animation.onfinish = animation.oncancel = () => el.remove();
}

const letter = (at: Caret, text: string, frames: Keyframe[], extra: Extra = {}) => spawn(at, "lunar-type-letter", frames, { ...extra, text });

/** Hides the real letter for a moment. In the message box that's only a color, so what you typed is never touched. Previews have their own way */
let cover = (ms: number) => {
    const at = getSelection(), node = at?.focusNode, end = at?.focusOffset ?? 0, marks = (CSS as any).highlights;
    if (!marks || node?.nodeType !== Node.TEXT_NODE || !end) return;
    const range = document.createRange(), code = node.textContent!.charCodeAt(end - 1);
    range.setStart(node, end - (code >= 0xdc00 && code < 0xe000 && end > 1 ? 2 : 1));
    range.setEnd(node, end);
    const group = marks.get("april-typing") ?? new (window as any).Highlight();
    marks.set("april-typing", group.add(range));
    setTimeout(() => group.delete(range), ms);
};
let count = 0;
const pieces = (n: number) => Math.max(1, Math.round(n * (settings.store.pieces ?? 100) / 100));
/** The letter in its own color, over the hidden real one */
function own(at: Caret, text: string, frames: Keyframe[], { hold = true, style = "", ...extra }: Extra & { hold?: boolean; } = {}) {
    const long = settings.store.duration * (extra.longer ?? 1) + (extra.delay ?? 0), shine = settings.store.shine ?? 0;
    if (hold) cover(long + (settings.store.wait ?? 0));
    spawn(at, "lunar-type-letter lunar-type-own", frames, { ...extra, text, style: `color:${at.color};-webkit-text-fill-color:${at.color};${shine ? `text-shadow:0 0 ${shine / 12}px var(--lunar-a);` : ""}${style}` });
}
const WAYS: Record<string, [number, number]> = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] };
const from = (x: number, y: number): [number, number] => { const w = WAYS[settings.store.way as string], far = Math.hypot(x, y); return w ? [w[0] * far, w[1] * far] : [x, y]; };

/** Throws small things out from the letter. They leave fast, slow down in the air and then fall, like real ones */
function burst(at: Caret, count: number, far: number, { glyphs, className = "lunar-type-dot", up = 0, spin = 0, fall = 14, tints }: { glyphs?: string[]; className?: string; up?: number; spin?: number; fall?: number; tints?: string[]; } = {}) {
    count = pieces(count);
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

const OLDER: Record<string, [string, Effect[1]]> = {
    rise: ["Moonrise: letters float up under a small moon", (at, k) => {
        letter(at, k, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0.8, transform: "translateY(-18px) scale(1.12)", filter: "blur(0)", offset: 0.55 }, { opacity: 0, transform: "translateY(-32px) scale(1.25)", filter: "blur(3px)" }], { longer: 1.7 });
        spawn(at, "lunar-type-glow", [{ opacity: 0, transform: "scale(.4)" }, { opacity: 0.25, transform: "translateY(-12px)", offset: 0.35 }, { opacity: 0, transform: "translateY(-28px) scale(1.4)" }], { longer: 1.7 });
        spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(6px, -6px) rotate(-30deg) scale(.4)" }, { opacity: 1, transform: "translate(9px, -24px) rotate(-8deg) scale(.7)", offset: 0.45 }, { opacity: 0, transform: "translate(11px, -38px) rotate(6deg) scale(.6)" }], { text: "moon", tint: "#ffe9b0", longer: 1.7 });
    }],
    key: ["Keycap: a key pops up and presses", (at, k) => spawn(at, "lunar-type-key", [{ opacity: 0, transform: "translateY(4px) scale(.7)" }, { opacity: 1, transform: "translateY(-34px)", offset: 0.35 }, { opacity: 1, transform: "translateY(-30px) scale(1, .92)", offset: 0.55 }, { opacity: 0, transform: "translateY(-46px)" }], { text: k.toUpperCase(), longer: 1.6, ease: BOUNCE })],
    ripple: ["Ripple: rings spread out", at => [0, 120, 240].forEach(delay => spawn(at, "lunar-type-ring", [{ opacity: 0.9, transform: "scale(.15)" }, { opacity: 0, transform: "scale(2.1)" }], { delay, longer: 1.2 }))],
    dust: ["Stardust: sparks fly off", at => { spawn(at, "lunar-type-glow", [{ opacity: 0.55, transform: "scale(.3)" }, { opacity: 0, transform: "scale(1.2)" }], { longer: 0.9 }); burst(at, 4, 34, { up: 14, fall: 20 }); burst(at, 1, 26, { glyphs: ["spark"], up: 10, spin: 90, tints: ["#fff3c4", "#ffffff"] }); }],
    firework: ["Fireworks: a rocket goes up and bursts", at => {
        const up = 46 + Math.random() * 24;
        spawn(at, "lunar-type-dot", [{ opacity: 1, transform: "translateY(0)" }, { opacity: 1, transform: `translateY(${-up}px)` }], { longer: 0.6 });
        later(() => burst({ ...at, y: at.y - up }, 12, 40), settings.store.duration * 0.55);
    }],
    streak: ["Shooting star: a streak along the line", at => { spawn(at, "lunar-type-streak", [{ opacity: 0, transform: "translate(-110px, -20px) rotate(10deg) scaleX(.2)" }, { opacity: 1, transform: "rotate(10deg)", offset: 0.4 }, { opacity: 0, transform: "translate(26px, 5px) rotate(10deg) scaleX(.1)" }], { ease: "cubic-bezier(0.4, 0, 0.6, 1)" }); spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(-110px, -20px) scale(.4)" }, { opacity: 1, transform: "rotate(180deg) scale(.95)", offset: 0.4 }, { opacity: 0, transform: "translate(26px, 5px) rotate(300deg) scale(.2)" }], { text: "star", tint: "#fff0b8", ease: "cubic-bezier(0.4, 0, 0.6, 1)" }); later(() => burst(at, 5, 20), settings.store.duration * 0.38); }],
    hearts: ["Hearts: they float up from every letter", at => { for (let i = 0; i < 3; i++) { const dx = spread(34), sway = 7 * (i % 2 ? 1 : -1), big = 0.5 + Math.random() * 0.5; spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "scale(.1)" }, { opacity: 1, transform: `translate(${dx * 0.5 + sway}px, -14px) scale(${big}) rotate(${sway}deg)`, offset: 0.3 }, { opacity: 1, transform: `translate(${dx - sway}px, -32px) scale(${big}) rotate(${-sway}deg)`, offset: 0.7 }, { opacity: 0, transform: `translate(${dx + sway}px, -48px) scale(${big * 0.8}) rotate(${sway}deg)` }], { text: "heart", delay: i * 70, longer: 1.9, ease: "linear" }); } }],
    petals: ["Petals: blossom petals drift down", at => { for (let i = 0; i < 4; i++) { const dx = spread(56), side = Math.random() > 0.5 ? 1 : -1, big = 0.45 + Math.random() * 0.45; spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translateY(-6px) scale(.1)" }, { opacity: 1, transform: `translate(${dx * 0.7}px, ${-20 - Math.random() * 12}px) rotate(${side * 60}deg) scale(${big})`, offset: 0.25 }, { opacity: 1, transform: `translate(${dx + side * 9}px, -6px) rotate3d(1, .6, .4, ${side * 170}deg) scale(${big})`, offset: 0.62 }, { opacity: 0, transform: `translate(${dx - side * 5}px, 20px) rotate3d(1, .6, .4, ${side * 300}deg) scale(${big})` }], { text: "petal", longer: 2.2, ease: "ease-in-out", delay: i * 40 }); } }],
    snow: ["Snow: flakes settle around the letter", at => { for (let i = 0; i < 4; i++) { const dx = spread(56), big = 0.35 + Math.random() * 0.5, turn = spread(200); spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: `translate(${dx * 0.6}px, -34px) scale(${big})` }, { opacity: 1, transform: `translate(${dx}px, -18px) rotate(${turn / 2}deg) scale(${big})`, offset: 0.3 }, { opacity: 0, transform: `translate(${dx * 0.8}px, 18px) rotate(${turn}deg) scale(${big})` }], { text: "flake", delay: i * 60, longer: 2.1, ease: "linear" }); } }],
    bubbles: ["Bubbles: they float up and pop", at => { for (let i = 0; i < 4; i++) { const dx = spread(40), size = 0.4 + Math.random() * 0.8; spawn(at, "lunar-type-bubble", [{ opacity: 0, transform: "translateY(10px) scale(.1)" }, { opacity: 0.9, transform: `translate(${dx * 0.6}px, -14px) scale(${size})`, offset: 0.4 }, { opacity: 0.9, transform: `translate(${dx}px, -40px) scale(${size})`, offset: 0.92 }, { opacity: 0, transform: `translate(${dx}px, -42px) scale(${size * 1.6})` }], { delay: i * 50, longer: 1.7 }); } }],
    paws: ["Paws: a cat walks across your message", at => spawn(at, "lunar-type-glyph", [{ opacity: 0, transform: "translate(-6px, 14px) rotate(80deg) scale(1.4)" }, { opacity: 1, transform: `translate(-6px, ${side = -side}px) rotate(80deg) scale(.72)`, offset: 0.12 }, { opacity: 1, transform: `translate(-6px, ${side}px) rotate(80deg) scale(.8)`, offset: 0.6 }, { opacity: 0, transform: `translate(-6px, ${side}px) rotate(80deg) scale(.8)` }], { text: "paw", longer: 2.6 })],
    sweets: ["Sweets: candy and berries pop out", at => burst(at, 3, 34, { glyphs: ["candy", "berry"], up: 18, spin: 160, fall: 26, tints: ["#ff5d7e", "#ff9fdc", "#8ad6ff", "#ffd166"] })],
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
/** Effects that were taken out, and what they became */
const MOVED: Record<string, string> = { terminal: "flickerin", underline: "sweeplight", signal: "glitchtype", spin: "flip", echo: "tracking", blots: "ink", spooky: "dust", cozy: "sweets" };
const EFFECTS: Record<string, Effect> = { ...moreTyping({ own, letter, spawn, burst, from, pieces, turns: () => count }), ...Object.fromEntries(Object.entries(OLDER).map(([id, [label, run]]) => [id, [label, run, "Little things"] as Effect])) };
export const typingNow = (id: string) => EFFECTS[id] ? id : MOVED[id] ?? "fade";
/** One letter, with whatever is picked */
function play(effect: string, at: Caret, key: string, box: Element) { count++; EFFECTS[typingNow(effect)][1](at, key, box); }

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
    wait: { type: OptionType.SLIDER, description: "How long each letter waits before it starts, in milliseconds", markers: [0, 50, 100, 200, 300], default: 0, stickToMarkers: false },
    way: { type: OptionType.SELECT, description: "Where letters come from, for effects that move them", options: [{ label: "Whatever suits the effect", value: "usual", default: true }, { label: "From below", value: "up" }, { label: "From above", value: "down" }, { label: "From the right", value: "left" }, { label: "From the left", value: "right" }] },
    shine: { type: OptionType.SLIDER, description: "Light around letters while they come in, in percent", markers: [0, 50, 100, 150, 200], default: 0, stickToMarkers: false },
    pieces: { type: OptionType.SLIDER, description: "How many small pieces fly off, in percent", markers: [25, 50, 100, 150, 200], default: 100, stickToMarkers: false },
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
    return r.width ? { x: r.left + 1, y: r.top + (first === box ? parseFloat(css.paddingTop) : 0), height, font: css.font, color: css.color } : undefined;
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

/** Each letter in a piece of its own, so one can be hidden while its stand-in flies */
function pieceOf(c: string) { const el = document.createElement("s"); el.className = "lunar-type-piece"; el.textContent = c; return el; }
function placeOf(host: HTMLElement, box: HTMLElement, piece: HTMLElement): Caret {
    // The window may be shown at another size than it's laid out in
    const from = host.getBoundingClientRect(), zoom = from.width / (host.offsetWidth || from.width) || 1, { right, top, height } = piece.getBoundingClientRect(), css = getComputedStyle(box);
    return { x: (right - from.left) / zoom, y: (top - from.top) / zoom, height: height / zoom, font: css.font, color: css.color };
}
/** Runs one letter of a preview, inside that preview */
function inside(stage: HTMLElement, piece: HTMLElement, f: () => void, stays = false) {
    const was = [layer, cover] as const;
    layer = stage;
    cover = ms => { piece.style.opacity = "0"; if (!stays) setTimeout(() => { piece.style.opacity = ""; }, ms); };
    f();
    [layer, cover] = was;
}
/** A preview at rest: the word, with its last letters caught in the middle of the effect */
export function stillType(host: HTMLElement, effect: string, word = "hello") {
    const box = host.querySelector<HTMLElement>("span")!, stage = document.createElement("div");
    stage.className = "lunar-type lunar-type-still";
    const all = [...word].map(pieceOf);
    box.replaceChildren(...all);
    host.append(stage);
    frozen = true;
    for (const i of [word.length - 4, word.length - 2, word.length - 1]) {
        const before = stage.childElementCount;
        inside(stage, all[i], () => play(effect, placeOf(host, box, all[i]), word[i], box), true);
        const late = i === word.length - 1 ? 0.3 : i === word.length - 2 ? 0.42 : 0.55;
        [...stage.children].slice(before).forEach(el => el.getAnimations().forEach(a => { a.pause(); const t = a.effect!.getComputedTiming(); a.currentTime = (t.delay ?? 0) * 0.5 + (t.duration as number) * (el.className === "lunar-type-key" ? late * 0.3 : late); }));
    }
    box.getAnimations().forEach(a => a.cancel());
    frozen = false;
    // What flies up needs the room above it
    const from = host.getBoundingClientRect(), zoom = from.width / (host.offsetWidth || from.width) || 1, tile = (host.parentElement ?? host).getBoundingClientRect(), high = Math.min(...[...stage.children].map(c => c.getBoundingClientRect().top));
    host.style.translate = `0 ${Math.max(0, Math.min(26, (tile.top + 5 - high) / zoom)) || 0}px`;
    return () => { stage.remove(); host.style.translate = ""; box.textContent = word; };
}
/** Types a word in a preview with one effect, again and again until you look away. It draws inside the preview: on the page itself it would be under april's window */
export function demoType(host: HTMLElement, effect: string, word = "hello") {
    const box = host.querySelector<HTMLElement>("span")!, stage = document.createElement("div"), pause = Math.ceil((settings.store.duration * 2 + (settings.store.wait ?? 0)) / 170);
    stage.className = "lunar-type lunar-type-still";
    // The word keeps its width, so the letters don't move while more of them come
    box.style.cssText = `display:inline-block;min-width:${box.offsetWidth}px;text-align:left`;
    host.append(stage);
    let i = 0;
    const step = () => {
        if (!host.isConnected) return;
        if (i >= word.length) { if (++i > word.length + pause) i = 0; return; }
        if (!i) box.replaceChildren();
        const c = word[i++], piece = pieceOf(c);
        box.append(piece);
        if (c !== " ") inside(stage, piece, () => play(effect, placeOf(host, box, piece), c, box));
    };
    // Not all of them at the same moment
    let timer: ReturnType<typeof setInterval>;
    const first = setTimeout(() => { step(); timer = setInterval(step, 170); }, Math.random() * 700);
    return () => {
        clearTimeout(first);
        clearInterval(timer);
        stage.remove();
        box.style.cssText = "";
        box.textContent = word;
    };
}
export const TYPING = Object.entries(EFFECTS).map(([value, [label, , group]]) => { const [name, about] = label.split(": "); return { value, name, group, about: about ? about[0].toUpperCase() + about.slice(1) : "" }; });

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
    const css = getComputedStyle(box);
    return height ? { x: right, y: top, height, font: css.font, color: css.color } : undefined;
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
        if (at) play(settings.store.effect as string, at, e.key, box);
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
