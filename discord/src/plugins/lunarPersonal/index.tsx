/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import * as DataStore from "@api/DataStore";
import { definePluginSettings, Settings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import { currentTheme } from "@plugins/lunarThemes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { isResting, onRest } from "@utils/lunarRest";
import { setCss } from "@utils/lunarCss";
import { onStage } from "@utils/lunarStage";
import { ColorField, GradientEditor } from "@components/lunar/colors";
import { wrapTab } from "@components/settings/tabs/BaseTab";
import SettingsPlugin from "@plugins/_core/settings";
import { only } from "@plugins/lunarThemes/groups";
import { lookCode, lookNow, readLook, wear } from "@plugins/lunarThemes/own";
import { addPanel, removePanel } from "@utils/lunarDock";
import { motifUrl } from "@utils/lunarMotifs";
import { accents, setFlag, setVar, whenPlain } from "@utils/lunarRoot";
import { markSelection } from "@plugins/lunarThemes/select";
import { copyToClipboard } from "@utils/clipboard";
import { removeFromArray } from "@utils/misc";
import { STUDIO } from "@components/lunar/areas";
import { openFatal } from "@components/lunar/window";
import definePlugin, { IconComponent, OptionType, StartAt } from "@utils/types";
import { showToast, useState } from "@webpack/common";

import { bubbleCss } from "./bubbles";
import { clean } from "./clean";
import { motionCss } from "./motion";
import { fontsIn, sectionsCss, Styles } from "./sections";
import { previewVars } from "./preview";
import { IconPaint, iconsCss, realPack, partsCss } from "./parts";
import { CHARM_SETS, charmUrl } from "@utils/art/charms";
import { clickOf, EXTRAS, FONTS, FRAME_REACH, frameImage, pointerImages, pointerOf, SHAPE_MOVED, SHAPES, shapeOf } from "./choices";
import { follow } from "./follow";
import { Folders, foldersCss } from "./folders";
import { iconMenus, onIcons, startIcons, stopIcons } from "./ownIcons";
import { Paints, paintsCss } from "./paints";
import { SAFE } from "@utils/fatalSafe";
import { historyKeys } from "./manage";
import { StudioPage } from "./studio";

const change = () => apply();
const text = (description: string, value: string) => ({ type: OptionType.STRING as const, description, default: value, hidden: true, onChange: change });
const number = (description: string, value: number) => ({ type: OptionType.NUMBER as const, description, default: value, hidden: true, onChange: change });
const toggle = (description: string) => ({ type: OptionType.BOOLEAN as const, description, default: false, hidden: true, onChange: change });

const settings = definePluginSettings({
    font: text("Font for all of Discord. Empty uses the theme's", ""),
    fontFrom: text("Where the font comes from: web, pc or file", "pc"),
    headFont: text("Font for headings and names of places. Empty uses the same one as the rest", ""),
    fontWeight: number("How bold ordinary text is. 0 leaves it alone", 0),
    textSize: number("Size of message text, in percent", 100),
    lineGap: number("Space between lines of a message, in percent", 100),
    corners: text("Corners: theme, sharp, soft or round", "theme"),
    round: { type: OptionType.NUMBER, description: "How round corners are in pixels, or -1 for the theme's own", default: -1, hidden: true, onChange: () => apply() },
    chatWidth: number("Widest a message can be, in pixels. 0 for no limit", 0),
    avatar: text("Shape of profile pictures", "circle"),
    cursor: text("Mouse cursor", "normal"),
    click: text("What bursts out when you click", "none"),
    codeFont: text("Font for code. Empty leaves it alone", ""),
    letterGap: number("Space between letters of a message, in hundredths of an em", 0),
    extras: { type: OptionType.CUSTOM, default: {} as Record<string, boolean>, onChange: change },
    parts: { type: OptionType.CUSTOM, default: {} as Record<string, string>, onChange: change },
    /** One part of Discord at a time: what it is filled with, its edge, shadow, corners and letters */
    sections: { type: OptionType.CUSTOM, default: {} as Styles, onChange: change },
    /** One color at a time, from Personalize, Color anything */
    paints: { type: OptionType.CUSTOM, default: {} as Paints, onChange: change },
    folders: { type: OptionType.CUSTOM, default: {} as Folders, onChange: change },
    iconPack: text("Icon pack. Empty keeps Discord's", ""),
    /** Colors of your own for each pack, and under "all" the glow when switched on and the line when muted */
    iconPaint: { type: OptionType.CUSTOM, default: {} as IconPaint, onChange: change },
    iconMove: text("When icons move: empty for as the pack has it, hover, always or none", ""),
    bubble: text("Boxes around messages: empty for the usual, card, text or none", ""),
    bubbleFill: number("How solid message boxes are, in percent. -1 is the usual", -1),
    bubbleColor: text("Color of message boxes. Empty follows the theme", ""),
    bubbleLine: number("How strong the edge of message boxes is, in percent. -1 is the usual", -1),
    bubbleWidth: number("How thick the edge of message boxes is, in pixels. -1 is the usual", -1),
    bubbleLineColor: text("Color of that edge. Empty follows the theme", ""),
    bubbleRound: number("How round message boxes are, in pixels. -1 is the usual", -1),
    bubblePad: number("Room inside message boxes, in pixels. -1 is the usual", -1),
    bubbleGap: number("Room between message boxes, in pixels. -1 is the usual", -1),
    clock: toggle("Clock in the title bar"),
    seconds: toggle("Seconds on that clock"),
    calm: toggle("Stop all of april's animations"),
    speed: { ...text("How much april does: normal, performance or lite", "normal"), onChange: () => { apply(); window.dispatchEvent(new Event("lunar-speed")); } },
    pace: number("How long april's own menus and pages take to open, in percent. 0 is at once", 100),
    quiet: toggle("Fade buttons in the message box until you point at it"),
    avatarFrame: text("Frame around profile pictures in chat", "none"),
    cursorFill: text("Color of the cursor. Empty uses its own", ""),
    cursorEdge: text("Color of the cursor's outline. Empty is nearly black", ""),
    frameTint: text("Colors of the picture frame. Empty keeps its own, theme uses your theme's, or a color of yours", ""),
    cursorSize: number("Size of the cursor in pixels", 32),
    follow: text("What follows the cursor", "none"),
    clickColors: text("Two colors for what bursts out. Empty follows the theme", ""),
    cursorLight: text("Rim of the cursor over something you can click. Empty follows the theme", ""),
    clickRight: text("What bursts out on a right-click. Empty is the same as nothing", "none"),
    // ---------- How things come in, and what they do when you point at them ----------
    enter: text("How menus and windows appear. Empty leaves it to Discord", ""),
    enterTime: number("How long that takes, in milliseconds", 180),
    enterDelay: number("How long it waits first, in milliseconds", 0),
    hoverButtons: text("Buttons when you point at them", ""),
    hoverRows: text("Channels, chats and members when you point at them", ""),
    hoverServers: text("Server icons when you point at them", ""),
    hoverMessages: text("Messages when you point at them", ""),
    pressed: text("Buttons while you press them", ""),
    force: number("How strong all of that is, in percent", 100),
    noCursor: toggle("Switch off every cursor effect at once")
});

const FILE = "LunarFontFile";
const ROUND: Record<string, number> = { sharp: 4, soft: 16, round: 30 };
/** Pixels, or -1 to leave it to the theme */
const roundness = () => settings.store.round >= 0 ? settings.store.round : ROUND[settings.store.corners] ?? -1;
/** Nothing of april's moves */
export const still = () => settings.store.calm || settings.store.speed === "lite";
let style: HTMLStyleElement | undefined;
let link: HTMLLinkElement | undefined;
let clock: HTMLElement | undefined;
let clockTimer: ReturnType<typeof setInterval> | undefined;
let running = false, quietIcons: (() => void) | undefined;

const googleUrl = (names: string[]) => `https://fonts.googleapis.com/css?family=${names.map(n => `${encodeURIComponent(n).replace(/%20/g, "+")}:400,500,600,700`).join("%7C")}&display=swap`;

function setLink(url?: string) {
    if (!url) {
        link?.remove();
        link = undefined;
    } else if (link?.getAttribute("href") !== url || !link.isConnected) {
        link?.remove();
        link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = url;
        document.head.append(link);
    }
}

/** Your own font file is kept in Discord's local storage on this PC */
/** A small picture of yours that repeats over parts and the background, kept on this PC */
const TEXTURE = "FatalTexture";
let textureUrl = "";
export async function loadTexture() {
    const file = await DataStore.get<Blob>(TEXTURE).catch(() => undefined);
    if (textureUrl) URL.revokeObjectURL(textureUrl);
    textureUrl = file ? URL.createObjectURL(file) : "";
    setVar("--lunar-own-texture", textureUrl ? `url("${textureUrl}")` : null);
    return !!file;
}
export async function keepTexture(file: Blob) {
    const pic = await createImageBitmap(file), by = Math.min(1, 512 / Math.max(pic.width, pic.height)), canvas = new OffscreenCanvas(Math.max(1, Math.round(pic.width * by)), Math.max(1, Math.round(pic.height * by)));
    canvas.getContext("2d")!.drawImage(pic, 0, 0, canvas.width, canvas.height);
    pic.close();
    await DataStore.set(TEXTURE, await canvas.convertToBlob({ type: "image/webp", quality: 0.9 }));
    await loadTexture();
}
async function loadFile() {
    const file = await DataStore.get<Blob>(FILE);
    if (!file) return;
    const face = new FontFace("Lunar Own Font", await file.arrayBuffer());
    document.fonts.add(await face.load());
}

function apply() {
    const s = settings.store;
    if (!style?.isConnected) managedStyleRootNode.append(style ??= document.createElement("style"));
    const css: string[] = [];
    const font = running ? clean(s.font) : "";
    const codeFont = running ? clean(s.codeFont) : "", headFont = running ? clean(s.headFont) : "";
    const web = [FONTS.some(f => f[0] === headFont && f[2]) && headFont, font && s.fontFrom === "web" && font, FONTS.some(f => f[0] === codeFont && f[2]) && codeFont, ...(running ? fontsIn(s.sections).filter(f => FONTS.some(x => x[0] === f && x[2])) : [])].filter(Boolean) as string[];
    setLink(web.length ? googleUrl([...new Set(web)]) : undefined);

    if (!running) {
        // Plain Discord keeps its own corners too
        setFlag("my-round", false);
        setFlag("my-icons", false);
        setVar("--lunar-round", null);
        setVar("--lunar-k", null);
    }
    if (running) {
        const themed = ":is(.theme-dark, .theme-light, .theme-darker, .theme-midnight)";
        // One id and one attribute more than the theme's own rule, so your choice wins
        const root = `html[data-lunar]:not(#_)${themed}, html[data-lunar]:not(#_) ${themed}`;
        const rules: string[] = [];
        if (font) for (const name of ["primary", "headline", "display"]) rules.push(`--font-${name}: "${font}", "Segoe UI", sans-serif !important;`);
        if (headFont) for (const name of ["headline", "display"]) rules.push(`--font-${name}: "${headFont}", "${font || "Segoe UI"}", sans-serif !important;`);
        if (codeFont) rules.push(`--font-code: "${codeFont}", Consolas, monospace !important;`);
        const round = roundness();
        setFlag("my-round", round >= 0);
        setFlag("my-icons", s.parts?.icons === "leaf");
        setVar("--lunar-round", round >= 0 ? `${round}px` : null);
        setVar("--lunar-k", round >= 0 ? `${(round / 18).toFixed(3)}` : null);
        const radii = round >= 0 ? [round * 0.35, round * 0.55, round * 0.75, round].map(Math.round) : undefined;
        if (radii) ["xs", "sm", "md", "lg"].forEach((n, i) => rules.push(`--radius-${n}: ${radii[i]}px !important;`));
        if (rules.length) css.push(`${root} { ${rules.join(" ")} }`);
        if (font) css.push("body { font-family: var(--font-primary); }");
        if (headFont) css.push(".fatal-window :is(h1, h2, h3), .lunar-now h2 { font-family: var(--font-headline); }");

        const message: string[] = [];
        if (s.textSize !== 100) message.push(`font-size: ${s.textSize / 100}rem !important;`);
        if (s.lineGap !== 100 || s.textSize !== 100) message.push(`line-height: ${(1.375 * s.lineGap / 100).toFixed(3)} !important;`);
        if (s.letterGap) message.push(`letter-spacing: ${s.letterGap / 100}em !important;`);
        if (s.fontWeight) message.push(`font-weight: ${s.fontWeight} !important;`);
        // The line above a reply has the same id, and only room for one small row
        if (message.length) css.push(`[id^="message-content-"]:not([class*="repliedMessage"] *, [class*="repliedText"]) { ${message.join(" ")} }`);

        if (s.chatWidth) css.push(`li[id^="chat-messages-"], [class*="chatContent_"] > form { width: 100%; max-width: ${s.chatWidth}px; margin-inline: auto; box-sizing: border-box; }`);

        css.push(...pictureCss(s.avatar, s.avatarFrame, s.frameTint));
        const pointer = s.noCursor ? undefined : pointerOf(s.cursor);
        if (pointer) {
            const [plain, link, press] = pointerImages(pointer[0], s.cursorFill || pointer[1], s.cursorEdge, s.cursorSize || 32, s.cursorLight || accents()[0]);
            css.push(`body { cursor: ${plain}, auto; } :is(a, button, summary, [role="button"], [role="tab"], [role="treeitem"], [role="menuitem"], [role="switch"], [role="radio"], [role="option"], [class*="interactive_"], [class*="clickable_"]) { cursor: ${link}, pointer !important; } :is(a, button, summary, [role="button"], [role="tab"], [role="treeitem"], [role="menuitem"], [role="switch"], [role="radio"], [role="option"], [class*="interactive_"], [class*="clickable_"]):active { cursor: ${press}, pointer !important; }`);
        }
        if (still()) css.push(`${"[data-lunar]"} :is([class*="lunar-"], li, [class*="interactive_"], [role="menuitem"]):is(*, ::before, ::after), [data-lunar] :is([class*="lunar-"], li, [class*="interactive_"], [role="menuitem"])::after { animation: none !important; }`);
        for (const [, list] of Object.values(EXTRAS)) for (const [id, , , rule] of list) if (s.extras?.[id]) css.push(rule);
        css.push(...partsCss(s.parts), ...bubbleCss(s), iconsCss(s.iconPack, s.iconPaint, s.speed === "performance" ? "none" : s.iconMove), ...sectionsCss(s.sections, accents()), ...(still() ? [] : motionCss(s)), ...paintsCss(s.paints), ...foldersCss(s.folders));
        if (s.quiet) css.push('[class*="channelTextArea_"] [class*="buttons_"] { opacity: 0.25; transition: opacity 0.15s; } [class*="channelTextArea_"]:is(:hover, :focus-within) [class*="buttons_"] { opacity: 1; }');
    }
    setCss(style, css.join("\n"));
    setVar("--lu-pace", running && s.pace !== 100 ? `${s.pace / 100}` : null);
    setFlag("calm", running && still());
    setFlag("thrifty", running && s.speed === "performance");
    setFlag("no-cursor", running && s.noCursor);
    if (document.body) follow(running && !s.noCursor && !still() ? s.follow : "none");
    markSelection();
    drawClock();
}

function drawClock() {
    clearInterval(clockTimer);
    if (!running || !settings.store.clock || !document.body) {
        clock?.remove();
        clock = undefined;
        return;
    }
    if (!clock) {
        clock = document.createElement("div");
        clock.className = "lunar-title-clock";
    }
    if (!clock.isConnected) document.body.append(clock);
    const { seconds } = settings.store;
    const tick = () => {
        const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: seconds ? "2-digit" : undefined });
        if (clock && clock.textContent !== now) clock.textContent = now;
    };
    tick();
    clockTimer = setInterval(tick, seconds ? 1000 : 5000);
}

/** The shape and frame of profile pictures. A picture is never covered: frames are drawn outside its edge */
function pictureCss(shape: string, frame: string, tint?: string) {
    const [a, b] = accents(), art = frameImage(frame, a, b, tint), { radius, mask } = shapeOf(shape, !!art, frame);
    if (!art && shape === "circle") return [];
    const css = [`:is(li[id^="chat-messages-"] img[class*="avatar_"], .lunar-live-face) { ${mask ? `border-radius: 0 !important; mask: ${mask} center / 100% 100% no-repeat;` : `border-radius: ${radius} !important;`} ${art ? `border: 0 solid transparent; border-image: ${art} 50% / 50% / ${40 * FRAME_REACH}px stretch;` : ""} }`];
    // Discord cuts the small ones in lists to a circle with a mask of its own, which has to go first
    if (shape !== "circle") css.push(`[class*="avatar"] foreignObject { mask: none !important; } [class*="avatar"] foreignObject img { ${mask ? `border-radius: 0 !important; mask: ${mask} center / 100% 100% no-repeat;` : `border-radius: ${radius} !important;`} }`);
    return css;
}

// ---------- Clicks ----------
/** Throws a few shapes out from a point. The previews use the same thing inside their own box */
/** How things move after a click: how fast they leave, how much they rise, how strongly they fall, how much they sway */
const AIR: Record<string, [out: number, rise: number, weight: number, sway: number, time: number]> = {
    petals: [30, 26, 46, 9, 1150], leaves: [34, 28, 54, 12, 1200], snow: [30, 14, 34, 7, 1300], roses: [34, 34, 80, 0, 900], hearts: [22, 38, -14, 7, 1000], bubbles: [22, 22, -34, 6, 1100], notes: [24, 34, -16, 8, 1000], butterflies: [30, 34, -26, 14, 1250],
    bats: [44, 34, -30, 10, 900], fire: [18, 26, -46, 5, 760], moons: [30, 16, -4, 0, 900], bolts: [40, 0, 0, 0, 340], slash: [40, 0, 0, 0, 380], shards: [46, 26, 96, 0, 780], sparkles: [40, 14, 26, 0, 700]
};
const CHARMS_AIR = [40, 46, 104, 0, 1050] as const;
export function burstAt(x: number, y: number, kind: string, into: HTMLElement = document.body, scale = 1) {
    const [, shapes] = clickOf(kind) ?? [];
    if (!shapes) return;
    const ring = kind === "ring", pulse = kind === "pulse", ticks = kind === "ticks", charms = kind in CHARM_SETS, [a, b] = (settings.store.clickColors || accents().join()).split(",");
    const [out, rise, weight, sway, time] = charms ? CHARMS_AIR : AIR[kind] ?? [36, 20, 40, 0, 760];
    const count = ring ? 2 : pulse ? 1 : charms ? 5 : ticks ? 8 : 9;
    for (let i = 0; i < count; i++) {
        // Three depths: the far ones are smaller, paler and slower
        const depth = ticks || ring || pulse ? 1 : [1, 0.72, 0.5][i % 3], bit = document.createElement("i"), size = (pulse ? 60 : ticks ? 15 : charms ? 21 + Math.random() * 6 : 12 + Math.random() * 8) * scale * (charms ? 0.7 + depth * 0.3 : depth);
        bit.className = ring ? "lunar-click lunar-click-ring" : pulse ? "lunar-click lunar-click-pulse" : "lunar-click";
        const art = charms ? charmUrl(shapes[i % shapes.length]) : motifUrl(shapes[i % shapes.length], i % 3 === 2 ? b : a);
        bit.style.cssText = `left:${x}px;top:${y}px;${into === document.body ? "" : "position:absolute;"}${ring ? "" : `width:${size}px;height:${size}px;${pulse ? "" : `background:${art} center / contain no-repeat;`}`}`;
        into === document.body ? onStage(bit) : into.append(bit);
        const angle = i / count * 6.28 + (ticks ? 0 : Math.random() * 0.7), spin = ticks ? angle * 57.3 + 90 : (Math.random() - 0.5) * (kind === "bats" || kind === "butterflies" ? 30 : 320), start = ticks ? 0 : Math.random() * 50 - 25;
        let frames: Keyframe[];
        if (ring) frames = [{ transform: "translate(-50%, -50%) scale(0.2)", opacity: 1 }, { transform: "translate(-50%, -50%) scale(2.4)", opacity: 0 }];
        else if (pulse) frames = [{ transform: "translate(-50%, -50%) scale(0.2)", opacity: 0.55 }, { transform: "translate(-50%, -50%) scale(1.3)", opacity: 0 }];
        else if (ticks) frames = [0.45, 1].map((k, n) => ({ transform: `translate(calc(-50% + ${Math.cos(angle) * 26 * scale * k}px), calc(-50% + ${Math.sin(angle) * 26 * scale * k}px)) rotate(${spin}deg) scaleY(${n ? 1 : 0.4})`, opacity: n ? 0 : 1 }));
        else {
            const far = out * (0.7 + Math.random() * 0.6) * scale * (0.55 + depth * 0.45), up = rise * (0.6 + Math.random() * 0.7) * scale, phase = Math.random() * 6.28;
            // Air slows it down sideways, weight pulls it down more and more
            frames = Array.from({ length: 13 }, (_, n) => {
                const t = n / 12, drag = 1 - (1 - t) ** 2.4;
                const dx = Math.cos(angle) * far * drag + Math.sin(phase + t * 7) * sway * t * scale, dy = Math.sin(angle) * far * 0.62 * drag - up * drag + weight * scale * t * t;
                return { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) rotate(${(start + spin * drag).toFixed(0)}deg) scale(${Math.min(1, 0.3 + t * 6).toFixed(2)})`, opacity: (t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45) * (0.55 + depth * 0.45), offset: t };
            });
        }
        const still = ring || pulse || ticks;
        const animation = bit.animate(frames, { duration: ring ? 460 : pulse ? 420 : ticks ? 320 : time * (0.85 + Math.random() * 0.3), delay: ring ? i * 90 : 0, easing: still ? "cubic-bezier(0.23, 1, 0.32, 1)" : "linear", fill: "both" });
        animation.onfinish = () => bit.remove();
    }
}
function burst(e: PointerEvent) {
    if (!running) return;
    const s = settings.store;
    if (e.button !== 0 && e.button !== 2 || still() || s.noCursor || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    burstAt(e.clientX, e.clientY, e.button === 2 ? s.clickRight : s.click);
}
/** Blurring the chat while you're away is about where you are. Everything else that uses this only wants to hold still */
const away = () => document.body.classList.toggle("lunar-away", settings.store.extras?.blurchat ? !document.hasFocus() : isResting());
let stopRest: (() => void) | undefined;

// ---------- Sharing a look ----------
function copyLook(groups?: string[]) {
    copyToClipboard(lookCode(groups ? only(lookNow(), groups) : lookNow()));
    showToast({ text: "Copied. Send it to a friend who uses april", variant: "success" });
}
function useLook(code: string, groups?: string[]) {
    const all = readLook(code), look = all && groups ? only(all, groups) : all;
    if (!look) {
        showToast({ text: "That isn't a april look. Copy the whole code and try again", variant: "critical" });
        return false;
    }
    withUndo("Using a shared look", () => wear(look));
    return true;
}

/** Two to six hex codes, or let something else decide */
function PairPicker({ value, set, options, vars }: { value: string; set(v: string): void; options: [string, string][]; vars(colors: string[]): Record<string, string>; }) {
    const own = /^#/.test(value);
    const colors = own ? value.split(",").map(c => c.trim()) : (currentTheme()?.accent ?? ["#c7d2fe", "#818cf8"]).slice(0, 2);
    return (
        <>
            <div className="lunar-chips" style={{ margin: 0 }}>
                {options.map(([id, label]) => <button key={id} className="lunar-chip" aria-pressed={value === id} onClick={() => set(id)}>{label}</button>)}
                <button className="lunar-chip" aria-pressed={own} onClick={() => set(colors.join(", "))}>My own colors</button>
            </div>
            {own && <GradientEditor colors={colors} live={c => previewVars(vars(c))} set={c => set(c.join(", "))} reset={() => set((currentTheme()?.accent ?? ["#c7d2fe", "#818cf8"]).slice(0, 2).join(", "))} />}
        </>
    );
}

const TINTS = [["textColor", "Text", "Messages, names and titles", ["--t-text", "--text-default"]], ["quietColor", "Quieter text", "Statuses, times and hints", ["--text-muted"]], ["linkColor", "Links", "Links and mentions of pages", ["--text-link"]]] as const;
function TextColors({ store }: { store: any; }) {
    const [open, setOpen] = useState("");
    const t = currentTheme();
    const usual = { textColor: t?.text ?? "#ffffff", quietColor: t?.muted ?? "#9a9aa5", linkColor: t?.accent[0] ?? "#c7d2fe" };
    return <>{TINTS.map(([key, title, about, names]) => (
        <ColorField
            key={key} label={title} about={store[key] ? about : `${about} · theme's own`} value={store[key] || usual[key]} against={t?.surface[0]} open={open === key} onOpen={o => setOpen(o ? key : "")}
            live={hex => previewVars(Object.fromEntries(names.map(n => [n, hex])))} set={hex => { store[key] = hex; }}
            reset={() => { store[key] = ""; }} extra={!!store[key] && <button className="lunar-mini" onClick={() => { store[key] = ""; }}>Theme's own</button>}
        />
    ))}</>;
}

export { PairPicker, TextColors, settings };
export { loadFile, FILE, googleUrl, roundness, copyLook, useLook };

const Icon: IconComponent = props => (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor" {...props}>
        <path d="M9 4h4.2l5.3 16h-3.2l-1.3-4.2H8.100L6.800 20H3.700L9 4Zm2 3.600-2 5.600h4L11.100 7.600ZM19.500 2l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7Z" />
    </svg>
);
const entries = STUDIO.map(a => ({ key: a.key, title: a.name, Component: wrapTab(() => <StudioPage area={a} />, a.name), Icon }));

/** Sizes with new names: 2 pixels became 3, and the old wide was 12 */
const GAPS: Record<string, string> = { hair: "tight", wide: "normal" };
const SAME_AS = [["emoji", "emoji", "big"], ["stripes", "messages", "line"], ["dividers", "messages", "ruled"], ["shadow", "media", "shadow"], ["bars", "scroll", "none"]] as const;
let forgetPlain: (() => void) | undefined;
export default definePlugin({
    name: "LunarPersonal",
    hidden: true,
    required: true,
    description: "Layouts, icons, fonts, profile pictures, cursors and small details, each with a preview, and codes to share your whole look",
    tags: ["Appearance", "Customisation"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    startAt: StartAt.DOMContentLoaded,
    settings,
    contextMenus: iconMenus,

    start() {
        running = true;
        forgetPlain = whenPlain(on => { running = !on; apply(); });
        // Shapes that cut off faces are gone. Their ears, petals and stars became frames around the picture
        const moved = SHAPE_MOVED[settings.store.avatar];
        if (moved || !SHAPES[settings.store.avatar]) {
            settings.store.avatar = moved?.[0] ?? "circle";
            if (moved?.[1] && settings.store.avatarFrame === "none") settings.store.avatarFrame = moved[1];
        }
        // Switches that did the same as a style are that style now
        const { extras = {}, parts = {} } = settings.store as any;
        for (const [was, part, look] of SAME_AS) if (extras[was]) {
            const { [was]: _, ...rest } = settings.store.extras;
            settings.store.extras = rest;
            if (!parts[part]) settings.store.parts = { ...settings.store.parts, [part]: look };
        }
        if (GAPS[parts.gaps]) settings.store.parts = { ...settings.store.parts, gaps: GAPS[parts.gaps] };
        if (settings.store.iconPack !== realPack(settings.store.iconPack)) settings.store.iconPack = realPack(settings.store.iconPack);
        apply();
        if (Object.values(settings.store.sections ?? {}).some(s => s?.texture === "own") || (Settings.plugins.LunarThemes as any).overlay === "own") loadTexture();
        if (settings.store.fontFrom === "file") loadFile().catch(() => { });
        document.addEventListener("pointerdown", burst, { passive: true });
        window.addEventListener("lunar-colors", apply);
        document.addEventListener("keydown", historyKeys, true);
        if (!SAFE) void startIcons().then(change);
        quietIcons = onIcons(change);
        stopRest = onRest(away);
        for (const e of ["blur", "focus"]) window.addEventListener(e, away);
        SettingsPlugin.customEntries.unshift(...entries);
        addPanel({ id: "personal", icon: "brush", name: "Personalize", open: () => openFatal("lunar_personal") });
    },

    stop() {
        forgetPlain?.();
        running = false;
        apply();
        document.removeEventListener("pointerdown", burst);
        window.removeEventListener("lunar-colors", apply);
        document.removeEventListener("keydown", historyKeys, true);
        quietIcons?.();
        stopIcons();
        stopRest?.();
        for (const e of ["blur", "focus"]) window.removeEventListener(e, away);
        document.body.classList.remove("lunar-away");
        removePanel("personal");
        for (const mine of entries) removeFromArray(SettingsPlugin.customEntries, e => e.key === mine.key);
    }
});
