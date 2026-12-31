/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { ConfirmModal, FluxDispatcher, openModal } from "@webpack/common";

import { cleanLink, cleanText, dropRules, LINKS, loadRules } from "./clean";
import { dangerOf, dangerOfFile } from "./danger";

const settings = definePluginSettings({
    mine: { type: OptionType.BOOLEAN, description: "Clean the links I send", default: true },
    theirs: { type: OptionType.BOOLEAN, description: "Clean the links others send. Messages you've already loaded stay as they are", default: true },
    warn: { type: OptionType.BOOLEAN, description: "Warn me about dangerous links, and ask before one opens", default: true },
    files: { type: OptionType.BOOLEAN, description: "Mark programs that pretend to be a picture or document", default: true }
});

/** Every message passes here before Discord shows it, so the link you see is the one you'd open and copy */
function tidy(m: any) {
    if (!m) return;
    if (typeof m.content === "string") m.content = cleanText(m.content);
    for (const e of m.embeds ?? []) if (typeof e?.url === "string") e.url = cleanLink(e.url);
}
let running = false, listening = false;
function onEvent(e: any) {
    // Everything Discord does passes here, hundreds of things a minute, so the name comes first
    if (e.type !== "MESSAGE_CREATE" && e.type !== "MESSAGE_UPDATE" && e.type !== "LOAD_MESSAGES_SUCCESS" || !running || !settings.store.theirs) return false;
    try {
        if (e.type === "MESSAGE_CREATE" || e.type === "MESSAGE_UPDATE") tidy(e.message);
        else if (e.type === "LOAD_MESSAGES_SUCCESS") e.messages?.forEach(tidy);
    } catch (err) {
        new Logger("LinkProtection").error("Couldn't clean a message", err);
    }
    return false;
}

const allowed = new Set<string>(), judged = new Map<string, string | undefined>();
/** The same link is asked about each time its message is drawn */
function judge(link: string) {
    if (!judged.has(link)) {
        if (judged.size > 1000) judged.clear();
        judged.set(link, dangerOf(link));
    }
    return judged.get(link);
}
function onClick(e: MouseEvent) {
    const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="http"]');
    if (!link || !settings.store.warn || e.button > 1 || !link.closest('li[id^="chat-messages-"], [class*="layer_"], [class*="userProfile"]')) return;
    const why = dangerOf(link.href);
    if (!why || allowed.has(link.href)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openModal(props => <ConfirmModal {...props} title="This link looks dangerous" subtitle={why} confirmText="Don't open it" cancelText="Open it anyway" variant="primary" onConfirm={() => { }} onCancel={() => { allowed.add(link.href); link.click(); }} />);
}

function Warning({ message }: { message: any; }) {
    const { warn, files } = settings.use(["warn", "files"]), found = new Set<string>();
    if (warn) for (const l of message.content?.match(LINKS) ?? []) { const why = judge(l); if (why) found.add(why); }
    if (files) for (const a of message.attachments ?? []) { const why = dangerOfFile(a.filename ?? ""); if (why) found.add(why); }
    return found.size ? <div className="april-danger" role="note">{[...found].map(w => <p key={w}><LunarIcon name="warn" size={18} /><span>{w}</span></p>)}</div> : null;
}

export default definePlugin({
    name: "ClearURLs",
    description: "Cleans tracking out of links you send and get, and warns about IP grabbers, look-alike sites and risky files",
    tags: ["Privacy", "Utility"],
    searchTerms: ["Link Protection", "tracking", "ip grabber", "token grabber", "scam", "phishing", "security"],
    authors: [Devs.adryd, Devs.thororen],
    settings,

    start() {
        running = true;
        loadRules().catch(e => new Logger("LinkProtection").warn("The long list of trackers didn't load, so only the common ones are cleaned", e));
        if (!listening) { listening = true; FluxDispatcher.addInterceptor(onEvent); }
        document.addEventListener("click", onClick, true);
        document.addEventListener("auxclick", onClick, true);
    },
    stop() {
        running = false;
        dropRules();
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("auxclick", onClick, true);
    },

    onBeforeMessageSend(_, msg) { if (settings.store.mine) msg.content = cleanText(msg.content); },
    onBeforeMessageEdit(_channel, _id, msg) { if (settings.store.mine) msg.content = cleanText(msg.content); },
    renderMessageAccessory: ({ message }) => message ? <Warning message={message} /> : null
});
