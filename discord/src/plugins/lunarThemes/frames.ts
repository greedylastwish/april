/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { pace } from "@utils/lunarPace";
import { hasFlag } from "@utils/lunarRoot";

/** Every outline animation: its name, how many moving layers it needs, what it does, and which shelf it's on. The motion itself is in frames.css */
export const FRAMES: Record<string, [name: string, layers: number, about: string, group: string]> = {
    chase: ["Light chase", 1, "One bright piece goes all the way round", "Moving light"], dual: ["Dual chase", 2, "Two pieces, going opposite ways", "Moving light"], comet: ["Comet trail", 1, "A bright head with a long, fading tail", "Moving light"], sweep: ["Light sweep", 1, "A wide, soft reflection", "Moving light"],
    orbit: ["Orbit", 3, "Small lights, each at its own speed", "Moving light"], crossfade: ["Crossfade", 2, "One part fades out as another fades in", "Moving light"], runner: ["Edge runner", 1, "A thin line that races along", "Moving light"], prism: ["Prism sweep", 1, "A rainbow reflection travels round", "Moving light"],
    current: ["Current", 1, "A smooth stream of your colors", "Flowing"], drift: ["Drift", 1, "A soft light that wanders back and forth", "Flowing"], ripple: ["Ripple", 2, "Brightness spreads out and fades", "Flowing"], undertow: ["Undertow", 2, "Two colors flow past each other", "Flowing"],
    cascade: ["Cascade", 1, "Light falls down both sides", "Flowing"], tide: ["Tidal", 2, "Bright and dim, in a slow wave", "Flowing"], flow: ["Gradient loop", 1, "All your colors turn round and round", "Flowing"],
    still: ["Still", 1, "A plain line that never moves", "Quiet"], twinkle: ["Twinkle", 3, "Small pieces light up now and then", "Quiet"], glimmer: ["Glimmer", 3, "Tiny points come and go", "Quiet"], shine: ["Shimmer", 1, "A narrow band crosses, then rests", "Quiet"], starlight: ["Starlight drift", 3, "Points of light glide along", "Quiet"],
    flicker: ["Flicker fade", 1, "Gently and unevenly brighter and dimmer", "Quiet"], heartbeat: ["Heartbeat", 1, "Two quick beats, then a rest", "Quiet"], breathe: ["Breathing glow", 1, "The glow grows and shrinks", "Quiet"],
    interference: ["Interference", 2, "Two bands cross, and light up where they meet", "Special"], refraction: ["Refraction", 3, "One light splits into red, green and blue", "Special"], electric: ["Electric trace", 3, "Short bursts, here and there", "Special"], afterimage: ["Afterimage", 4, "A light with faint copies behind it", "Special"],
    relay: ["Segment relay", 4, "Each side hands the light to the next", "Special"], chromatic: ["Chromatic orbit", 4, "Four colors, four speeds", "Special"], prismatic: ["Prismatic pulse", 2, "A wave of rainbow goes round", "Special"], starfall: ["Starfall trace", 4, "Sparks trail behind a moving light", "Special"], aurora: ["Aurora", 2, "Slow clouds of color", "Special"], candy: ["Candy cane", 1, "Moving stripes", "Special"]
};
/** Outlines from before, and what they became */
const MOVED: Record<string, string> = { trio: "orbit", counter: "dual", rainbow: "prismatic", dashes: "glimmer", pixels: "candy", pendulum: "drift", eclipse: "comet", sunrise: "cascade", scanner: "runner", waterfall: "current", lift: "cascade", barber: "candy", corners: "crossfade", fireflies: "starlight", glitch: "electric", morse: "electric", confetti: "starfall" };
export const frameNow = (id: string) => FRAMES[id] ? id : MOVED[id] ?? "none";

const TARGETS = '[class*="sidebarList_"], [class*="page_"][data-collapsed], section[class*="panels_"], [class*="channelTextArea_"]';
let style = "none";
let timer: ReturnType<typeof setInterval> | undefined;

export function frameElement(name: string) {
    name = frameNow(name);
    const frame = document.createElement("div");
    frame.className = "lunar-frame";
    frame.dataset.frame = name;
    frame.setAttribute("aria-hidden", "true");
    for (let i = 0; i < (FRAMES[name]?.[1] ?? 0); i++) frame.append(document.createElement("i"));
    return frame;
}

/** The ones that turn. What turns is a square as wide as the panel's diagonal, of which only the thin edge ever shows */
const TURNING = new Set(["chase", "dual", "comet", "orbit", "runner", "prism", "drift", "undertow", "flow", "starlight", "interference", "refraction", "afterimage", "chromatic", "prismatic", "starfall"]);

/**
 * Draws a turning frame small and stretches it, since a big square per panel takes a lot of memory on the graphics card.
 * A hidden copy of the frame knows how it should look, with this theme's colors filled in
 */
const pictures = new Map<string, HTMLCanvasElement>();
function show(to: HTMLElement, from: HTMLCanvasElement) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = from.width;
    canvas.getContext("2d")!.drawImage(from, 0, 0);
    to.replaceChildren(canvas);
    to.style.background = "none";
}
function shrink(frame: HTMLElement) {
    let model = frame.querySelector<HTMLElement>(":scope > .lunar-frame-model");
    if (!model) {
        model = frameElement(frame.dataset.frame!);
        model.classList.add("lunar-frame-model");
        frame.append(model);
    }
    const box = frame.getBoundingClientRect(), size = Math.min(512, Math.max(128, Math.ceil(Math.hypot(box.width, box.height) * devicePixelRatio / 192) * 64));
    [...model.children].forEach((from, i) => {
        const to = frame.children[i] as HTMLElement, look = getComputedStyle(from).backgroundImage, key = `${size} ${look}`;
        if (to.dataset.look === key || !look.includes("gradient")) return;
        to.dataset.look = key;
        // Discord makes new panels at every chat you open, and they all look the same
        const had = pictures.get(key);
        if (had) return show(to, had);
        const drawn = new Image();
        drawn.onload = () => {
            if (to.dataset.look !== key) return;
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = size;
            canvas.getContext("2d")!.drawImage(drawn, 0, 0, size, size);
            if (pictures.size > 11) pictures.delete(pictures.keys().next().value!);
            pictures.set(key, canvas);
            show(to, canvas);
        };
        // Left as it was then, at its full size
        drawn.onerror = () => { to.style.background = ""; to.replaceChildren(); };
        drawn.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${size}px;height:${size}px;background:${look.replaceAll('"', "'")}"></div></foreignObject></svg>`)}`;
    });
}

/** Puts a frame inside each panel. Discord swaps panels when you move around, so it looks again every second */
function place() {
    for (const el of document.querySelectorAll<HTMLElement>(TARGETS)) {
        // The small copies in april's previews have the same names, but aren't panels
        if (el.closest(".ld")) continue;
        let own = [...el.children].find(c => c.classList.contains("lunar-frame")) as HTMLElement | undefined;
        if (own?.dataset.frame !== style) {
            own?.remove();
            own = undefined;
            if (style !== "none") el.append(own = frameElement(style));
        }
        if (!own) continue;
        const line = hasFlag("thrifty") || hasFlag("calm");
        if (own.classList.contains("lunar-frame-line") !== line) own.classList.toggle("lunar-frame-line", line);
        if (line) continue;
        if (TURNING.has(style)) shrink(own);
        pace(own);
    }
}

export function drawFrames(name: string) {
    const next = frameNow(name);
    if (next === style && (timer || next === "none")) {
        // The colors may be new ones
        if (timer) requestAnimationFrame(place);
        return;
    }
    style = next;
    clearInterval(timer);
    timer = undefined;
    // Another speed shows right away instead of at the next look
    window.removeEventListener("lunar-soft", place);
    if (!document.body) return;
    if (style !== "none") window.addEventListener("lunar-soft", place);
    place();
    if (style !== "none") timer = setInterval(() => { if (!document.hidden) requestIdleCallback(() => { if (timer) place(); }, { timeout: 1000 }); }, 1500);
}
