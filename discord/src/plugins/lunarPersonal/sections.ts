/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { readColor } from "@utils/lunarColor";

import { clean } from "./clean";

/*
 * One part of Discord at a time: what it's filled with, its edge, its shadow, its corners and its letters.
 * All of it is plain CSS that's drawn once. Nothing here moves or blurs what's behind it, so a page full of it scrolls like before
 */
export interface Style {
    fill?: string; colors?: string; turn?: number; solid?: number;
    texture?: string; grain?: number;
    line?: string; lineColor?: string; lineWidth?: number;
    shadow?: string; shadowColor?: string; shadowSize?: number;
    round?: number; font?: string; size?: number; ink?: string; fade?: number; hide?: boolean;
}
export type Styles = Record<string, Style>;

const LIVE = ".lunar-live-stage ";
/** Name, where it is, icon, selector, the same thing in the small preview, and whether hiding it is safe */
export const SECTIONS: Record<string, { name: string; about: string; icon: string; at: string; live?: string; hide?: true; }> = {
    servers: { name: "Server list", about: "The strip of servers on the left", icon: "more", at: 'nav[class*="guilds_"]' },
    channels: { name: "Channel and DM list", about: "The panel next to the servers", icon: "panel", at: '[class*="sidebarList_"]', live: ".lunar-live-side" },
    chat: { name: "Chat", about: "The big panel with the messages", icon: "inbox", at: '[class*="page_"][data-collapsed]', live: ".lunar-live-chat" },
    header: { name: "Top of the chat", about: "The channel's name and the buttons beside it", icon: "window", at: '[class*="page_"][data-collapsed] section[class*="themed_"]' },
    box: { name: "Message box", about: "Where you type", icon: "note", at: '[class*="channelTextArea_"]', live: ".lunar-live-box" },
    members: { name: "Member list", about: "On the right in servers", icon: "person", at: '[class*="membersWrap_"]', hide: true },
    account: { name: "Your account box", about: "Your name, microphone and headphones, bottom left", icon: "headphones", at: 'section[class*="panels_"]' },
    rows: { name: "Channel and DM rows", about: "Each line in those lists", icon: "sliders", at: ':is([class*="channel_"] > [class*="interactive_"], [class*="link_"]:has(> [class*="linkTop_"]))', live: ".lunar-live-row" },
    menus: { name: "Right-click menus", about: "And every other menu", icon: "chevron", at: '[role="menu"]' },
    tips: { name: "Tooltips", about: "Little labels when you point at things", icon: "info", at: '[class*="tooltip_"][class*="tooltipPrimary_"]' },
    embeds: { name: "Link previews", about: "Cards under links in chat", icon: "link", at: 'li[id^="chat-messages-"] [class*="embedFull"]' },
    code: { name: "Code blocks", about: "In messages", icon: "code", at: 'li[id^="chat-messages-"] pre code' },
    reactions: { name: "Reactions", about: "Under messages", icon: "sparkle", at: 'li[id^="chat-messages-"] [class*="reaction_"]' },
    replies: { name: "Replied-to line", about: "The small line above a reply", icon: "back", at: 'li[id^="chat-messages-"] [class*="repliedMessage"]', hide: true },
    search: { name: "Search box", about: "At the top of the chat", icon: "search", at: '[class*="searchBar_"] > [class*="inner_"]', hide: true },
    typing: { name: "Typing line", about: "Who's typing, under the message box", icon: "type", at: '[class*="typing_"]', hide: true },
    files: { name: "Files in chat", about: "The box around a file", icon: "folder", at: 'li[id^="chat-messages-"] [class*="fileWrapper_"]' },
    settings: { name: "Settings", about: "Discord's settings and Fatal's own page", icon: "gear", at: ":is([data-lunar-settings], .fatal-window)" }
};

const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;
const noise = (id: string, x: string, turns: number, size: number, extra = "") => (o: number) => svg(size, size, `<filter id='${id}'><feTurbulence type='fractalNoise' baseFrequency='${x}' numOctaves='${turns}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${extra || "1.2 -0.35"}'/></filter><rect width='${size}' height='${size}' filter='url(#${id})' opacity='${o}'/>`);
/** Each is one small square that repeats, made by the browser once */
export const TEXTURES: Record<string, [string, (o: number) => string]> = {
    grain: ["Film grain", noise("g", "0.9", 2, 160)],
    paper: ["Paper", noise("p", "0.04 0.05", 4, 240, "1.5 -0.55")],
    metal: ["Brushed metal", noise("m", "0.006 0.7", 2, 240)],
    marble: ["Marble", noise("a", "0.008 0.02", 5, 400, "3 -1.4")],
    linen: ["Linen", o => svg(6, 6, `<path d='M0 1.5h6M0 4.5h6M1.5 0v6M4.5 0v6' stroke='#fff' stroke-width='.7' opacity='${o * 0.5}'/>`)],
    denim: ["Denim", o => svg(8, 8, `<path d='M-1 5 5-1M-1 9 9-1M3 9 9 3' stroke='#fff' stroke-width='1' opacity='${o * 0.55}'/>`)],
    carbon: ["Carbon", o => svg(8, 8, `<path fill='#000' opacity='${o}' d='M0 0h4v4H0ZM4 4h4v4H4Z'/><path fill='#fff' opacity='${o * 0.3}' d='M0 0h4v1H0ZM4 4h4v1H4Z'/>`)],
    lines: ["Scan lines", o => svg(4, 4, `<path d='M0 .5h4' stroke='#000' opacity='${o}'/>`)],
    dots: ["Dots", o => svg(12, 12, `<circle cx='6' cy='6' r='1.3' fill='#fff' opacity='${o * 0.7}'/>`)],
    grid: ["Grid", o => svg(24, 24, `<path d='M24 .5H.5V24' fill='none' stroke='#fff' opacity='${o * 0.5}'/>`)],
    screentone: ["Manga dots", o => svg(8, 8, `<g fill='#fff' opacity='${o * 0.7}'><circle cx='2' cy='2' r='1.2'/><circle cx='6' cy='6' r='1.2'/></g>`)],
    waves: ["Japanese waves", o => svg(40, 20, `<g fill='none' stroke='#fff' opacity='${o * 0.6}'><circle cx='20' cy='20' r='19'/><circle cx='20' cy='20' r='13'/><circle cx='20' cy='20' r='7'/><path d='M0 1a19 19 0 0 1 19 19M0 7a13 13 0 0 1 13 13M40 1a19 19 0 0 0-19 19M40 7a13 13 0 0 0-13 13'/></g>`)],
    circuit: ["Circuits", o => svg(60, 60, `<g fill='none' stroke='#fff' opacity='${o * 0.55}'><path d='M0 15h18l9 9v18M60 45H42l-6-6V12M27 60V48M36 0v6'/><circle cx='27' cy='45' r='3'/><circle cx='36' cy='9' r='3'/></g>`)],
    chains: ["Chains", o => svg(24, 36, `<g fill='none' stroke='#fff' stroke-width='1.6' opacity='${o * 0.55}'><rect x='8' y='3' width='8' height='17' rx='4'/><path d='M12 16v24M12-20v24'/></g>`)]
};
const LINES = { none: "None", solid: "Line", dashed: "Dashed", dotted: "Dotted", double: "Double", gradient: "Gradient" }, SHADOWS = { none: "None", soft: "Soft", hard: "Hard", glow: "Glow", inner: "Inside", layers: "Layers" };
const FILLS = { none: "Theme's own", plain: "One color", linear: "Gradient", radial: "Round gradient", conic: "Turning gradient" };
export { FILLS, LINES, SHADOWS };

const colorsOf = (v?: string) => String(v ?? "").split(",").map(c => readColor(c.trim())).filter(Boolean).slice(0, 6) as string[];
const num = (v: any, least: number, most: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(least, Math.min(most, v)) : undefined;
const has = <T extends object>(list: T, v: any): v is keyof T & string => typeof v === "string" && Object.hasOwn(list, v);

/** Only what a style can really be, so a code from a friend can't bring anything else along */
export function checkStyles(v: any): Styles {
    const out: Styles = {};
    if (!v || typeof v !== "object") return out;
    for (const id of Object.keys(SECTIONS)) {
        const s = Object.hasOwn(v, id) ? v[id] : undefined;
        if (!s || typeof s !== "object") continue;
        const o: Style = {
            fill: has(FILLS, s.fill) && s.fill !== "none" ? s.fill : undefined, colors: colorsOf(s.colors).join(", ") || undefined, turn: num(s.turn, 0, 360), solid: num(s.solid, 0, 100),
            texture: has(TEXTURES, s.texture) ? s.texture : undefined, grain: num(s.grain, 5, 100),
            line: has(LINES, s.line) ? s.line : undefined, lineColor: colorsOf(s.lineColor).join(", ") || undefined, lineWidth: num(s.lineWidth, 1, 8),
            shadow: has(SHADOWS, s.shadow) ? s.shadow : undefined, shadowColor: colorsOf(s.shadowColor)[0], shadowSize: num(s.shadowSize, 2, 40),
            round: num(s.round, 0, 40), font: clean(typeof s.font === "string" ? s.font.slice(0, 60) : "") || undefined, size: num(s.size, 70, 150), ink: colorsOf(s.ink)[0], fade: num(s.fade, 0, 80), hide: s.hide === true && !!SECTIONS[id].hide || undefined
        };
        const kept = Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined));
        if (Object.keys(kept).length) out[id] = kept;
    }
    return out;
}

/** What one part's style comes down to. The page shows the same thing on its sample */
export function rulesOf(s: Style, fallback: string[]): string[] {
    const out: string[] = [], own = colorsOf(s.colors), stops = own.length ? own : fallback, layers: string[] = [], sizes: string[] = [];
    const see = (c: string) => s.solid === undefined || s.solid >= 100 ? c : `color-mix(in srgb, ${c} ${s.solid}%, transparent)`;
    if (s.texture && TEXTURES[s.texture]) { layers.push(TEXTURES[s.texture][1]((s.grain ?? 40) / 100)); sizes.push("repeat"); }
    const list = (stops.length > 1 ? stops : [stops[0], stops[0]]).map(see).join(", "), turn = s.turn ?? 135;
    const paint = s.fill === "plain" ? see(stops[0]) : s.fill === "linear" ? `linear-gradient(${turn}deg, ${list})` : s.fill === "radial" ? `radial-gradient(circle at 50% 0, ${list})` : s.fill === "conic" ? `conic-gradient(from ${turn}deg, ${list}, ${see(stops[0])})` : "";
    const border = s.line === "gradient" && colorsOf(s.lineColor);
    if (paint && s.fill !== "plain") layers.push(paint);
    if (paint) out.push(`background: ${[...layers, ...s.fill === "plain" ? [`linear-gradient(${paint}, ${paint})`] : []].join(", ")} !important`);
    else if (layers.length) out.push(`background-image: ${layers[0]} !important`);
    const width = s.lineWidth ?? 2, edge = colorsOf(s.lineColor)[0] ?? fallback[0], shadows: string[] = [];
    if (s.line === "none") out.push("border: 0 !important");
    else if (s.line === "gradient") {
        const two = border && border.length > 1 ? border : fallback;
        // border-image can't have round corners, so the two sides are drawn as inner lines that fade into each other
        shadows.push(`inset ${width}px ${width}px 0 -${width / 4}px ${two[0]}`, `inset -${width}px -${width}px 0 -${width / 4}px ${two[1] ?? two[0]}`);
        out.push("border: 0 !important");
    } else if (s.line) out.push(`border: ${s.line === "double" ? Math.max(3, width) : width}px ${s.line} ${edge} !important`);
    const dark = s.shadowColor ?? (s.shadow === "glow" || s.shadow === "hard" ? fallback[0] : "#000000"), size = s.shadowSize ?? 12;
    if (s.shadow === "soft") shadows.push(`0 ${Math.round(size / 3)}px ${size}px ${dark}80`);
    if (s.shadow === "hard") shadows.push(`${Math.round(size / 3)}px ${Math.round(size / 3)}px 0 ${dark}`);
    if (s.shadow === "glow") shadows.push(`0 0 ${size}px ${dark}99`);
    if (s.shadow === "inner") shadows.push(`inset 0 0 ${size}px ${dark}99`);
    if (s.shadow === "layers") shadows.push(`0 1px 2px ${dark}66`, `0 ${Math.round(size / 4)}px ${Math.round(size / 2)}px ${dark}4d`, `0 ${Math.round(size / 1.5)}px ${size}px ${dark}33`);
    if (shadows.length || s.shadow === "none") out.push(`box-shadow: ${shadows.join(", ") || "none"} !important`);
    if (s.round !== undefined) out.push(`border-radius: ${s.round}px !important`);
    if (s.fade) out.push(`opacity: ${(100 - s.fade) / 100} !important`);
    if (s.size && s.size !== 100) out.push(`font-size: ${s.size}% !important`);
    return out;
}

export function sectionsCss(styles: Styles = {}, fallback: string[]) {
    const css: string[] = [];
    for (const [id, s] of Object.entries(styles)) {
        const part = SECTIONS[id];
        if (!part || !s) continue;
        const all = [part.at, part.live && LIVE + part.live].filter(Boolean).map(x => `html:not(#_):not(#_):not(#_) ${x}`), at = all.join(", ");
        if (s.hide && part.hide) { css.push(`${at} { display: none !important; }`); continue; }
        const rules = rulesOf(s, fallback);
        if (s.font) rules.push(`--font-primary: "${s.font}", sans-serif !important`, `--font-display: "${s.font}", sans-serif !important`, `--font-headline: "${s.font}", sans-serif !important`, `font-family: "${s.font}", sans-serif !important`);
        if (s.ink) rules.push(...["text-default", "text-strong", "text-subtle", "text-muted", "channels-default", "interactive-text-default", "interactive-text-hover", "interactive-text-active"].map(n => `--${n}: ${s.ink} !important`), `color: ${s.ink} !important`);
        if (rules.length) css.push(`${at} { ${rules.join("; ")}; }`);
        // Discord's own words inside take their size from themselves, not from around them
        if (s.size && s.size !== 100) css.push(`${all.map(a => `${a} :is([class*="name_"], [class*="text-"], [class*="label_"])`).join(", ")} { font-size: ${(s.size / 100).toFixed(2)}rem !important; }`);
        // An edge set here takes the place of the panel's own line and its animated outline
        if (s.line && (id === "channels" || id === "chat")) css.push(`html:not(#_):not(#_) ${part.at}::after { box-shadow: none !important; }`);
        if (s.line) css.push(`${all.map(a => `${a} > .lunar-frame`).join(", ")} { display: none !important; }`);
    }
    return css;
}
/** Google fonts these styles need */
export const fontsIn = (styles: Styles = {}) => [...new Set(Object.values(styles).map(s => s?.font).filter(Boolean) as string[])];
