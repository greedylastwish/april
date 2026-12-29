/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { readColor } from "@utils/lunarColor";

import { clean } from "./clean";
import { ENTER, HOVER } from "./motion";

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
    middle?: string; at?: string; more?: string; moreColor?: string; moreSize?: number;
    weight?: number; space?: number; lead?: number; case?: string; slant?: boolean; glow?: string; glowColor?: string; glowSize?: number; edge?: number; edgeColor?: string;
    pad?: number; gap?: number; scale?: number; turnBy?: number;
    hover?: string; hoverForce?: number; enter?: string; enterTime?: number;
    corner?: string; cornerColor?: string; tone?: string;
}
export type Styles = Record<string, Style>;

const LIVE = ".lunar-live-stage ";
const MSG = 'li[id^="chat-messages-"]', TEXT = '[id^="message-content-"]', NAV = 'nav[class*="guilds_"]', ROWS = 'data-list-item-id';
/** Where it is in the picker */
export const AREAS = ["Big panels", "Lists", "Chat", "Inside messages", "Pop-ups and controls", "Friends and calls"] as const;
/** Name, where it is, icon, selector, and whether hiding it is safe. The small preview has the same id on its own copy */
export const SECTIONS: Record<string, { name: string; about: string; icon: string; at: string; hide?: true; area?: number; }> = {
    servers: { name: "Server list", about: "The strip of servers on the left", icon: "more", at: NAV },
    channels: { name: "Channel and DM list", about: "The panel next to the servers", icon: "panel", at: '[class*="sidebarList_"]' },
    chat: { name: "Chat", about: "The big panel with the messages", icon: "inbox", at: '[class*="page_"][data-collapsed]' },
    header: { name: "Top of the chat", about: "The channel's name and the buttons beside it", icon: "window", at: '[class*="page_"][data-collapsed] section[class*="themed_"]' },
    box: { name: "Message box", about: "Where you type", icon: "note", at: '[class*="channelTextArea_"]' },
    members: { name: "Member list", about: "On the right in servers", icon: "person", at: '[class*="membersWrap_"]', hide: true },
    account: { name: "Your account box", about: "Your name, microphone and headphones, bottom left", icon: "headphones", at: 'section[class*="panels_"]' },
    title: { name: "Title bar", about: "The thin strip at the very top", icon: "window", at: "[data-window-chrome]" },
    settings: { name: "Settings", about: "Discord's settings and april's own page", icon: "gear", at: ":is([data-lunar-settings], .fatal-window)" },
    settingsMenu: { name: "Settings menu", about: "The list of pages on the left of the settings", icon: "sliders", at: ':is(.fatal-side, [data-lunar-settings] [class*="sidebar_"])' },
    results: { name: "Search results", about: "The panel on the right after a search", icon: "search", at: '[class*="searchResultsWrap_"]' },

    rows: { area: 1, name: "Channel and DM rows", about: "Each line in those lists", icon: "sliders", at: ':is([class*="channel_"] > [class*="interactive_"], [class*="link_"]:has(> [class*="linkTop_"]))' },
    open: { area: 1, name: "The open channel or chat", about: "The row you're on", icon: "check", at: ':is([class*="interactiveSelected_"], [class*="modeSelected_"] [class*="link_"])' },
    categories: { area: 1, name: "Category names", about: "Above groups of channels", icon: "chevron", at: `[${ROWS}^="channels___"][aria-expanded]` },
    threads: { area: 1, name: "Threads in the list", about: "Under their channel", icon: "back", at: '[class*="sidebarList_"] ul[role="group"] li' },
    people: { area: 1, name: "Member rows", about: "Each person in the member list", icon: "person", at: `[${ROWS}^="members-"]` },
    folders: { area: 1, name: "Server folders", about: "Closed folders on the left", icon: "folder", at: `${NAV} [class*="folderButton_"]` },
    pings: { area: 1, name: "Ping numbers", about: "On servers and channels", icon: "bell", at: '[class*="numberBadge"]' },

    messages: { area: 2, name: "Messages", about: "The box each message sits in", icon: "inbox", at: `${MSG} > [class*="message_"]` },
    pointed: { area: 2, name: "The message you point at", about: "While your cursor is on it", icon: "pointer", at: `${MSG}:hover > [class*="message_"]` },
    pinged: { area: 2, name: "Messages that ping you", about: "The highlighted ones", icon: "bell", at: `${MSG} > [class*="mentioned_"]` },
    days: { area: 2, name: "Day lines", about: "The line with the date between messages", icon: "calendar", at: '[class*="chatContent_"] [role="separator"]:not([id="---new-messages-bar"])' },
    fresh: { area: 2, name: "New messages line", about: "Where you stopped reading", icon: "sparkle", at: '[id="---new-messages-bar"]' },
    bars: { area: 2, name: "Bars over the chat", about: "New messages, and jump to the newest", icon: "window", at: ':is([class*="newMessagesBar_"], [class*="jumpToPresentBar_"])' },
    replying: { area: 2, name: "Replying-to bar", about: "On top of the message box while you reply", icon: "back", at: '[class*="replyBar_"]' },
    typing: { area: 2, name: "Typing line", about: "Who's typing, under the message box", icon: "type", at: '[class*="typing_"]', hide: true },
    search: { area: 2, name: "Search box", about: "At the top of the chat", icon: "search", at: '[class*="searchBar_"] > [class*="inner_"]', hide: true },

    words: { area: 3, name: "Message text", about: "The words themselves. Names keep their own colors", icon: "type", at: `${MSG} ${TEXT}` },
    times: { area: 3, name: "Times", about: "Next to names", icon: "hourglass", at: `${MSG} time`, hide: true },
    mentions: { area: 3, name: "Mentions", about: "@people, @roles and #channels in text", icon: "person", at: `${TEXT} [class*="mention"]` },
    links: { area: 3, name: "Links", about: "In messages", icon: "link", at: `${TEXT} a` },
    replies: { area: 3, name: "Replied-to line", about: "The small line above a reply", icon: "back", at: `${MSG} [class*="repliedMessage"]`, hide: true },
    embeds: { area: 3, name: "Link previews", about: "Cards under links in chat", icon: "link", at: `${MSG} [class*="embedFull"]` },
    pictures: { area: 3, name: "Pictures and videos", about: "In chat", icon: "image", at: `${MSG} [class*="imageWrapper_"]` },
    files: { area: 3, name: "Files", about: "The box around a file", icon: "folder", at: `${MSG} [class*="fileWrapper_"]` },
    sounds: { area: 3, name: "Sounds and voice messages", about: "The player in chat", icon: "headphones", at: `${MSG} [class*="wrapperAudio_"]` },
    code: { area: 3, name: "Code blocks", about: "In messages", icon: "code", at: `${MSG} pre code` },
    inline: { area: 3, name: "Short code", about: "A word of code inside a sentence", icon: "code", at: `${TEXT} code:not(pre code)` },
    quotes: { area: 3, name: "Quotes", about: "Text after a >", icon: "note", at: `${TEXT} blockquote` },
    spoilers: { area: 3, name: "Spoilers", about: "Hidden text before you click it", icon: "hidden", at: `${TEXT} [class*="spoilerContent_"]` },
    reactions: { area: 3, name: "Reactions", about: "Under messages", icon: "sparkle", at: `${MSG} [class*="reaction_"]` },
    mine: { area: 3, name: "Reactions you added", about: "Your own", icon: "check", at: `${MSG} [class*="reactionMe"]` },
    polls: { area: 3, name: "Polls", about: "In chat", icon: "chart", at: `${MSG} [class*="pollContainer"]` },
    stickers: { area: 3, name: "Stickers", about: "In chat", icon: "star", at: `${MSG} [class*="stickerAsset"]` },

    menus: { area: 4, name: "Right-click menus", about: "And every other menu", icon: "chevron", at: '[role="menu"]' },
    choices: { area: 4, name: "Lines in menus", about: "Each choice", icon: "sliders", at: '[role="menu"] :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"])' },
    windows: { area: 4, name: "Small windows", about: "Questions and boxes that open on top. Profiles stay as they are", icon: "window", at: '[role="dialog"]:not(.fatal-window, [data-lunar-settings], .custom-user-profile-theme, .user-profile-sidebar, .user-profile-popout, .user-profile-modal-v2, .user-profile-embed, :has(.custom-user-profile-theme, .user-profile-sidebar, .user-profile-popout, .user-profile-modal-v2, .user-profile-embed))' },
    tips: { area: 4, name: "Tooltips", about: "Little labels when you point at things", icon: "info", at: '[class*="tooltip_"][class*="tooltipPrimary_"]' },
    notices: { area: 4, name: "Pop-up notices", about: "The ones april shows", icon: "bell", at: ".vc-notification-root" },
    buttons: { area: 4, name: "Main buttons", about: "Filled ones, in Discord and april", icon: "target", at: ':is(button[class*="lookFilled_"], .lunar-button-main)' },
    fields: { area: 4, name: "Text fields", about: "Boxes you type in, apart from the message box", icon: "note", at: ':is(input[class*="input"], .lunar-input)' },
    emoji: { area: 4, name: "Emoji, GIF and sticker picker", about: "Opens above the message box", icon: "star", at: '[id="emoji-picker-tab-panel"], [id="gif-picker-tab-panel"], [id="sticker-picker-tab-panel"]' },
    suggest: { area: 4, name: "Suggestions", about: "While you type @, # or :", icon: "sparkle", at: '[class*="autocomplete_"]' },
    jump: { area: 4, name: "Find a chat", about: "The box Ctrl+K opens", icon: "search", at: '[class*="quickswitcher_"]' },

    friends: { area: 5, name: "Friends page", about: "The list of friends", icon: "person", at: '[class*="peopleColumn_"]' },
    friend: { area: 5, name: "Each friend", about: "One line on that page", icon: "face", at: '[class*="peopleListItem_"]' },
    active: { area: 5, name: "Active Now", about: "Beside your friends", icon: "sparkle", at: '[class*="nowPlayingColumn_"]', hide: true },
    call: { area: 5, name: "Calls", about: "Behind everyone in a call", icon: "headphones", at: '[class*="callContainer_"]' },
    tiles: { area: 5, name: "People in calls", about: "Each tile", icon: "face", at: '[class*="callContainer_"] [class*="tile_"]' }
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
    fabric: ["Fabric", o => svg(8, 8, `<g fill='#fff' opacity='${o * 0.32}'><path d='M0 0h4v2H0ZM4 4h4v2H4Z'/><path d='M4 0h2v4H4ZM0 4h2v4H0Z' opacity='.5'/></g>`)],
    leather: ["Leather", noise("l", "0.12 0.14", 3, 220, "2.4 -0.95")],
    concrete: ["Concrete", noise("k", "0.35", 4, 260, "1.7 -0.6")],
    glass: ["Streaked glass", o => svg(160, 160, `<g fill='#fff' opacity='${o * 0.35}'><path d='M0 120L120 0h26L0 146ZM60 160L160 60v14L74 160ZM0 40L40 0h8L0 48Z'/></g>`)],
    scales: ["Scales", o => svg(28, 28, `<g fill='none' stroke='#fff' opacity='${o * 0.5}'><path d='M0 0a14 14 0 0 0 28 0M-14 14a14 14 0 0 0 28 0M14 14a14 14 0 0 0 28 0'/></g>`)],
    hexes: ["Hexagons", o => svg(28, 48, `<path d='M14 0v8L0 16v16l14 8v8M14 8l14 8v16l-14 8' fill='none' stroke='#fff' opacity='${o * 0.5}'/>`)],
    thorns: ["Thorns", o => svg(60, 40, `<g fill='none' stroke='#fff' stroke-width='1.3' opacity='${o * 0.6}'><path d='M0 20Q15 6 30 20T60 20'/><path d='M12 13l-3-8M26 16l5-7M42 27l-2 9M52 25l6 6'/></g>`)],
    roses: ["Roses", o => svg(72, 72, `<g fill='none' stroke='#fff' opacity='${o * 0.55}'><path d='M36 24a9 9 0 1 0 9 9 6 6 0 1 0-6 5 4 4 0 1 0-3-5'/><path d='M36 42v20M36 54q8-8 13-3-6 7-13 3M36 58q-8-8-13-3 6 7 13 3'/></g>`)],
    webs: ["Cobwebs", o => svg(90, 90, `<g fill='none' stroke='#fff' opacity='${o * 0.5}'><path d='M0 0L90 90M0 0L90 34M0 0L34 90M30 0Q29 11 27 11 24 24 11 27 11 29 0 30M60 0Q58 22 55 21 49 48 21 55 22 58 0 60'/></g>`)],
    slashes: ["Slashes", o => svg(80, 80, `<g fill='#fff' opacity='${o * 0.5}'><path d='M4 60L56 6 10 66ZM40 78L78 36 45 82Z'/></g>`)],
    plaid: ["Plaid", o => svg(48, 48, `<g fill='#fff' opacity='${o * 0.22}'><path d='M0 6h48v12H0ZM6 0h12v48H6Z'/><path d='M0 32h48v2H0ZM32 0h2v48h-2Z'/></g>`)],
    circuit: ["Circuits", o => svg(60, 60, `<g fill='none' stroke='#fff' opacity='${o * 0.55}'><path d='M0 15h18l9 9v18M60 45H42l-6-6V12M27 60V48M36 0v6'/><circle cx='27' cy='45' r='3'/><circle cx='36' cy='9' r='3'/></g>`)],
    own: ["My picture", () => "var(--lunar-own-texture, none)"],
    chains: ["Chains", o => svg(24, 36, `<g fill='none' stroke='#fff' stroke-width='1.6' opacity='${o * 0.55}'><rect x='8' y='3' width='8' height='17' rx='4'/><path d='M12 16v24M12-20v24'/></g>`)]
};
const LINES = { none: "None", solid: "Line", dashed: "Dashed", dotted: "Dotted", double: "Double", gradient: "Gradient", twin: "Two lines", inset: "Pressed in", outset: "Raised", glowline: "Neon line", top: "Only above", bottom: "Only below", left: "Only at the side" }, SHADOWS = { none: "None", soft: "Soft", hard: "Hard", glow: "Glow", inner: "Inside", layers: "Layers", lit: "Lit from above", under: "Glow below" };
const FILLS = { none: "Theme's own", plain: "One color", linear: "Gradient", radial: "Round gradient", conic: "Turning gradient", bands: "Hard bands", rings: "Rings" };
/** Where a round gradient starts from */
export const SPOTS: Record<string, [string, string]> = { top: ["Top", "50% 0"], middle: ["Middle", "50% 50%"], bottom: ["Bottom", "50% 100%"], left: ["Left", "0 50%"], right: ["Right", "100% 50%"], corner: ["Corner", "0 0"] };
/** One more thing on top of the fill */
export const MORE: Record<string, string> = { "": "Nothing", shine: "Shine", shade: "Shade below", fade: "Fade to a color", spot: "Spotlight", stripes: "Stripes" };
export const CASES: Record<string, string> = { "": "As written", uppercase: "CAPITALS", lowercase: "small letters", capitalize: "First Letters" };
export const GLOWS: Record<string, string> = { "": "None", soft: "Shadow", glow: "Glow", hard: "Hard shadow", two: "Split color" };
export const CORNERS: Record<string, string> = { "": "None", brackets: "Brackets", dots: "Dots", ticks: "Ticks", blades: "Blades" };
export const TONES: Record<string, [string, string]> = { "": ["As it is", ""], grey: ["No color", "grayscale(1)"], vivid: ["Stronger", "saturate(1.6)"], soft: ["Softer", "saturate(0.5)"], warm: ["Warm", "sepia(0.35) saturate(1.2)"], dim: ["Darker", "brightness(0.75)"], turned: ["Swapped", "hue-rotate(180deg)"] };
export { FILLS, LINES, SHADOWS };

export const isBig = (id: string) => !SECTIONS[id]?.area && id !== "box" && id !== "account";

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
            round: num(s.round, 0, 40), font: clean(typeof s.font === "string" ? s.font.slice(0, 60) : "") || undefined, size: num(s.size, 70, 150), ink: colorsOf(s.ink)[0], fade: num(s.fade, 0, 80),
            at: has(SPOTS, s.at) ? s.at : undefined, more: s.more && has(MORE, s.more) ? s.more : undefined, moreColor: colorsOf(s.moreColor)[0], moreSize: num(s.moreSize, 5, 100),
            weight: num(s.weight, 100, 900), space: num(s.space, -5, 30), lead: num(s.lead, 90, 220), case: s.case && has(CASES, s.case) ? s.case : undefined, slant: s.slant === true || undefined, glow: s.glow && has(GLOWS, s.glow) ? s.glow : undefined, glowColor: colorsOf(s.glowColor)[0], glowSize: num(s.glowSize, 1, 24), edge: num(s.edge, 0, 3), edgeColor: colorsOf(s.edgeColor)[0],
            pad: num(s.pad, 0, 40), gap: num(s.gap, 0, 40), scale: num(s.scale, 60, 150), turnBy: num(s.turnBy, -20, 20),
            hover: s.hover && has(HOVER, s.hover) ? s.hover : undefined, hoverForce: num(s.hoverForce, 20, 250), enter: s.enter && has(ENTER, s.enter) ? s.enter : undefined, enterTime: num(s.enterTime, 60, 900),
            corner: s.corner && has(CORNERS, s.corner) ? s.corner : undefined, cornerColor: colorsOf(s.cornerColor)[0], tone: s.tone && has(TONES, s.tone) ? s.tone : undefined,
            hide: s.hide === true && !!SECTIONS[id].hide || undefined
        };
        // Anything that keeps the graphics card busy, or moves, stays off the big panels
        if (isBig(id)) for (const k of ["tone", "hover", "hoverForce", "turnBy", "scale"] as const) delete o[k];
        const kept = Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined));
        if (Object.keys(kept).length) out[id] = kept;
    }
    return out;
}

/** Four small marks as plain backgrounds, so nothing is added to the page */
function cornersOf(kind: string, color: string): string[] {
    const mark = kind === "brackets" ? "<path d='M1 16V1h15' fill='none' stroke='C' stroke-width='2'/>" : kind === "dots" ? "<circle cx='7' cy='7' r='3' fill='C'/>" : kind === "ticks" ? "<path d='M2 2l9 9' stroke='C' stroke-width='2'/>" : "<path d='M0 0L20 0 5 5 0 20Z' fill='C'/>";
    return ([[0, "0 0"], [90, "100% 0"], [180, "100% 100%"], [270, "0 100%"]] as const).map(([turn, at]) => `${svg(22, 22, `<g transform='rotate(${turn} 11 11)'>${mark.replace("C", color)}</g>`)} ${at} / 22px 22px no-repeat`);
}
/** What one part's style comes down to. The page shows the same thing on its sample */
export function rulesOf(s: Style, fallback: string[]): string[] {
    const out: string[] = [], own = colorsOf(s.colors), stops = own.length ? own : fallback, layers: string[] = [], sizes: string[] = [];
    const see = (c: string) => s.solid === undefined || s.solid >= 100 ? c : `color-mix(in srgb, ${c} ${s.solid}%, transparent)`;
    if (s.texture && TEXTURES[s.texture]) { layers.push(TEXTURES[s.texture][1]((s.grain ?? 40) / 100)); sizes.push("repeat"); }
    const list = (stops.length > 1 ? stops : [stops[0], stops[0]]).map(see).join(", "), turn = s.turn ?? 135;
    const bands = (stops.length > 1 ? stops : [stops[0], stops[0]]).map((c, i, all) => `${see(c)} ${Math.round(i * 100 / all.length)}% ${Math.round((i + 1) * 100 / all.length)}%`).join(", ");
    const paint = s.fill === "plain" ? see(stops[0]) : s.fill === "linear" ? `linear-gradient(${turn}deg, ${list})` : s.fill === "radial" ? `radial-gradient(circle at ${SPOTS[s.at ?? "top"][1]}, ${list})` : s.fill === "conic" ? `conic-gradient(from ${turn}deg, ${list}, ${see(stops[0])})`
        : s.fill === "bands" ? `linear-gradient(${turn}deg, ${bands})` : s.fill === "rings" ? `repeating-radial-gradient(circle at ${SPOTS[s.at ?? "middle"][1]}, ${stops.map((c, i) => `${see(c)} ${i * 14}px ${(i + 1) * 14}px`).join(", ")})` : "";
    const over = s.moreColor ?? (s.more === "shine" || s.more === "spot" ? "#ffffff" : s.more === "shade" ? "#000000" : fallback[0]), much = s.moreSize ?? 30, mixed = `color-mix(in srgb, ${over} ${much}%, transparent)`;
    if (s.more === "shine") layers.unshift(`linear-gradient(${mixed}, transparent 45%)`);
    if (s.more === "shade") layers.unshift(`linear-gradient(transparent 40%, ${mixed})`);
    if (s.more === "fade") layers.unshift(`linear-gradient(90deg, ${mixed}, transparent)`);
    if (s.more === "spot") layers.unshift(`radial-gradient(circle at ${SPOTS[s.at ?? "top"][1]}, ${mixed}, transparent 60%)`);
    if (s.more === "stripes") layers.unshift(`repeating-linear-gradient(135deg, ${mixed} 0 6px, transparent 6px 14px)`);
    const spots = s.corner ? cornersOf(s.corner, s.cornerColor ?? fallback[0]) : [];
    layers.unshift(...spots);
    const border = s.line === "gradient" && colorsOf(s.lineColor);
    if (paint && s.fill !== "plain") layers.push(paint);
    if (paint) out.push(`background: ${[...layers, ...s.fill === "plain" ? [`linear-gradient(${paint}, ${paint})`] : []].join(", ")} !important`);
    else if (layers.length) out.push(...(spots.length
        ? [`background-image: ${layers.map(l => l.replace(/ [\d% ]+ \/ 22px 22px no-repeat$/, "")).join(", ")} !important`, `background-position: ${layers.map((_, i) => ["0 0", "100% 0", "100% 100%", "0 100%"][i] ?? "0 0").join(", ")} !important`, `background-size: ${layers.map((_, i) => i < 4 ? "22px 22px" : "auto").join(", ")} !important`, `background-repeat: ${layers.map((_, i) => i < 4 ? "no-repeat" : "repeat").join(", ")} !important`]
        : [`background-image: ${layers.join(", ")} !important`]));
    const width = s.lineWidth ?? 2, edge = colorsOf(s.lineColor)[0] ?? fallback[0], shadows: string[] = [];
    if (s.line === "none") out.push("border: 0 !important");
    else if (s.line === "gradient") {
        const two = border && border.length > 1 ? border : fallback;
        // border-image can't have round corners, so the two sides are drawn as inner lines that fade into each other
        shadows.push(`inset ${width}px ${width}px 0 -${width / 4}px ${two[0]}`, `inset -${width}px -${width}px 0 -${width / 4}px ${two[1] ?? two[0]}`);
        out.push("border: 0 !important");
    } else if (s.line === "twin") { shadows.push(`inset 0 0 0 ${width}px ${edge}`, `inset 0 0 0 ${width + 3}px transparent`, `inset 0 0 0 ${width + 4}px ${edge}80`); out.push("border: 0 !important"); }
    else if (s.line === "glowline") { shadows.push(`inset 0 0 0 ${width}px ${edge}`, `0 0 ${width * 5}px ${edge}99`, `inset 0 0 ${width * 5}px ${edge}55`); out.push("border: 0 !important"); }
    else if (s.line === "top" || s.line === "bottom" || s.line === "left") { shadows.push(`inset ${s.line === "left" ? `${width}px 0` : `0 ${s.line === "top" ? width : -width}px`} 0 ${edge}`); out.push("border: 0 !important"); }
    else if (s.line) out.push(`border: ${s.line === "double" ? Math.max(3, width) : width}px ${s.line} ${edge} !important`);
    const dark = s.shadowColor ?? (s.shadow === "glow" || s.shadow === "hard" ? fallback[0] : "#000000"), size = s.shadowSize ?? 12;
    if (s.shadow === "soft") shadows.push(`0 ${Math.round(size / 3)}px ${size}px ${dark}80`);
    if (s.shadow === "hard") shadows.push(`${Math.round(size / 3)}px ${Math.round(size / 3)}px 0 ${dark}`);
    if (s.shadow === "glow") shadows.push(`0 0 ${size}px ${dark}99`);
    if (s.shadow === "inner") shadows.push(`inset 0 0 ${size}px ${dark}99`);
    if (s.shadow === "layers") shadows.push(`0 1px 2px ${dark}66`, `0 ${Math.round(size / 4)}px ${Math.round(size / 2)}px ${dark}4d`, `0 ${Math.round(size / 1.5)}px ${size}px ${dark}33`);
    if (s.shadow === "lit") shadows.push(`inset 0 ${Math.max(1, Math.round(size / 8))}px 0 ${s.shadowColor ?? "#ffffff"}40`, `0 ${Math.round(size / 3)}px ${size}px #00000080`);
    if (s.shadow === "under") shadows.push(`0 ${Math.round(size / 1.6)}px ${size}px -${Math.round(size / 3)}px ${s.shadowColor ?? fallback[0]}cc`);
    if (shadows.length || s.shadow === "none") out.push(`box-shadow: ${shadows.join(", ") || "none"} !important`);
    if (s.round !== undefined) out.push(`border-radius: ${s.round}px !important`);
    if (s.fade) out.push(`opacity: ${(100 - s.fade) / 100} !important`);
    if (s.size && s.size !== 100) out.push(`font-size: ${s.size}% !important`);
    if (s.weight) out.push(`font-weight: ${s.weight} !important`);
    if (s.space) out.push(`letter-spacing: ${s.space / 100}em !important`);
    if (s.lead) out.push(`line-height: ${(s.lead / 100).toFixed(2)} !important`);
    if (s.case) out.push(`text-transform: ${s.case} !important`);
    if (s.slant) out.push("font-style: italic !important");
    const lamp = s.glowColor ?? (s.glow === "soft" || s.glow === "hard" ? "#000000" : fallback[0]), far = s.glowSize ?? 6;
    if (s.glow) out.push(`text-shadow: ${s.glow === "soft" ? `0 1px ${far}px ${lamp}` : s.glow === "glow" ? `0 0 ${far}px ${lamp}, 0 0 ${far * 2}px ${lamp}80` : s.glow === "hard" ? `${Math.ceil(far / 4)}px ${Math.ceil(far / 4)}px 0 ${lamp}` : `${Math.ceil(far / 5)}px 0 0 ${lamp}, -${Math.ceil(far / 5)}px 0 0 ${fallback[1] ?? lamp}`} !important`);
    if (s.edge) out.push(`-webkit-text-stroke: ${s.edge}px ${s.edgeColor ?? "#000000"} !important`, "paint-order: stroke fill !important");
    if (s.pad !== undefined) out.push(`padding: ${s.pad}px !important`);
    if (s.gap !== undefined) out.push(`margin-block: ${s.gap}px !important`);
    if (s.scale && s.scale !== 100) out.push(`zoom: ${s.scale / 100} !important`);
    if (s.turnBy) out.push(`rotate: ${s.turnBy}deg !important`);
    if (s.tone && TONES[s.tone]) out.push(`filter: ${TONES[s.tone][1]} !important`);
    return out;
}

export function sectionsCss(styles: Styles = {}, fallback: string[]) {
    const css: string[] = [];
    for (const [id, s] of Object.entries(styles)) {
        const part = SECTIONS[id];
        if (!part || !s) continue;
        const all = [part.at, `${LIVE}[data-part~="${id}"]`].map(x => `html:not(#_):not(#_):not(#_) ${x}`), at = all.join(", ");
        if (s.hide && part.hide) { css.push(`${at} { display: none !important; }`); continue; }
        const rules = rulesOf(isBig(id) ? { ...s, tone: undefined, turnBy: undefined, scale: undefined } : s, fallback);
        if (s.font) rules.push(`--font-primary: "${s.font}", sans-serif !important`, `--font-display: "${s.font}", sans-serif !important`, `--font-headline: "${s.font}", sans-serif !important`, `font-family: "${s.font}", sans-serif !important`);
        if (s.ink) rules.push(...["text-default", "text-strong", "text-subtle", "text-muted", "channels-default", "interactive-text-default", "interactive-text-hover", "interactive-text-active"].map(n => `--${n}: ${s.ink} !important`), `color: ${s.ink} !important`);
        if (rules.length) css.push(`${at} { ${rules.join("; ")}; }`);
        // Discord's own words inside take their size from themselves, not from around them
        if (s.size && s.size !== 100) css.push(`${all.map(a => `${a} :is([class*="name_"], [class*="text-"], [class*="label_"])`).join(", ")} { font-size: ${(s.size / 100).toFixed(2)}rem !important; }`);
        const calm = "@media (prefers-reduced-motion: no-preference)";
        const over = s.hover && !isBig(id) && HOVER[s.hover]?.[2]((s.hoverForce ?? 100) / 100);
        if (over) css.push(`${calm} { ${at} { transition: ${over.split(":")[0] === "animation" ? "none" : over.split(":")[0]} 0.16s ease-out; } ${all.map(a => `${a}:hover`).join(", ")} { ${over.split("; ").map(r => r.startsWith("--") ? r : `${r} !important`).join("; ")}; } }`);
        if (s.enter && ENTER[s.enter]) css.push(`@keyframes fatal-in-${id} { from { ${ENTER[s.enter][2]}; } }`, `${calm} { ${at} { animation: fatal-in-${id} ${s.enterTime ?? 220}ms ${ENTER[s.enter][3] ?? "cubic-bezier(0.2, 0.9, 0.3, 1)"} backwards !important; } }`);
        // An edge set here takes the place of the panel's own line and its animated outline
        if (s.line && (id === "channels" || id === "chat")) css.push(`html:not(#_):not(#_) ${part.at}::after { box-shadow: none !important; }`);
        if (s.line) css.push(`${all.map(a => `${a} > .lunar-frame`).join(", ")} { display: none !important; }`);
    }
    if (css.some(c => c.includes("fatal-hop"))) css.push("@keyframes fatal-hop { 45% { translate: 0 var(--hop); } }");
    if (css.some(c => c.includes("fatal-wobble"))) css.push("@keyframes fatal-wobble { 25% { rotate: var(--turn); } 60% { rotate: calc(var(--turn) * -0.7); } }");
    if (css.some(c => c.includes("fatal-pulse"))) css.push("@keyframes fatal-pulse { 45% { scale: var(--size); } }");
    return css;
}
/** Google fonts these styles need */
export const fontsIn = (styles: Styles = {}) => [...new Set(Object.values(styles).map(s => s?.font).filter(Boolean) as string[])];
