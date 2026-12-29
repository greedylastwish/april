/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isSettingHidden, plugins } from "@api/PluginManager";
import { PlainSettings, Settings } from "@api/Settings";
import { OptionType } from "@utils/types";

import { NEEDS } from "./about";

const SIMPLE = [OptionType.STRING, OptionType.NUMBER, OptionType.BOOLEAN, OptionType.SELECT, OptionType.SLIDER];
/** Lists of people and places, words you watch for and anything secret stay out of codes */
const OWN = /user|role|channel|guild|idList|keyword|typingin|key$|session|token/i;

export const usual = (o: any) => o.default ?? o.options?.find((x: any) => x.default)?.value ?? (o.type === OptionType.SLIDER ? o.markers?.[0] : undefined);
const plain = (plugin: string) => (PlainSettings.plugins[plugin] ?? {}) as any;
export const defsOf = (plugin: string) => Object.entries(plugins[plugin]?.settings?.def ?? {}) as [string, any][];
/** The settings a person can see and change */
export const visible = (plugin: string) => defsOf(plugin).filter(([, o]) => o.type !== OptionType.CUSTOM && !isSettingHidden(plugins[plugin].settings!, o));

export function isChanged(plugin: string, key: string) {
    const o = plugins[plugin]?.settings?.def[key] as any, now = plain(plugin)[key];
    return !!o && SIMPLE.includes(o.type) && now !== undefined && now !== usual(o);
}
export const changedOf = (plugin: string) => visible(plugin).filter(([k]) => isChanged(plugin, k)).map(([k]) => k);
export function putBack(plugin: string, keys = changedOf(plugin)) {
    const store = Settings.plugins[plugin] as any;
    for (const k of keys) store[k] = usual(plugins[plugin].settings!.def[k]);
}

/** Whether a setting does anything right now. Without its other half it isn't shown */
export function counts(plugin: string, key: string) {
    const need = NEEDS[`${plugin}.${key}`];
    if (!need) return true;
    const [other, ...is] = need, o = plugins[plugin]?.settings?.def[other] as any;
    return !o || is.includes(plain(plugin)[other] ?? usual(o));
}

function fits(o: any, v: any) {
    if (o.type === OptionType.BOOLEAN) return typeof v === "boolean";
    if (o.type === OptionType.SELECT) return o.options?.some((x: any) => x.value === v);
    if (o.type === OptionType.SLIDER) return typeof v === "number" && v >= o.markers[0] && v <= o.markers.at(-1);
    if (o.type === OptionType.NUMBER) return typeof v === "number" && Number.isFinite(v) && (o.min == null || v >= o.min) && (o.max == null || v <= o.max);
    return o.type === OptionType.STRING && typeof v === "string" && v.length < 200;
}
const shareable = (plugin: string) => visible(plugin).filter(([k, o]) => SIMPLE.includes(o.type) && !OWN.test(k));
export const canShare = (plugin: string) => shareable(plugin).length > 0;
/** One plugin's settings as a short code */
export const codeOf = (plugin: string) => `APRILPLUGIN:${btoa(unescape(encodeURIComponent(JSON.stringify([plugin, Object.fromEntries(shareable(plugin).map(([k, o]) => [k, plain(plugin)[k] ?? usual(o)]))]))))}`;
/** Uses a code, and says how many settings changed. Nothing is touched unless the code is for this plugin */
export function useCode(plugin: string, text: string): number | string {
    let got: any;
    try {
        const t = text.trim();
        if (!/^(?:APRIL|FATAL)PLUGIN:/.test(t)) return "That isn't a code for a plugin";
        got = JSON.parse(decodeURIComponent(escape(atob(t.slice(12)))));
    } catch {
        return "That code is broken. Copy all of it and try again";
    }
    if (got?.[0] !== plugin) return typeof got?.[0] === "string" && plugins[got[0]] ? `That code is for ${got[0].replace(/([a-z])([A-Z])/g, "$1 $2")}` : "That code is for another plugin";
    const store = Settings.plugins[plugin] as any;
    let n = 0;
    for (const [k, o] of shareable(plugin)) {
        const v = Object.hasOwn(got[1] ?? {}, k) ? got[1][k] : undefined;
        if (v === undefined || !fits(o, v) || v === (plain(plugin)[k] ?? usual(o))) continue;
        store[k] = v;
        n++;
    }
    return n;
}

// ---------- Saved versions ----------
/** The same plugin set up in different ways, kept beside its settings */
export const versions = (plugin: string) => ((PlainSettings.plugins.QuickSettings as any)?.versions?.[plugin] ?? []) as { name: string; code: string; }[];
export function setVersions(plugin: string, list: { name: string; code: string; }[]) {
    const s = Settings.plugins.QuickSettings as any, { [plugin]: _, ...rest } = (PlainSettings.plugins.QuickSettings as any)?.versions ?? {};
    s.versions = list.length ? { ...rest, [plugin]: list.slice(-8) } : rest;
}

// ---------- Pins ----------
/** Small enough to sit in Quick settings */
export const pinnable = (o: any) => [OptionType.BOOLEAN, OptionType.SELECT, OptionType.SLIDER].includes(o?.type) && !o.restartNeeded;
export const pins = () => ((PlainSettings.plugins.QuickSettings as any)?.pins ?? []) as string[];
export function togglePin(id: string) {
    const now = pins(), had = now.includes(id);
    (Settings.plugins.QuickSettings as any).pins = had ? now.filter(p => p !== id) : [...now, id].slice(-16);
    return !had;
}
