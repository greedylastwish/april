/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { FAMILIES } from "@utils/art/families.data";
import { contour, finishOf, paintedIcon } from "@utils/art/worlds";

import { MORE_LOOKS } from "./looks";

const NAV = 'nav[class*="guilds_"]';
/** Rows in the channel and DM lists. Their height is Discord's: it only draws the ones near the screen and works out where they go
    from that height. Any other height here makes the list move up and down by itself */
const ROW = '[class*="channel_"] > [class*="interactive_"], [data-list-item-id^="channels___"]';
const MSG = 'li[id^="chat-messages-"]';
const PANELS = ':is([class*="sidebarList_"], [class*="page_"][data-collapsed])';
/** The box that holds the lists and the chat next to each other */
const BODY = '[class*="content_"]:has(> [class*="sidebar_"][data-collapsed])';
const DAY = '[class*="chatContent_"] [role="separator"]:not([id="---new-messages-bar"])';
const CATEGORY = '[data-list-item-id^="channels___"][aria-expanded]';
const BOX = '[class*="channelTextArea_"]';
const NEW = '[id="---new-messages-bar"]';
/** Discord's own three moving boxes make room for one drawn shape. It only runs while something is loading */
const load = (shape: string) => `${SPIN} > * { display: none !important; } ${SPIN} { display: grid !important; place-items: center; } ${SPIN}::after { content: ""; box-sizing: border-box; ${shape} } @keyframes fatal-turn { to { transform: rotate(1turn); } } @keyframes fatal-dots { 33% { clip-path: inset(0 66% 0 0); } 66% { clip-path: inset(0 33% 0 0); } } @keyframes fatal-run { from { background-position: 100% 0; } to { background-position: -100% 0; } } @keyframes fatal-breathe { from { scale: 0.6; opacity: 0.4; } }`;
const SPIN = '[class*="spinner_"]:not(button *)';
const HOVER = "color-mix(in srgb, var(--lunar-a) 12%, transparent)";

/** One thing in Discord with a few looks to choose from. Each look is a name, what it does, and the CSS that does it */
export interface Part { title: string; about: string; page: "Layout" | "Details"; looks: [string, string, string, string][]; }

export const PARTS: Record<string, Part> = {
    // ---------- Layout ----------
    arrange: {
        title: "Whole layout", about: "One choice that moves and resizes the big parts of Discord", page: "Layout", looks: [
            ["mirror", "Mirrored", "Moves servers and channels to the right of the chat", `${BODY}, ${BODY} > [class*="sidebar_"] { direction: rtl; } ${BODY} > :not([class*="sidebar_"]), ${BODY} > [class*="sidebar_"] > * { direction: ltr; }`],
            ["compact", "Compact", "Shrinks messages, servers and the message box so more fits", `${MSG} { zoom: 0.92; } ${NAV} [class*="listItem_"] { zoom: 0.84; } [class*="channelTextArea_"] { zoom: 0.94; }`],
            ["spacious", "Spacious", "Adds room between messages and around panels", `${MSG}[id] > [class*="message_"] { padding-block: 9px !important; } [class*="channelTextArea_"] { margin-inline: 10px; } ${PANELS} { margin-inline: 4px 10px !important; } [class*="page_"][data-collapsed] { width: calc(100% - 14px) !important; height: calc(100% - 12px) !important; }`],
            ["focus", "Focus", "Fades both lists until you point at them. Nothing moves", `${NAV}, [class*="sidebarList_"], [class*="membersWrap_"] { opacity: 0.16; transition: opacity 0.18s ease-out; } :is(${NAV}, [class*="sidebarList_"], [class*="membersWrap_"]):is(:hover, :focus-within) { opacity: 1; }`],
            ["reader", "Reader", "Centers the chat in one narrow column", `${MSG}, [class*="chatContent_"] > form { width: 100%; max-width: 820px; margin-inline: auto; box-sizing: border-box; }`],
            ["minimal", "Minimal", "Hides channel signs, header borders and the member list", `[class*="linkTop_"] > [class*="iconContainer_"], [class*="membersWrap_"] { display: none !important; } [class*="page_"] section[class*="themed_"] { border-bottom-color: transparent !important; }`]
        ]
    },
    gaps: {
        title: "Space between panels", about: "Around the channel list and the chat", page: "Layout", looks: [
            ["none", "None", "Panels touch each other", `html:not(#_) ${PANELS} { margin-inline: 0 !important; margin-top: 0 !important; border-radius: 0 !important; } [class*="page_"][data-collapsed] { width: 100% !important; height: 100% !important; }`]
        ]
    },
    servers: {
        title: "Server list", about: "Size of the icons on the left", page: "Layout", looks: [
            ["small", "Small", "More servers at once", `${NAV} [class*="listItem_"] { zoom: 0.8; }`],
            ["large", "Large", "Easier to hit", `${NAV} [class*="listItem_"] { zoom: 1.14; }`],
            ["faded", "Faded", "Full color when you point at the list", `${NAV} [class*="listItem_"] { opacity: 0.45; transition: opacity 0.15s; } ${NAV}:is(:hover, :focus-within) [class*="listItem_"] { opacity: 1; }`]
        ]
    },
    icons: {
        title: "Server icon shape", about: "Pictures, letters and folders", page: "Layout", looks: [
            ["circle", "Circle", "Fully round", `${NAV} foreignObject { mask: none !important; } ${NAV} foreignObject :is(img, [class*="childWrapper_"], [class*="wrapper_"]) { border-radius: 50% !important; }`],
            ["square", "Square", "Hard corners", `${NAV} foreignObject { mask: none !important; } ${NAV} foreignObject :is(img, [class*="childWrapper_"], [class*="wrapper_"]) { border-radius: 2px !important; }`],
            ["leaf", "Leaf", "Two round corners", `${NAV} foreignObject { mask: none !important; } ${NAV} foreignObject :is(img, [class*="childWrapper_"], [class*="wrapper_"]) { border-radius: 60% 6px !important; }`]
        ]
    },
    channels: {
        title: "Channel and DM list", about: "How each row looks", page: "Layout", looks: [
            ["tight", "Small", "Smaller names and pictures", `:is(${ROW}), :is(${ROW}) [class*="name_"] { font-size: 14px !important; } [class*="privateChannels_"] [class*="avatar_"][class*="wrapper_"] { zoom: 0.75; }`],
            ["cards", "Cards", "A thin outline around each", `:is([class*="channel_"] > [class*="interactive_"], [class*="link_"]:has(> [class*="linkTop_"])) { border-radius: 10px !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lunar-a) 24%, transparent); }`],
            ["bar", "Side line", "A colored line marks what's open", `:is([class*="interactiveSelected_"], [class*="modeSelected_"] [class*="link_"]) { border-radius: 0 8px 8px 0 !important; box-shadow: inset 3px 0 0 var(--lunar-a) !important; }`],
            ["plain", "No icons", "Hides the # and speaker signs", '[class*="linkTop_"] > [class*="iconContainer_"] { display: none !important; }']
        ]
    },
    members: {
        title: "Member list", about: "On the right in servers", page: "Layout", looks: [
            ["slim", "Slim", "Pictures only until you point at it", '[class*="membersWrap_"] { width: 68px !important; min-width: 68px !important; transition: width 0.16s, min-width 0.16s; } [class*="membersWrap_"]:is(:hover, :focus-within) { width: 264px !important; min-width: 264px !important; } [class*="membersWrap_"]:not(:hover, :focus-within) > * { overflow-x: hidden !important; }'],
            ["names", "Names only", "No statuses or activities", '[class*="membersWrap_"] :is([class*="subText_"], [class*="activity_"]) { display: none !important; }'],
            ["none", "Hidden", "More room for chat", '[class*="membersWrap_"] { display: none !important; }']
        ]
    },
    messages: {
        title: "Messages", about: "Works with every theme", page: "Layout", looks: [
            ["cards", "Cards", "Each message in its own box", `${MSG} > [class*="message_"] { margin: 4px 12px !important; border-radius: 14px; background: color-mix(in srgb, var(--t-back, #111) 46%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lunar-a) 20%, transparent); }`],
            ["focus", "Focus", "Dims the rest while you point at one", `ol:has(${MSG}:hover) ${MSG}:not(:hover) { opacity: 0.42; } ${MSG} { transition: opacity 0.14s; }`],
            ["bar", "Colored bar", "A line down the side", `${MSG} > [class*="message_"] { box-shadow: inset 3px 0 0 color-mix(in srgb, var(--lunar-a) 60%, transparent); }`],
            ["line", "Zebra", "Every other message is tinted", `${MSG}:nth-of-type(even) > [class*="message_"] { background: ${HOVER}; }`]
        ]
    },
    profiles: {
        title: "Profiles", about: "The card when you click someone", page: "Layout", looks: [
            ["quiet", "Quiet", "No profile effects or picture decorations", '[class*="profileEffects_"], :is(.custom-user-profile-theme, .user-profile-sidebar, .user-profile-popout, .user-profile-modal-v2, .user-profile-embed) [class*="avatarDecoration"] { display: none !important; }'],
            ["center", "Centered", "Name and details in the middle", ':is(.custom-user-profile-theme, .user-profile-sidebar, .user-profile-popout, .user-profile-modal-v2, .user-profile-embed) :is([class*="body_"], [class*="usernameRow_"], [class*="tags_"]) { text-align: center; justify-content: center; }']
        ]
    },
    // ---------- Details ----------
    select: {
        title: "What's open", about: "The channel, chat or page you're on. Every theme picks one, and this overrides it", page: "Details", looks: [
            ["pill", "Pill", "A soft filled capsule", ""], ["ring", "Ring", "A line all the way around", ""], ["bracket", "Brackets", "Only the four corners", ""], ["underline", "Underline", "One line below", ""], ["double", "Double rule", "Two fine lines", ""],
            ["notch", "Notch", "Filled, with cut corners", ""], ["invert", "Inverted", "Filled with your main color", ""], ["fade", "Fade", "Runs out to the right", ""], ["plate", "Plate", "Raised, with a lit top edge", ""]
        ]
    },
    hover: {
        title: "Pointing at a row", about: "Channels, chats and members", page: "Details", looks: [
            ["tint", "Tint", "A light wash of color", `:is(${ROW}, [data-list-item-id^="members-"]):hover { background: color-mix(in srgb, var(--lunar-a) 16%, transparent) !important; } :is(${ROW}, [data-list-item-id^="members-"]):hover::after { opacity: 0 !important; }`],
            ["nudge", "Nudge", "It slides over a little", `:is(${ROW}) { transition: transform 0.14s ease-out; } :is(${ROW}):hover { transform: translateX(4px); } :is(${ROW}):hover::after { opacity: 0 !important; }`],
            ["rule", "Rule", "A line below", `:is(${ROW}):hover { border-radius: 0 !important; background: linear-gradient(var(--lunar-a) 0 0) 8px 100% / calc(100% - 16px) 1px no-repeat !important; } :is(${ROW}):hover::after { opacity: 0 !important; }`],
            ["none", "Nothing", "Rows stay as they are", `:is(${ROW}, [data-list-item-id^="members-"]):hover { background: none !important; } :is(${ROW}, [data-list-item-id^="members-"]):hover::after { opacity: 0 !important; }`]
        ]
    },
    dividers: {
        title: "Day dividers", about: "The line with the date between messages", page: "Details", looks: [
            ["fade", "Fade", "Strong in the middle, gone at the ends", `${DAY} { position: relative; border-top-color: transparent !important; } ${DAY}::before { content: ""; position: absolute; left: 0; right: 0; top: -1px; height: 2px; background: linear-gradient(90deg, transparent, var(--lunar-a) 35% 65%, transparent); } ${DAY} span { position: relative; }`],
            ["double", "Double", "Two fine rules", `${DAY} { border-top: 3px double var(--lunar-a) !important; }`],
            ["dots", "Dotted", "A row of small dots", `${DAY} { position: relative; border-top-color: transparent !important; } ${DAY}::before { content: ""; position: absolute; left: 0; right: 0; top: -2px; height: 4px; background: radial-gradient(circle at 4px 2px, var(--lunar-a) 1.2px, transparent 1.6px) 0 0 / 9px 4px repeat-x; } ${DAY} span { position: relative; }`],
            ["none", "Date only", "No line at all", `${DAY} { border-top-color: transparent !important; }`]
        ]
    },
    headers: {
        title: "Category names", about: "Above groups of channels", page: "Details", looks: [
            ["rule", "Ruled", "A thin line below each", `${CATEGORY} { border-bottom: 1px solid color-mix(in srgb, var(--lunar-a) 45%, transparent); }`],
            ["caps", "Spaced capitals", "Small, wide letters", `${CATEGORY} [class*="name_"] { text-transform: uppercase; letter-spacing: 0.09em; font-size: 11px !important; }`],
            ["color", "In your color", "And a little bolder", `${CATEGORY} [class*="name_"] { color: var(--lunar-a) !important; font-weight: 700; }`]
        ]
    },
    input: {
        title: "Message box", about: "Where you type", page: "Details", looks: [
            ["line", "Line", "Only a line below", `html:not(#_):not(#_) ${BOX} { border-radius: 0 !important; background: none !important; box-shadow: inset 0 -2px 0 var(--lunar-a) !important; border-color: transparent !important; } ${BOX} > .lunar-frame { display: none; }`],
            ["pill", "Pill", "Fully round ends", `html:not(#_):not(#_) ${BOX} { border-radius: 28px !important; }`],
            ["inset", "Inset", "Pressed into the page", `html:not(#_):not(#_) ${BOX} { background: color-mix(in srgb, var(--t-back, #000) 62%, transparent) !important; box-shadow: inset 0 2px 7px rgb(0 0 0 / 45%) !important; }`]
        ]
    },
    badges: {
        title: "Ping numbers", about: "On servers and channels", page: "Details", looks: [
            ["square", "Square", "Almost no rounding", '[class*="numberBadge"] { border-radius: 4px !important; }'],
            ["outline", "Outlined", "Hollow, with a colored edge", 'html:not(#_):not(#_) [class*="numberBadge"] { color: var(--t-text, #fff) !important; background: var(--t-back, #111) !important; box-shadow: inset 0 0 0 1.5px var(--lunar-ping, #ff2e4c) !important; }'],
            ["dot", "Dot", "No number, only a dot", 'html:not(#_):not(#_) [class*="numberBadge"] { width: 11px !important; min-width: 11px !important; height: 11px !important; font-size: 0 !important; }']
        ]
    },
    window: {
        title: "Window buttons", about: "Minimize, maximize and close", page: "Details", looks: [
            ["dots", "Dots", "Three colored circles. The signs show when you point at them", '[class*="winButton_"] { position: relative; } [class*="winButton_"] svg { opacity: 0; transition: opacity 0.12s; } [class*="winButton_"]:hover svg { opacity: 1; } [class*="winButton_"]::before { content: ""; position: absolute; inset: 0; width: 12px; height: 12px; margin: auto; border-radius: 50%; background: #e0a93c; } [class*="winButton_"]:nth-child(2)::before { background: #54b36a; } [class*="winButtonClose_"]:is(*, :nth-child(n))::before { background: #e2605a; } [class*="winButton_"]:hover { background: none !important; } [class*="winButton_"] svg { position: relative; color: #1a1a1a; scale: 0.6; }'],
            ["quiet", "Quiet", "Faint until you point at them", '[class*="winButtons_"] { opacity: 0.3; transition: opacity 0.14s; } [class*="winButtons_"]:hover { opacity: 1; }']
        ]
    },
    menus: {
        title: "Right-click menus", about: "And every other menu", page: "Details", looks: [
            ["tight", "Tight", "Shorter rows", '[role="menu"] :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]) { min-height: 24px !important; padding-block: 3px !important; font-size: 13px; }'],
            ["roomy", "Roomy", "Bigger rows", '[role="menu"] :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]) { min-height: 40px !important; font-size: 15px; }'],
            ["bar", "Side line", "A colored line marks the row", '[role="menu"] :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]):is(:hover, [class*="focused_"]) { border-radius: 0 6px 6px 0 !important; box-shadow: inset 3px 0 0 var(--lunar-a); }']
        ]
    },
    tips: {
        title: "Tooltips", about: "The little labels when you point at things", page: "Details", looks: [
            ["color", "Colored", "Filled with your main color", '[class*="tooltip_"] { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; } [class*="tooltip_"] * { color: inherit !important; } [class*="tooltipPointer_"] { border-top-color: var(--lunar-a) !important; }'],
            ["small", "Small", "Shorter and quieter", '[class*="tooltip_"] { font-size: 12px !important; border-radius: 5px !important; } [class*="tooltip_"] [class*="tooltipContent_"] { padding: 3px 7px !important; } [class*="tooltipPointer_"] { display: none !important; }'],
            ["pill", "Pill", "Round ends", '[class*="tooltip_"] { border-radius: 99px !important; } [class*="tooltipPointer_"] { display: none !important; }']
        ]
    },
    scroll: {
        title: "Scrollbars", about: "Everywhere in Discord", page: "Details", looks: [
            ["thin", "Thin", "A fine line", "::-webkit-scrollbar { width: 5px !important; height: 5px !important; } ::-webkit-scrollbar-thumb { border: 0 !important; border-radius: 5px !important; background: var(--lunar-a) !important; } ::-webkit-scrollbar-track { background: none !important; border: 0 !important; }"],
            ["blend", "Gradient", "Your two colors", "::-webkit-scrollbar { width: 10px !important; } ::-webkit-scrollbar-thumb { border: 0 !important; border-radius: 10px !important; background: linear-gradient(var(--lunar-a), var(--lunar-b)) !important; } ::-webkit-scrollbar-track { background: none !important; border: 0 !important; }"],
            ["block", "Block", "Wide with hard corners", "::-webkit-scrollbar { width: 15px !important; } ::-webkit-scrollbar-thumb { border: 0 !important; border-radius: 0 !important; background: var(--lunar-a) !important; } ::-webkit-scrollbar-track { border: 0 !important; border-radius: 0 !important; background: color-mix(in srgb, var(--lunar-a) 16%, transparent) !important; }"]
        ]
    },
    status: {
        title: "Status dots", about: "On profile pictures", page: "Details", looks: [
            ["pulse", "Breathing", "They slowly fade in and out", 'svg[class*="mask_"] rect[mask*="status"] { animation: lunar-status 2.6s steps(6) infinite alternate; } @keyframes lunar-status { to { opacity: 0.35; } } [data-lunar-now~="settings-open"] svg[class*="mask_"] rect { animation: none !important; } @media (prefers-reduced-motion: reduce) { svg[class*="mask_"] rect[mask*="status"] { animation: none; } }'],
            ["none", "Hidden", "Just the picture", 'svg[class*="mask_"] rect[mask*="status"] { display: none; }']
        ]
    },
    emoji: {
        title: "Emoji in messages", about: "Next to text, and on their own", page: "Details", looks: [
            ["small", "Small", "Same height as text, never huge", `${MSG} img[class*="emoji"] { width: 1.2em !important; height: 1.2em !important; }`],
            ["big", "Big", "Twice the size", `${MSG} img[class*="emoji"] { width: 2.2em !important; height: 2.2em !important; } ${MSG} img[class*="jumboable"] { width: 4.6rem !important; height: 4.6rem !important; }`],
            ["pop", "Pop", "They grow when you point at them", `${MSG} img[class*="emoji"] { transition: transform 0.14s; } ${MSG} img[class*="emoji"]:hover { transform: scale(1.7); }`]
        ]
    },
    notes: {
        title: "Pop-up notices", about: "The ones april shows inside Discord", page: "Details", looks: [
            ["slim", "Slim", "One line high", '.vc-notification-root { min-height: 0 !important; width: 280px !important; } .vc-notification { padding: 8px 12px !important; } .vc-notification-icon { width: 24px !important; height: 24px !important; }'],
            ["glow", "Outlined", "A line in your main color", ".vc-notification-root { border-radius: 14px !important; box-shadow: inset 0 0 0 1.5px var(--lunar-a), 0 12px 30px rgb(0 0 0 / 40%) !important; }"]
        ]
    },
    loading: {
        title: "Loading animation", about: "While a page or picture loads", page: "Details", looks: [
            ["ring", "Ring", "A turning line in your color", load("width: 34px; height: 34px; border-radius: 50%; border: 3px solid color-mix(in srgb, var(--lunar-a) 25%, transparent); border-top-color: var(--lunar-a); animation: fatal-turn 0.8s linear infinite;")],
            ["dots", "Dots", "Three that light up in turn", load("width: 46px; height: 10px; background: radial-gradient(circle at 5px, var(--lunar-a) 5px, transparent 5.5px) 0 0 / 18px 10px; animation: fatal-dots 1.1s steps(1) infinite;")],
            ["blade", "Blossom", "A cherry blossom, turning", load("width: 44px; height: 44px; background: var(--lunar-a); -webkit-mask: var(--lunar-sword) center / contain no-repeat; animation: fatal-turn 1.4s cubic-bezier(0.6, 0, 0.3, 1) infinite;")],
            ["bar", "Bar", "A line that runs across", load("width: 90px; height: 3px; border-radius: 2px; background: linear-gradient(90deg, transparent, var(--lunar-a), transparent) 0 0 / 200% 100%; animation: fatal-run 1.1s linear infinite;")],
            ["pulse", "Diamond", "A tilted square that breathes", load("width: 22px; height: 22px; background: var(--lunar-a); rotate: 45deg; animation: fatal-breathe 1s ease-in-out infinite alternate;")],
            ["beat", "Pulse", "A dot that grows and shrinks", `${load("width: 26px; height: 26px; border-radius: 50%; background: var(--lunar-a); animation: al-pulse 0.9s ease-in-out infinite alternate;")} @keyframes al-pulse { from { scale: 0.35; opacity: 0.5; } }`],
            ["wave", "Wave", "Four dots that rise one after another", `${load("width: 58px; height: 26px; background: radial-gradient(circle, var(--lunar-a) 4px, transparent 4.6px) 0 0 / 10px 10px no-repeat, radial-gradient(circle, var(--lunar-a) 4px, transparent 4.6px) 14px 8px / 10px 10px no-repeat, radial-gradient(circle, var(--lunar-b) 4px, transparent 4.6px) 28px 16px / 10px 10px no-repeat, radial-gradient(circle, var(--lunar-b) 4px, transparent 4.6px) 42px 8px / 10px 10px no-repeat; animation: al-wave 1.2s linear infinite;")} @keyframes al-wave { 0%, 100% { background-position: 0 0, 14px 8px, 28px 16px, 42px 8px; } 25% { background-position: 0 8px, 14px 0, 28px 8px, 42px 16px; } 50% { background-position: 0 16px, 14px 8px, 28px 0, 42px 8px; } 75% { background-position: 0 8px, 14px 16px, 28px 8px, 42px 0; } }`],
            ["solid", "Spinner", "A solid shape that turns", load("width: 30px; height: 30px; border-radius: 50%; background: conic-gradient(from 0deg, transparent 15%, var(--lunar-a)); animation: fatal-turn 0.9s linear infinite;")],
            ["glint", "Sweep", "A light that travels along a line", `${load("width: 96px; height: 4px; border-radius: 3px; background: linear-gradient(90deg, transparent, #fff, transparent) -40px 0 / 40px 100% no-repeat, color-mix(in srgb, var(--lunar-a) 38%, transparent); animation: al-glint 1.2s ease-in-out infinite;")} @keyframes al-glint { to { background-position: 100px 0, 0 0; } }`],
            ["wavebar", "Wave bar", "A bar that bends like water", `${load("width: 88px; height: 14px; background: radial-gradient(circle at 50% 0, transparent 7px, var(--lunar-a) 7.5px 9.5px, transparent 10px) 0 0 / 22px 14px repeat-x, radial-gradient(circle at 50% 100%, transparent 7px, var(--lunar-b) 7.5px 9.5px, transparent 10px) 11px 0 / 22px 14px repeat-x; animation: al-wavebar 0.8s linear infinite;")} @keyframes al-wavebar { to { background-position: 22px 0, 33px 0; } }`],
            ["spark", "Sparks", "Small lights that come and go", `${load("width: 44px; height: 44px; background: radial-gradient(circle, #fff 1.5px, var(--lunar-a) 2.5px, transparent 4px) 2px 5px / 14px 14px no-repeat, radial-gradient(circle, #fff 1.5px, var(--lunar-b) 2.5px, transparent 4px) 28px 2px / 14px 14px no-repeat, radial-gradient(circle, #fff 1.5px, var(--lunar-a) 2.5px, transparent 4px) 17px 26px / 14px 14px no-repeat; animation: al-spark 1.2s steps(1) infinite;")} @keyframes al-spark { 0% { background-size: 14px 14px, 0 0, 0 0; } 25% { background-size: 14px 14px, 14px 14px, 0 0; } 45% { background-size: 0 0, 14px 14px, 14px 14px; } 65% { background-size: 14px 14px, 0 0, 14px 14px; } 85% { background-size: 0 0, 0 0, 14px 14px; } }`],
            ["bounce", "Bounce", "A ball that bounces", `${load("width: 14px; height: 14px; border-radius: 50%; background: var(--lunar-a); animation: al-bounce 0.5s cubic-bezier(0.3, 0, 0.7, 0.4) infinite alternate;")} @keyframes al-bounce { from { translate: 0 -16px; } 90% { scale: 1; } to { translate: 0 14px; scale: 1.25 0.75; } }`],
            ["orbit", "Orbit", "Three dots around an empty middle", `${load("width: 40px; height: 40px; background: radial-gradient(circle, var(--lunar-a) 4.5px, transparent 5px) 50% 0 / 12px 12px no-repeat, radial-gradient(circle, var(--lunar-b) 4px, transparent 4.5px) 4% 82% / 12px 12px no-repeat, radial-gradient(circle, var(--lunar-a) 3px, transparent 3.5px) 96% 82% / 12px 12px no-repeat; animation: fatal-turn 1.1s linear infinite;")}`],
            ["double", "Double ring", "Two rings that turn against each other", `${load("width: 40px; height: 40px; border-radius: 50%; background: conic-gradient(var(--lunar-a) 0 25%, transparent 0 50%, var(--lunar-a) 0 75%, transparent 0); mask: radial-gradient(circle, #000 9px, transparent 9.5px 15px, #000 15.5px); animation: fatal-turn 1.2s linear infinite;")}`],
            ["ripple", "Ripple", "A circle that spreads and fades", `${load("width: 44px; height: 44px; border-radius: 50%; border: 3px solid var(--lunar-a); animation: al-ripple 1.2s ease-out infinite;")} @keyframes al-ripple { from { scale: 0.1; opacity: 1; } to { scale: 1; opacity: 0; } }`],
            ["flow", "Gradient flow", "Your two colors run through a bar", `${load("width: 96px; height: 7px; border-radius: 9px; background: linear-gradient(90deg, var(--lunar-a), var(--lunar-b), var(--lunar-a)) 0 0 / 200% 100%; animation: al-flow 1.2s linear infinite;")} @keyframes al-flow { to { background-position: -200% 0; } }`],
            ["eq", "Equalizer", "Five bars, like music", `${load("width: 44px; height: 32px; --e: linear-gradient(var(--lunar-a) 0 0); background: var(--e) 0 100% / 6px 30% no-repeat, var(--e) 25% 100% / 6px 80% no-repeat, var(--e) 50% 100% / 6px 50% no-repeat, var(--e) 75% 100% / 6px 95% no-repeat, var(--e) 100% 100% / 6px 40% no-repeat; animation: al-eq 0.9s ease-in-out infinite alternate;")} @keyframes al-eq { 33% { background-size: 6px 90%, 6px 35%, 6px 100%, 6px 45%, 6px 75%; } 66% { background-size: 6px 50%, 6px 100%, 6px 30%, 6px 80%, 6px 95%; } to { background-size: 6px 80%, 6px 55%, 6px 85%, 6px 25%, 6px 60%; } }`],
            ["squares", "Squares", "Four that light up in turn", `${load("width: 32px; height: 32px; background: conic-gradient(from 0deg, var(--lunar-a) 25%, color-mix(in srgb, var(--lunar-a) 35%, transparent) 0 50%, color-mix(in srgb, var(--lunar-a) 18%, transparent) 0 75%, color-mix(in srgb, var(--lunar-a) 60%, transparent) 0); mask: linear-gradient(#000 0 0) 0 0 / 14px 14px no-repeat, linear-gradient(#000 0 0) 100% 0 / 14px 14px no-repeat, linear-gradient(#000 0 0) 0 100% / 14px 14px no-repeat, linear-gradient(#000 0 0) 100% 100% / 14px 14px no-repeat; animation: fatal-turn 1.2s steps(4) infinite;")}`],
            ["flip", "Flip", "A tile that turns over", `${load("width: 28px; height: 28px; border-radius: 5px; background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)); animation: al-flip 1.4s ease-in-out infinite;")} @keyframes al-flip { 0% { transform: perspective(90px); } 50% { transform: perspective(90px) rotateX(180deg); } 100% { transform: perspective(90px) rotateX(180deg) rotateY(180deg); } }`],
            ["morph", "Morph", "Circle, drop, square and back", `${load("width: 32px; height: 32px; background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)); animation: al-morph 2.4s ease-in-out infinite;")} @keyframes al-morph { 0%, 100% { border-radius: 50%; rotate: 0deg; } 33% { border-radius: 50% 50% 50% 4px; rotate: 90deg; } 66% { border-radius: 5px; rotate: 180deg; } }`],
            ["glow", "Breathing", "A glow that swells", `${load("width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(closest-side, var(--lunar-a), color-mix(in srgb, var(--lunar-a) 45%, transparent) 40%, transparent); animation: al-glow 1.4s ease-in-out infinite alternate;")} @keyframes al-glow { from { scale: 0.55; opacity: 0.45; } }`],
            ["moon", "Orbiting ring", "A light that circles a ring", `${load("width: 40px; height: 40px; border-radius: 50%; background: radial-gradient(circle, #fff 3px, var(--lunar-a) 4px, transparent 6px) 50% 0 / 12px 12px no-repeat, radial-gradient(closest-side, transparent 72%, color-mix(in srgb, var(--lunar-a) 40%, transparent) 74% 80%, transparent 82%) 50% 50% / 100% 100% no-repeat; animation: fatal-turn 1.3s linear infinite;")}`],
            ["fill", "Fill", "A bar that fills from the left", `${load("width: 92px; height: 7px; border-radius: 9px; background: linear-gradient(var(--lunar-a) 0 0) 0 0 / 0 100% no-repeat, color-mix(in srgb, var(--lunar-a) 22%, transparent); animation: al-fill 1.6s cubic-bezier(0.5, 0, 0.3, 1) infinite;")} @keyframes al-fill { 80%, to { background-size: 100% 100%, auto; } }`]
        ]
    },
    picks: {
        title: "Pictures on servers", about: "More shapes for the icons on the left", page: "Layout", looks: ([["diamond", "Diamond", "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)"], ["hex", "Hexagon", "polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)"], ["shield", "Shield", "polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)"], ["cut", "Cut corners", "polygon(22% 0, 100% 0, 100% 78%, 78% 100%, 0 100%, 0 22%)"], ["slant", "Slanted", "polygon(16% 0, 100% 0, 84% 100%, 0 100%)"], ["arch", "Arch", "inset(0 round 50% 50% 8px 8px)"]] as const).map(([id, name, shape]) => [id, name, "Hides the parts outside", `${NAV} foreignObject { mask: none !important; } ${NAV} foreignObject :is(img, [class*="childWrapper_"]) { border-radius: 0 !important; clip-path: ${shape}; }`])
    },
    fresh: {
        title: "New messages line", about: "Where you stopped reading", page: "Details", looks: [
            ["color", "In your color", "Instead of red", `${NEW} { border-color: var(--lunar-a) !important; } ${NEW} span { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; }`],
            ["glow", "Glowing", "Easy to find", `${NEW} { border-color: var(--lunar-a) !important; box-shadow: 0 0 12px 1px var(--lunar-a); } ${NEW} span { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; }`],
            ["dashed", "Dashed", "Cut into pieces", `${NEW} { border-top-style: dashed !important; border-top-width: 2px !important; }`],
            ["quiet", "Quiet", "Thin and faded", `${NEW} { opacity: 0.45; }`]
        ]
    },
    mentions: {
        title: "Mentions", about: "@people and #channels in messages", page: "Details", looks: [
            ["plain", "Only colored", "No box behind", '[id^="message-content-"] [class*="mention"] { background: none !important; padding: 0 !important; font-weight: 600; }'],
            ["outline", "Outlined", "A thin line around", '[id^="message-content-"] [class*="mention"] { background: none !important; box-shadow: inset 0 0 0 1px currentColor; border-radius: 6px; }'],
            ["pill", "Pill", "Round and filled", '[id^="message-content-"] [class*="mention"] { border-radius: 99px !important; padding-inline: 8px !important; }'],
            ["under", "Underlined", "Like a link", '[id^="message-content-"] [class*="mention"] { background: none !important; border-radius: 0 !important; border-bottom: 2px solid currentColor; }']
        ]
    },
    pings: {
        title: "Messages that ping you", about: "How they stand out", page: "Details", looks: [
            ["wash", "Washed", "In your color, all the way across", `${MSG} > [class*="mentioned_"] { background: linear-gradient(90deg, color-mix(in srgb, var(--lunar-a) 34%, transparent), color-mix(in srgb, var(--lunar-a) 8%, transparent)) !important; }`],
            ["frame", "Framed", "A line around", `${MSG} > [class*="mentioned_"] { background: none !important; box-shadow: inset 0 0 0 1.5px var(--lunar-a) !important; border-radius: 8px; }`],
            ["bar", "Thick bar", "At the side only", `${MSG} > [class*="mentioned_"] { background: none !important; box-shadow: inset 5px 0 0 var(--lunar-a) !important; }`]
        ]
    },
    groups: {
        title: "Room between people", about: "When someone else starts talking", page: "Layout", looks: [
            ["none", "None", "Everything close together", `${MSG} > [class*="groupStart"] { margin-top: 2px !important; }`],
            ["wide", "Wide", "Easier to tell apart", `${MSG} > [class*="groupStart"] { margin-top: 30px !important; }`],
            ["line", "A line", "Thin, above the first message", `${MSG}:has(> [class*="groupStart"]) { border-top: 1px solid color-mix(in srgb, var(--lunar-a) 26%, transparent); }`]
        ]
    },
    media: {
        title: "Pictures in chat", about: "Corners and edges", page: "Details", looks: [
            ["frame", "Framed", "A line in your color", `${MSG} [class*="imageWrapper_"] { box-shadow: 0 0 0 2px var(--lunar-a); }`],
            ["photo", "Photo print", "White edges, like a polaroid", `${MSG} [class*="imageWrapper_"] { box-shadow: 0 0 0 7px #f4f2ee, 0 0 0 8px #0003, 0 8px 20px 6px #0006; margin: 10px; border-radius: 1px !important; }`],
            ["cut", "Cut corners", "Two corners gone", `${MSG} [class*="imageWrapper_"] { clip-path: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px); border-radius: 0 !important; }`],
            ["grey", "Black and white", "Color when you point at them", `${MSG} [class*="imageWrapper_"] { filter: grayscale(1); } ${MSG} [class*="imageWrapper_"]:hover { filter: none; }`]
        ]
    },
    quotes: {
        title: "Quotes", about: "Text after a >", page: "Details", looks: [
            ["card", "Card", "In its own box", '[id^="message-content-"] blockquote { padding: 6px 12px !important; border-radius: 8px; background: color-mix(in srgb, var(--lunar-a) 13%, transparent); }'],
            ["slant", "Slanted", "Like a printed quote", '[id^="message-content-"] blockquote { font-style: italic; opacity: 0.85; }']
        ]
    },
    motion: {
        title: "Discord's own animations", about: "Menus, windows and buttons", page: "Details", looks: [
            ["quick", "Quick", "Twice as fast", '#app-mount :is([class*="layer_"], [role="menu"], [role="dialog"]), #app-mount button { animation-duration: 0.08s !important; transition-duration: 0.06s !important; }'],
            ["none", "None", "Everything changes at once", '#app-mount :is([class*="layer_"], [role="menu"], [role="dialog"], button, a, [class*="interactive_"]) { animation-duration: 0.001s !important; transition-duration: 0s !important; }']
        ]
    }
};

for (const [id, more] of Object.entries(MORE_LOOKS)) PARTS[id].looks.push(...more);
// While an element has a scrollbar color or width of its own, the browser ignores every other way to draw it
for (const look of PARTS.scroll.looks) if (look[0] !== "none") look[3] = `:is(html, html *) { scrollbar-width: auto !important; scrollbar-color: auto !important; } ${look[3].replace(/(^|[ },])(:hover)?::-webkit/g, "$1:is(#_#_, *)$2::-webkit")}`;
/**
 * The same rules, for the small copies in april's own pages. They only reach into the copy they're meant for. Those copies
 * say data-id and data-role instead of id and role, so your text size and everything else you've changed leaves them alone
 */
export const sampleCss = (css: string, where: string) => {
    const frames: string[] = [], own = css.replace(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, k => { frames.push(k); return ""; });
    return `${frames.join("\n")} @scope (${where}) { ${own.replace(/#app-mount |:not\(button \*\)/g, "").replace(":is(html, html *)", "*").replace(/html(?=:not\(#_\))/g, ":scope").replace(/\[(role|id|data-list-item-id)(?=[\^~*$|]?=)/g, (_, name) => `[data-${name === "data-list-item-id" ? "item" : name}`)} }`;
};

export const partsCss = (chosen: Record<string, string> = {}) => Object.entries(chosen).map(([part, look]) => PARTS[part]?.looks.find(l => l[0] === look)?.[3] ?? "").filter(Boolean);

// ---------- Icons ----------
/** What Discord calls the button. The drawings are in utils/art, in this order */
export const LINES: [string][] = [
    ["Mute|Unmute"],
    ["Deafen|Undeafen"],
    ["User Settings"],
    ["Inbox"],
    ["Pinned Messages"],
    ["Threads"],
    ["Notification Settings"],
    ["Show Member List|Hide Member List|Show User Profile|Hide User Profile"],
    ["Start Voice Call"],
    ["Start Video Call|Turn On Camera|Turn Off Camera"],
    ["Add Friends to DM|Create Invite"],
    ["Select emoji|Open emoji picker"],
    ["Open GIF picker"],
    ["Open sticker picker"],
    ["Help"],
    ["Disconnect"],
    ["Share Your Screen|Stop Streaming"],
    ["Open Soundboard"]
];

/** Name, what it's like, and who drew the symbols. Every button keeps its usual symbol. The rest is in utils/art/worlds.ts */
export const PACKS: Record<string, [name: string, about: string, by: string]> = {
    outline: ["Outline", "Only the edge of each shape", "Phosphor Icons"],
    bold: ["Bold", "Solid and heavy", "Phosphor Icons"],
    pixel: ["Pixelated", "Placed pixel by pixel", "Pixelarticons by Gerrit Halfmann"],
    gradient: ["Theme gradient", "Your theme's two colors, or any two you pick", "Google Material Icons"],
    mono: ["Black and white", "Half of each", "Phosphor Icons"],
    rainbow: ["Rainbow", "Six colors, side by side", "Phosphor Icons"],
    animated: ["Animated", "White, and every one moves its own way", "Phosphor Icons"],
    neon: ["Neon", "Lit tubes that ring, turn and shake", "Lucide"],
    glitch: ["Glitched", "A signal that jumps", "Phosphor Icons"],
    gold: ["Gold", "Polished until it reflects", "Google Material Icons"],
    silver: ["Silver", "Polished until it reflects", "Google Material Icons"],
    bronze: ["Bronze", "Polished until it reflects", "Google Material Icons"],
    ruby: ["Ruby", "Cut like a gem", "Phosphor Icons"],
    emerald: ["Emerald", "Cut like a gem", "Phosphor Icons"],
    sapphire: ["Sapphire", "Cut like a gem", "Phosphor Icons"],
    amethyst: ["Amethyst", "Cut like a gem", "Phosphor Icons"],
    opal: ["Opal", "Milky, with every color in it", "Phosphor Icons"],
    glass: ["Glass", "Clear, with lit edges", "Phosphor Icons"],
    stars: ["Stars", "Yellow, full of sparkles", "Phosphor Icons"],
    hearts: ["Hearts", "Pink, full of small hearts", "Phosphor Icons"],
    cookies: ["Cookies", "Dough with chocolate chips", "Phosphor Icons"],
    garden: ["Garden", "Green, each with its own flower", "Phosphor Icons"],
    bunny: ["Bunny", "Soft, with long ears", "Phosphor Icons"],
    cat: ["Cat", "Grey, with pointed ears", "Phosphor Icons"],
    rain: ["Rain", "Wet, and dripping", "Phosphor Icons"],
    lunar: ["Lunar", "Moon rock, under a crescent", "Phosphor Icons"],
    heavenly: ["Heavenly", "White and gold, under a halo", "Phosphor Icons"],
    samurai: ["Samurai", "Lacquer and gold, before a red sun", "Ionicons"],
    graveyard: ["Graveyard", "Cracked stone, moss and grass", "Phosphor Icons"],
    crimson: ["Vampire", "Black, with a red edge that drips", "Phosphor Icons"],
    arcade: ["Arcade", "A sprite with a hard shadow", "Pixelarticons by Gerrit Halfmann"],
    origami: ["Origami", "Folded paper", "Ionicons"]
};
/** Packs that were taken out, and the one that's closest */
const MERGED: Record<string, string> = { emoji: "bold", solid: "bold", geometric: "bold", print: "bold", tiles: "bold", metal: "bold", line: "outline", regular: "outline", stencil: "outline", inline: "outline", sketch: "outline", duo: "gradient", ink: "graveyard", antique: "gold", gothic: "gold", bones: "graveyard", cute: "hearts", bakery: "cookies", beasts: "cat", sea: "rain", sky: "lunar" };
export const realPack = (id: string) => MERGED[id] ?? id;
/** Where the drawings of a pack are, if that isn't under its own name */
const DRAWN: Record<string, string> = { gradient: "stars", bold: "solid", animated: "solid" };
/** These take the color of the button, or a color of yours. The rest are painted */
const PLAIN: Record<string, [name: string, hex: string][]> = { outline: [["Icons", ""]], bold: [["Icons", ""]], pixel: [["Icons", ""]], animated: [["Icons", "#ffffff"]], gradient: [["From", ""], ["To", ""]] };
/** Every color of a pack. An empty one follows Discord or your theme until you pick one */
export const iconColors = (id: string): [name: string, hex: string][] => PLAIN[id] ?? finishOf(id)?.colors ?? [];
export type IconPaint = Record<string, string[]>;
/** What a button that's switched on looks like: the filled one from the same family */
const ON: Record<string, string> = { outline: "bold" };
/** How each button moves, in the order of LINES */
const MOVES = ["beat", "sway", "turn", "drop", "tilt", "hop", "ring", "sway", "shake", "nudge", "beat", "tilt", "nudge", "tilt", "hop", "shake", "rise", "beat"];
export const ICON_MOVES = [["", "As the pack has it"], ["hover", "When I point at one"], ["always", "Now and then"], ["none", "Never"]] as const;
const moves = (pack: string, move: string) => move || (["animated", "neon", "glitch"].includes(pack) ? "always" : "none");
/** The glitch jumps. It doesn't swing or ring */
const moving = (i: number, always: boolean, pack = "") => pack === "glitch" ? `april-icon-glitch ${always ? 4 : 1.2}s ${(i * 0.61 % 3).toFixed(2)}s steps(1) infinite` : always ? MOVES[i] === "turn" ? "fatal-icon-turn 9s linear infinite" : `fatal-icon-${MOVES[i]} 5s ${(i * 0.37 % 3).toFixed(2)}s ease-in-out infinite` : MOVES[i] === "turn" ? "fatal-icon-turn 1.6s linear infinite" : `fatal-icon-${MOVES[i]} 2s -0.02s ease-in-out infinite`;

const drawn = new Map<string, string>();
const svg = (box: string, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}'>${body}</svg>`)}")`;
const drawing = (i: number, pack: string, mine: string[] = []) => {
    const plain = pack in PLAIN, key = `${pack}${i}${plain ? "" : mine}`;
    let url = drawn.get(key);
    if (!url) {
        if (pack === "outline") {
            const [body, box] = contour(FAMILIES.solid[i]!).split(/\|(?=[^|]*$)/), [x, y, w, h] = box.split(" ").map(Number);
            url = svg(`${x - 8} ${y - 8} ${w + 16} ${h + 16}`, body);
        } else if (plain) {
            const [box, ...body] = FAMILIES[DRAWN[pack] ?? pack][i]!.split("|");
            url = svg(box, body.join("|"));
        } else url = svg(...paintedIcon(pack, i, mine));
        // While you drag a color there's a new set for every step
        if (drawn.size > 1500) drawn.clear();
        drawn.set(key, url);
    }
    return url;
};
/** What fills a pack that isn't painted */
const fill = (pack: string, mine: string[]) => iconColors(pack).length > 1 ? `linear-gradient(135deg, ${mine[0] || "var(--lunar-a)"}, ${mine[1] || "var(--lunar-b)"})` : mine[0] || iconColors(pack)[0]?.[1] || "currentColor";
export const iconStyle = (i: number, pack: string, on = false, paint: IconPaint = {}, move = ""): any => {
    pack = realPack(pack);
    const mine = paint[pack] ?? [], animation = moves(pack, move) === "always" ? moving(i, true, pack) : undefined, lit = paint.all?.[0] || "var(--lunar-a)";
    const picture = drawing(i, on ? ON[pack] ?? pack : pack, mine), at = "center / contain no-repeat";
    if (pack in PLAIN) return { WebkitMask: `${picture} ${at}`, mask: `${picture} ${at}`, background: on && iconColors(pack).length < 2 ? lit : fill(pack, mine), animation };
    return { background: `${picture} ${at}`, animation, filter: on ? `drop-shadow(0 0 4px ${lit})` : undefined };
};

export function iconsCss(pack: string, paint: IconPaint = {}, move = "") {
    pack = realPack(pack);
    if (!PACKS[pack]) return "";
    const plain = pack in PLAIN, mine = paint[pack] ?? [], [glow, slash] = paint.all ?? [], lit = glow || "var(--lunar-a)", when = moves(pack, move);
    // Starting with [aria-label] lets the browser skip everything without one, which is nearly the whole page
    const button = (labels: string) => `[aria-label]:is(button, [role="button"], [role="switch"]):is(${labels.split("|").map(l => `[aria-label="${l}"]`).join(", ")})`;
    const place = "#app-mount :is(section, form, [data-window-chrome])", every = `${place} ${button(LINES.map(([l]) => l).join("|"))}`, size = plain ? 20 : 25;
    const on = '[aria-checked="true"], [aria-pressed="true"], [aria-expanded="true"]', at = "var(--fatal-icon) center / contain no-repeat";
    // Each button only says which drawing it has. The rule that paints them is shared
    return `${every} { position: relative; } ${every} > * { opacity: 0 !important; }
${every}::after { content: ""; position: absolute; inset: 0; width: ${size}px; height: ${size}px; margin: auto; pointer-events: none; ${plain ? `mask: ${at}; background: ${fill(pack, mine)}` : `background: ${at}`}; transition: scale 0.16s cubic-bezier(0.2, 0.9, 0.3, 1.3), filter 0.16s ease-out, opacity 0.16s ease-out; }
${every}:hover::after { scale: 1.1; filter: brightness(1.14)${plain ? "" : " drop-shadow(0 1px 3px #0009)"}; }
${every}:active::after { scale: 0.92; }
${every}:is(${on})::after { ${plain && iconColors(pack).length < 2 ? `background: ${lit};` : `filter: drop-shadow(0 0 4px ${lit});`} }
${every}:is([disabled], [aria-disabled="true"])::after { opacity: 0.38; scale: 1; filter: grayscale(1); }
${LINES.map(([labels], i) => `${place} ${button(labels)} { --fatal-icon: ${drawing(i, pack, mine)}; }${ON[pack] ? ` ${place} ${button(labels)}:is(${on}) { --fatal-icon: ${drawing(i, ON[pack])}; }` : ""}${when === "none" ? "" : ` ${place} ${button(labels)}${when === "hover" ? ":hover" : ""}::after { animation: ${moving(i, when === "always", pack)}; }`}`).join("\n")}
${when === "none" ? "" : `body.lunar-away ${every}::after { animation-play-state: paused; } @media (prefers-reduced-motion: reduce) { ${every}::after { animation: none !important; } }`}
/* A line through it while you're muted or deafened */
#app-mount [aria-label]:is(button, [role="switch"]):is([aria-label="Unmute"], [aria-label="Undeafen"], [aria-label="Mute"][aria-checked="true"], [aria-label="Deafen"][aria-checked="true"])::before { content: ""; position: absolute; z-index: 1; inset: 0; width: 24px; height: 2.5px; margin: auto; rotate: -45deg; border-radius: 2px; background: ${slash || "#f0505a"}; pointer-events: none; }`;
}
