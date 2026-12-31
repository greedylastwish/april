/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, RelationshipStore, useEffect, useMemo, useRef, UserStore } from "@webpack/common";

import { copyOf, scamIn } from "./scams";

const settings = definePluginSettings({
    scams: { type: OptionType.BOOLEAN, description: "Warn under messages that use a known trick", default: true },
    copies: { type: OptionType.BOOLEAN, description: "Warn when someone in your DMs has nearly the same name as one of your friends", default: true },
    blur: { type: OptionType.BOOLEAN, description: "Blur pictures in DMs from people who aren't friends, until I press them", default: true }
});

/** The answer for one person, kept for a minute, since all of their messages ask the same thing */
const answers = new Map<string, { at: number; name: string; real: any; }>();
function realOne(author: any) {
    const name = `${author.username}\n${author.globalName}`, had = answers.get(author.id);
    if (had && had.name === name && Date.now() - had.at < 60_000) return had.real;
    const real = copyOf(author, RelationshipStore.getFriendIDs().map(id => UserStore.getUser(id)).filter(Boolean) as any[]);
    if (answers.size > 200) answers.clear();
    answers.set(author.id, { at: Date.now(), name, real });
    return real;
}

function Watch({ message }: { message: any; }) {
    const { scams, copies, blur } = settings.use(["scams", "copies", "blur"]), ref = useRef<HTMLSpanElement>(null), { author } = message, me = author.id === UserStore.getCurrentUser()?.id;
    const dm = ChannelStore.getChannel(message.channel_id)?.isDM?.() ?? false, stranger = dm && !me && !author.bot && !RelationshipStore.isFriend(author.id);
    const found = useMemo(() => {
        if (me) return [];
        const out: string[] = [], trick = scams && message.content ? scamIn(message.content) : undefined;
        if (trick) out.push(trick);
        const real = copies && stranger ? realOne(author) : undefined;
        if (real) out.push(`This isn't your friend ${real.globalName || real.username}. The name is nearly the same, but it's another account, and you aren't friends with it.`);
        return out;
    }, [message.content, scams, copies, stranger]);
    useEffect(() => {
        const row = ref.current?.closest("li");
        if (!row || !blur || !stranger) return;
        row.setAttribute("data-april-stranger", "");
        const show = (e: Event) => { if (!row.hasAttribute("data-april-stranger") || !(e.target as Element).closest?.('[class*="mediaAttachmentsContainer"], [class*="embedWrapper"], [class*="imageWrapper"]')) return; e.preventDefault(); e.stopPropagation(); row.removeAttribute("data-april-stranger"); };
        row.addEventListener("click", show, true);
        return () => { row.removeEventListener("click", show, true); row.removeAttribute("data-april-stranger"); };
    }, [blur, stranger]);
    if (!found.length && !(blur && stranger)) return null;
    return <><span ref={ref} hidden />{!!found.length && <div className="april-danger" role="note">{found.map(w => <p key={w}><LunarIcon name="warn" size={18} /><span>{w}</span></p>)}</div>}</>;
}

export default definePlugin({
    name: "StrangerSafety",
    description: "Warns about known scams and people who copy your friends, and blurs pictures strangers send you",
    tags: ["Privacy", "Chat"],
    searchTerms: ["scam", "impostor", "impersonator", "phishing", "nitro scam", "blur", "dm", "security"],
    authors: [{ name: "april", id: 0n }],
    settings,

    renderMessageAccessory: ({ message }) => message?.author ? <Watch message={message} /> : null
});
