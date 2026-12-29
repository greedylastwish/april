/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findByPropsLazy } from "@webpack";

import { cut, lines, needLyrics, now, on, position } from "./fatalSpotify";

/*
 * What other people see of a song: the lyrics in your status, your activity, or both.
 *
 * Discord passes on five changes in any 20 seconds. The sixth waits until the first is 20 seconds old, and then everything is late.
 * So all of it goes out together as one change, exactly when a line starts. The lines ahead are planned within that limit: five can
 * go right after each other when the song is quick, as long as it's calm before or after. What still doesn't fit shares a change.
 */

export const NOTES = "♫ ♪";
const Emitter = findByPropsLazy("injectBatchEmitChanges");
const MOST = 5, AHEAD = 45_000;

interface Sender {
    /** Seconds between changes */
    every(): number;
    /** Milliseconds ahead of the line, because it takes a moment to arrive */
    early(): number;
    join(): boolean;
    /** Gets what to say as one text, and the lines in it one by one. Gives back how to send what's new, or nothing if other people see the right thing already */
    prepare(line: string | undefined, words: string[]): (() => void) | undefined | void;
}
const senders = new Set<Sender>();
let sent: number[] = [], real: number[] | undefined, timer: ReturnType<typeof setTimeout> | undefined, stops: (() => void)[] = [];
const all = <T,>(f: (s: Sender) => T) => [...senders].map(f);
const gap = () => Math.max(900, ...all(s => s.every() * 1000)), lead = () => senders.size ? all(s => s.early())[0] : 0;
/** Discord's own list of when its last changes run out. A game, going idle or another plugin counts too, and only this shows it */
export const seeLimit = (list: number[]) => { real = list; };
/** When the last changes went out, oldest first, and how long each of them counts */
function spent(t: number): [times: number[], lasts: number] {
    if (real) return [real.map(x => x - 20_000).filter(x => t - x < 20_100), 20_100];
    sent = sent.filter(x => t - x < 20_500);
    return [sent, 20_500];
}

/** Lines that share a change, with a comma between them. One that already ends in a mark doesn't get a second */
export const inOne = (lines: string[]) => lines.reduce((all, l) => all ? /[?!\u2026]$/.test(all) ? `${all} ${l}` : `${all.replace(/[\s,;.]+$/, "")}, ${l}` : l, "");

export interface Part { at: number; text: string; }
/** The song as moments worth showing. A breath between two lines keeps the line, and only a real break gets the notes */
export function momentsOf(list: { at: number; text: string; }[], end: number): Part[] {
    const out: Part[] = [];
    // Times without a single word are no lyrics
    if (!list.some(l => l.text)) return out;
    if (!list.length || list[0].at >= 1500 || !list[0].text) out.push({ at: 0, text: NOTES });
    list.forEach(({ at, text }, i) => {
        if (text) out.push({ at, text });
        else if (out.at(-1)?.text !== NOTES && (list[i + 1]?.at ?? end) - at >= 5000) out.push({ at, text: NOTES });
    });
    return out;
}
/** The words of some moments in a row, as one line */
function wordsOf(list: Part[], from: number, to: number) {
    const words: string[] = [];
    for (let i = from; i <= to; i++) if (list[i].text !== NOTES && !words.includes(list[i].text)) words.push(list[i].text);
    return words;
}
/**
 * Which moments go out together from here on, so that no five are within the limit and as few as possible have to share.
 * "past" is when changes went out before this, on the song's own clock. Gives back the last moment of the first group
 */
export function planFrom(list: Part[], from: number, start: number, past: number[], space: number, lasts: number): number {
    interface Way { next: number; times: number[]; cost: number; first: number; }
    let ways: Way[] = [{ next: from, times: past.slice(-MOST), cost: 0, first: from }], best: Way | undefined;
    for (let round = 0; ways.length && round < 40; round++) {
        const then: Way[] = [];
        for (const way of ways) {
            const item = list[way.next], at = round ? item?.at : Math.max(start, item?.at ?? 0);
            if (!item || at! > start + AHEAD) { if (!best || way.cost < best.cost) best = way; continue; }
            // Too soon after the last ones: this way doesn't work
            if (round && (at! - way.times.at(-1)! < space || way.times.length >= MOST && at! - way.times.at(-MOST)! < lasts)) continue;
            for (let to = way.next; to < Math.min(list.length, way.next + 6); to++) {
                const words = wordsOf(list, way.next, to), shared = Math.max(0, words.length - 1), quiet = item.text === NOTES && words.length;
                const cost = shared ** 1.7 + (inOne(words).length > 125 ? 6 : 0) + (quiet ? 3 : 0) + (to - way.next - shared) * 0.15;
                then.push({ next: to + 1, times: [...way.times, at!].slice(-MOST), cost: way.cost + cost, first: round ? way.first : to });
            }
        }
        // Only the most promising ones go on. Two that are at the same line are compared fairly by it
        ways = then.sort((a, b) => a.cost - a.next * 0.4 - (b.cost - b.next * 0.4)).slice(0, 80);
    }
    return best ? best.first : from;
}
let made: { list: unknown; moments: Part[]; } | undefined, shown: { list: unknown; from: number; to: number; } | undefined;
function moments() {
    const list = lines();
    if (!list.length) return [];
    if (made?.list !== list) made = { list, moments: momentsOf(list, now.song!.duration) };
    return made.moments;
}

function go() {
    clearTimeout(timer);
    timer = undefined;
    if (!senders.size) return;
    const list = moments(), at = position() + lead(), i = Math.max(0, list.findLastIndex(p => p.at <= at + 5)), t = Date.now(), [past, lasts] = spent(t);
    let words: string[] = [], group = shown;
    if (list.length) {
        // Still inside what went out last
        if (!group || group.list !== list || i < group.from || i > group.to) {
            // One that couldn't go out in time still gets in, together with this one
            const lost = group?.list === list && i - group.to === 2 && all(s => s.join()).some(Boolean) ? 1 : 0;
            group = { list, from: i - lost, to: planFrom(list, i, past.length >= MOST ? Math.max(at, at - (t - past[past.length - MOST]) + lasts) : at, past.map(x => at - (t - x)), gap(), lasts) };
        }
        words = wordsOf(list, group.from, group.to);
        if (!words.length) words = [NOTES];
    }
    const ready = all(s => s.prepare(words.length ? cut(s.join() ? inOne(words) : words[0]) : undefined, words)).filter(f => !!f);
    if (ready.length) {
        // Always at once, even when Discord has no room left: it then holds on to the newest one and sends it as soon as it can.
        // Waiting here instead could mean waiting forever, when something else takes every free place
        sent.push(t);
        const send = () => ready.forEach(f => f());
        let batched: ((f: () => void) => void) | undefined;
        try { batched = Emitter.batched.bind(Emitter); } catch { /* Then they go one after the other */ }
        batched ? batched(send) : send();
    }
    shown = group;
    const next = group && list[group.to + 1];
    if (now.playing && next) timer = setTimeout(go, Math.max(15, next.at - (position() + lead())));
}
let queued = false;
/** A new song tells a few things at once. They count as one */
export const refresh = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; go(); }, 30); } };

export function broadcast(sender: Sender) {
    if (!senders.size) stops = [needLyrics(), on(["song", "state", "lyrics"], refresh)];
    senders.add(sender);
    refresh();
    return () => {
        senders.delete(sender);
        if (senders.size) return;
        stops.forEach(f => f());
        clearTimeout(timer);
        timer = made = shown = undefined;
    };
}
