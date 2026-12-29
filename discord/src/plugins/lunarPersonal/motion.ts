/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * How things come in, and what they do when you point at or press them. Only position, size, turn and opacity move, which
 * the graphics card does alone, and nothing runs until something happens
 */
type Way = [name: string, about: string, from: string, ease?: string];
export const ENTER: Record<string, Way> = {
    "": ["Discord's own", "No change", ""],
    fade: ["Fade", "Just appears softly", "opacity: 0"],
    rise: ["Rise", "Comes up from below", "opacity: 0; translate: 0 18px"],
    drop: ["Drop", "Falls into place", "opacity: 0; translate: 0 -22px"],
    left: ["Slide from the left", "", "opacity: 0; translate: -30px 0"],
    right: ["Slide from the right", "", "opacity: 0; translate: 30px 0"],
    zoom: ["Grow", "From a little smaller", "opacity: 0; scale: 0.88"],
    shrink: ["Settle", "From a little bigger", "opacity: 0; scale: 1.1"],
    spring: ["Spring", "Overshoots, then settles", "opacity: 0; scale: 0.8", "cubic-bezier(0.34, 1.7, 0.5, 1)"],
    unfold: ["Unfold", "Opens from its top edge", "opacity: 0; scale: 1 0.2; transform-origin: 50% 0"],
    swing: ["Swing", "Tilts in", "opacity: 0; rotate: -5deg; translate: 0 14px", "cubic-bezier(0.34, 1.5, 0.5, 1)"],
    flip: ["Flip", "Turns to face you", "opacity: 0; rotate: x 60deg; transform-origin: 50% 0"],
    slash: ["Cut", "Wiped in on a slant, like a blade", "clip-path: polygon(0 0, 0 0, -30% 100%, -30% 100%)", "cubic-bezier(0.7, 0, 0.2, 1)"],
    iris: ["Iris", "Opens from a point in the middle", "clip-path: circle(0 at 50% 50%)", "cubic-bezier(0.5, 0, 0.2, 1)"],
    curtain: ["Curtain", "Parts from the middle to both sides", "clip-path: inset(0 50%)", "cubic-bezier(0.6, 0, 0.2, 1)"],
    blinds: ["Shutter", "Rolls down from the top", "clip-path: inset(0 0 100%)", "cubic-bezier(0.6, 0, 0.2, 1)"],
    focus: ["Focus", "Blurred at first, then sharp", "opacity: 0; filter: blur(14px)"],
    flash: ["Flash", "Appears far too bright", "filter: brightness(4) saturate(0)"],
    stretch: ["Stretch", "Snaps out from a thin line", "opacity: 0; scale: 1.3 0.04", "cubic-bezier(0.34, 1.6, 0.5, 1)"],
    door: ["Door", "Swings open on its left edge", "opacity: 0; rotate: y 75deg; transform-origin: 0 50%"],
    spin: ["Spin", "Turns in from small", "opacity: 0; scale: 0.4; rotate: -90deg", "cubic-bezier(0.2, 1.2, 0.4, 1)"],
    glitch: ["Glitch", "Jumps into place in steps", "opacity: 0; translate: -16px 5px; filter: hue-rotate(120deg) saturate(3)", "steps(4)"]
};
/** `f` is how far, 1 is normal */
export const HOVER: Record<string, [name: string, about: string, css: (f: number) => string, base?: string]> = {
    "": ["No change", "", () => ""],
    lift: ["Lift", "Rises a little", f => `translate: 0 ${-2.5 * f}px`],
    grow: ["Grow", "Gets a bit bigger", f => `scale: ${(1 + 0.05 * f).toFixed(3)}`],
    shrink: ["Shrink", "Pulls back", f => `scale: ${(1 - 0.05 * f).toFixed(3)}`],
    tilt: ["Tilt", "Leans to one side", f => `rotate: ${(-2 * f).toFixed(1)}deg`],
    slide: ["Slide", "Moves toward the right", f => `translate: ${4 * f}px 0`],
    glow: ["Glow", "Light around it in your color", f => `box-shadow: 0 0 ${Math.round(14 * f)}px color-mix(in srgb, var(--lunar-a) 60%, transparent)`],
    light: ["Brighten", "", f => `filter: brightness(${(1 + 0.22 * f).toFixed(2)})`],
    dim: ["Dim", "", f => `opacity: ${Math.max(0.35, 1 - 0.3 * f).toFixed(2)}`],
    line: ["Outline", "A line in your color", f => `box-shadow: inset 0 0 0 ${Math.max(1, Math.round(1.5 * f))}px var(--lunar-a)`],
    fill: ["Fill", "Washed in your color", f => `background-color: color-mix(in srgb, var(--lunar-a) ${Math.min(80, Math.round(26 * f))}%, transparent)`],
    bounce: ["Bounce", "One small hop", f => `animation: fatal-hop 0.34s ease-out; --hop: ${-5 * f}px`],
    wobble: ["Wobble", "Shakes once", f => `animation: fatal-wobble 0.4s ease-in-out; --turn: ${(3 * f).toFixed(1)}deg`],
    pulse: ["Pulse", "Swells once", f => `animation: fatal-pulse 0.4s ease-in-out; --size: ${(1 + 0.07 * f).toFixed(3)}`],
    sink: ["Sink", "Presses in", f => `translate: 0 ${2.5 * f}px`],
    left: ["Pull back", "Moves toward the left", f => `translate: ${-4 * f}px 0`],
    ring: ["Double ring", "Two lines around it", f => `box-shadow: 0 0 0 ${Math.round(1.5 * f) || 1}px var(--lunar-a), 0 0 0 ${Math.round(4 * f)}px color-mix(in srgb, var(--lunar-b) 55%, transparent)`],
    deep: ["Shadow", "Stands out from the page", f => `box-shadow: 0 ${Math.round(8 * f)}px ${Math.round(20 * f)}px rgb(0 0 0 / 55%)`],
    vivid: ["Vivid", "Stronger colors", f => `filter: saturate(${(1 + 0.9 * f).toFixed(2)}) contrast(${(1 + 0.1 * f).toFixed(2)})`],
    shade: ["Gradient wash", "Your two colors behind it", f => `background-image: linear-gradient(100deg, color-mix(in srgb, var(--lunar-a) ${Math.min(80, Math.round(34 * f))}%, transparent), color-mix(in srgb, var(--lunar-b) ${Math.min(80, Math.round(22 * f))}%, transparent))`],
    turn: ["Turn", "Leans the other way", f => `rotate: ${(2 * f).toFixed(1)}deg`],
    tip: ["Perspective", "Tips toward you", f => `transform: perspective(420px) rotateX(${(7 * f).toFixed(1)}deg)`]
};
export const PRESS: Record<string, [name: string, css: (f: number) => string]> = {
    "": ["No change", () => ""], sink: ["Sink", f => `translate: 0 ${2 * f}px`], squash: ["Squash", f => `scale: ${(1 + 0.03 * f).toFixed(3)} ${(1 - 0.09 * f).toFixed(3)}`], small: ["Shrink", f => `scale: ${(1 - 0.08 * f).toFixed(3)}`],
    flash: ["Flash", f => `filter: brightness(${(1 + 0.5 * f).toFixed(2)})`], dark: ["Darken", f => `filter: brightness(${Math.max(0.4, 1 - 0.3 * f).toFixed(2)})`], twist: ["Twist", f => `rotate: ${(3 * f).toFixed(1)}deg`]
};
/** Ready-made sets that go together */
export const MOVES: Record<string, [about: string, values: Record<string, string | number>]> = {
    "Discord's own": ["Everything back to normal", { enter: "", enterTime: 180, enterDelay: 0, hoverButtons: "", hoverRows: "", hoverServers: "", hoverMessages: "", pressed: "", force: 100 }],
    Quiet: ["Short fades, nothing jumps", { enter: "fade", enterTime: 120, enterDelay: 0, hoverButtons: "light", hoverRows: "", hoverServers: "light", hoverMessages: "", pressed: "dark", force: 80 }],
    Springy: ["Everything has a little bounce", { enter: "spring", enterTime: 260, enterDelay: 0, hoverButtons: "grow", hoverRows: "slide", hoverServers: "bounce", hoverMessages: "", pressed: "squash", force: 100 }],
    Blade: ["Menus are cut open", { enter: "slash", enterTime: 240, enterDelay: 0, hoverButtons: "line", hoverRows: "slide", hoverServers: "tilt", hoverMessages: "", pressed: "flash", force: 110 }],
    Floating: ["Slow and light", { enter: "rise", enterTime: 340, enterDelay: 0, hoverButtons: "lift", hoverRows: "", hoverServers: "lift", hoverMessages: "", pressed: "sink", force: 120 }],
    Arcade: ["Big and snappy", { enter: "zoom", enterTime: 140, enterDelay: 0, hoverButtons: "pulse", hoverRows: "fill", hoverServers: "wobble", hoverMessages: "", pressed: "small", force: 150 }],
    Paper: ["Pages that unfold", { enter: "unfold", enterTime: 220, enterDelay: 0, hoverButtons: "tilt", hoverRows: "line", hoverServers: "tip", hoverMessages: "", pressed: "twist", force: 90 }],
    Cinema: ["Everything opens like a lens", { enter: "iris", enterTime: 320, enterDelay: 0, hoverButtons: "vivid", hoverRows: "shade", hoverServers: "grow", hoverMessages: "", pressed: "dark", force: 100 }],
    Stage: ["Curtains, and light on what you point at", { enter: "curtain", enterTime: 300, enterDelay: 0, hoverButtons: "glow", hoverRows: "fill", hoverServers: "glow", hoverMessages: "", pressed: "sink", force: 110 }],
    Glitch: ["Jumps, flashes and wrong colors", { enter: "glitch", enterTime: 220, enterDelay: 0, hoverButtons: "wobble", hoverRows: "left", hoverServers: "vivid", hoverMessages: "", pressed: "flash", force: 130 }],
    Lens: ["Blurred, then sharp", { enter: "focus", enterTime: 260, enterDelay: 0, hoverButtons: "light", hoverRows: "shade", hoverServers: "light", hoverMessages: "", pressed: "dark", force: 100 }],
    Clockwork: ["Turns, ticks and swings", { enter: "door", enterTime: 260, enterDelay: 0, hoverButtons: "turn", hoverRows: "slide", hoverServers: "tilt", hoverMessages: "", pressed: "twist", force: 130 }],
    Jelly: ["Stretchy and soft", { enter: "stretch", enterTime: 300, enterDelay: 0, hoverButtons: "bounce", hoverRows: "slide", hoverServers: "pulse", hoverMessages: "", pressed: "squash", force: 140 }],
    Ink: ["Heavy shadows and lines", { enter: "blinds", enterTime: 220, enterDelay: 0, hoverButtons: "deep", hoverRows: "line", hoverServers: "deep", hoverMessages: "", pressed: "small", force: 110 }],
    Neon: ["Lights that switch on", { enter: "flash", enterTime: 180, enterDelay: 0, hoverButtons: "ring", hoverRows: "glow", hoverServers: "ring", hoverMessages: "", pressed: "flash", force: 120 }]
};

const root = "html:not(#_)";
/** Menus, small windows and big ones. Fatal's own window, which holds the whole page, only fades */
const POPS = `${root} :is([role="menu"], [class*="tooltip_"], .lunar-select-menu, .vc-notification-root)`, DIALOGS = `${root} [role="dialog"]:not(.fatal-window, [data-lunar-settings])`;
export const TARGETS: Record<string, [name: string, about: string, at: string]> = {
    hoverButtons: ["Buttons", "Everywhere in Discord and Fatal", `${root} :is(button[class*="lookFilled_"], .lunar-button, .lunar-chip, [class*="toolbar_"] :is(button, [role="button"]), [class*="channelTextArea_"] :is(button, [role="button"]))`],
    hoverRows: ["Channels, chats and members", "Each line in the lists", `${root} :is([class*="channel_"] > [class*="interactive_"], [class*="link_"]:has(> [class*="linkTop_"]), [data-list-item-id^="members-"])`],
    hoverServers: ["Server icons", "On the left", `${root} nav[class*="guilds_"] [class*="listItem_"] [data-list-item-id^="guildsnav___"]`],
    hoverMessages: ["Messages", "In chat", `${root} li[id^="chat-messages-"] > [class*="message_"]`]
};
export function motionCss(s: any): string[] {
    if (s.calm) return [];
    const css: string[] = [], f = (s.force ?? 100) / 100, way = ENTER[s.enter ?? ""], time = s.enterTime ?? 180;
    if (s.enter && way) css.push(
        `@keyframes fatal-enter { from { ${way[2]}; } }`,
        `:is(${POPS}, ${DIALOGS}) { animation: fatal-enter ${time}ms ${way[3] ?? "cubic-bezier(0.2, 0.9, 0.3, 1)"} ${s.enterDelay ?? 0}ms backwards !important; }`
    );
    for (const [key, [, , at]] of Object.entries(TARGETS)) {
        const now = HOVER[s[key] ?? ""], rule = now?.[2](f);
        if (!rule) continue;
        const what = rule.split(":")[0];
        if (what !== "animation") css.push(`${at} { transition: ${what} 0.16s ease-out; }`);
        css.push(`${at}:hover { ${rule.split("; ").map(r => r.startsWith("--") ? r : `${r} !important`).join("; ")}; }`);
    }
    if (css.some(c => c.includes("fatal-hop"))) css.push("@keyframes fatal-hop { 45% { translate: 0 var(--hop); } }");
    if (css.some(c => c.includes("fatal-wobble"))) css.push("@keyframes fatal-wobble { 25% { rotate: var(--turn); } 60% { rotate: calc(var(--turn) * -0.7); } }");
    if (css.some(c => c.includes("fatal-pulse"))) css.push("@keyframes fatal-pulse { 45% { scale: var(--size); } }");
    const press = PRESS[s.pressed ?? ""]?.[1](f);
    if (press) css.push(`${TARGETS.hoverButtons[2]}:active { ${press} !important; transition: none; }`);
    // Windows' own setting for fewer animations always wins
    return css.length ? [`@media (prefers-reduced-motion: no-preference) { ${css.join("\n")} }`] : [];
}
