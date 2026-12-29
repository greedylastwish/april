/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { plugins, startPlugin, stopPlugin } from "@api/PluginManager";
import { PlainSettings, Settings, SettingsStore } from "@api/Settings";
import { onStage } from "@utils/lunarStage";

import { inWords } from "./own";
import { groupOf, GROUPS, switchGroup } from "./groups";

/** Everything a theme, a quick look or a shared look can change */
const PARTS = ["LunarThemes", "LunarLook", "LunarPersonal", "CursorTrails", "TypingAnimations", "SeasonalDecor"];
/** These are switched on and off as a whole. The other parts never are */
export const SWITCHED = ["CursorTrails", "TypingAnimations", "SeasonalDecor"];
/** Lists and bookkeeping, not the look itself */
const SKIP = new Set(["own", "looks", "stars", "packStars", "recent", "redrawn", "tags", "walls", "wall", "preview", "renamed", "places", "base", "here", "locks", "pieces", "setups", "auto", "autoNow", "autoAt", "dayLook", "nightLook", "dayFrom", "nightFrom", "pool", "lookStars", "enhance", "hideAds"]);
const MOST = 60, FILE = "FatalHistory";

type Values = Record<string, any>;
type Patch = Record<string, Values>;
export interface Step { at: number; label: string; before: Patch; after: Patch; }
/** One list for the usual look and one for each place with its own, so undoing here never changes somewhere else */
interface Book { steps: Step[]; /** How many of them are in effect. The ones after can be redone */ now: number; }
let books: Record<string, Book> = {};
let place = "", last: Patch | undefined, ready = false, quiet = 0;
let bar: HTMLElement | undefined;
let timer: ReturnType<typeof setTimeout> | undefined, settle: ReturnType<typeof setTimeout> | undefined, saving: ReturnType<typeof setTimeout> | undefined;
const watchers = new Set<() => void>();
const told = () => watchers.forEach(f => f());
export function onHistory(f: () => void) { watchers.add(f); return () => void watchers.delete(f); }

const copy = (): Patch => Object.fromEntries(PARTS.map(p => [p, Object.fromEntries(Object.entries(PlainSettings.plugins[p] ?? {}).filter(([k]) => !SKIP.has(k) && (k !== "enabled" || SWITCHED.includes(p))).map(([k, v]) => [k, v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v]))]));
const book = () => books[place] ??= { steps: [], now: 0 };
const same = (a: any, b: any) => a === b || JSON.stringify(a) === JSON.stringify(b);

function difference(a: Patch, b: Patch): [Patch, Patch] | undefined {
    const before: Patch = {}, after: Patch = {};
    let any = false;
    for (const p of PARTS) for (const k of new Set([...Object.keys(a[p] ?? {}), ...Object.keys(b[p] ?? {})])) {
        if (same(a[p]?.[k], b[p]?.[k])) continue;
        // Reading a setting for the first time writes down its usual value. That isn't a change
        const def = (plugins[p]?.settings?.def as any)?.[k];
        if (def && a[p]?.[k] === undefined && same(b[p]?.[k], def.default ?? def.options?.find((o: any) => o.default)?.value)) continue;
        any = true;
        (before[p] ??= {})[k] = a[p]?.[k] ?? null;
        (after[p] ??= {})[k] = b[p]?.[k] ?? null;
    }
    return any ? [before, after] : undefined;
}
/** What to call a change that didn't come with a name */
function nameOf(patch: Patch) {
    const all = Object.entries(patch).flatMap(([p, v]) => Object.entries(v).map(([k, x]) => [p, k, x] as const)).filter(([, k]) => k !== "enabled"), said = all.map(([p, k, x]) => inWords(p, k, x));
    if (all.length && all.length < 3 && said.every(Boolean)) return said.join(", ").slice(0, 90);
    const groups = [...new Set(Object.entries(patch).flatMap(([p, v]) => Object.keys(v).map(k => k === "enabled" ? switchGroup(p) : groupOf(p, k))))].map(g => g ? GROUPS[g][0] : "Extras");
    return groups.length > 3 ? `${groups.length} kinds of changes` : [...new Set(groups)].join(", ");
}
const keep = () => { clearTimeout(saving); saving = setTimeout(() => DataStore.set(FILE, books).catch(() => { }), 1500); };

/** Writes down what changed since the last time, as one step */
function record(label?: string) {
    clearTimeout(settle);
    settle = undefined;
    const now = copy(), diff = last && difference(last, now);
    last = now;
    if (!diff || quiet) return false;
    const b = book(), name = label ?? nameOf(diff[1]), newest = b.steps[b.now - 1];
    b.steps.length = b.now;
    // Dragging one slider back and forth for a while is one change
    if (!label && newest && Date.now() - newest.at < 8000 && same(Object.entries(newest.after).map(([p, v]) => [p, Object.keys(v)]), Object.entries(diff[1]).map(([p, v]) => [p, Object.keys(v)]))) {
        newest.after = diff[1];
        newest.at = Date.now();
        newest.label = name;
    } else {
        b.steps.push({ at: Date.now(), label: name, before: diff[0], after: diff[1] });
        if (b.steps.length > MOST) b.steps.shift();
    }
    b.now = b.steps.length;
    keep();
    told();
    return true;
}
const noticed = (_: any, path: string) => {
    const [, plugin, key] = path.split(".");
    if (quiet || !PARTS.includes(plugin) || SKIP.has(key) || key === "enabled" && !SWITCHED.includes(plugin)) return;
    clearTimeout(settle);
    settle = setTimeout(() => record(), 700);
};

export async function startHistory(where = "") {
    if (ready) return;
    ready = true;
    place = where;
    last = copy();
    SettingsStore.addPrefixChangeListener("plugins", noticed as any);
    const had = await DataStore.get<Record<string, Book>>(FILE).catch(() => undefined);
    // Whatever was changed while this was loading comes after what was kept
    for (const [k, b] of Object.entries(had ?? {})) {
        if (!Array.isArray(b?.steps)) continue;
        const fresh = books[k]?.steps ?? [], steps = fresh.length ? [...b.steps.slice(0, b.now), ...fresh].slice(-MOST) : b.steps;
        books[k] = { steps, now: fresh.length ? steps.length : Math.max(0, Math.min(b.now, steps.length)) };
    }
    told();
}
export function stopHistory() {
    ready = false;
    clearTimeout(settle);
    SettingsStore.removePrefixChangeListener("plugins", noticed as any);
}
/** Changes that aren't yours, such as another server's look coming on, aren't something to undo */
export function silently<T>(change: () => T, where = place): T {
    if (settle) record();
    quiet++;
    try { return change(); } finally {
        quiet--;
        place = where;
        last = copy();
        told();
    }
}
export function forgetPlace(where: string) { delete books[where]; keep(); told(); }

/** Makes a change to the look that can be taken back */
export function withUndo(label: string, change: () => void) {
    if (settle) record();
    last ??= copy();
    change();
    if (record(label)) show(label);
}

function put(patch: Patch) {
    quiet++;
    try {
        for (const [plugin, values] of Object.entries(patch)) {
            const store = Settings.plugins[plugin] as any;
            for (const [key, v] of Object.entries(values)) {
                if (key === "enabled") continue;
                if (v === null) delete store[key];
                else store[key] = v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v;
            }
            if (values.enabled !== undefined) turn(plugin, values.enabled === true);
        }
    } finally { quiet--; }
    last = copy();
}
export function turn(plugin: string, on: boolean) {
    const p = plugins[plugin];
    if (!p) return;
    Settings.plugins[plugin].enabled = on;
    if (on !== !!p.started) on ? startPlugin(p) : stopPlugin(p);
}
export const history = () => ({ steps: book().steps, now: book().now });
export const canUndo = () => !!settle || book().now > 0;
export const canRedo = () => !settle && book().now < book().steps.length;

/** Goes to how it was after so many steps. 0 is before all of them */
export function goTo(n: number) {
    if (settle) record();
    const b = book();
    while (b.now > n && b.now > 0) put(b.steps[--b.now].before);
    while (b.now < n && b.now < b.steps.length) put(b.steps[b.now++].after);
    keep();
    told();
}
export function undo() {
    if (settle) record();
    const b = book();
    if (!b.now) return;
    goTo(b.now - 1);
    if (b.now) show(b.steps[b.now - 1].label, true);
    else hide();
}
export function redo() {
    if (canRedo()) goTo(book().now + 1);
    hide();
}
export function clearHistory() { books[place] = { steps: [], now: 0 }; keep(); told(); hide(); }

function hide() {
    clearTimeout(timer);
    bar?.remove();
    bar = undefined;
}
export { hide as hideUndo };

function show(label: string, again = false) {
    hide();
    bar = document.createElement("div");
    bar.className = "lunar-undo";
    bar.setAttribute("role", "status");
    const text = document.createElement("span");
    text.textContent = again ? `Undone. Before that: ${label}` : label;
    const button = (name: string, f: () => void) => { const b = document.createElement("button"); b.textContent = name; b.onclick = f; return b; };
    const done = button("Keep it", hide);
    done.className = "lunar-undo-keep";
    bar.append(text, button(again ? "Undo that too" : "Undo", undo), ...again ? [button("Redo", redo)] : [], done);
    onStage(bar);
    timer = setTimeout(hide, 12_000);
}
