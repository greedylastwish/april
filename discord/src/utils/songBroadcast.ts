/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findByPropsLazy } from "@webpack";

import { cut, lines, needLyrics, now, on, position } from "./fatalSpotify";

/*
 * What other people see of a song: the lyrics in your status, your activity, or both.
 *
 * Discord passes on five changes every 20 seconds. The sixth waits until the first is 20 seconds old, and from then on everything is
 * late. So all of it goes out together as one change, exactly when a line starts, and never more often than Discord takes them.
 */

export const NOTES = "♫ ♪";
const Emitter = findByPropsLazy("injectBatchEmitChanges");
const WINDOW = 20_500, MOST = 5, LEAST = 4200;

interface Sender {
    /** Seconds between changes */
    every(): number;
    /** Milliseconds ahead of the line, because it takes a moment to arrive */
    early(): number;
    join(): boolean;
    /** Gives back how to send what's new, or nothing if other people see the right thing already */
    prepare(line: string | undefined): (() => void) | undefined | void;
}
const senders = new Set<Sender>();
let sent: number[] = [], timer: ReturnType<typeof setTimeout> | undefined, stops: (() => void)[] = [];
const all = <T,>(f: (s: Sender) => T) => [...senders].map(f);
const gap = () => Math.max(LEAST, ...all(s => s.every() * 1000)), lead = () => senders.size ? all(s => s.early())[0] : 0;

export interface Part { at: number; text: string; }
/** Lines that come quicker than Discord can show them go together, so what people see still starts on the beat and nothing is left out */
export function partsOf(list: { at: number; text: string; }[], end: number, space: number, join = true): Part[] {
    const parts: Part[] = [{ at: 0, text: NOTES }];
    list.forEach(({ at, text }, i) => {
        const part = parts.at(-1)!, room = at - part.at >= space;
        if (!text) {
            // A breath keeps the line. Only a real break gets the notes
            if (room && part.text !== NOTES && (list[i + 1]?.at ?? end) - at >= Math.max(space, 5000)) parts.push({ at, text: NOTES });
        } else if (room) parts.push({ at, text });
        // Notes make way early, so the first line isn't late, and isn't given away either
        else if (part.text === NOTES) { if (at - part.at >= 1500) parts.push({ at, text }); else { part.text = text; part.at = Math.max(part.at, i ? at : 0); } }
        else if (join && !part.text.split(" / ").includes(text) && part.text.length + text.length < 125) part.text += ` / ${text}`;
    });
    return parts.map(p => ({ at: p.at, text: cut(p.text) }));
}
let made: { list: unknown; space: number; join: boolean; parts: Part[]; } | undefined;
function parts() {
    const list = lines(), space = gap(), join = all(s => s.join()).every(Boolean);
    if (!list.length) return [];
    if (made?.list !== list || made.space !== space || made.join !== join) made = { list, space, join, parts: partsOf(list, now.song!.duration, space, join) };
    return made.parts;
}

function go() {
    clearTimeout(timer);
    timer = undefined;
    if (!senders.size) return;
    const list = parts(), at = position() + lead(), i = list.findLastIndex(p => p.at <= at), t = Date.now();
    sent = sent.filter(x => t - x < WINDOW);
    const ready = all(s => s.prepare(list.length ? list[Math.max(0, i)].text : undefined)).filter(f => !!f);
    if (ready.length) {
        // Better a moment later by itself than waiting in Discord's line, where it would hold up what comes after
        if (sent.length >= MOST) { timer = setTimeout(go, sent[0] + WINDOW - t + 5); return; }
        sent.push(t);
        const send = () => ready.forEach(f => f());
        let batched: ((f: () => void) => void) | undefined;
        try { batched = Emitter.batched.bind(Emitter); } catch { /* Then they go one after the other */ }
        batched ? batched(send) : send();
    }
    const next = list[i + 1];
    if (now.playing && next) timer = setTimeout(go, Math.max(15, next.at - at));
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
        timer = made = undefined;
    };
}
