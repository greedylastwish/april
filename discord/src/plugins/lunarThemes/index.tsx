/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./frames.css";
import "./opening.css";
import "./pickers.css";
import "./select.css";
import "./style.css";
import "./layouts.css";
import "./round.css";

import { definePluginSettings, PlainSettings, Settings, useSettings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import { onDiscordColors, setCss } from "@utils/lunarCss";
import { Motif } from "@components/lunar/motif";
import { wrapTab } from "@components/settings/tabs/BaseTab";
import { SWORD } from "@utils/fatalArt";
import SettingsPlugin from "@plugins/_core/settings";
import { addPanel, removePanel } from "@utils/lunarDock";
import { motifName, MOTIFS, motifUrl } from "@utils/lunarMotifs";
import { contrast } from "@utils/lunarColor";
import { leaveTips, watchTips } from "@utils/lunarTips";
import { pace } from "@utils/lunarPace";
import { setFlag, setVar, isPlain, setPlain, whenPlain } from "@utils/lunarRoot";
import { onSettingsComing } from "@utils/lunarSettings";
import { removeFromArray } from "@utils/misc";
import { promptToRestart } from "@utils/promptToRestart";
import definePlugin, { IconComponent, OptionType, StartAt } from "@utils/types";
import { Menu, showToast, useEffect, useReducer, useRef } from "@webpack/common";

import { statusColors, themeCss } from "./css";
import { drawFrames, FRAMES } from "./frames";
import { choose, makeThemesTab } from "./library";
import { playFilm, playGlass, playOpening } from "./opening";
import { FLOATERS, OVERLAYS, TONES, WEATHER } from "./overlay";
import { dropPlace, givePlace, here, nameOf, places, startPlaces, stopPlaces, checkTime } from "./places";
import { SAFE } from "@utils/fatalSafe";
import { startHistory, stopHistory } from "./undo";
import { TINTS, vary } from "./vary";
import { loadOwn, lookNow, looks, mend, saveLooks, wear } from "./own";
import { leavePickers, watchPickers } from "./pickers";
import { startSideProfile, stopSideProfile } from "./sideProfile";
import { wearPlain } from "./plain";
import { startSlash, stopSlash } from "./slash";
import { markSelection } from "./select";
import { byId, MOVED, standIn, OWN, Theme, THEMES } from "./themes";
import { BACKDROPS, drawWall, tuneWall, pictureUrl } from "./wall";

const toggle = (description: string) => ({ type: OptionType.BOOLEAN as const, description, default: true, onChange: () => apply() });

let worn = "";
/** Keeps the themes that were on before, whichever way they were changed */
function remember() {
    const now = settings.store.theme as string;
    if (worn && worn !== now) settings.store.recent = [worn, ...(settings.store.recent ?? []).filter(id => id !== worn && id !== now)].slice(0, 24);
    worn = now;
}

export const settings = definePluginSettings({
    theme: {
        type: OptionType.SELECT,
        description: "Theme. The Themes page shows them all with previews",
        options: THEMES.map(({ id, name }) => ({ label: name, value: id, default: id === "fatal" })),
        onChange: () => { remember(); apply(); }
    },
    drift: {
        type: OptionType.SELECT,
        description: "Things floating by, such as snow or petals",
        options: [
            { label: "A few", value: "few", default: true },
            { label: "Lots", value: "lots" },
            { label: "None", value: "none" }
        ],
        onChange: () => apply()
    },
    backdrop: {
        type: OptionType.SELECT,
        description: "What's behind everything",
        options: Object.entries(BACKDROPS).map(([value, label]) => ({ label, value, default: value === "own" })),
        onChange: () => backdrop()
    },
    wall: { type: OptionType.STRING, description: "Which of your own backgrounds is on", default: "", hidden: true, onChange: () => backdrop() },
    walls: { type: OptionType.CUSTOM, default: {} as Record<string, string>, onChange: () => backdrop() },
    fit: { type: OptionType.STRING, description: "How your own background fits", default: "fill", hidden: true, onChange: () => backdrop() },
    dim: { type: OptionType.SLIDER, description: "Dim the background", markers: [0, 20, 40, 60, 80, 90], default: 0, stickToMarkers: false, onChange: () => tuneWall(settings.store as any) },
    blur: { type: OptionType.SLIDER, description: "Blur your own background", markers: [0, 5, 10, 20, 30], default: 0, stickToMarkers: false, onChange: () => tuneWall(settings.store as any) },
    clear: { type: OptionType.NUMBER, description: "How see-through the panels are, from 0 to 100. -1 lets the theme decide", default: 82, hidden: true, onChange: () => apply() },
    frame: {
        type: OptionType.SELECT,
        description: "Animated outline around the panels",
        options: [...Object.entries(FRAMES).map(([value, [label]]) => ({ label, value, default: value === "chase" })), { label: "No outline animation", value: "none" }],
        onChange: () => apply()
    },
    frameSpeed: { type: OptionType.SLIDER, description: "Seconds for one round of the outline", markers: [2, 4, 6, 10, 20], default: 6, stickToMarkers: false, onChange: () => apply() },
    frameWidth: { type: OptionType.SLIDER, description: "Outline thickness", markers: [1, 2, 3, 4, 6], default: 2, stickToMarkers: false, onChange: () => apply() },
    enhance: { type: OptionType.BOOLEAN, description: "Sharpen small pictures and videos on your graphics card", default: true, onChange: () => backdrop() },
    layout: {
        type: OptionType.SELECT,
        description: "Corners, panels and message style",
        options: [
            { label: "Whatever suits the theme", value: "theme", default: true },
            { label: "Islands: floating panels", value: "islands" },
            { label: "Glass: see-through panels", value: "glass" },
            { label: "Bubbles: messages in bubbles", value: "bubbles" },
            { label: "Outline: thin lines", value: "outline" },
            { label: "Paper: flat and quiet", value: "paper" },
            { label: "Neon: glowing edges", value: "neon" },
            { label: "Pixel: hard corners", value: "pixel" },
            { label: "Velvet: soft and shaded", value: "velvet" },
            { label: "Gilded: a double frame", value: "gilded" },
            { label: "Crystal: cut corners", value: "crystal" },
            { label: "Poster: thick borders", value: "brutal" },
            { label: "Terminal: square and dashed", value: "terminal" },
            { label: "Chrome: polished metal", value: "chrome" }
        ],
        onChange: () => apply()
    },
    // ---------- The theme in another version ----------
    tint: { type: OptionType.SELECT, description: "Version of the theme", hidden: true, options: Object.entries(TINTS).map(([value, [label]]) => ({ label, value, default: value === "none" })), onChange: () => apply() },
    hue: { type: OptionType.NUMBER, description: "Turns every color of the theme, in degrees", default: 0, hidden: true, onChange: () => apply() },
    swap: { type: OptionType.NUMBER, description: "Which of the theme's three accents leads", default: 0, hidden: true, onChange: () => apply() },
    // ---------- The background ----------
    focusX: { type: OptionType.NUMBER, description: "Which part of the background is shown, left to right", default: 50, hidden: true, onChange: () => tuneWall(settings.store as any) },
    focusY: { type: OptionType.NUMBER, description: "Which part of the background is shown, top to bottom", default: 50, hidden: true, onChange: () => tuneWall(settings.store as any) },
    wallZoom: { type: OptionType.NUMBER, description: "How close the background is, in percent", default: 100, hidden: true, onChange: () => tuneWall(settings.store as any) },
    wallTone: { type: OptionType.SELECT, description: "Color of the background", hidden: true, options: Object.entries(TONES).map(([value, [label]]) => ({ label, value, default: value === "none" })), onChange: () => tuneWall(settings.store as any) },
    overlay: { type: OptionType.SELECT, description: "Something laid over the background", hidden: true, options: Object.entries(OVERLAYS).map(([value, [label]]) => ({ label, value, default: value === "none" })), onChange: () => tuneWall(settings.store as any) },
    overlayAlpha: { type: OptionType.NUMBER, description: "How strong that is, in percent", default: 60, hidden: true, onChange: () => tuneWall(settings.store as any) },
    weather: { type: OptionType.SELECT, description: "A moving effect over the background", hidden: true, options: Object.entries(WEATHER).map(([value, label]) => ({ label, value, default: value === "none" })), onChange: () => tuneWall(settings.store as any) },
    weatherAlpha: { type: OptionType.NUMBER, description: "How strong that is, in percent", default: 70, hidden: true, onChange: () => tuneWall(settings.store as any) },
    parallax: { type: OptionType.NUMBER, description: "How far the background moves with your cursor, in pixels", default: 0, hidden: true, onChange: () => tuneWall(settings.store as any) },
    floaters: { type: OptionType.SELECT, description: "What floats by", hidden: true, options: Object.entries(FLOATERS).map(([value, [label]]) => ({ label, value, default: value === "theme" })), onChange: () => apply() },
    // ---------- Looks for one place, and by time ----------
    places: { type: OptionType.CUSTOM, default: {} as Record<string, any> },
    base: { type: OptionType.CUSTOM, default: null as any },
    here: { type: OptionType.STRING, description: "Which place's look is on", default: "", hidden: true },
    locks: { type: OptionType.CUSTOM, default: [] as string[] },
    pieces: { type: OptionType.CUSTOM, default: [] as any[] },
    setups: { type: OptionType.CUSTOM, default: [] as any[] },
    lookStars: { type: OptionType.CUSTOM, default: [] as string[] },
    packStars: { type: OptionType.CUSTOM, default: [] as string[] },
    auto: { type: OptionType.SELECT, description: "Changes the look by itself", hidden: true, options: [{ label: "Off", value: "off", default: true }, { label: "Day and night, by the clock", value: "time" }, { label: "Day and night, with Windows", value: "system" }, { label: "A new one at every start", value: "start" }, { label: "A new one every hour", value: "hour" }, { label: "A new one every day", value: "day" }], onChange: () => { (settings.store as any).autoNow = ""; checkTime(); } },
    autoNow: { type: OptionType.STRING, description: "What that did last", default: "", hidden: true },
    autoAt: { type: OptionType.NUMBER, description: "When", default: 0, hidden: true },
    dayLook: { type: OptionType.STRING, description: "What to wear by day", default: "", hidden: true, onChange: () => { (settings.store as any).autoNow = ""; checkTime(); } },
    nightLook: { type: OptionType.STRING, description: "What to wear by night", default: "", hidden: true, onChange: () => { (settings.store as any).autoNow = ""; checkTime(); } },
    dayFrom: { type: OptionType.NUMBER, description: "The hour day starts", default: 7, hidden: true, onChange: () => checkTime() },
    nightFrom: { type: OptionType.NUMBER, description: "The hour night starts", default: 19, hidden: true, onChange: () => checkTime() },
    pool: { type: OptionType.STRING, description: "What to go through: stars or looks", default: "stars", hidden: true },
    hideAds: { type: OptionType.BOOLEAN, description: "Hide the Quest ads above your name", default: true, restartNeeded: true },
    lineColors: { type: OptionType.STRING, description: "Colors of the panel outlines", default: "", hidden: true, onChange: () => apply() },
    boxColors: { type: OptionType.STRING, description: "Colors of the message box outline", default: "", hidden: true, onChange: () => apply() },
    lineAlpha: { type: OptionType.NUMBER, description: "How solid the outlines are, in percent", default: 100, hidden: true, onChange: () => apply() },
    textColor: { type: OptionType.STRING, description: "Color of text", default: "", hidden: true, onChange: () => apply() },
    quietColor: { type: OptionType.STRING, description: "Color of quieter text", default: "", hidden: true, onChange: () => apply() },
    linkColor: { type: OptionType.STRING, description: "Color of links", default: "", hidden: true, onChange: () => apply() },
    own: { type: OptionType.CUSTOM, default: [] as any[], onChange: () => { loadOwn(); apply(); } },
    looks: { type: OptionType.CUSTOM, default: [] as any[] },
    plain: { type: OptionType.BOOLEAN, description: "Keep Discord looking the way it comes", default: false, hidden: true, onChange: (on: boolean) => { wearPlain(on); apply(); if (Settings.transparent || Settings.nativeTitleBar || Settings.windowsMaterial && Settings.windowsMaterial !== "none") promptToRestart("relaunch"); } },
    /** Whether the preview beside the themes is open */
    preview: { type: OptionType.BOOLEAN, description: "Show the preview beside the themes", default: true, hidden: true },
    stars: { type: OptionType.CUSTOM, default: [] as string[] },
    /** Themes that were on before, newest first */
    recent: { type: OptionType.CUSTOM, default: [] as string[] },
    /** Tags the person put on themes, by theme */
    tags: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> },
    renamed: { type: OptionType.BOOLEAN, description: "Whether the look that came with the new name has been put on", default: false, hidden: true },
    redrawn: { type: OptionType.NUMBER, description: "When a theme you made last changed", default: 0, hidden: true, onChange: () => apply() },
    statuses: toggle("Tint online, idle and other statuses, and the device icons, to match"),
    fonts: toggle("Most themes bring a font. A font you pick yourself wins"),
    intro: toggle("Startup animation"),
    opening: {
        type: OptionType.SELECT,
        description: "Which animation plays when Discord opens",
        options: [{ label: "Under the stars", value: "fatal", default: true }, { label: "Broken glass", value: "glass" }, { label: "Film", value: "film" }, { label: "The theme's emblem", value: "theme" }]
    }
});

const LAYOUTS = ["islands", "glass", "outline", "pixel", "bubbles", "paper", "neon", "velvet", "gilded", "crystal", "brutal", "terminal", "chrome"];
const listeners = new Set<() => void>();
let running = false;
let style: HTMLStyleElement | undefined;
let sky: HTMLElement | undefined;

/** The theme you're on, in the version you picked */
export const wornTheme = () => vary(byId(settings.store.theme), settings.store.tint, settings.store.hue, settings.store.swap);
export const currentTheme = () => running && !isPlain() ? wornTheme() : undefined;
/** Runs the callback now and whenever the theme changes */
export function onTheme(callback: () => void) {
    listeners.add(callback);
    callback();
    return () => void listeners.delete(callback);
}

const hex = (c?: string) => /^#[\da-f]{6}$/i.test(c ?? "") ? c : undefined;

/** Your own text color, unless it would disappear on this theme, such as white on a light one */
const legible = (c: string | undefined, theme: Theme, least: number) => hex(c) && contrast(c!, theme.surface[1]) >= least ? c : undefined;

function drift(theme?: Theme) {
    sky?.remove();
    sky = undefined;
    const amount = { few: 6, lots: 16 }[settings.store.drift as string];
    if (!theme || !amount || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const other = FLOATERS[settings.store.floaters as string], [glyphs, move] = other?.[1].length ? [other[1], other[2]] : theme.drift;
    sky = document.createElement("div");
    sky.className = `lunar-sky lunar-sky-${move}`;
    for (let i = 0; i < amount; i++) {
        const bit = document.createElement("i");
        const time = move === "twinkle" ? 3 + Math.random() * 5 : 16 + Math.random() * 18;
        const shape = glyphs[i % glyphs.length], known = motifName(shape), size = shape === "streak" ? 30 + Math.random() * 34 : 8 + Math.random() * 14;
        if (!known) bit.textContent = shape;
        bit.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;${known ? `width:${size}px;height:${size}px;background:${motifUrl(shape, theme.accent[i % 3])} center / contain no-repeat` : `font-size:${size}px;color:${theme.accent[i % 3]}`};--sway:${Math.round(Math.random() * 120 - 60)}px;animation-duration:${time}s;animation-delay:-${Math.random() * time}s`;
        sky.append(bit);
    }
    document.body.append(sky);
    pace(sky);
}

/** Your background as it is on screen, or its preview while that's still loading */
const sceneNow = async (theme: Theme) => {
    for (let i = 0; i < 12; i++) {
        const now = document.querySelector<HTMLImageElement>(".lunar-wall img");
        if (now?.complete && now.naturalWidth > 400) return now.src;
        await new Promise(r => setTimeout(r, 90));
    }
    return pictureUrl(theme.id, settings.store as any);
};
export const playOpen = () => {
    const theme = byId(settings.store.theme), kind = settings.store.opening as string;
    if (kind === "theme") playIntro(theme);
    else if (kind === "glass" || kind === "film") {
        // Black right away, so Discord doesn't show for a moment first
        const cover = document.createElement("div");
        cover.style.cssText = "position:fixed;inset:0;z-index:10001;background:#000";
        document.body.append(cover);
        sceneNow(theme).then(picture => (kind === "glass" ? playGlass : playFilm)(theme, picture)).finally(() => cover.remove());
    } else {
playOpening(theme);
    }
};

/** Discord's settings sit on your background too. A tiny animation on its menu tells us the moment it opens */
let settingsTimer: ReturnType<typeof setInterval> | undefined;
function closeSettings() {
    clearInterval(settingsTimer);
    settingsTimer = undefined;
    setFlag("settings-open", false);
    document.removeEventListener("scroll", onScroll, true);
    document.removeEventListener("wheel", onWheel, true);
}
let still: ReturnType<typeof setTimeout> | undefined;
function onScroll({ target }: Event) {
    if (!(target instanceof HTMLElement)) return;
    // Something moved one of the frames around the settings, and there's no scrollbar to move it back with
    if (target.scrollTop && target.querySelector("[data-settings-sidebar-item]") && !/auto|scroll/.test(getComputedStyle(target).overflowY)) return void (target.scrollTop = 0);
    if (!target.closest("[data-lunar-settings]")) return;
    if (!still) {
        target.toggleAttribute("data-lunar-scroller", true);
        target.toggleAttribute("data-lunar-scrolling", true);
    }
    clearTimeout(still);
    still = setTimeout(() => { still = undefined; target.removeAttribute("data-lunar-scrolling"); }, 160);
}
/** Gives the scrolling part its layer a moment before it first moves */
function onWheel({ target }: Event) {
    for (let el = target as HTMLElement | null; el && !el.hasAttribute("data-lunar-settings"); el = el.parentElement) {
        if (el.hasAttribute("data-lunar-scroller")) return;
        if (el.scrollHeight > el.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return void el.toggleAttribute("data-lunar-scroller", true);
    }
}
const onSettings = (e: AnimationEvent) => { if (e.animationName === "lunar-settings-seen") settingsSeen(e.target as HTMLElement); };
/** Told while the page is being put together, so it's all in place before anything is drawn. Later would mean working the page out twice */
onSettingsComing(() => {
    if (!watchingSettings) return;
    let tries = 0;
    const look = () => {
        const item = document.querySelector<HTMLElement>("[data-settings-sidebar-item]");
        if (item) settingsSeen(item);
        else if (++tries < 4) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
});
let watchingSettings = false;
let boxName = "";
function settingsSeen(item: HTMLElement) {
    if (settingsTimer) {
        if (document.querySelector("[data-lunar-settings]")) return;
        closeSettings();
    }
    // The biggest box around the menu that still isn't the whole app
    let box: HTMLElement | undefined = item.closest<HTMLElement>('[role="dialog"]') ?? (boxName ? item.closest<HTMLElement>(`.${CSS.escape(boxName)}`) : null) ?? undefined;
    if (!box) for (let el = item.parentElement; el && el.id !== "app-mount" && el !== document.body; el = el.parentElement)
        if (el.offsetWidth > innerWidth * 0.4 && el.offsetHeight > innerHeight * 0.5) {
            box = el;
            break;
        }
    if (!box) return;
    boxName = [...box.classList].find(c => c.includes("_")) ?? "";
    box.dataset.lunarSettings = "";
    setFlag("settings-open", true);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("wheel", onWheel, { capture: true, passive: true });
    settingsTimer = setInterval(() => { if (!item.isConnected && !document.querySelector("[data-settings-sidebar-item]")) closeSettings(); }, 150);
}
function settingsWindow(on: boolean) {
    watchingSettings = on;
    document.removeEventListener("animationstart", onSettings, true);
    if (on) document.addEventListener("animationstart", onSettings, true);
    else closeSettings();
}

const backdrop = () => drawWall(currentTheme(), settings.store as any);

/** What's drawn already. The sky and background only start over when their own choices change, not with every color */
const drawn = { sky: "", wall: "", listeners: "" };
function once(what: keyof typeof drawn, key: string, draw: () => void) {
    if (drawn[what] === key) return;
    drawn[what] = key;
    draw();
}
const look = (t?: Theme) => t ? t.id + t.accent + t.surface + t.text + t.muted + t.drift + t.scene + t.pattern + t.picture : "";

/** The first start under the new name puts on the new look. How it was before is kept under My themes, one press away */
function becomeFatal() {
    const s = settings.store as any;
    if (s.renamed) return;
    s.renamed = true;
    const had = (PlainSettings.plugins.LunarThemes as any)?.theme;
    if (!had || had === "fatal") return;
    saveLooks([{ id: `look${Date.now().toString(36)}`, name: "Before april", at: Date.now(), star: true, values: lookNow() }, ...looks()]);
    wear({
        LunarThemes: { theme: "fatal", backdrop: "own", layout: "theme", fonts: true, frame: "flow", lineColors: "", boxColors: "", textColor: "", quietColor: "", linkColor: "", clear: 76, dim: 0 },
        LunarLook: { colors: "theme", edge: "theme", messageEdge: "theme" },
        LunarPersonal: { font: "", corners: "soft", iconPack: "", cursor: "", click: "petals" },
        CursorTrails: { shape: "petal" }, TypingAnimations: { effect: "petals" }, SeasonalDecor: { kind: "none" }
    });
    s.opening = "fatal";
}

let stopColors: (() => void) | undefined, forgetPlain: (() => void) | undefined;
function apply() {
    const theme = currentTheme();
    const { layout, fonts, statuses, clear } = settings.store;
    if (theme) {
        if (!style?.isConnected) managedStyleRootNode.append(style ??= document.createElement("style"));
        setCss(style, themeCss(theme, { fonts, statuses, clear, ink: { text: legible(settings.store.textColor, theme, 3), quiet: legible(settings.store.quietColor, theme, 2.5), link: legible(settings.store.linkColor, theme, 2.5) } }));
    } else {
        style?.remove();
    }

    const shape = layout === "theme" ? theme?.layout : layout;
    for (const name of LAYOUTS) setFlag(`ui-${name}`, !!theme && name === shape);
    setFlag("ui", !!theme);
    setFlag("ui-clear", !!theme && clear >= 50);
    settingsWindow(!!theme);
    setFlag("ui-framed", !!theme && settings.store.frame !== "none");
    for (const [name, value] of [["line", settings.store.lineColors], ["box", settings.store.boxColors]] as const) {
        const two = !theme ? [] : value === "theme" ? theme.accent : String(value ?? "").split(",").map(c => c.trim()).filter(hex);
        setVar(`--lunar-${name}-a`, two[0] ?? null);
        setVar(`--lunar-${name}-b`, two[1] ?? two[0] ?? null);
        setVar(`--lunar-${name}-c`, two[2] ?? null);
        setVar(`--lunar-${name}-stops`, two.length > 2 && value !== "theme" ? two.join(", ") : two.length ? two.slice(0, 2).join(", ") : null);
    }
    setVar("--lunar-frame-speed", theme ? `${settings.store.frameSpeed}s` : null);
    setVar("--lunar-frame-alpha", theme && settings.store.lineAlpha < 100 ? `${settings.store.lineAlpha / 100}` : null);
    setVar("--lunar-frame-width", theme && settings.store.frameWidth !== 2 ? `${settings.store.frameWidth}px` : null);
    drawFrames(theme ? settings.store.frame as string : "none");
    markSelection(theme);
    setFlag("ui-light", !!theme?.light);
    setFlag("ui-home", running && !isPlain());
    setVar("--lunar-sword", `url("${SWORD}")`);
    setVar("--lunar-c", theme ? theme.accent[2] : null);
    if (document.body) {
        once("sky", look(theme) + settings.store.drift + settings.store.floaters, () => drift(theme));
        once("wall", look(theme), backdrop);
    }
    once("listeners", look(theme) + settings.store.statuses + running + isPlain() + theme?.edge, () => listeners.forEach(l => l()));
}

export function playIntro(theme: Theme) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelector(".lunar-intro")?.remove();
    const el = document.createElement("div");
    el.className = `lunar-intro lunar-intro-${theme.intro}`;
    const [a, b] = theme.accent;
    el.style.cssText = `--a:${a};--b:${b};--back:${theme.surface[0]};--ink:${theme.text}`;
    const extras = theme.intro === "eclipse"
        ? "<b></b><b></b>"
        : Array.from({ length: 14 }, (_, i) => `<i style='width:30px;height:30px;background:${motifUrl(theme.drift[0][i % theme.drift[0].length], theme.accent[i % 3])} center / contain no-repeat;--n:${i};--x:${Math.random().toFixed(3)};--y:${Math.random().toFixed(3)}'></i>`).join("");
    el.innerHTML = `${extras}<div class="lunar-intro-mark"><span>${theme.intro === "eclipse" ? "" : `<svg viewBox="0 0 24 24" width="92" height="92"><path fill="currentColor" fill-rule="evenodd" d="${MOTIFS[theme.mark]}"/></svg>`}</span><strong>${theme.name.split(" — ")[0]}</strong></div>`;
    el.onclick = () => el.remove();
    document.body.append(el);
    setTimeout(() => el.remove(), 3400);
}

/** The small version in the dock */
function Picker() {
    const store = useSettings(["plugins.LunarThemes.theme"]).plugins.LunarThemes;
    return (
        <div className="lunar-pick">
            {[...OWN, ...THEMES].slice(0, 80).map(theme => (
                <button
                    key={theme.id}
                    title={theme.name}
                    aria-label={theme.name}
                    aria-pressed={store.theme === theme.id}
                    style={{ background: `linear-gradient(135deg, ${theme.accent[0]}, ${theme.accent[1]})` }}
                    onClick={() => choose(store, theme)}
                >
                    <Motif name={theme.mark} size={19} />
                </button>
            ))}
        </div>
    );
}

const Icon: IconComponent = props => (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor" {...props}>
        <path d="M12 2a10 10 0 1 0 0 20c1.7 0 2.5-1.2 2-2.5-.6-1.5.3-3 2-3h2.5A3.5 3.5 0 0 0 22 13c0-6-4.5-11-10-11ZM6.5 13a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
    </svg>
);
/** Right-click a server, a channel or a chat to give it a look of its own */
const ownLook = (key: string, name: string, kind: string) => (
    <Menu.MenuItem id="fatal-own-look" key="fatal-own-look" label={places()[key] ? "Remove its own look" : `Give this ${kind} its own look`} action={() => {
        if (places()[key]) { dropPlace(key); showToast({ text: `${name} looks like the rest again`, variant: "success" }); }
        else { givePlace(key, name); showToast({ text: `${name} has its own look. Go there and change anything, and it stays there`, variant: "success" }); }
    }} />
);
const entry = { key: "lunar_themes", title: "Themes", Component: wrapTab(makeThemesTab(settings.def), "Themes"), Icon };

export default definePlugin({
    name: "LunarThemes",
    hidden: true,
    required: true,
    description: `Thousands of themes, each with its own colors, panel shape, typeface and way of marking what's open, and an editor for your own`,
    tags: ["Appearance", "Customisation"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    startAt: StartAt.DOMContentLoaded,
    settings,

    patches: [
        {
            // Discord changes the colors of names to stand out from the background, and hides them in the DM list until you point at them
            find: '"UserNameWithEffects"',
            replacement: [
                {
                    match: /\(0,\i\.\i\)\(\i\.\i\.colors\.BACKGROUND_BASE_LOW\)\.hex\(\)/,
                    replace: "$self.nameBackground($&)"
                },
                {
match: /(?<=effectDisplayType:(\i)=.{0,60}?inProfile:(\i)=.{0,460}?)\{useReducedMotion:/,
                    replace: "lunarType=($1=$self.useSteady($1,$2)),$&"
                }
            ]
        },
        {
            // The Quest ads above your name
            find: 'reason:"quest_is_null"',
            replacement: {
                match: /if\(null==\i\)return\{isQuestBarVisible:!1,reason:"quest_is_null"\}/,
                replace: 'if($self.hideAds())return{isQuestBarVisible:!1,reason:"quest_is_null"};$&'
            }
        },
        {
            find: ".Masks.STATUS_ONLINE_MOBILE",
            replacement: {
                match: /(function \i\((\i),(\i)\)\{let (\i)=\(function\(\i\)\{switch.{0,700}?\.hex\(\);return\(0,\i\.\i\)\()\3\?\?\4\)/,
                replace: "$1$3??$self.useStatusColor($2,$4))"
            }
        }
    ],

    contextMenus: {
        "guild-context": (children, { guild }) => { if (guild) children.push(ownLook(`g:${guild.id}`, guild.name, "server")); },
        "channel-context": (children, { channel }) => { if (channel?.guild_id) children.push(ownLook(`c:${channel.id}`, `#${channel.name}`, "channel")); },
        "user-context": (children, { channel }) => { if (channel?.isDM?.()) children.push(ownLook(`c:${channel.id}`, nameOf(channel), "chat")); },
        "gdm-context": (children, { channel }) => { if (channel) children.push(ownLook(`c:${channel.id}`, nameOf(channel), "chat")); }
    },

    // Discord's own dark background, so gradients keep the exact colors people picked whatever theme is on
    nameBackground: (color: string) => currentTheme() ? "#121214" : color,

    /** Names always show their real colors and look the same when you point at them. 0 is plain, 1 is colored, 2 is moving */
    useSteady(type: number, inProfile: boolean) {
        const first = useRef(type).current;
        return inProfile ? first || 1 : 1;
    },

    hideAds: () => settings.store.hideAds,

    useStatusColor(status: string, color: string) {
        const [, refresh] = useReducer((n: number) => n + 1, 0);
        useEffect(() => {
            listeners.add(refresh);
            return () => void listeners.delete(refresh);
        }, []);
        const theme = currentTheme();
        return theme && settings.store.statuses ? statusColors(theme)[status] ?? theme.muted : color;
    },

    start() {
        running = true;
        watchTips();
        watchPickers();
        startSideProfile();
        forgetPlain = whenPlain(on => on ? stopSideProfile() : startSideProfile());
        startSlash(() => !isPlain() && !document.documentElement.matches('[data-lunar~="calm"]') && !matchMedia("(prefers-reduced-motion: reduce)").matches);
        loadOwn();
        mend();
        // Themes that were taken out hand over to the closest one that stayed
        const next = MOVED[settings.store.theme as string] ?? standIn(settings.store.theme as string);
        if (next && !OWN.some(t => t.id === settings.store.theme)) settings.store.theme = next;
        for (const key of ["stars", "recent"] as const) if (settings.store[key]?.some(id => MOVED[id] ?? standIn(id))) settings.store[key] = [...new Set(settings.store[key].map(id => MOVED[id] ?? standIn(id) ?? id))];
        becomeFatal();
        worn = settings.store.theme as string;
        setFlag("dress", true);
        setPlain(!!settings.store.plain || SAFE);
        apply();
        // The others start in the same moment, so this waits until they have
        if (settings.store.plain && !SAFE) { const wait = () => wearPlain(!!settings.store.plain); setTimeout(wait, 0); setTimeout(wait, 1500); }
        stopColors = onDiscordColors(apply);
        startHistory(here());
        if (!SAFE) startPlaces();
        // Nothing of april's moves in Lite, or with its animations off, and that goes for the start as well
        const me = Settings.plugins.LunarPersonal as any;
        if (!SAFE && !settings.store.plain && settings.store.intro && me?.speed !== "lite" && !me?.calm && performance.now() < 60_000) playOpen();
        SettingsPlugin.customEntries.unshift(entry);
        addPanel({ id: "themes", icon: "palette", name: "Themes", Component: Picker });
    },

    stop() {
        running = false;
        forgetPlain?.();
        leaveTips();
        leavePickers();
        stopSideProfile();
        stopSlash();
        stopColors?.();
        stopHistory();
        stopPlaces();
        apply();
        removePanel("themes");
        removeFromArray(SettingsPlugin.customEntries, e => e.key === entry.key);
    }
});
