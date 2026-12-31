/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./paints.css";

import { ColorField } from "@components/lunar/colors";
import { LunarIcon } from "@components/lunar/icons";
import { NOT_PROFILE } from "@utils/lunarCss";
import { useMemo, useState } from "@webpack/common";

/*
 * One color at a time, for the small things a theme decides on its own. Each is a set of Discord's own color names, a rule of
 * its own, or both. Whatever isn't set stays with the theme
 */
type Sample = "dot" | "ring" | "badge" | "text" | "link" | "bar" | "line" | "button" | "box" | "switch" | "mark" | "tag" | "caret" | "icon" | "typing" | "check" | "slider";
interface Paint { name: string; about: string; sample: Sample; vars?: string; css?: (c: string) => string; words?: string; }
const p = (name: string, about: string, sample: Sample, vars = "", css?: Paint["css"], words = ""): Paint => ({ name, about, sample, vars, css, words });
const MSG = 'li[id^="chat-messages-"]', B = "!important";

export const PAINTS: Record<string, [title: string, list: Record<string, Paint>]> = {
    status: ["Status dots", {
        online: p("Online", "The dot next to people who are here", "dot", "icon-status-online text-status-online status-online"),
        idle: p("Idle", "Away for a while", "dot", "icon-status-idle text-status-idle status-idle"),
        dnd: p("Do not disturb", "Busy", "dot", "icon-status-dnd text-status-dnd status-dnd"),
        streaming: p("Streaming", "Live right now", "dot", "icon-status-streaming text-status-streaming status-streaming"),
        offline: p("Offline", "Gone or invisible", "dot", "icon-status-offline text-status-offline status-offline"),
    }],
    unread: ["Unread and pings", {
        badge: p("Number badges", "The number on servers, DMs and channels", "badge", "badge-notification-background icon-feedback-notification background-feedback-notification", c => `[class*="numberBadge_"] { background-color: ${c} ${B}; }`, "ping count notification red"),
        badgeText: p("Number in the badge", "The digits themselves", "text", "badge-notification-text", c => `[class*="numberBadge_"] { color: ${c} ${B}; }`),
        serverBar: p("Bar next to a server", "The small bar for unread and open servers", "bar", "", c => `[class*="listItem_"] [class*="pill_"] [class*="item_"], [class*="listItem_"] [class*="pill_"] > span { background-color: ${c} ${B}; }`, "pill indicator"),
        unreadRow: p("Bar next to an unread channel", "At the edge of the channel list", "bar", "", c => `[class*="unreadPill_"], [class*="unreadRelevant_"], [class*="link_"] > [class*="unread_"] { background-color: ${c} ${B}; }`),
        newLine: p("New messages line", "Where you stopped reading", "line", "", c => `[id="---new-messages-bar"] { border-color: ${c} ${B}; } [id="---new-messages-bar"] [class*="unreadPill_"] { background-color: ${c} ${B}; } [id="---new-messages-bar"] [class*="unreadPillCapStroke_"] { fill: ${c} ${B}; color: ${c} ${B}; }`, "divider red"),
        newBar: p("Bar above the chat", "“12 new messages since 4:20”", "button", "", c => `[class*="newMessagesBar_"], [class*="newMessagesPill_"], [class*="jumpToPresentBar_"] { background: ${c} ${B}; }`)
    }],
    messages: ["Messages", {
        time: p("Time next to a name", "And the small time in front of a message", "text", "chat-text-muted", c => `${MSG} [class*="timestamp_"] { color: ${c} ${B}; }`, "timestamp clock"),
        edited: p("“edited”", "The small word after a changed message", "text", "", c => `${MSG} [class*="edited_"] { color: ${c} ${B}; }`),
        mention: p("Mentions", "The letters of @names and #channels", "tag", "mention-foreground"),
        mentionBack: p("Behind mentions", "The box around @names and #channels", "box", "mention-background"),
        pingBack: p("Behind a message that pings you", "The whole row", "box", "", c => `${MSG} [class*="mentioned_"] { background: color-mix(in srgb, ${c} 16%, transparent) ${B}; }`, "mentioned yellow"),
        pingBar: p("Edge of a message that pings you", "The bar on its left", "bar", "", c => `${MSG} [class*="mentioned_"]::before { background: ${c} ${B}; }`),
        hover: p("Behind the message you point at", "Very faint is best", "box", "", c => `${MSG} [class*="message_"]:hover { background-color: color-mix(in srgb, ${c} 12%, transparent) ${B}; }`),
        link: p("Links", "Addresses in messages and pages", "link", "text-link"),
        quote: p("Quote bar", "Next to quoted text", "bar", "spine-default", c => `[class*="blockquoteDivider_"] { background-color: ${c} ${B}; }`),
        code: p("Behind code", "Code blocks and code in a sentence", "box", "background-code", c => `[class*="markup_"] code { background: ${c} ${B}; }`),
        codeText: p("Code letters", "Where a language gives them no color", "text", "", c => `[class*="markup_"] code { color: ${c} ${B}; }`),
        spoiler: p("Hidden spoilers", "Before you press them", "box", "spoiler-hidden-background", c => `[class*="spoilerMarkdownContent_"][class*="hidden_"] { background: ${c} ${B}; }`),
        embed: p("Edge of link previews", "The bar on their left", "bar", "", c => `${MSG} [class*="embedFull_"] { border-left-color: ${c} ${B}; }`),
        day: p("Day line", "The date between two days", "line", "", c => `[class*="chatContent_"] [role="separator"]:not([id="---new-messages-bar"]) { border-color: ${c} ${B}; } [class*="chatContent_"] [role="separator"]:not([id="---new-messages-bar"]) > span { color: ${c} ${B}; }`, "divider date"),
        reaction: p("Your reactions", "The ones you pressed too", "box", "", c => `[class*="reactionMe_"] { background: color-mix(in srgb, ${c} 24%, transparent) ${B}; border-color: ${c} ${B}; }`),
        reactionCount: p("Numbers on reactions", "How many pressed it", "text", "", c => `[class*="reactionCount_"] { color: ${c} ${B}; }`),
        bot: p("App tag", "The label next to bots", "button", "", c => `[class*="botTag"] { background: ${c} ${B}; }`, "bot verified")
    }],
    writing: ["Message box", {
        placeholder: p("Hint text", "“Message #general”", "text", "input-placeholder-text-default channel-text-area-placeholder"),
        caret: p("Text cursor", "The blinking line while you write", "caret", "", c => `:is(input, textarea, [contenteditable="true"]) { caret-color: ${c} ${B}; }`, "caret blinking"),
        boxIcons: p("Buttons in the message box", "Gift, GIF, sticker, emoji and apps", "icon", "", c => `[class*="channelTextArea_"] [class*="buttons_"] :is(button, [role="button"]):not(:hover) { color: ${c} ${B}; --icon-default: ${c}; --interactive-icon-default: ${c}; }`),
        attach: p("Plus button", "On the left of the message box", "icon", "", c => `[class*="channelTextArea_"] [class*="attachButton_"], [class*="channelTextArea_"] [class*="attachButton_"] svg { color: ${c} ${B}; }`, "upload attach"),
        typing: p("“is typing”", "The moving dots and the words below", "typing", "", c => `[class*="typing_"], [class*="typing_"] :is(strong, span), [class*="typingDots_"] { color: ${c} ${B}; } [class*="typing_"] svg :is(circle, path) { fill: ${c} ${B}; }`)
    }],
    lists: ["Channels and people", {
        channelIcon: p("Channel icons", "#, speaker and the others", "icon", "channel-icon"),
        channel: p("Channel names", "The ones you have read", "text", "channels-default"),
        category: p("Category names", "Above groups of channels", "text", "", c => `[data-list-item-id^="channels___"][aria-expanded] :is([class*="name_"], svg) { color: ${c} ${B}; }`),
        group: p("Titles in the member list", "Online, roles and so on", "text", "", c => `[class*="membersGroup"] { color: ${c} ${B}; }`, "role heading"),
        activity: p("What people are doing", "The line under a name", "text", "", c => `[class*="membersWrap_"] [class*="activity_"], [class*="privateChannels_"] [class*="subText_"] { color: ${c} ${B}; }`, "playing listening")
    }],
    voice: ["Voice", {
        speaking: p("Ring while talking", "Around people who are speaking", "ring", "status-speaking status-positive", c => `[class*="avatarSpeaking_"] { box-shadow: inset 0 0 0 2px ${c} ${B}; } [class*="speaking_"] { border-color: ${c} ${B}; }`, "green speaker"),
        connected: p("Voice connected", "The line above your name in a call", "text", "icon-voice-connected"),
        leave: p("Leave the call", "And other red buttons", "button", "control-critical-primary-background-default control-critical-primary-border-default", undefined, "disconnect hang up delete danger")
    }],
    controls: ["Buttons and switches", {
        button: p("Main buttons", "Save, Join, Send", "button", "control-primary-background-default control-primary-border-default"),
        buttonText: p("Letters on main buttons", "", "text", "control-primary-text-default control-primary-text-hover control-primary-text-active"),
        second: p("Other buttons", "Cancel, Edit and such", "button", "control-secondary-background-default"),
        good: p("Green buttons", "Accept and join a call", "button", "control-connected-background-default control-connected-border-default"),
        switch: p("Switches that are on", "In settings", "switch", "", c => `[role="switch"][aria-checked="true"], [class*="control_"][class*="checked_"], [class*="container_"][class*="checked_"], label:has(> input[role="switch"]:checked) { background-color: ${c} ${B}; }`, "toggle"),
        check: p("Ticked boxes and circles", "In lists and settings", "check", "checkbox-background-selected-default checkbox-border-selected-default radio-background-selected-default radio-border-selected-default", undefined, "checkbox radio"),
        slider: p("Filled part of sliders", "Volume and others", "slider", "slider-indicator-background control-brand-foreground control-brand-foreground-new"),
        focus: p("Keyboard ring", "Around what Tab has reached", "ring", "border-focus")
    }],
    rest: ["Around Discord", {
        icons: p("Icons at the top", "Pins, threads, inbox and members", "icon", "", c => `[class*="toolbar_"] :is(svg, [class*="iconWrapper_"]):not(:hover) { color: ${c} ${B}; }`, "toolbar title bar"),
        account: p("Mute, deafen and settings", "Next to your name", "icon", "", c => `section[class*="panels_"] button:not([aria-checked="true"], :hover) { color: ${c} ${B}; --icon-default: ${c}; --interactive-icon-default: ${c}; }`),
        dividers: p("Thin lines", "Between parts of a page", "line", "border-subtle"),
        inputs: p("Edge of text fields", "Search and forms", "box", "input-border-default"),
        scroll: p("Scrollbars", "The part you drag", "bar", "scrollbar-auto-thumb scrollbar-thin-thumb scrollbar-auto-scrollbar-color-thumb"),
        danger: p("Warnings", "Red words, such as Delete and Block", "text", "text-feedback-critical icon-feedback-critical status-danger"),
        good: p("Good news", "Green words", "text", "text-feedback-positive icon-feedback-positive")
    }]
};
export type Paints = Record<string, string>;
const HEX = /^#[\da-f]{6}$/i;
const EACH = Object.entries(PAINTS).flatMap(([group, [, list]]) => Object.entries(list).map(([id, x]) => [`${group}.${id}`, x] as const));
export const PAINT_WORDS = EACH.map(([id, x]) => [x.name, `color hex ${PAINTS[id.split(".")[0]][0]} ${x.about} ${x.words}`, id] as const);

const THEMED = `:is(.theme-dark, .theme-light, .theme-darker, .theme-midnight, .custom-theme-background)${NOT_PROFILE}`;
export function paintsCss(chosen: Paints = {}) {
    const mine = EACH.filter(([id]) => HEX.test(chosen[id] ?? ""));
    if (!mine.length) return [];
    const vars = mine.flatMap(([id, x]) => x.vars ? x.vars.split(" ").map(v => `--${v}: ${chosen[id]} !important;`) : []);
    // Told twice as firmly as the theme says it, so the order of the two doesn't matter
    const root = "html[data-lunar]:not(#_)";
    return [
        ...vars.length ? [`${root}${THEMED}, ${root} ${THEMED} { ${vars.join(" ")} }`] : [],
        ...mine.filter(([, x]) => x.css).map(([id, x]) => x.css!(chosen[id]).replace(/(^|\} )([^{}]+)\{/g, (_, a, b) => `${a}${root} :is(${b.trim().replace(/::before$/, "")})${/::before$/.test(b.trim()) ? "::before" : ""} {`))
    ];
}

/** The color it has now, as a code */
function nowOf(x: Paint) {
    const probe = document.createElement("i");
    probe.style.color = x.vars ? `var(--${x.vars.split(" ")[0]}, #9aa0c0)` : "var(--lunar-a, #ff9fdc)";
    document.body.append(probe);
    const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number) ?? [];
    probe.remove();
    return r == null || Number.isNaN(b) ? "#9aa0c0" : `#${[r, g, b].map(v => Math.round(v <= 1 && !Number.isInteger(v) ? v * 255 : v).toString(16).padStart(2, "0")).join("")}`;
}

const TEXT: Partial<Record<Sample, string>> = { text: "Aa", link: "a link", tag: "@Kaori", badge: "3", button: "Join" };
export const PaintSample = ({ kind, color }: { kind: Sample; color: string; }) => <i className="fatal-paint" data-kind={kind} style={{ "--c": color } as any} aria-hidden="true">{TEXT[kind] ?? (kind === "icon" ? <LunarIcon name="bell" size={18} /> : kind === "typing" ? <><u /><u /><u /></> : null)}</i>;

export function PaintsPage({ s, find }: { s: any; find?: string; }) {
    const chosen: Paints = s.paints ?? {}, [open, setOpen] = useState(""), [query, setQuery] = useState("");
    const usual = useMemo(() => Object.fromEntries(EACH.map(([id, x]) => [id, nowOf(x)])), [Object.keys(chosen).length]);
    const put = (id: string, hex?: string) => { const { [id]: _, ...rest } = chosen; s.paints = hex ? { ...rest, [id]: hex } : rest; };
    const words = query.trim().toLowerCase(), count = Object.keys(chosen).length;
    const shown = Object.entries(PAINTS).map(([group, [title, list]]) => [group, title, Object.entries(list).filter(([, x]) => !words || `${title} ${x.name} ${x.about} ${x.words}`.toLowerCase().includes(words))] as const).filter(g => g[2].length);
    return (
        <>
            <div className="fatal-paint-top">
                <label><LunarIcon name="search" size={17} /><input value={query} onChange={e => setQuery(e.currentTarget.value)} placeholder="Find something to color" aria-label="Find something to color" /></label>
                <button className="lunar-button" disabled={!count} onClick={() => { s.paints = {}; }}>{count ? `Put all ${count} back` : "Nothing changed yet"}</button>
            </div>
            {!shown.length && <p className="lunar-empty">Nothing by that name. Try dot, badge, link or button.</p>}
            {shown.map(([group, title, list]) => (
                <section key={group} className="lunar-group" aria-label={title}>
                    <header><h3>{title}</h3></header>
                    <div className="fatal-paints">
                        {list.map(([key, x]) => {
                            const id = `${group}.${key}`, mine = chosen[id], color = mine ?? usual[id];
                            return (
                                <div key={id} data-mine={!!mine || undefined} data-found={find === id || undefined} ref={find === id ? e => e?.scrollIntoView({ block: "center" }) : undefined}>
                                    <PaintSample kind={x.sample} color={color} />
                                    <ColorField label={x.name} about={x.about || undefined} open={open === id} onOpen={o => setOpen(o ? id : "")} value={color} set={hex => put(id, hex)} reset={mine ? () => put(id) : undefined}
                                        extra={mine && <button className="lunar-x" aria-label={`Put ${x.name} back`} title="Put it back" onClick={() => put(id)}><LunarIcon name="undo" size={15} /></button>} />
                                </div>
                            );
                        })}
                    </div>
                </section>
            ))}
        </>
    );
}
