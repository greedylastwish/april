/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * The profile beside a DM. Discord always gives it the look of your own light or dark mode, but the one you get by
 * clicking a person goes by the color they picked. This makes the one beside the chat go by that color as well.
 */
const PANEL = '[class*="page_"] .custom-user-profile-theme', DARK = ["theme-dark", "theme-darker", "theme-midnight"];
const watched = new WeakSet<Element>();
let on = false, probe: HTMLElement | undefined;

/** How light a color is, from 0 to 1. The browser reads it, since it can be written in any way */
const known = new Map<string, number | undefined>();
function lightness(color: string) {
    if (!known.has(color)) {
        if (known.size > 300) known.clear();
        known.set(color, measure(color));
    }
    return known.get(color);
}
function measure(color: string) {
    // Nearly all are plain hex. Asking the browser means working out the whole page, right while a DM opens
    const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})(?:[\da-f]{2})?$/i.exec(color), rgb = hex ? hex.slice(1).map(x => parseInt(x, 16)) : /^rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(color)?.slice(1).map(Number);
    if (rgb) return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    probe ??= document.createElement("i");
    probe.style.color = "";
    probe.style.color = color;
    if (!probe.style.color) return;
    document.body.append(probe);
    const parts = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number);
    probe.remove();
    return parts && parts.length > 2 ? (0.299 * parts[0] + 0.587 * parts[1] + 0.114 * parts[2]) / 255 : undefined;
}

/** What Discord itself put on each one, to go back to */
const own = new WeakMap<Element, "light" | "dark">();
function match(panel: HTMLElement) {
    if (!panel.isConnected) return;
    const is = panel.classList.contains("theme-light") ? "light" : DARK.some(d => panel.classList.contains(d)) ? "dark" : undefined;
    if (!is) return;
    // No mark on it means Discord wrote this one
    if (panel.dataset.lunarProfile !== is) {
        own.set(panel, is);
        panel.removeAttribute("data-lunar-profile");
    }
    const from = panel.style.getPropertyValue("--profile-gradient-primary-color") ? panel : panel.parentElement?.closest<HTMLElement>('.custom-user-profile-theme[style*="--profile-gradient-primary-color"]');
    const color = from?.style.getPropertyValue("--profile-gradient-primary-color").trim(), light = on && color ? lightness(color) : undefined;
    // Without a color of their own it stays as Discord made it
    const side = light === undefined ? own.get(panel)! : light > 0.5 ? "light" : "dark";
    if (is !== side) {
        panel.classList.remove(...DARK, "theme-light", "images-dark", "images-light");
        panel.classList.add(`theme-${side}`, `images-${side}`);
    }
    if (side === own.get(panel)) panel.removeAttribute("data-lunar-profile");
    else if (panel.dataset.lunarProfile !== side) panel.dataset.lunarProfile = side;
}

const seen = (e: AnimationEvent) => {
    if (e.animationName !== "lunar-panel-seen") return;
    const panel = e.target as HTMLElement;
    match(panel);
    if (watched.has(panel)) return;
    watched.add(panel);
    // Discord uses the same panel for the next person, and only changes what's written on it
    new MutationObserver(() => match(panel)).observe(panel, { attributes: true, attributeFilter: ["class", "style"] });
};
export function startSideProfile() {
    on = true;
    document.addEventListener("animationstart", seen, true);
    for (const panel of document.querySelectorAll<HTMLElement>(PANEL)) seen({ animationName: "lunar-panel-seen", target: panel } as any);
}
export function stopSideProfile() {
    on = false;
    document.removeEventListener("animationstart", seen, true);
    document.querySelectorAll<HTMLElement>("[data-lunar-profile]").forEach(match);
}
