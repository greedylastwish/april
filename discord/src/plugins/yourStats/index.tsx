/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import * as DataStore from "@api/DataStore";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import SettingsPlugin from "@plugins/_core/settings";
import { addPanel, removePanel } from "@utils/lunarDock";
import { removeFromArray } from "@utils/misc";
import { openFatal } from "@components/lunar/window";
import definePlugin, { IconComponent, PluginNative } from "@utils/types";
import { AuthenticationStore, useEffect, useState } from "@webpack/common";

interface Day { messages: number; words: number; reactions: number; voice: number; }
type Days = Record<string, Day>;

const Native = VencordNative.pluginHelpers.YourStats as PluginNative<typeof import("./native")>;
const KEY = "LunarYourStats";
const KEEP = 90;
const empty = (): Day => ({ messages: 0, words: 0, reactions: 0, voice: 0 });
const KINDS = ["messages", "words", "reactions", "voice"] as const;
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Days in a row with a message. It's kept apart, because the numbers per day are only kept for so long */
let streak = { days: 0, last: "" };
const yesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
};
function keepStreak() {
    const today = dateKey(new Date());
    if (!loaded || streak.last === today) return;
    streak = { days: streak.last === yesterday() ? streak.days + 1 : 1, last: today };
    Native.write("streak", streak);
}
/** The one the days themselves show */
function countStreak() {
    let n = 0, last = "";
    for (const d = new Date(); ; d.setDate(d.getDate() - 1)) {
        const key = dateKey(d);
        if (days[key]?.messages) n++, last ||= key;
        else if (n || key !== dateKey(new Date())) return { days: n, last };
    }
}

/** Never starts over. Days are only kept for a while, so this is counted next to them */
let total: Day & { since: string; } = { ...empty(), since: "" };
let days: Days = {};
let saving: ReturnType<typeof setTimeout> | undefined;
let voiceSince = 0;
let loaded = false;

function save() {
    clearTimeout(saving);
    saving = undefined;
    // Never before the saved numbers are in, or today's would be replaced
    if (loaded) { Native.write("stats", days); Native.write("total", total); }
}

function count(change: (day: Day) => void) {
    change(days[dateKey(new Date())] ??= empty());
    change(total);
    saving ??= setTimeout(save, 800);
}

function endVoice() {
    if (!voiceSince) return;
    const minutes = (Date.now() - voiceSince) / 60_000;
    voiceSince = 0;
    count(d => { d.voice += minutes; });
}

/** A call that's still going counts up to now, so closing Discord during one keeps the minutes */
function bank() {
    if (voiceSince) {
        const since = voiceSince;
        voiceSince = Date.now();
        count(d => { d.voice += (voiceSince - since) / 60_000; });
    }
    if (saving) save();
}
let banker: ReturnType<typeof setInterval> | undefined;

const time = (minutes: number) => minutes < 60 ? `${Math.round(minutes)} min` : `${Math.floor(minutes / 60).toLocaleString()} h ${Math.round(minutes % 60)} min`;
function StatsTab() {
    const [, refresh] = useState(0), [span, setSpan] = useState<"today" | "all">("today"), [long, setLong] = useState(14), [what, setWhat] = useState<keyof Day>("messages");
    useEffect(() => {
        const id = setInterval(() => refresh(n => n + 1), 5000);
        return () => clearInterval(id);
    }, []);

    const range = Array.from({ length: long }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - long + 1 + i);
        return { date, ...(days[dateKey(date)] ?? empty()) };
    });
    const today = range[long - 1];
    const most = Math.max(1, ...range.map(d => d[what]));
    const week = Array.from({ length: 7 }, (_, d) => range.filter(x => x.date.getDay() === d).reduce((n, x) => n + x[what], 0)), top = range.reduce((a, b) => b[what] > a[what] ? b : a), names = { messages: "Messages", words: "Words", reactions: "Reactions", voice: "Call minutes" } as Record<keyof Day, string>;
    const sum = (key: keyof Day) => Math.round(range.reduce((n, d) => n + d[key], 0));

    return (
        <SettingsTab>
            <Paragraph>Counted on this PC only. Nothing you write is saved, just the numbers.</Paragraph>
            <div className="lunar-chips" role="tablist" style={{ margin: "14px 0 0" }}>{([["today", "Today"], ["all", "All time"]] as const).map(([id, name]) => <button key={id} className="lunar-chip" role="tab" aria-selected={span === id} aria-pressed={span === id} onClick={() => setSpan(id)}>{name}</button>)}</div>
            <div className="lunar-stats-cards">
                {(span === "today" ? [
                    ["Messages", today.messages], ["Words", today.words], ["Reactions", today.reactions], ["In calls", time(today.voice)]
                ] : [
                    ["Messages", total.messages], ["Words", total.words], ["Reactions", total.reactions], ["In calls", time(total.voice)]
                ]).map(([label, value]) => <div key={label}><b>{value.toLocaleString()}</b><span>{label}</span></div>)}
            </div>
            <p className="lunar-quiet">{span === "today" ? "Starts over at midnight." : `Since ${new Date(`${total.since || dateKey(new Date())}T12:00`).toLocaleDateString()}. It never starts over.`} {[dateKey(new Date()), yesterday()].includes(streak.last) && streak.days > 1 ? `You've written something ${streak.days} days in a row.` : ""}</p>
            <div className="lunar-chips" style={{ margin: "12px 0 0" }}>{(Object.keys(names) as (keyof Day)[]).map(k => <button key={k} className="lunar-chip" aria-pressed={what === k} onClick={() => setWhat(k)}>{names[k]}</button>)}</div>
            <div className="lunar-chips" style={{ margin: "6px 0 0" }}>{[7, 14, 30, 90].map(n => <button key={n} className="lunar-chip" aria-pressed={long === n} onClick={() => setLong(n)}>{n} days</button>)}</div>
            <div className="lunar-stats-chart" role="img" aria-label={`${sum(what)} ${names[what].toLowerCase()} in the last ${long} days`}>
                {range.map(d => (
                    <div key={dateKey(d.date)} title={`${d.date.toLocaleDateString()}: ${d.messages} messages, ${d.words} words`}>
                        <i style={{ height: `${Math.max(2, 100 * d[what] / most)}%` }} />
                        <span>{long < 31 || d.date.getDate() === 1 ? d.date.getDate() : ""}</span>
                    </div>
                ))}
            </div>
            <Paragraph>
                Last {long} days: {sum("messages")} messages, {sum("words")} words, {sum("reactions")} reactions and {sum("voice")} minutes in calls.
            </Paragraph>
            {top[what] > 0 && <><h3 className="lunar-label" style={{ marginTop: 16 }}>By day of the week</h3>
                <div className="lunar-stats-chart" role="img" aria-label="By day of the week" style={{ height: 110 }}>{week.map((n, d) => <div key={d} title={`${Math.round(n)}`}><i style={{ height: `${Math.max(2, 100 * n / Math.max(1, ...week))}%` }} /><span>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]}</span></div>)}</div>
                <Paragraph>Your biggest day was {top.date.toLocaleDateString()}, with {Math.round(top[what])} {names[what].toLowerCase()}. On an average day it's {Math.round(sum(what) / long)}.</Paragraph></>}
        </SettingsTab>
    );
}

const Icon: IconComponent = props => (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor" {...props}>
        <path d="M4 13a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7H4v-7Zm6-9a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v16h-4V4Zm6 5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v11h-4V9Z" />
    </svg>
);

const entry = { key: "lunar_stats", title: "Your Stats", Component: wrapTab(StatsTab, "Stats"), Icon };

export default definePlugin({
    name: "YourStats",
    hidden: true,
    required: true,
    description: "Counts your own messages, words, reactions and call time, with a chart. Kept on your PC",
    tags: ["Utility", "Fun"],
    authors: [{ name: "april", id: 0n }],

    flux: {
        MESSAGE_CREATE({ message, optimistic }: any) {
            if (optimistic || message?.author?.id !== AuthenticationStore.getId()) return;
            const words = message.content?.trim() ? message.content.trim().split(/\s+/).length : 0;
            count(d => {
                d.messages++;
                d.words += words;
            });
            keepStreak();
        },
        MESSAGE_REACTION_ADD({ userId, optimistic }: any) {
            if (!optimistic && userId === AuthenticationStore.getId()) count(d => { d.reactions++; });
        },
        VOICE_CHANNEL_SELECT({ channelId }: any) {
            endVoice();
            if (channelId) voiceSince = Date.now();
        }
    },

    async start() {
        SettingsPlugin.customEntries.push(entry);
        addPanel({ id: "stats", icon: "chart", name: "Your stats", open: () => openFatal("lunar_stats") });
        banker = setInterval(bank, 60_000);
        window.addEventListener("pagehide", bank);
        const saved = await Native.read("stats").catch(() => null) as Days | null ?? await DataStore.get<Days>(KEY) ?? await DataStore.get<Days>("EmberYourStats") ?? {};
        const oldest = new Date();
        oldest.setDate(oldest.getDate() - KEEP);
        const early = days;
        days = Object.fromEntries(Object.entries(saved).filter(([key]) => key >= dateKey(oldest)));
        // Anything counted while this was loading is added on top
        for (const [key, day] of Object.entries(early)) {
            const to = days[key] ??= empty();
            for (const k of Object.keys(day) as (keyof Day)[]) to[k] = (to[k] ?? 0) + day[k];
        }
        // The first time, it begins with every day that's still there
        const all = await Native.read("total").catch(() => null) as typeof total | null, fresh = total;
        if (all) { total = { ...empty(), ...all }; for (const k of KINDS) total[k] += fresh[k]; }
        else { total = { ...empty(), since: Object.keys(days).sort()[0] ?? dateKey(new Date()) }; for (const d of Object.values(days)) for (const k of KINDS) total[k] += d[k] ?? 0; }
        loaded = true;
        save();
        const kept = await Native.read("streak").catch(() => null) as typeof streak | null, seen = countStreak();
        streak = kept?.days && kept.last >= seen.last && kept.days >= seen.days ? kept : seen;
        if (streak.last) Native.write("streak", streak);
    },

    stop() {
        removePanel("stats");
        removeFromArray(SettingsPlugin.customEntries, e => e.key === entry.key);
        clearInterval(banker);
        window.removeEventListener("pagehide", bank);
        endVoice();
        save();
        days = {};
        total = { ...empty(), since: "" };
        loaded = false;
    }
});
