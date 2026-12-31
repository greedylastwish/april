/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** Every outline animation: its name and how many moving layers it needs. The motion itself is in frames.css */
export const FRAMES: Record<string, [string, number]> = {
    still: ["Still outline", 1],
    orbit: ["Orbit", 1], chase: ["Chase", 1], trio: ["Three lights", 1], flow: ["Flow", 1], counter: ["Crossing lights", 2], rainbow: ["Rainbow", 1],
    dashes: ["Stitches", 1], pixels: ["Pixel march", 1], pendulum: ["Pendulum", 1], eclipse: ["Dark sun", 1], breathe: ["Breathe", 1], heartbeat: ["Heartbeat", 1],
    flicker: ["Neon flicker", 1], sunrise: ["Sunrise", 1], sweep: ["Sweep", 1], scanner: ["Scanner", 1], waterfall: ["Waterfall", 1], lift: ["Rising bands", 1],
    barber: ["Barber pole", 1], candy: ["Candy cane", 1], shine: ["Shine", 1], corners: ["Corner swap", 2], twinkle: ["Twinkle", 3], ripple: ["Ripple", 2],
    fireflies: ["Fireflies", 3], tide: ["Tide", 2], glitch: ["Glitch", 2], morse: ["Morse code", 1], aurora: ["Aurora", 2], confetti: ["Confetti", 2]
};

const TARGETS = '[class*="sidebarList_"], [class*="page_"][data-collapsed], section[class*="panels_"], [class*="channelTextArea_"]';
let style = "none";
let timer: ReturnType<typeof setInterval> | undefined;

export function frameElement(name: string) {
    const frame = document.createElement("div");
    frame.className = "lunar-frame";
    frame.dataset.frame = name;
    frame.setAttribute("aria-hidden", "true");
    for (let i = 0; i < (FRAMES[name]?.[1] ?? 0); i++) frame.append(document.createElement("i"));
    return frame;
}

/** The ones that turn. What turns is a square as wide as the panel's diagonal, of which only the thin edge ever shows */
const TURNING = new Set(["orbit", "chase", "trio", "flow", "counter", "rainbow", "pendulum", "eclipse", "fireflies"]);

/**
 * Draws a turning frame small and stretches it, since a big square per panel takes a lot of memory on the graphics card.
 * A hidden copy of the frame knows how it should look, with this theme's colors filled in
 */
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
        const drawn = new Image();
        drawn.onload = () => {
            if (to.dataset.look !== key) return;
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = size;
            canvas.getContext("2d")!.drawImage(drawn, 0, 0, size, size);
            to.replaceChildren(canvas);
            to.style.background = "none";
        };
        // Left as it was then, at its full size
        drawn.onerror = () => { to.style.background = ""; to.replaceChildren(); };
        drawn.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${size}px;height:${size}px;background:${look.replaceAll('"', "'")}"></div></foreignObject></svg>`)}`;
    });
}

/** Puts a frame inside each panel. Discord swaps panels when you move around, so it looks again every second */
function place() {
    for (const el of document.querySelectorAll(TARGETS)) {
        // The small copies in april's previews have the same names, but aren't panels
        if (el.closest(".ld")) continue;
        let own = [...el.children].find(c => c.className === "lunar-frame") as HTMLElement | undefined;
        if (own?.dataset.frame !== style) {
            own?.remove();
            own = undefined;
            if (style !== "none") el.append(own = frameElement(style));
        }
        if (own && TURNING.has(style)) shrink(own);
    }
}

export function drawFrames(name: string) {
    const next = FRAMES[name] ? name : "none";
    if (next === style && (timer || next === "none")) {
        // The colors may be new ones
        if (timer) requestAnimationFrame(place);
        return;
    }
    style = next;
    clearInterval(timer);
    timer = undefined;
    if (!document.body) return;
    place();
    if (style !== "none") timer = setInterval(() => { if (!document.hidden) place(); }, 1500);
}
