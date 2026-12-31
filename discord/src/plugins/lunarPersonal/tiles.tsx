/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./tiles.css";

import { hasFlag } from "@utils/lunarRoot";
import { isResting, onRest } from "@utils/lunarRest";
import { showIn } from "@utils/lunarScroll";
import { useEffect, useRef, useState } from "@webpack/common";

import { isRetired } from "./retired";

const LIVE = "april-live";
export interface Tile { id: string; name: string; about?: string; preview?: any; group?: string; style?: any; }

/** One set of choices, each with a preview of what it really does. Works like radio buttons: arrow keys move between them */
export function Tiles({ label, list: all, value, set, size = "medium", find }: { label: string; list: Tile[]; value: string; set(id: string): void; size?: "small" | "medium" | "large"; find?: string; }) {
    const box = useRef<HTMLDivElement>(null), list = all.filter(t => t.id === value || t.id === find || !isRetired(label, t.id));
    // Search in Personalize brings you here, to the exact one
    useEffect(() => {
        if (find) showIn(box.current?.querySelector(`[data-id="${CSS.escape(find)}"]`), "center");
    }, [find]);
    // The ones on screen play. Not while you're in another window, and not in Performance or Lite
    const watch = useRef<IntersectionObserver>(), inView = useRef(new Set<Element>());
    useEffect(() => {
        const tell = () => { const on = !isResting() && !hasFlag("thrifty") && !hasFlag("calm") && !hasFlag("soft"); for (const b of box.current?.querySelectorAll("[role=radio]") ?? []) if (b.hasAttribute("data-live") !== (on && inView.current.has(b))) { b.toggleAttribute("data-live"); b.dispatchEvent(new Event(LIVE)); } };
        const w = watch.current = new IntersectionObserver(all => { for (const e of all) e.isIntersecting ? inView.current.add(e.target) : inView.current.delete(e.target); tell(); }, { threshold: 0.35 });
        const stop = onRest(tell);
        return () => { stop(); w.disconnect(); inView.current.clear(); };
    }, []);
    const shownIds = list.map(l => l.id).join();
    useEffect(() => { for (const b of box.current?.querySelectorAll("[role=radio]") ?? []) watch.current?.observe(b); }, [shownIds]);
    const kinds = [...new Set(list.map(t => t.group))];
    const at = Math.max(0, list.findIndex(t => t.id === value));
    return (
        <div ref={box} role="radiogroup" aria-label={label} className="lunar-tilebox" onKeyDown={e => {
            const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!by) return;
            e.preventDefault();
            const every = [...box.current!.querySelectorAll<HTMLElement>("[role=radio]")], next = every[(every.indexOf(document.activeElement as HTMLElement) + by + every.length) % every.length];
            next?.focus();
        }}>
            {kinds.map(kind => (
                <div key={kind ?? ""}>
                    {kind && <h4>{kind}</h4>}
                    <div className={`lunar-tilegrid lunar-tilegrid-${size}`}>
                        {list.map((t, i) => t.group === kind && (
                            <button key={t.id} type="button" role="radio" data-id={t.id} data-found={find === t.id || undefined} aria-checked={i === at && t.id === value} tabIndex={i === at ? 0 : -1} style={t.style} onClick={() => set(t.id)}>
                                {t.preview !== undefined && <div className="lunar-tile-art">{t.preview}</div>}
                                <b>{t.name}</b>{t.about && <small>{t.about}</small>}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

/** Previews that draw something wait until they're on screen */
export function useSeen<T extends Element>() {
    const ref = useRef<T>(null), [seen, setSeen] = useState(false);
    useEffect(() => {
        const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect(); } }, { rootMargin: "120px" });
        if (ref.current) watch.observe(ref.current);
        return () => watch.disconnect();
    }, []);
    return [ref, seen] as const;
}
/** Previews play while you can see them. In Performance they wait until you point at them, and in Lite they never move */
export function useActive(ref: { current: Element | null; }) {
    const [on, setOn] = useState(false);
    useEffect(() => {
        const host = ref.current?.closest("button");
        if (!host || hasFlag("calm") || hasFlag("soft")) return;
        let near = false;
        const look = () => setOn(near || host.hasAttribute("data-live")), yes = () => { near = true; look(); }, no = () => { near = false; look(); };
        const list = [["pointerenter", yes], ["focus", yes], ["pointerleave", no], ["blur", no], [LIVE, look]] as const;
        for (const [name, f] of list) host.addEventListener(name, f);
        look();
        return () => { for (const [name, f] of list) host.removeEventListener(name, f); };
    }, []);
    return on;
}
/** Runs something over and over while its preview is in view */
export function useLoop(ref: { current: Element | null; }, active: boolean, every: number, f: (el: HTMLElement) => void, again: any[] = []) {
    useEffect(() => {
        const el = ref.current as HTMLElement | null;
        if (!active || !el) return;
        f(el);
        const timer = setInterval(() => f(el), every);
        return () => clearInterval(timer);
    }, [active, ...again]);
}
