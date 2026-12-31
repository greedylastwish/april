/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { isPluginEnabled, plugins } from "@api/PluginManager";
import { Button } from "@components/Button";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { LunarIcon } from "@components/lunar/icons";
import { openFatal } from "@components/lunar/window";
import { PluginNative } from "@utils/types";
import { Alerts, NavigationRouter, Select, TextInput, useEffect, useState } from "@webpack/common";

import { forget, health } from "./kept";
import type { ArchiveEntry } from "./native";

const Native = VencordNative.pluginHelpers.MessageArchive as PluginNative<typeof import("./native")>;
type Found = ArchiveEntry & { images: string[]; };

const KINDS = [
    { label: "Deleted and edited", value: "" },
    { label: "Deleted", value: "deleted" },
    { label: "Edited", value: "edited" }
];

function SavedImage({ name }: { name: string; }) {
    const [url, setUrl] = useState<string>();

    useEffect(() => {
        let made: string | undefined;
        let gone = false;
        Native.readImage(name).then(data => {
            if (!data || gone) return;
            made = URL.createObjectURL(new Blob([data as any]));
            setUrl(made);
        });
        return () => {
            gone = true;
            if (made) URL.revokeObjectURL(made);
        };
    }, [name]);

    return url ? <img className="lunar-archive-image" src={url} alt="Saved attachment" /> : null;
}

const face = (e: Found) => e.avatar ? `https://cdn.discordapp.com/avatars/${e.authorId}/${e.avatar}.webp?size=64` : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(e.authorId) >> 22n) % 6}.png`;
const LONG = 280;

/** One message on the timeline. Long ones and pictures open when you ask, so a page of them stays light */
function Entry({ entry: e, onRemove }: { entry: Found; onRemove(): void; }) {
    const [open, setOpen] = useState(false);
    const long = (e.text?.length ?? 0) > LONG || (e.before?.length ?? 0) > LONG || e.images.length > 1;
    const cut = (t: string) => open || t.length <= LONG ? t : `${t.slice(0, LONG).trimEnd()}…`;
    return (
        <article className="la-entry" data-kind={e.kind}>
            <img alt="" loading="lazy" src={face(e)} />
            <div>
                <header>
                    <b>{e.author}</b><time>{new Date(e.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time><span>{e.kind === "deleted" ? "Deleted" : "Edited"}</span>
                    <button onClick={() => NavigationRouter.transitionTo(`/channels/${e.guildId ?? "@me"}/${e.channelId}/${e.id}`)}>Go to</button>
                    <button onClick={onRemove}>Remove</button>
                </header>
                {e.before && <p className="la-before"><small>Before</small>{cut(e.before)}</p>}
                {e.text && <p>{e.before && <small>After</small>}{cut(e.text)}</p>}
                {!!e.files?.length && <p className="la-files">{e.files.join(", ")}</p>}
                {(open ? e.images : e.images.slice(0, 1)).map(name => <SavedImage key={name} name={name} />)}
                {long && <button className="lunar-mini" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : e.images.length > 1 ? `Show all, ${e.images.length} pictures` : "Show all of it"}</button>}
            </div>
        </article>
    );
}

function dayName(time: number) {
    const day = new Date(time).setHours(0, 0, 0, 0), days = Math.round((new Date().setHours(0, 0, 0, 0) - day) / 86_400_000);
    return days === 0 ? "Today" : days === 1 ? "Yesterday" : new Date(time).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: days > 300 ? "numeric" : undefined });
}
/** Days, and inside each day the chats, newest first. Messages from one chat that day sit together */
function daysOf(list: Found[]) {
    const days = new Map<string, Map<string, Found[]>>();
    for (const e of list) {
        const name = dayName(e.time);
        if (!days.has(name)) days.set(name, new Map());
        const chats = days.get(name)!;
        chats.has(e.channelId) ? chats.get(e.channelId)!.push(e) : chats.set(e.channelId, [e]);
    }
    return [...days];
}

function ArchiveTab() {
    const [query, setQuery] = useState("");
    const [kind, setKind] = useState("");
    const [limit, setLimit] = useState(50);
    const [version, refresh] = useState(0);
    const [result, setResult] = useState<{ total: number; entries: Found[]; }>();

    const [stats, setStats] = useState<Awaited<ReturnType<typeof Native.stats>>>();

    const [no, setNo] = useState("");
    useEffect(() => { Native.stats().then(s => { setStats(s); setNo(""); }, e => setNo(String(e?.message ?? e))); }, [version]);
    const trouble = no || health.trouble, chat = isPluginEnabled("MessageLogger"), rules = plugins.MessageLogger.settings!.store as any;
    const skips = ([["ignoreBots", "bots"], ["ignoreSelf", "your own messages"], ["ignoreUsers", "some people"], ["ignoreChannels", "some channels"], ["ignoreGuilds", "some servers"]] as const).filter(([k]) => rules[k]).map(([, n]) => n);
    if (rules.logDeletes === false) skips.push("all deleted messages");
    if (rules.logEdits === false) skips.push("all edited messages");

    useEffect(() => {
        let gone = false;
        const id = setTimeout(() => Native.search(query, kind, limit).then(r => gone || setResult(r), e => gone || setNo(String(e?.message ?? e))), query ? 200 : 0);
        return () => {
            gone = true;
            clearTimeout(id);
        };
    }, [query, kind, limit, version]);

    return (
        <SettingsTab>
            <div className="lunar-archive-stats">
                {([["Deleted", stats?.deleted], ["Edited", stats?.edited], ["Today", stats?.today], ["Saved images", stats?.images]] as const).map(([label, value]) => (
                    <div key={label}><b>{value ?? "–"}</b><span>{label}</span></div>
                ))}
            </div>
            <p className="la-health" data-bad={!!trouble || undefined} role="status"><LunarIcon name={trouble ? "warn" : "check"} size={18} /><span>{trouble ? `Something is wrong with the file, so nothing new is kept: ${trouble}` : `Saving since ${new Date(health.since || Date.now()).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Discord only tells april about messages that are deleted while it's running, and the text is only known if Discord had loaded the message.${skips.length ? ` Skipped, as set in Deleted Messages: ${skips.join(", ")}.` : ""}`}</span></p>
            {!chat && <p className="la-health"><LunarIcon name="info" size={18} /><span>They're kept here, but not shown in chats, because Deleted Messages is off.</span><button className="lunar-mini" onClick={() => openFatal("lunar_personal", "Deleted")}>Open it</button></p>}
            <div className="lunar-archive-bar">
                <TextInput placeholder="Search text, people or channels" value={query} onChange={setQuery} />
                <Select options={KINDS} select={setKind} isSelected={v => v === kind} serialize={String} />
            </div>
            <div className="lunar-archive-actions">
                <Button size="small" variant="secondary" onClick={() => Native.openFolder()}>Open folder</Button>
                <Button
                    size="small"
                    variant="dangerPrimary"
                    onClick={() => Alerts.show({
                        title: "Clear the archive?",
                        body: "This deletes every saved message and image. It can't be undone.",
                        confirmText: "Delete everything",
                        cancelText: "Cancel",
                        onConfirm: () => forget().then(() => refresh(v => v + 1))
                    })}
                >
                    Clear archive
                </Button>
            </div>
            {result && !result.entries.length && (
                <Paragraph>{query || kind ? "Nothing matches." : "Nothing here yet. Deleted and edited messages will show up here."}</Paragraph>
            )}
            {result && daysOf(result.entries).map(([day, chats]) => (
                <section key={day} className="la-day" aria-label={day}>
                    <h3><span>{day}</span></h3>
                    {[...chats].map(([id, list]) => (
                        <details key={id} className="la-chat" open>
                            <summary><b>{list[0].where}</b><small>{list.length} {list.length === 1 ? "message" : "messages"}</small><LunarIcon name="chevron" size={18} /></summary>
                            {list.map(e => <Entry key={e.id + e.time} entry={e} onRemove={() => forget(e).then(() => refresh(v => v + 1))} />)}
                        </details>
                    ))}
                </section>
            ))}
            {result && result.total > result.entries.length && (
                <Button size="small" variant="secondary" onClick={() => setLimit(l => l + 50)}>
                    Show more ({result.total - result.entries.length} left)
                </Button>
            )}
        </SettingsTab>
    );
}

export default wrapTab(ArchiveTab, "Archive");
