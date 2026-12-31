/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * More looks for the parts in parts.ts, one list for each. A look is a name, what it does and the CSS that does it. The
 * previews run that same CSS on a small copy of the part, so nothing here needs a drawing of its own
 */
type Look = [id: string, name: string, about: string, css: string];
const MSG = 'li[id^="chat-messages-"]', NAV = 'nav[class*="guilds_"]', LIST = '[class*="sidebarList_"]', PAGE = '[class*="page_"][data-collapsed]', PANELS = `:is(${LIST}, ${PAGE})`, SURE = "html:not(#_):not(#_)";
const MENU = `${SURE} [role="menu"]`, LINE = '[role="menu"] :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"])', ON = ':is(:hover, [class*="focused_"])';
const TIP = '[class*="tooltip_"]', ARROW = '[class*="tooltipPointer_"] { display: none !important; }';
const DAY = '[class*="chatContent_"] [role="separator"]:not([id="---new-messages-bar"])', BOX = `${SURE} [class*="channelTextArea_"]`, PIC = `${MSG} [class*="imageWrapper_"]`, EMOJI = `${MSG} img[class*="emoji"]`, BADGE = `${SURE} [class*="numberBadge"]`;
const CATEGORY = '[data-list-item-id^="channels___"][aria-expanded]', QUOTE = '[id^="message-content-"] blockquote', AT = '[id^="message-content-"] [class*="mention"]', NEWS = '[id="---new-messages-bar"]';
const ROW = ':is([class*="channel_"] > [class*="interactive_"], [class*="link_"]:has(> [class*="linkTop_"]))', MEMBER = '[data-list-item-id^="members-"]';
const a = (n: number) => `color-mix(in srgb, var(--lunar-a) ${n}%, transparent)`;
const b = (n: number) => `color-mix(in srgb, var(--lunar-b) ${n}%, transparent)`;
/** A little of the text's own color, so it works on dark and light */
const INK = (n: number) => `color-mix(in srgb, var(--text-default, #dbdee1) ${n}%, transparent)`;
const LIFTED = "color-mix(in srgb, var(--t-solid, #1f2026) 88%, var(--text-default, #dbdee1))", WIN = '[class*="winButton_"]', STILL = "@media (prefers-reduced-motion: reduce)";
const bar = (thumb: string, track = "none", size = 10, more = "") => `::-webkit-scrollbar { width: ${size}px !important; height: ${size}px !important; } ::-webkit-scrollbar-track { border: 0 !important; background: ${track} !important; } ::-webkit-scrollbar-thumb { border: 0 !important; ${thumb} } ${more}`;
const gap = (n: number, round = "") => `html:not(#_) ${LIST} { margin-right: ${n}px !important; ${round} } ${PAGE} { width: calc(100% - ${n}px) !important; height: calc(100% - ${n}px) !important; ${round} }`;

export const MORE_LOOKS: Record<string, Look[]> = {
    arrange: [
        ["hidelist", "Drawer", "The channel list folds away until you point at the left side", `[class*="sidebar_"][data-collapsed] ${LIST} { width: 26px !important; min-width: 0 !important; opacity: 0.35; transition: width 0.2s ease-out, opacity 0.2s ease-out; } [class*="sidebar_"][data-collapsed]:is(:hover, :focus-within) ${LIST} { width: 100% !important; opacity: 1; }`],
        ["membersleft", "Members first", "Puts the member list between the channels and the chat", '[class*="membersWrap_"] { order: -1; }'],
        ["cinema", "Cinema", "Big pictures and text, everything around them small", `${MSG} { zoom: 1.12; } ${NAV} [class*="listItem_"] { zoom: 0.78; } [class*="membersWrap_"] { display: none !important; } ${MSG} [class*="imageWrapper_"] { max-width: 100% !important; }`],
        ["island", "Islands", "Every panel floats on its own, with a shadow under it", `${gap(16, "border-radius: 22px !important; box-shadow: 0 14px 34px rgb(0 0 0 / 38%) !important;")} [class*="channelTextArea_"] { border-radius: 18px !important; }`],
        ["edge", "Edge to edge", "No gaps, no round corners, thin lines between panels", `html:not(#_) ${PANELS} { margin: 0 !important; border-radius: 0 !important; box-shadow: inset 1px 0 0 ${a(30)} !important; } ${PAGE} { width: 100% !important; height: 100% !important; }`],
        ["letter", "Letter", "Narrow and airy, with the pictures of people hidden", `${MSG}, [class*="chatContent_"] > form { width: 100%; max-width: 700px; margin-inline: auto; box-sizing: border-box; } ${MSG} [class*="contents_"] > img[class*="avatar_"] { display: none !important; } ${MSG}[id] > [class*="message_"] { padding-block: 8px !important; padding-left: 24px !important; }`],
        ["touch", "Easy to hit", "Bigger servers, a bigger message box and bigger buttons", `${NAV} [class*="listItem_"] { zoom: 1.12; } [class*="channelTextArea_"] { zoom: 1.14; } [class*="toolbar_"] { zoom: 1.12; }`],
        ["wide", "Wide", "More room for messages: no member list, and thin servers", `[class*="membersWrap_"] { display: none !important; } ${NAV} [class*="listItem_"] { zoom: 0.72; } ${NAV} { opacity: 0.7; } ${NAV}:hover { opacity: 1; }`]
    ],
    gaps: [
        ["tight", "Tight", "3 pixels", gap(3)], ["small", "Small", "6 pixels", gap(6)], ["normal", "Normal", "12 pixels", gap(12)], ["cozy", "Comfortable", "16 pixels", gap(16)], ["wider", "Wide", "20 pixels", gap(20)], ["huge", "Extra wide", "28 pixels", gap(28)],
        ["frame", "Framed", "8 pixels, and a line around each panel", `${gap(8)} html:not(#_) ${PANELS} { outline: 1.5px solid ${a(70)}; outline-offset: -1.5px; }`]
    ],
    servers: [
        ["tiny", "Tiny", "As many as fit", `${NAV} [class*="listItem_"] { zoom: 0.64; }`], ["huge", "Huge", "For big screens", `${NAV} [class*="listItem_"] { zoom: 1.32; }`],
        ["grey", "Black and white", "Color when you point at one", `${NAV} [class*="listItem_"] img { filter: grayscale(1); transition: filter 0.15s; } ${NAV} [class*="listItem_"]:hover img { filter: none; }`]
    ],
    channels: [
        ["pills", "Pills", "Every row has round ends", `${ROW} { border-radius: 99px !important; }`], ["blocks", "Blocks", "Each on its own tinted block", `${ROW} { border-radius: 6px !important; background: ${a(15)}; }`],
        ["mono", "Terminal", "Even letters, like a console", `:is(${ROW}, ${ROW} *) { font-family: Consolas, "Cascadia Mono", monospace !important; letter-spacing: -0.01em; }`], ["dim", "Dim", "Faded until you point at one", `${ROW} { opacity: 0.6; transition: opacity 0.14s; } ${ROW}:hover, [class*="modeSelected_"] ${ROW} { opacity: 1; }`]
    ],
    members: [
        ["cards", "Cards", "A box around each person", `${MEMBER} { border-radius: 10px !important; box-shadow: inset 0 0 0 1px ${a(26)}; }`], ["faces", "Bigger pictures", "Easier to tell apart", `${MEMBER} [class*="avatar_"] { scale: 1.16; }`],
        ["dim", "Dim", "Full color when you point at the list", '[class*="membersWrap_"] { opacity: 0.42; transition: opacity 0.16s; } [class*="membersWrap_"]:is(:hover, :focus-within) { opacity: 1; }']
    ],
    messages: [
        ["rail", "Rail", "A line runs down behind the pictures", `${MSG} { position: relative; } ${MSG}::before { content: ""; position: absolute; top: 0; bottom: 0; left: 35px; width: 2px; background: ${a(34)}; pointer-events: none; }`],
        ["lift", "Lift", "The one you point at comes forward", `${MSG} > [class*="message_"] { transition: transform 0.14s ease-out, box-shadow 0.14s; } ${MSG}:hover > [class*="message_"] { transform: translateX(5px); box-shadow: inset 3px 0 0 var(--lunar-a); }`],
        ["glass", "Glass", "Clear boxes with a bright top edge", `${MSG} > [class*="message_"] { margin: 3px 12px !important; border-radius: 12px; background: linear-gradient(rgb(255 255 255 / 9%), rgb(255 255 255 / 3%)); box-shadow: inset 0 1px 0 rgb(255 255 255 / 26%); }`],
        ["ruled", "Ruled paper", "A fine line below each", `${MSG} > [class*="message_"] { box-shadow: inset 0 -1px 0 ${a(24)}; }`], ["corner", "Brackets", "Four corners around each", `${MSG} > [class*="message_"] { margin: 5px 12px !important; --l: linear-gradient(${a(75)} 0 0); background: var(--l) 0 0 / 11px 1.5px, var(--l) 0 0 / 1.5px 11px, var(--l) 100% 0 / 11px 1.5px, var(--l) 100% 0 / 1.5px 11px, var(--l) 0 100% / 11px 1.5px, var(--l) 0 100% / 1.5px 11px, var(--l) 100% 100% / 11px 1.5px, var(--l) 100% 100% / 1.5px 11px; background-repeat: no-repeat; }`],
        ["full", "Full width", "A band across the whole chat", `${MSG} > [class*="message_"] { background: ${INK(4)}; box-shadow: inset 0 1px 0 ${INK(7)}; }`],
        ["bordered", "Bordered", "A thin line around each", `${MSG} > [class*="message_"] { margin: 5px 12px !important; border-radius: 10px; box-shadow: inset 0 0 0 1px ${INK(15)}; }`],
        ["floating", "Floating", "Cards with a soft shadow", `${MSG} > [class*="message_"] { margin: 7px 14px !important; border-radius: 12px; background: ${LIFTED}; box-shadow: 0 4px 12px rgb(0 0 0 / 30%); }`],
        ["accent", "Side accent", "A short round mark beside each", `${MSG} > [class*="message_"] { background: linear-gradient(var(--lunar-a) 0 0) 5px 50% / 3px calc(100% - 14px) no-repeat; border-radius: 3px; }`]
    ],
    hover: [
        ["glow", "Glow", "Lit from inside", `:is(${ROW}, ${MEMBER}):hover { background: radial-gradient(90% 160% at 0 50%, ${a(42)}, transparent) !important; }`], ["box", "Outline", "A line all the way around", `:is(${ROW}, ${MEMBER}):hover { background: none !important; box-shadow: inset 0 0 0 1.5px var(--lunar-a) !important; }`],
        ["fill", "Filled", "Your main color, solid", `:is(${ROW}, ${MEMBER}):hover, :is(${ROW}, ${MEMBER}):hover * { color: var(--lu-on, #111) !important; } :is(${ROW}, ${MEMBER}):hover { background: var(--lunar-a) !important; }`], ["edge", "Edge", "A thick line at the side", `:is(${ROW}, ${MEMBER}):hover { border-radius: 0 !important; background: linear-gradient(90deg, var(--lunar-a) 4px, ${a(12)} 4px) !important; }`]
    ],
    dividers: [
        ["pill", "Pill", "The date in a colored pill, no line", `${DAY} { border-top-color: transparent !important; } ${DAY} span { padding: 3px 12px !important; border-radius: 99px !important; color: var(--lu-on, #111) !important; background: var(--lunar-a) !important; }`],
        ["box", "Outlined date", "A line around the date", `${DAY} span { padding: 3px 10px !important; border-radius: 6px !important; box-shadow: inset 0 0 0 1px var(--lunar-a); }`], ["thick", "Thick", "Four pixels, in your two colors", `${DAY} { position: relative; border-top-color: transparent !important; } ${DAY}::before { content: ""; position: absolute; left: 0; right: 0; top: -2px; height: 4px; background: linear-gradient(90deg, var(--lunar-a), var(--lunar-b)); } ${DAY} span { position: relative; }`],
        ["dash", "Stitched", "Short pieces, like thread", `${DAY} { border-top: 2px dashed ${a(70)} !important; }`], ["wave", "Wave", "A line that rolls", `${DAY} { position: relative; border-top-color: transparent !important; } ${DAY}::before { content: ""; position: absolute; left: 0; right: 0; top: -4px; height: 7px; background: radial-gradient(circle at 8px 10px, transparent 7px, var(--lunar-a) 7.6px 8.8px, transparent 9.4px) 0 0 / 16px 7px repeat-x; } ${DAY} span { position: relative; }`]
    ],
    headers: [
        ["pill", "Pill", "Each on its own soft pill", `${CATEGORY} { border-radius: 99px; background: ${a(18)}; }`], ["center", "Centered", "In the middle", `${CATEGORY} [class*="name_"] { text-align: center; }`], ["big", "Big", "Like a chapter title", `${CATEGORY} [class*="name_"] { font-size: 17px !important; font-weight: 800 !important; }`],
        ["fade", "Faded line", "Runs out to the right", `${CATEGORY} { background: linear-gradient(90deg, ${a(38)}, transparent); border-radius: 6px 0 0 6px; }`]
    ],
    input: [
        ["glow", "Glowing", "Light around it", `${BOX} { box-shadow: 0 0 18px ${a(60)}, inset 0 0 0 1.5px var(--lunar-a) !important; }`], ["double", "Double line", "Two fine lines", `${BOX} { outline: 1px solid ${a(70)}; outline-offset: 3px; box-shadow: inset 0 0 0 1px var(--lunar-a) !important; }`],
        ["glass", "Glass", "Clear, with a bright top edge", `${BOX} { background: linear-gradient(rgb(255 255 255 / 13%), rgb(255 255 255 / 4%)) !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / 34%) !important; }`], ["cut", "Cut corners", "Two corners gone", `${BOX} { border-radius: 0 !important; clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px); }`],
        ["grad", "Gradient edge", "Your two colors around it", `${BOX} { border: 2px solid transparent !important; background: linear-gradient(var(--t-solid, #1b1b22) 0 0) padding-box, linear-gradient(90deg, var(--lunar-a), var(--lunar-b)) border-box !important; }`]
    ],
    badges: [
        ["glow", "Glowing", "Light around the number", `${BADGE} { box-shadow: 0 0 9px 1px var(--lunar-ping, #ff2e4c) !important; }`], ["mine", "My colors", "Your theme's gradient", `${BADGE} { color: var(--lu-on, #111) !important; background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)) !important; }`],
        ["tag", "Tag", "Cut like a price tag", `${BADGE} { padding-left: 8px !important; border-radius: 2px !important; clip-path: polygon(5px 0, 100% 0, 100% 100%, 5px 100%, 0 50%); }`], ["beat", "Beating", "Swells now and then", `${BADGE} { animation: fatal-badge 2.4s ease-in-out infinite; } @keyframes fatal-badge { 0%, 30%, 100% { scale: 1; } 10% { scale: 1.22; } 20% { scale: 0.96; } } @media (prefers-reduced-motion: reduce) { ${BADGE} { animation: none; } }`],
        ["pill", "Pill", "Longer, with fully round ends", `${BADGE} { padding-inline: 7px !important; border-radius: 99px !important; }`],
        ["soft", "Soft", "A paler color", `${BADGE} { color: #fff !important; background: color-mix(in srgb, var(--lunar-ping, #ff2e4c) 62%, #2a2b31) !important; }`],
        ["glass", "Glass", "Clear, with a lit edge", `${BADGE} { color: #fff !important; background: linear-gradient(#ffffff4d, #ffffff14), color-mix(in srgb, var(--lunar-ping, #ff2e4c) 66%, transparent) !important; box-shadow: inset 0 1px 0 #ffffff99 !important; }`],
        ["inset", "Inset", "The number looks pressed in", `${BADGE} { background: color-mix(in srgb, var(--lunar-ping, #ff2e4c) 72%, #000) !important; box-shadow: inset 0 2px 3px #00000099, inset 0 -1px 0 #ffffff40 !important; }`],
        ["double", "Double border", "Two thin lines around it", `${BADGE} { box-shadow: 0 0 0 1.5px var(--t-solid, #15151b), 0 0 0 3px var(--lunar-ping, #ff2e4c) !important; }`],
        ["raised", "Raised", "A lit top and a shadow below", `${BADGE} { background: linear-gradient(color-mix(in srgb, var(--lunar-ping, #ff2e4c) 74%, #fff), var(--lunar-ping, #ff2e4c)) !important; box-shadow: 0 2px 5px #000000a6 !important; }`],
        ["mini", "Small", "Smaller, for less attention", `${BADGE} { zoom: 0.78; }`],
        ["pulse", "Pulse", "Grows and shrinks, slowly", `${BADGE} { animation: april-badge-pulse 2.2s ease-in-out infinite; } @keyframes april-badge-pulse { 50% { scale: 1.14; } } ${STILL} { ${BADGE} { animation: none; } }`],
        ["shift", "Color shift", "Wanders between your two colors", `${BADGE} { color: var(--lu-on, #111) !important; background: linear-gradient(90deg, var(--lunar-a), var(--lunar-b), var(--lunar-a)) 0 0 / 300% 100% !important; animation: april-badge-shift 5s linear infinite; } @keyframes april-badge-shift { to { background-position: -300% 0; } } ${STILL} { ${BADGE} { animation: none; } }`],
        ["shimmer", "Shimmer", "A glint crosses it now and then", `${BADGE} { background: linear-gradient(105deg, transparent 42%, #ffffffb8 50%, transparent 58%) 0 0 / 300% 100%, var(--lunar-ping, #ff2e4c) !important; animation: april-badge-glint 3.2s ease-in-out infinite; } @keyframes april-badge-glint { from { background-position: 100% 0, 0 0; } 45%, to { background-position: 0 0, 0 0; } } ${STILL} { ${BADGE} { animation: none; } }`],
        ["pop", "Pop in", "Jumps into view when a ping arrives", `${BADGE} { animation: april-badge-pop 0.36s cubic-bezier(0.3, 1.8, 0.5, 1); } @keyframes april-badge-pop { from { scale: 0; } } ${STILL} { ${BADGE} { animation: none; } }`]
    ],
    window: [
        ["mine", "Dots in my colors", "Three circles in your theme", '[class*="winButton_"] { position: relative; } [class*="winButton_"] svg { opacity: 0; } [class*="winButton_"]::before { content: ""; position: absolute; inset: 0; width: 12px; height: 12px; margin: auto; border-radius: 50%; background: var(--lunar-a); } [class*="winButton_"]:nth-child(2)::before { background: var(--lunar-b); } [class*="winButton_"]:hover::before { scale: 1.25; }'],
        ["boxed", "Boxed", "A thin line around each", `[class*="winButton_"] { scale: 0.86; border-radius: 6px; box-shadow: inset 0 0 0 1px ${a(60)}; }`], ["bars", "Bars", "Three short lines", '[class*="winButton_"] { position: relative; } [class*="winButton_"] svg { opacity: 0; } [class*="winButton_"]::before { content: ""; position: absolute; inset: 0; width: 16px; height: 4px; margin: auto; border-radius: 3px; background: var(--lunar-a); opacity: 0.7; } [class*="winButton_"]:hover::before { opacity: 1; height: 8px; }'],
        ["filled", "Filled", "A solid button for each", `${WIN} { scale: 0.84; border-radius: 5px; background: ${INK(16)}; } ${WIN}:hover { background: ${INK(28)}; }`],
        ["rounded", "Rounded", "Soft squares that light up", `${WIN} { scale: 0.88; border-radius: 9px; background: ${INK(7)}; } ${WIN}:hover { background: ${a(45)}; }`],
        ["gradient", "Gradient", "Your two colors", `${WIN} { scale: 0.84; border-radius: 7px; background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)); } ${WIN}, ${WIN} * { color: var(--lu-on, #111) !important; } ${WIN}:hover { filter: brightness(1.14); }`],
        ["glow", "Glow on hover", "Lights up when you point at one", `${WIN} { transition: filter 0.14s; } ${WIN}:hover { background: none !important; color: var(--lunar-a) !important; filter: drop-shadow(0 0 5px var(--lunar-a)); }`],
        ["signs", "Colored signs", "Only the signs have a color", `${WIN} { color: #ffc557 !important; } ${WIN}:nth-child(2) { color: #6ed694 !important; } ${WIN}:last-child { color: #ff7a75 !important; } ${WIN}:hover { background: ${INK(12)}; }`],
        ["apart", "Separated", "More room between them", `${WIN} { margin-inline: 5px; border-radius: 6px; } ${WIN}:hover { background: ${INK(14)}; }`],
        ["compact", "Compact", "Smaller and closer together", `${WIN} { zoom: 0.76; } ${WIN}:hover { background: ${INK(16)}; }`],
        ["raised", "Raised", "Small keys with depth", `${WIN} { scale: 0.82; border-radius: 6px; background: linear-gradient(${INK(24)}, ${INK(9)}); box-shadow: inset 0 1px 0 ${INK(34)}, 0 2px 4px rgb(0 0 0 / 45%); } ${WIN}:active { translate: 0 1px; box-shadow: inset 0 1px 3px rgb(0 0 0 / 50%); }`]
    ],
    menus: [
        ["pill", "Pills", "Round ends on the menu and every row", `${MENU} { border-radius: 20px !important; } ${LINE} { border-radius: 99px !important; padding-inline: 14px !important; }`],
        ["fill", "Filled", "The row you're on is solid", `${LINE}${ON}, ${LINE}${ON} * { color: var(--lu-on, #111) !important; } ${LINE}${ON} { background: var(--lunar-a) !important; }`],
        ["glass", "Frosted glass", "Blurs what's behind it", `${MENU} { background: linear-gradient(rgb(255 255 255 / 12%), rgb(255 255 255 / 4%)), color-mix(in srgb, var(--t-solid, #15151b) 48%, transparent) !important; backdrop-filter: blur(18px) saturate(1.3); box-shadow: inset 0 1px 0 rgb(255 255 255 / 30%), 0 14px 34px rgb(0 0 0 / 40%) !important; }`],
        ["line", "Outlined", "Your two colors around it", `${MENU} { border: 1.5px solid transparent !important; background: linear-gradient(var(--t-solid, #15151b) 0 0) padding-box, linear-gradient(135deg, var(--lunar-a), var(--lunar-b)) border-box !important; }`],
        ["ruled", "Ruled", "A fine line between rows", `${LINE} { border-radius: 0 !important; box-shadow: inset 0 -1px 0 ${a(22)}; }`],
        ["sharp", "Sharp", "Hard corners and a thick left edge", `${MENU} { border-radius: 0 !important; border-left: 4px solid var(--lunar-a) !important; } ${LINE} { border-radius: 0 !important; }`],
        ["cut", "Cut corners", "Two corners gone", `${MENU} { border-radius: 0 !important; clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px); }`],
        ["glow", "Glowing", "Light around the menu", `${MENU} { box-shadow: 0 0 0 1px var(--lunar-a), 0 0 26px ${a(55)} !important; }`],
        ["slide", "Slide", "Rows move over when you point at them", `${LINE} { transition: translate 0.12s ease-out; } ${LINE}${ON} { translate: 6px 0; }`],
        ["mono", "Terminal", "Even letters and a > in front", `${LINE}, ${LINE} * { font-family: Consolas, "Cascadia Mono", monospace !important; } ${LINE}${ON} { background: none !important; } ${LINE}${ON}::before { content: ">"; margin-right: 8px; color: var(--lunar-a); font-weight: 700; }`],
        ["washed", "Washed", "Your gradient behind the whole menu", `${MENU} { background: linear-gradient(150deg, ${a(52)}, color-mix(in srgb, var(--lunar-b) 34%, transparent)), var(--t-solid, #15151b) !important; }`],
        ["shadow", "Shadow", "Every row floats on a soft shadow", `${LINE} { margin-block: 4px !important; border-radius: 8px !important; background: ${LIFTED} !important; box-shadow: 0 3px 8px rgb(0 0 0 / 34%) !important; }`],
        ["bordered", "Bordered", "A thin border around every row", `${LINE} { margin-block: 4px !important; border-radius: 7px !important; box-shadow: inset 0 0 0 1px ${INK(16)}; } ${LINE}${ON} { box-shadow: inset 0 0 0 1px var(--lunar-a); }`],
        ["separated", "Separated", "Space between the rows", `${LINE} { margin-block: 5px !important; border-radius: 9px !important; background: ${INK(6)}; }`],
        ["dark", "Dark", "Nearly black, with light text", `${MENU} { background: #08090b !important; } ${LINE}, ${LINE} * { color: #e9eaee !important; } ${LINE}${ON} { background: #ffffff1c !important; }`],
        ["light", "Light", "Bright, with dark text", `${MENU} { background: #f6f6f9 !important; box-shadow: 0 12px 32px rgb(0 0 0 / 38%) !important; } ${LINE}, ${LINE} * { color: #1c1d22 !important; } ${LINE}${ON} { background: #1c1d2217 !important; }`],
        ["colored", "Colored rows", "Every row has a color of its own", `${LINE} { box-shadow: inset 3px 0 0 var(--mc, #7aa7ff); border-radius: 0 7px 7px 0 !important; } ${LINE}:nth-child(5n + 2) { --mc: #ff8fab; } ${LINE}:nth-child(5n + 3) { --mc: #ffc566; } ${LINE}:nth-child(5n + 4) { --mc: #74d99f; } ${LINE}:nth-child(5n) { --mc: #c39bff; } ${LINE}${ON} { background: color-mix(in srgb, var(--mc, #7aa7ff) 24%, transparent) !important; }`],
        ["under", "Underlined", "A line grows under the row you're on", `${LINE} { background: linear-gradient(var(--lunar-a) 0 0) 10px 100% / 0 2px no-repeat !important; border-radius: 0 !important; transition: background-size 0.18s ease-out; } ${LINE}${ON} { background-size: calc(100% - 20px) 2px !important; }`],
        ["inset", "Inset", "The row you're on looks pressed in", `${LINE}${ON} { background: rgb(0 0 0 / 30%) !important; box-shadow: inset 0 2px 5px rgb(0 0 0 / 55%), inset 0 -1px 0 ${INK(14)} !important; }`],
        ["raised", "Raised", "The row you're on lifts up", `${LINE} { transition: translate 0.13s ease-out, box-shadow 0.13s; } ${LINE}${ON} { translate: 0 -2px; background: ${LIFTED} !important; box-shadow: 0 5px 12px rgb(0 0 0 / 42%), inset 0 1px 0 ${INK(18)} !important; }`],
        ["striped", "Striped", "Every other row is tinted", `${LINE} { border-radius: 0 !important; } ${LINE}:nth-child(even) { background: ${INK(6)}; }`],
        ["sweep", "Moving gradient", "Your two colors run through the row you're on", `${LINE}${ON} { background: linear-gradient(90deg, ${a(55)}, ${b(55)}, ${a(55)}) 0 0 / 200% 100% !important; animation: april-menu-run 2.4s linear infinite; } @keyframes april-menu-run { to { background-position: -200% 0; } } @media (prefers-reduced-motion: reduce) { ${LINE}${ON} { animation: none; } }`],
        ["ring", "Outlined row", "A line around the row you're on", `${LINE}${ON} { background: none !important; box-shadow: inset 0 0 0 1.5px var(--lunar-a) !important; }`],
        ["soft", "Soft", "A gentle, slower highlight", `${LINE} { transition: background-color 0.28s ease-out; } ${LINE}${ON} { background-color: ${a(14)} !important; }`],
        ["rowglow", "Glowing row", "Light around the row you're on", `${LINE}${ON} { background: ${a(18)} !important; box-shadow: 0 0 14px ${a(48)} !important; }`],
        ["corners", "Corner marks", "Four corners around the row you're on", `${LINE}${ON} { border-radius: 0 !important; --l: linear-gradient(var(--lunar-a) 0 0); background: var(--l) 0 0 / 8px 1.5px, var(--l) 0 0 / 1.5px 8px, var(--l) 100% 0 / 8px 1.5px, var(--l) 100% 0 / 1.5px 8px, var(--l) 0 100% / 8px 1.5px, var(--l) 0 100% / 1.5px 8px, var(--l) 100% 100% / 8px 1.5px, var(--l) 100% 100% / 1.5px 8px !important; background-repeat: no-repeat !important; }`],
        ["grow", "Slide in", "The highlight slides in from the left", `${LINE} { background: linear-gradient(${a(30)} 0 0) 0 0 / 0 100% no-repeat !important; transition: background-size 0.17s ease-out; } ${LINE}${ON} { background-size: 100% 100% !important; }`]
    ],
    tips: [
        ["line", "Outlined", "A line in your color", `${TIP} { box-shadow: inset 0 0 0 1.5px var(--lunar-a) !important; } ${ARROW}`], ["glass", "Glass", "Clear, with a bright top edge", `${TIP} { background: linear-gradient(rgb(255 255 255 / 20%), rgb(255 255 255 / 7%)), rgb(10 10 14 / 60%) !important; backdrop-filter: blur(12px); box-shadow: inset 0 1px 0 rgb(255 255 255 / 40%) !important; } ${ARROW}`],
        ["grad", "Gradient", "Your two colors", `${TIP} { background: linear-gradient(120deg, var(--lunar-a), var(--lunar-b)) !important; color: var(--lu-on, #111) !important; } ${TIP} * { color: inherit !important; } ${ARROW}`], ["paper", "Paper", "A light slip with dark letters", `${TIP} { background: #f4efe2 !important; color: #29221a !important; border-radius: 2px !important; rotate: -1.5deg; box-shadow: 0 5px 14px rgb(0 0 0 / 45%) !important; } ${TIP} * { color: inherit !important; } ${ARROW}`], ["big", "Big", "Easier to read", `${TIP} { font-size: 17px !important; }`],
        ["shadow", "Shadow", "A soft shadow behind it", `${TIP} { box-shadow: 0 8px 20px rgb(0 0 0 / 60%) !important; } ${ARROW}`],
        ["dark", "Dark", "Nearly black", `${TIP} { background: #050608 !important; color: #f2f3f6 !important; box-shadow: inset 0 0 0 1px #ffffff1f !important; } ${TIP} * { color: inherit !important; } ${ARROW}`],
        ["light", "Light", "White, with dark text", `${TIP} { background: #f7f7fa !important; color: #1b1c21 !important; } ${TIP} * { color: inherit !important; } ${ARROW}`],
        ["square", "Square", "Sharp corners", `${TIP} { border-radius: 0 !important; } ${ARROW}`],
        ["under", "Underlined", "A colored line below the text", `${TIP} { border-radius: 4px 4px 0 0 !important; box-shadow: inset 0 -2.5px 0 var(--lunar-a) !important; } ${ARROW}`],
        ["raised", "Raised", "A lit top edge and depth below", `${TIP} { background: linear-gradient(#34353d, #1d1e24) !important; color: #f2f3f6 !important; box-shadow: inset 0 1px 0 #ffffff3d, 0 3px 0 #0b0c0f, 0 9px 16px rgb(0 0 0 / 45%) !important; } ${TIP} * { color: inherit !important; } ${ARROW}`],
        ["two", "Two-tone", "A colored edge at the left", `${TIP} { background: linear-gradient(90deg, var(--lunar-a) 7px, #15161b 7px) !important; color: #f2f3f6 !important; padding-left: 7px !important; border-radius: 5px !important; } ${TIP} * { color: inherit !important; } ${ARROW}`],
        ["soft", "Soft gradient", "A hint of your two colors", `${TIP} { background: linear-gradient(120deg, ${a(34)}, ${b(30)}), #17181d !important; color: #f2f3f6 !important; border-radius: 10px !important; } ${TIP} * { color: inherit !important; } ${ARROW}`],
        ["mark", "Highlighter", "A stroke of color behind the text", `${TIP} { background: #15161b !important; color: #f2f3f6 !important; } ${TIP} [class*="tooltipContent_"] { background: linear-gradient(transparent 56%, ${a(62)} 56% 84%, transparent 84%) content-box !important; } ${TIP} * { color: inherit !important; } ${ARROW}`]
    ],
    scroll: [
        ["none", "Hidden", "Scrolling still works", ":is(html, html *) { scrollbar-width: none !important; }"], ["quiet", "Quiet", "Shows while you point at the list", bar("border-radius: 9px !important; background: transparent !important;", "none", 8, ":hover::-webkit-scrollbar-thumb { background: var(--lunar-a) !important; }")],
        ["pill", "Pill in a track", "Fat and round, in a dark groove", bar("border-radius: 99px !important; border: 3px solid transparent !important; background: var(--lunar-a) padding-box !important;", "rgb(0 0 0 / 34%); border-radius: 99px", 15)], ["outline", "Hollow", "Only its edge", bar("border-radius: 99px !important; background: none !important; box-shadow: inset 0 0 0 2px var(--lunar-a) !important;", "none", 12)],
        ["stripe", "Striped", "Slanted bands in your two colors", bar("border-radius: 4px !important; background: repeating-linear-gradient(135deg, var(--lunar-a) 0 6px, var(--lunar-b) 6px 12px) !important;", "none", 12)], ["beads", "Beads", "A string of dots", bar("background: radial-gradient(circle, var(--lunar-a) 3.4px, transparent 4px) 50% 0 / 12px 12px repeat-y !important;", "none", 12)],
        ["glow", "Neon", "A bright core with light around it", bar(`border-radius: 9px !important; background: linear-gradient(90deg, transparent, ${a(55)} 30%, #fff 46% 54%, ${a(55)} 70%, transparent) !important;`, "none", 14)], ["blade", "Blade", "Pointed at both ends", bar("background: linear-gradient(var(--lunar-a) 0 0) 50% 50% / 100% calc(100% - 24px) no-repeat, conic-gradient(from 135deg at 50% 0, var(--lunar-a) 90deg, transparent 0) 50% 0 / 100% 12px no-repeat, conic-gradient(from -45deg at 50% 100%, var(--lunar-a) 90deg, transparent 0) 50% 100% / 100% 12px no-repeat !important;", "none", 8)],
        ["ladder", "Ladder", "Short rungs", bar("background: repeating-linear-gradient(var(--lunar-a) 0 2px, transparent 2px 6px) !important;", "none", 12)], ["ruler", "Side line", "Sits on a thin line", bar("background: var(--lunar-a) !important;", `linear-gradient(${a(40)} 0 0) 50% 0 / 1px 100% no-repeat`, 5)],
        ["glass", "Glass", "Clear, with lit edges", bar("border-radius: 9px !important; background: linear-gradient(90deg, #ffffff66, #ffffff1f 28% 72%, #ffffff4d) !important; box-shadow: inset 0 1px 0 #ffffff80, inset 0 -1px 0 #ffffff33 !important;", "none", 12)],
        ["aurora", "Aurora", "Blue, purple and pink, one into the other", bar("border-radius: 9px !important; background: linear-gradient(#5ec8ff, #8b7bff 45%, #ff7ad1) !important;", "none", 10)],
        ["chrome", "Chrome", "Polished silver", bar("border-radius: 9px !important; background: linear-gradient(90deg, #6d7178, #f4f6f9 34%, #a9aeb6 52%, #5c6067 78%, #c3c7ce) !important;", "none", 12)],
        ["crystal", "Crystal", "Cut like a gem", bar("border-radius: 5px !important; background: linear-gradient(118deg, #ffffff8c 0 12%, transparent 12% 40%, #ffffff40 40% 46%, transparent 46%), linear-gradient(90deg, color-mix(in srgb, var(--lunar-a) 75%, #fff) 50%, var(--lunar-b) 50%) !important;", "none", 13)],
        ["soft", "Soft", "Muted, with a little depth", bar(`border-radius: 9px !important; background: ${a(48)} !important; box-shadow: inset 1px 0 0 #ffffff26, inset -1px 0 0 #00000040 !important;`, "none", 9)],
        ["fade", "Faded ends", "Runs out at the top and bottom", bar("border-radius: 9px !important; background: linear-gradient(transparent, var(--lunar-a) 32% 68%, transparent) !important;", "none", 8)],
        ["holo", "Holographic", "A thin rainbow sheen", bar("border-radius: 9px !important; background: linear-gradient(160deg, #ffd1f1, #c9d7ff 22%, #c4fff0 42%, #fff6c2 60%, #ffc9e6 78%, #cfd3ff) !important;", "none", 11)],
        ["halo", "Dark with a halo", "A black bar inside your color", bar("border-radius: 99px !important; background: linear-gradient(#0c0d11 0 0) 50% 50% / 5px calc(100% - 10px) no-repeat, var(--lunar-a) !important;", "none", 11)]
    ],
    status: [
        ["ring", "Rings", "Hollow in the middle", 'svg[class*="mask_"] rect[mask*="status"] { fill: transparent !important; stroke: currentColor; stroke-width: 3px; }'], ["big", "Bigger", "Easier to see", 'svg[class*="mask_"] rect[mask*="status"] { transform-box: fill-box; transform-origin: 100% 100%; scale: 1.35; }'], ["faint", "Faint", "Half as strong", 'svg[class*="mask_"] rect[mask*="status"] { opacity: 0.45; }']
    ],
    emoji: [
        ["sticker", "Stickers", "A white edge around each", `${EMOJI} { filter: drop-shadow(1.2px 0 0 #fff) drop-shadow(-1.2px 0 0 #fff) drop-shadow(0 1.2px 0 #fff) drop-shadow(0 -1.2px 0 #fff) drop-shadow(0 2px 2px rgb(0 0 0 / 45%)); margin-inline: 2px; }`],
        ["huge", "Huge", "Three times the size", `${EMOJI} { width: 3em !important; height: 3em !important; } ${MSG} img[class*="jumboable"] { width: 6.5rem !important; height: 6.5rem !important; }`], ["spin", "Spin", "Once around when you point at them", `${EMOJI}:hover { animation: fatal-emoji 0.6s cubic-bezier(0.3, 1.4, 0.5, 1); } @keyframes fatal-emoji { to { rotate: 1turn; } }`],
        ["glow", "Glowing", "Light in your color", `${EMOJI} { filter: drop-shadow(0 0 5px var(--lunar-a)); }`], ["grey", "Black and white", "Color when you point at them", `${EMOJI} { filter: grayscale(1); } ${EMOJI}:hover { filter: none; }`]
    ],
    notes: [
        ["fill", "Filled", "In your gradient", ".vc-notification-root { background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)) !important; } .vc-notification-root * { color: var(--lu-on, #111) !important; }"], ["glass", "Glass", "Clear, with a bright edge", ".vc-notification-root { background: linear-gradient(rgb(255 255 255 / 16%), rgb(255 255 255 / 5%)), rgb(12 12 18 / 55%) !important; backdrop-filter: blur(16px); box-shadow: inset 0 1px 0 rgb(255 255 255 / 34%) !important; }"], ["edge", "Side line", "A thick line at the left", ".vc-notification-root { border-radius: 0 10px 10px 0 !important; box-shadow: inset 5px 0 0 var(--lunar-a) !important; }"]
    ],
    fresh: [
        ["grad", "Gradient", "Your two colors, thicker", `${NEWS} { position: relative; border-top-color: transparent !important; } ${NEWS}::before { content: ""; position: absolute; left: 0; right: 0; top: -1.5px; height: 3px; background: linear-gradient(90deg, var(--lunar-a), var(--lunar-b)); } ${NEWS} span { position: relative; background: var(--lunar-b) !important; }`], ["pill", "Only the label", "No line", `${NEWS} { border-color: transparent !important; } ${NEWS} span { border-radius: 99px !important; padding-inline: 9px !important; }`]
    ],
    mentions: [
        ["fill", "Filled", "Solid, in your color", `${AT} { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; border-radius: 5px; }`], ["grad", "Gradient letters", "Your two colors in the letters", `${AT} { background: linear-gradient(90deg, var(--lunar-a), var(--lunar-b)) text !important; color: transparent !important; font-weight: 700; }`], ["glow", "Glowing", "Letters that light up", `${AT} { background: none !important; font-weight: 600; text-shadow: 0 0 8px currentColor; }`]
    ],
    pings: [
        ["glow", "Glowing", "Light from inside", `${MSG} > [class*="mentioned_"] { background: ${a(14)} !important; box-shadow: inset 0 0 22px ${a(60)} !important; border-radius: 8px; }`], ["stripe", "Hazard", "Slanted bands at the side", `${MSG} > [class*="mentioned_"] { background: repeating-linear-gradient(135deg, var(--lunar-a) 0 6px, transparent 6px 12px) 0 0 / 9px 100% no-repeat, ${a(12)} !important; box-shadow: none !important; }`], ["beat", "Breathing", "Slowly brighter and dimmer", `${MSG} > [class*="mentioned_"] { background: ${a(16)} !important; border-radius: 8px; animation: fatal-ping 1.4s steps(12) infinite alternate; } @keyframes fatal-ping { from { box-shadow: inset 0 0 0 1px ${a(20)}; } to { box-shadow: inset 0 0 26px ${a(80)}; } } @media (prefers-reduced-motion: reduce) { ${MSG} > [class*="mentioned_"] { animation: none; } }`]
    ],
    groups: [["card", "A box each", "Everything one person says shares a soft top edge", `${MSG}:has(> [class*="groupStart"]) > [class*="message_"] { margin-top: 14px !important; border-radius: 12px 12px 0 0; background: linear-gradient(${a(22)}, transparent); }`], ["dots", "Three dots", "Between one person and the next", `${MSG} > [class*="groupStart"] { margin-top: 26px !important; } ${MSG}:has(> [class*="groupStart"]) { background: radial-gradient(circle, ${a(80)} 2px, transparent 2.6px) 50% 6px / 14px 8px no-repeat, radial-gradient(circle, ${a(80)} 2px, transparent 2.6px) calc(50% - 14px) 6px / 14px 8px no-repeat, radial-gradient(circle, ${a(80)} 2px, transparent 2.6px) calc(50% + 14px) 6px / 14px 8px no-repeat; }`],
        ["airy", "Airy", "20 pixels", `${MSG} > [class*="groupStart"] { margin-top: 20px !important; }`],
        ["tint", "Alternating", "A soft wash where someone new starts", `${MSG}:has(> [class*="groupStart"]) > [class*="message_"] { border-radius: 8px 8px 0 0; background: linear-gradient(${INK(8)}, transparent); }`],
        ["fresh", "Newest first", "Marks the last person who wrote", `${MSG}:has(> [class*="groupStart"]):not(:has(~ li > [class*="groupStart"])) > [class*="message_"] { box-shadow: inset 3px 0 0 var(--lunar-a); background: ${a(9)}; }`]],
    media: [
        ["round", "Very round", "Soft corners", `${PIC}, ${PIC} img { border-radius: 26px !important; }`], ["sharp", "Sharp", "Hard corners", `${PIC}, ${PIC} img { border-radius: 0 !important; }`], ["glow", "Glowing", "Light around them", `${PIC} { box-shadow: 0 0 22px ${a(75)}; margin: 10px; }`],
        ["shadow", "Raised", "A deep shadow", `${PIC} { box-shadow: 0 14px 28px rgb(0 0 0 / 55%); margin-bottom: 16px; }`], ["grad", "Gradient frame", "Your two colors", `${PIC} { padding: 4px; border-radius: 12px !important; background: linear-gradient(135deg, var(--lunar-a), var(--lunar-b)); } ${PIC} img { border-radius: 9px; }`], ["film", "Film strip", "Holes along both sides", `${PIC} { padding: 13px 0; border-radius: 3px !important; background: repeating-linear-gradient(90deg, transparent 0 6px, #0b0b0e 6px 13px) 0 3px / 100% 7px repeat-x, repeating-linear-gradient(90deg, transparent 0 6px, #0b0b0e 6px 13px) 0 calc(100% - 3px) / 100% 7px repeat-x, #d9d5cb; }`],
        ["tape", "Taped", "A little crooked, with tape on top", `${PIC} { overflow: visible !important; margin: 14px 10px 8px; rotate: -1.6deg; box-shadow: 0 6px 16px rgb(0 0 0 / 50%); } ${PIC}::before { content: ""; position: absolute; z-index: 2; top: -9px; left: calc(50% - 32px); width: 64px; height: 19px; rotate: 2deg; background: rgb(244 236 200 / 72%); }`], ["zoom", "Zoom", "They come closer when you point at them", `${PIC} { overflow: hidden !important; } ${PIC} img { transition: scale 0.25s ease-out; } ${PIC}:hover img { scale: 1.09; }`],
        ["blur", "Blurred", "Clear when you point at them", `${PIC} { overflow: hidden !important; } ${PIC} img { filter: blur(12px); transition: filter 0.18s; } ${PIC}:hover img { filter: none; }`], ["double", "Double line", "Two fine lines", `${PIC} { outline: 1.5px solid var(--lunar-a); outline-offset: 4px; box-shadow: 0 0 0 1.5px var(--lunar-a); margin: 8px; }`]
    ],
    quotes: [
        ["marks", "Big marks", "A large quotation mark in front", `${QUOTE} { position: relative; padding-left: 26px !important; } ${QUOTE}::before { content: "\\201C"; position: absolute; left: 0; top: -4px; font: 700 40px/1 Georgia, serif; color: var(--lunar-a); }`], ["fade", "Faded", "A wash that runs out", `${QUOTE} { padding: 5px 12px !important; background: linear-gradient(90deg, ${a(30)}, transparent); }`], ["line", "Thick line", "In your color", `${QUOTE} { padding-left: 14px !important; box-shadow: inset 5px 0 0 var(--lunar-a); }`]
    ],
    motion: [
        ["slow", "Slow", "Twice as long, and softer", '#app-mount :is([class*="layer_"], [role="menu"], [role="dialog"]) { animation-duration: 0.45s !important; } #app-mount :is(button, a, [class*="interactive_"]) { transition-duration: 0.32s !important; }'],
        ["fades", "Fades only", "Nothing slides or grows, it only appears", '#app-mount :is([role="menu"], [role="dialog"]) { animation: fatal-soft 0.16s ease-out !important; } @keyframes fatal-soft { from { opacity: 0; } }'],
        ["lists", "Lively lists", "Rows come in one after another", `${LIST} li { animation: fatal-row 0.24s ease-out backwards; } @keyframes fatal-row { from { opacity: 0; translate: -10px 0; } } @media (prefers-reduced-motion: reduce) { ${LIST} li { animation: none; } }`],
        ["chat", "Messages rise", "New ones come up from below", `${MSG}:last-of-type > [class*="message_"] { animation: fatal-said 0.26s cubic-bezier(0.2, 0.9, 0.3, 1) backwards; } @keyframes fatal-said { from { opacity: 0; translate: 0 16px; } } @media (prefers-reduced-motion: reduce) { ${MSG}:last-of-type > [class*="message_"] { animation: none; } }`],
        ["pop", "Messages pop", "New ones jump in", `${MSG}:last-of-type > [class*="message_"] { animation: fatal-pop 0.3s cubic-bezier(0.34, 1.7, 0.5, 1) backwards; transform-origin: 10% 50%; } @keyframes fatal-pop { from { opacity: 0; scale: 0.86; } } @media (prefers-reduced-motion: reduce) { ${MSG}:last-of-type > [class*="message_"] { animation: none; } }`]
    ],
    profiles: [["wide", "Room to breathe", "More space inside", ':is(.custom-user-profile-theme, .user-profile-sidebar, .user-profile-popout, .user-profile-modal-v2, .user-profile-embed) [class*="body_"] { padding: 20px !important; }']]
};

/** The rest of each list. Kept apart only so the lines above stay readable */
const FIRST = '[class*="groupStart"]';
const ADDED: Record<string, Look[]> = {
    arrange: [
        ["clean", "Clean", "Every panel stays, the clutter goes: no lines, and buttons only when you need them", `[class*="page_"] section[class*="themed_"] { border-bottom-color: transparent !important; box-shadow: none !important; } [class*="toolbar_"] { opacity: 0.35; transition: opacity 0.15s; } [class*="toolbar_"]:is(:hover, :focus-within) { opacity: 1; } [class*="channelTextArea_"] [class*="buttons_"] { opacity: 0.35; transition: opacity 0.15s; } [class*="channelTextArea_"]:is(:hover, :focus-within) [class*="buttons_"] { opacity: 1; } ${NAV} [class*="guildSeparator_"] { opacity: 0; } ${LIST} [class*="iconVisibility_"] [class*="children_"]:not(:hover) { opacity: 0.5; }`],
        ["balanced", "Balanced", "Both lists the same width, and the chat in the middle of what's left", `[class*="membersWrap_"], [class*="membersWrap_"] > [class*="members_"] { width: 248px !important; min-width: 248px !important; } [class*="sidebar_"][data-collapsed="false"] { width: calc(248px + 72px) !important; } ${MSG}, [class*="chatContent_"] > form { width: 100%; max-width: 1180px; margin-inline: auto; box-sizing: border-box; }`],
        ["split", "Split", "A thread or call chat you open beside the channel gets half the room, on a panel of its own", `[class*="chatLayerWrapper_"], [class*="threadSidebarOpen_"] ~ [class*="container_"], [class*="threadSidebar_"] { flex: 1 1 50% !important; width: 50% !important; min-width: 340px !important; max-width: none !important; margin-left: 10px; border-radius: 14px; overflow: hidden; box-shadow: inset 0 0 0 1px ${a(45)}; }`]
    ],
    messages: [
        ["compact", "Compact", "Less room above and below each one", `${MSG} > [class*="message_"] { padding-block: 0 !important; } ${MSG} [id^="message-content-"] { line-height: 1.22 !important; }`],
        ["tinted", "Soft cards", "A light wash of your color behind each", `${MSG} > [class*="message_"] { margin: 3px 10px !important; border-radius: 10px; background: ${a(9)} !important; } ${MSG} > [class*="message_"]:hover { background: ${a(16)} !important; }`],
        ["inset", "Inset", "The words sit a little further in than the name", `${MSG} [id^="message-content-"] { padding-left: 12px; } ${MSG} > [class*="message_"] { border-radius: 8px; }`],
        ["bare", "Minimal", "No backgrounds and no lines at all", `${MSG} > [class*="message_"], ${MSG} > [class*="message_"]:hover { background: none !important; box-shadow: none !important; border: 0 !important; } ${MSG}::after { display: none !important; }`]
    ],
    groups: [
        ["even", "Balanced", "12 pixels", `${MSG} > ${FIRST} { margin-top: 12px !important; }`],
        ["padded", "Padded", "Room around everything one person says", `${MSG} > ${FIRST} { margin-top: 14px !important; padding-top: 9px !important; } ${MSG}:has(+ li > ${FIRST}) > [class*="message_"] { padding-bottom: 9px !important; }`],
        ["header", "Room above names", "Only the name gets more space", `${MSG} > ${FIRST} h3 { padding-top: 9px; padding-bottom: 3px; }`],
        ["softgap", "Soft gap", "A little space that fades into the next", `${MSG} > ${FIRST} { margin-top: 10px !important; background: linear-gradient(${INK(7)}, transparent 26px) !important; border-radius: 10px 10px 0 0; }`]
    ],
    menus: [
        ["clear", "See-through", "A little of what's behind shows through", `${MENU} { background: color-mix(in srgb, var(--t-solid, #1f2026) 66%, transparent) !important; box-shadow: 0 0 0 1px ${INK(16)}, 0 8px 22px rgb(0 0 0 / 34%) !important; }`],
        ["colorfade", "Color fade", "The highlight fades from one of your colors into the other", `${LINE} { transition: background-color 0.35s ease-out !important; } ${LINE}${ON} { animation: april-menu-fade 1.6s ease-in-out infinite alternate; } @keyframes april-menu-fade { from { background-color: ${a(42)}; } to { background-color: ${b(42)}; } } ${STILL} { ${LINE}${ON} { animation: none; background-color: ${a(36)} !important; } }`]
    ],
    tips: [
        ["clear", "See-through", "Slightly transparent", `${TIP} { background: rgb(16 17 22 / 62%) !important; } ${ARROW}`], ["round", "Rounded", "Softer corners, the usual size", `${TIP} { border-radius: 14px !important; }`],
        ["frost", "Frosted", "Blurs what's behind it", `${TIP} { background: ${INK(16)} !important; backdrop-filter: blur(12px) saturate(1.3); box-shadow: inset 0 0 0 1px ${INK(24)}, 0 6px 16px rgb(0 0 0 / 30%) !important; } ${ARROW}`], ["gentle", "Soft", "Lighter, with a pale edge", `${TIP} { background: ${LIFTED} !important; color: var(--text-default) !important; box-shadow: inset 0 0 0 1px ${INK(16)} !important; } ${ARROW}`]
    ],
    window: [
        ["bare", "Minimal", "Only the signs, never a background", `${WIN}, ${WIN}:hover { background: none !important; } ${WIN} { opacity: 0.6; } ${WIN}:hover { opacity: 1; }`], ["square", "Square", "Plain squares side by side", `${WIN} { scale: 0.88; border-radius: 0; background: ${INK(11)}; } ${WIN}:hover { background: ${INK(26)}; }`],
        ["softest", "Soft", "A hint of a background", `${WIN} { scale: 0.92; border-radius: 7px; background: ${INK(6)}; } ${WIN}:hover { background: ${INK(15)}; }`], ["hoverfill", "Fill on hover", "Turns solid in your color when you point at one", `${WIN} { border-radius: 6px; transition: background 0.14s, color 0.14s; } ${WIN}:hover { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; }`],
        ["themed", "Themed", "Backgrounds and signs in your theme's colors", `${WIN} { scale: 0.88; border-radius: 8px; background: ${a(24)}; color: var(--lunar-a) !important; } ${WIN}:hover { background: ${b(44)}; color: var(--text-default) !important; }`]
    ],
    scroll: [
        ["shade", "Shadow", "Solid, with a soft shadow beside it", bar("border-radius: 9px !important; background: linear-gradient(90deg, var(--lunar-a) 60%, color-mix(in srgb, var(--lunar-a) 35%, #000) 100%) !important;", "none", 9)],
        ["gradglow", "Gradient glow", "Your two colors in a light of their own", bar("border-radius: 9px !important; background: linear-gradient(var(--lunar-a), var(--lunar-b)) content-box, linear-gradient(90deg, transparent, var(--lunar-a) 45%, var(--lunar-b) 55%, transparent) !important; padding: 0 4px !important; box-shadow: inset 0 0 6px var(--lunar-b) !important;", "none", 12)],
        ["electric", "Electric", "A dark core with bright, uneven edges", bar(`border-radius: 3px !important; background: repeating-linear-gradient(168deg, transparent 0 13px, #ffffffd9 13px 14px, transparent 14px 31px), linear-gradient(90deg, var(--lunar-a) 0 2px, #0c0d14 2px calc(100% - 2px), var(--lunar-b) calc(100% - 2px)) !important;`, "none", 11)]
    ],
    badges: [
        ["shade", "Shadow", "Depth behind the number", `${BADGE} { box-shadow: 0 3px 7px rgb(0 0 0 / 60%) !important; }`], ["one", "One color", "Your main color instead of red", `${BADGE} { background: var(--lunar-a) !important; color: var(--lu-on, #111) !important; }`], ["clear", "See-through", "Half transparent, still readable", `${BADGE} { background: rgb(242 63 66 / 58%) !important; color: #fff !important; text-shadow: 0 0 3px #000; }`],
        ["glowbeat", "Glow pulse", "The light around it swells and fades", `${BADGE} { animation: april-badge-light 2.4s ease-in-out infinite; } @keyframes april-badge-light { from, to { box-shadow: 0 0 2px 0 #f23f42; } 50% { box-shadow: 0 0 12px 3px #f23f42; } } ${STILL} { ${BADGE} { animation: none; } }`],
        ["hop", "Bounce", "One small hop when it appears", `${BADGE} { animation: april-badge-hop 0.6s ease-out; } @keyframes april-badge-hop { 30% { translate: 0 -8px; } 55% { translate: 0 0; } 72% { translate: 0 -3px; } } ${STILL} { ${BADGE} { animation: none; } }`], ["fadein", "Fade", "Comes in softly", `${BADGE} { animation: april-badge-fade 0.7s ease-out; } @keyframes april-badge-fade { from { opacity: 0; } } ${STILL} { ${BADGE} { animation: none; } }`]
    ]
};
for (const [id, list] of Object.entries(ADDED)) MORE_LOOKS[id].push(...list);
