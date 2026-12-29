/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PlainSettings, Settings } from "@api/Settings";
import { ChannelStore, FluxDispatcher, GuildStore, SelectedChannelStore, UserStore } from "@webpack/common";

import { GROUPS, only } from "./groups";
import { lookNow, looks, Values, wear } from "./own";
import { byId } from "./themes";
import { forgetPlace, silently, SWITCHED, turn } from "./undo";

/*
 * Looks that belong to one server, one channel, one chat or all DMs. Everything else shares the usual look, which waits in
 * `base` while another one is on. Nothing here runs until there is at least one
 */
export interface Place { name: string; groups: string[]; values: Values; }
const plain = () => (PlainSettings.plugins.LunarThemes ?? {}) as any;
const store = () => Settings.plugins.LunarThemes as any;
export const places = () => (plain().places ?? {}) as Record<string, Place>;
export const here = () => (plain().here ?? "") as string;
const save = (list: Record<string, Place>) => { store().places = JSON.parse(JSON.stringify(list)); };

/** The look with whether each of its plugins is on */
export const fullLook = (): Values => {
    const look = lookNow() as any;
    for (const p of SWITCHED) (look[p] ??= {}).enabled = (PlainSettings.plugins[p] as any)?.enabled === true;
    return look;
};
export function wearFull(look: Values) {
    wear(look, true);
    for (const p of SWITCHED) if (typeof look[p]?.enabled === "boolean") turn(p, look[p].enabled as boolean);
}
const merge = (a: Values, b: Values): Values => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(p => [p, { ...a[p], ...b[p] }]));
const others = (groups: string[]) => Object.keys(GROUPS).filter(g => !groups.includes(g));

/** Which look counts where you are. A channel's own comes before its server's */
export function lookFor(guild?: string | null, channel?: string | null) {
    const all = places(), c = channel ? ChannelStore?.getChannel(channel) as any : undefined, g = guild && guild !== "@me" ? guild : c?.guild_id;
    return [channel && `c:${channel}`, c?.parent_id && `c:${c.parent_id}`, g ? `g:${g}` : "dms"].find(k => k && all[k]) || "";
}
/** Changes to the other look, and keeps what was changed here where it belongs */
export function goPlace(next: string) {
    const from = here(), all = places();
    if (!all[next]) next = "";
    if (from === next) return;
    const now = fullLook();
    let base = (plain().base ?? now) as Values;
    if (!from) base = now;
    else if (all[from]) {
        const mine = all[from];
        save({ ...all, [from]: { ...mine, values: only(now, mine.groups) } });
        base = merge(base, only(now, others(mine.groups)));
    }
    store().base = next ? JSON.parse(JSON.stringify(base)) : null;
    store().here = next;
    const to = places()[next];
    silently(() => wearFull(to ? merge(base, only(to.values, to.groups)) : base), next);
}

let timer: ReturnType<typeof setTimeout> | undefined, held = "";
function arrived(guild?: string | null, channel?: string | null) {
    if (!Object.keys(places()).length && !here()) return;
    const spot = `${guild}/${channel}`;
    // "Change it everywhere" lasts until you go to another chat
    if (held === spot) return;
    held = "";
    clearTimeout(timer);
    timer = setTimeout(() => goPlace(lookFor(guild, channel)), 90);
}
const onSelect = ({ guildId, channelId }: any) => arrived(guildId, channelId);
const spotNow = () => { const id = SelectedChannelStore?.getChannelId() as string | undefined, c = id && ChannelStore?.getChannel(id) as any; return [c?.guild_id ?? null, id ?? null] as const; };
const onOpen = () => arrived(...spotNow());

/** Lets you change the usual look while you're somewhere with its own */
export function changeEverywhere() {
    const [g, c] = spotNow();
    held = `${g}/${c}`;
    goPlace("");
}
export const changeHere = () => { held = ""; goPlace(lookFor(...spotNow())); };

export function givePlace(key: string, name: string, groups = Object.keys(GROUPS), values?: Values) {
    const all = places();
    save({ ...all, [key]: { name, groups, values: only(values ?? all[key]?.values ?? fullLook(), groups) } });
    held = "";
    if (here() === key) silently(() => wearFull(merge(plain().base ?? {}, places()[key].values)), key);
    else changeHere();
}
export function setGroups(key: string, groups: string[]) {
    const p = places()[key];
    if (!p) return;
    const live = here() === key;
    if (live) goPlace("");
    const now = fullLook(), values = Object.fromEntries(Object.entries(merge(now, p.values)));
    save({ ...places(), [key]: { ...p, groups, values: only(values as Values, groups) } });
    if (live) goPlace(key);
}
export function dropPlace(key: string) {
    if (here() === key) goPlace("");
    const { [key]: _, ...rest } = places();
    save(rest);
    forgetPlace(key);
    changeHere();
}
/** What the chat you're in could get: its server, itself, or all DMs */
export function spots(): [key: string, name: string, kind: string][] {
    const [g, id] = spotNow(), c = id && ChannelStore?.getChannel(id) as any;
    if (g) return [[`g:${g}`, GuildStore.getGuild(g)?.name ?? "This server", "This server"], ...c ? [[`c:${id}`, `#${c.name}`, "Only this channel"] as [string, string, string]] : []];
    return [...c ? [[`c:${id}`, nameOf(c), "Only this chat"] as [string, string, string]] : [], ["dms", "All DMs", "Every DM and the friends page"]];
}
export const nameOf = (c: any) => c.name ? c.guild_id ? `#${c.name}` : c.name : (u => u?.globalName ?? u?.username ?? "This chat")(UserStore.getUser(c.recipients?.[0]) as any);

// ---------- By time ----------
/** A saved look or a theme, written as look:id or theme:id */
function wearChoice(choice: string) {
    const [kind, id] = [choice.slice(0, choice.indexOf(":")), choice.slice(choice.indexOf(":") + 1)];
    const values = kind === "look" ? looks().find(l => l.id === id)?.values : kind === "theme" && byId(id)?.id === id ? { LunarThemes: { theme: id } } as Values : undefined;
    if (!values) return;
    // Somewhere with its own look, the usual one changes behind it
    if (here()) store().base = JSON.parse(JSON.stringify(merge(plain().base ?? {}, values)));
    const own = places()[here()];
    silently(() => wear(own ? only(values, others(own.groups)) : values));
}
let clock: ReturnType<typeof setTimeout> | undefined;
const light = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : undefined;
const isDay = () => {
    const s = store(), hour = new Date().getHours(), from = s.dayFrom ?? 7, to = s.nightFrom ?? 19;
    return s.auto === "system" ? !!light?.matches : from <= to ? hour >= from && hour < to : hour >= from || hour < to;
};
/** Themes and looks to go through, one after another */
export const pool = (): string[] => plain().pool === "looks" ? looks().map(l => `look:${l.id}`) : (plain().stars ?? []).map((id: string) => `theme:${id}`);
function nextOne() {
    const list = pool(), at = list.indexOf(plain().autoNow ?? "");
    if (!list.length) return;
    const next = list[(at + 1) % list.length];
    store().autoNow = next;
    store().autoAt = Date.now();
    wearChoice(next);
}
const EVERY: Record<string, number> = { hour: 3_600_000, day: 86_400_000 };
export function checkTime(started = false) {
    clearTimeout(clock);
    const mode = store().auto ?? "off";
    if (mode === "off") return;
    if (mode === "time" || mode === "system") {
        const now = isDay() ? "day" : "night";
        // Only at the moment it turns, so what you change in between stays
        if (plain().autoNow !== now) {
            store().autoNow = now;
            const choice = store()[`${now}Look`];
            if (choice) wearChoice(choice);
        }
    } else if (mode === "start") { if (started) nextOne(); return; }
    else if (Date.now() - (plain().autoAt ?? 0) >= EVERY[mode]) nextOne();
    const left = EVERY[mode] ? (plain().autoAt ?? Date.now()) + EVERY[mode] - Date.now() : 3_600_000 - Date.now() % 3_600_000;
    if (mode !== "system") clock = setTimeout(checkTime, Math.max(1000, Math.min(left, 3_600_000)) + 500);
}
const turned = () => checkTime();

export function startPlaces() {
    checkTime(true);
    light?.addEventListener("change", turned);
    const wait = () => {
        if (!FluxDispatcher?.subscribe) return void setTimeout(wait, 500);
        FluxDispatcher.subscribe("CHANNEL_SELECT", onSelect);
        FluxDispatcher.subscribe("CONNECTION_OPEN", onOpen);
    };
    wait();
}
export function stopPlaces() {
    clearTimeout(clock);
    clearTimeout(timer);
    light?.removeEventListener("change", turned);
    FluxDispatcher?.unsubscribe?.("CHANNEL_SELECT", onSelect);
    FluxDispatcher?.unsubscribe?.("CONNECTION_OPEN", onOpen);
}
