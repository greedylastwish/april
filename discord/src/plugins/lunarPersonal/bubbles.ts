/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * The boxes around messages: around the whole message with its picture, or only around the text.
 * Nothing is added until something here is changed, so a theme's own bubbles stay as they were.
 */
export type Bubble = "card" | "text" | "none";
export const BUBBLES: [string, string][] = [["Normal", ""], ["Whole message", "card"], ["Just the text", "text"], ["None", "none"]];
export const BUBBLE_KEYS = ["bubble", "bubbleFill", "bubbleColor", "bubbleLine", "bubbleWidth", "bubbleLineColor", "bubbleRound", "bubblePad", "bubbleGap"];
/** What each slider stands at before it's moved */
export const USUAL = { card: { bubbleFill: 46, bubbleLine: 20, bubbleWidth: 1, bubbleRound: 14, bubblePad: 2, bubbleGap: 4 }, text: { bubbleFill: 52, bubbleLine: 40, bubbleWidth: 1, bubbleRound: 18, bubblePad: 7, bubbleGap: 3 } };

/** Which kind is on screen now */
export const bubbleOf = (s: any, layout?: string): Bubble => s.bubble || (s.parts?.messages === "cards" ? "card" : layout === "bubbles" ? "text" : "none");

const HTML = "html[data-lunar]:not(#_):not(#_)", MSG = 'li[id^="chat-messages-"]';
const LIVE = `${MSG}.lunar-live-message`, CARD = `${MSG} > [class*="message_"]`;
const TEXT = `${MSG} [id^="message-content-"]:not([class*="repliedMessage"] *, [class*="repliedText"]):not(:empty)`;
/** The letters of a deleted message are colored through their background, so that one is left alone */
const LEFT = ":not(.messagelogger-deleted *, .messagelogger-deleted)";
const hex = (v: any, usual: string) => /^#[\da-f]{6}$/i.test(v ?? "") ? v : usual;

export function bubbleCss(s: any): string[] {
    const cards = s.parts?.messages === "cards", at = (kind: "card" | "text", key: string) => s[key] >= 0 ? s[key] : (USUAL[kind] as any)[key];
    const look = (kind: "card" | "text") => `background: color-mix(in srgb, ${hex(s.bubbleColor, "var(--t-back, #111)")} ${at(kind, "bubbleFill")}%, transparent) !important; box-shadow: ${at(kind, "bubbleWidth") && at(kind, "bubbleLine") ? `inset 0 0 0 ${at(kind, "bubbleWidth")}px color-mix(in srgb, ${hex(s.bubbleLineColor, "var(--lunar-a)")} ${at(kind, "bubbleLine")}%, transparent)` : "none"} !important;`;
    const round = (kind: "card" | "text", own: boolean) => s.bubbleRound >= 0 ? `border-radius: ${s.bubbleRound}px !important;` : own ? `border-radius: calc(${USUAL[kind].bubbleRound}px * var(--lunar-k, 1)) !important;` : "";
    const card = (own: boolean) => [
        `${HTML} :is(${CARD}, ${LIVE}) { margin: ${at("card", "bubbleGap")}px 12px !important; ${s.bubblePad >= 0 ? `padding-block: ${s.bubblePad}px !important;` : ""} ${round("card", own)} }`,
        // A ping and a deleted message keep the color that marks them
        `${HTML} :is(${MSG}:not(.messagelogger-deleted) > [class*="message_"]:not([class*="mentioned"]), ${LIVE}) { ${look("card")} }`
    ];
    const text = (own: boolean, when = "") => [`${HTML}${when} ${TEXT} { ${own ? "width: fit-content; max-width: calc(100% - 24px); box-sizing: border-box;" : ""} ${own || s.bubblePad >= 0 ? `padding: ${at("text", "bubblePad")}px ${at("text", "bubblePad") * 2}px !important;` : ""} margin: ${at("text", "bubbleGap")}px 0 0 !important; ${round("text", own)} }`, `${HTML}${when} ${TEXT}${LEFT} { ${look("text")} }`];
    const noCard = `${HTML} ${CARD}:not([class*="mentioned"]) { box-shadow: none !important; } ${HTML} ${MSG}:not(.messagelogger-deleted) > [class*="message_"]:not([class*="mentioned"]) { background: none !important; }`;
    const noText = `${HTML} ${TEXT} { padding: 0 !important; margin: 0 !important; } ${HTML} ${TEXT}${LEFT} { background: none !important; box-shadow: none !important; }`;

    if (s.bubble === "card") return [noText, ...card(true)];
    if (s.bubble === "text") return [noCard, ...text(true)];
    if (s.bubble === "none") return [noCard, noText];
    const changed = BUBBLE_KEYS.some(k => k.endsWith("Color") ? !!s[k] : k !== "bubble" && s[k] >= 0);
    // The small preview in Personalize has no message of its own kind for the normal cards to find
    if (!changed) return cards ? [`${HTML} ${LIVE} { margin: 4px 0 !important; border-radius: 14px; ${look("card")} }`] : [];
    return [...cards ? card(false) : [], ...text(false, '[data-lunar~="ui-bubbles"]')];
}
