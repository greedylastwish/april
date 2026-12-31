/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { shownVersion } from "@shared/shownVersion";
import "./window.css";

import ErrorBoundary from "@components/ErrorBoundary";
import { listeners as dockListeners, listPanels, TOOLS } from "@utils/lunarDock";
import { closeRows } from "@plugins/lunarThemes/later";
import { setFlag } from "@utils/lunarRoot";
import { createRoot, openModal, useEffect, useReducer, useRef } from "@webpack/common";
import type { ComponentType, ReactNode } from "react";


import { APP_AREA, areaOf, AreaPage, LOOK_AREAS, nowCalled, STUDIO, USE_AREAS } from "./areas";
import { Finder } from "./finder";
import { LunarIcon } from "./icons";
import { FatalLogo } from "./logo";

/*
 * Everything of april's lives in this one window. Nothing of it sits in Discord's own settings.
 */

export interface FatalPage { name: string; key: string; icon: string; about: string; }
let pages: FatalPage[] = [];
let find: (key: string) => ComponentType | undefined = () => undefined;
/** BaseTab brings the names, the Settings plugin brings what each one shows */
export const givePages = (list: FatalPage[]) => void (pages = list);
export const giveFinder = (f: typeof find) => void (find = f);

let page = "vencord_main", section = "";
/** The part of the page that's open. The sidebar shows the parts of the page you're on */
export function useSection(first: string) {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []);
    return section || first;
}
let close: (() => void) | undefined;
/** Looks whether Discord really showed the window. Closing it again before that is fine */
let check: ReturnType<typeof setTimeout> | undefined;
const watching = new Set<() => void>();
export const isOpen = () => !!close;
export const shutFatal = () => close?.();

/** What's open on top of the page, inside april's own window. Discord's order of windows has no say in it */
let sheets: { id: number; name: string; Show: (shut: () => void) => ReactNode; }[] = [], lastSheet = 0;
/** Opens it in april's window. False if that isn't open, so it needs one of Discord's */
export function openSheet(name: string, Show: (shut: () => void) => ReactNode) {
    if (!close) return false;
    sheets = [...sheets, { id: ++lastSheet, name, Show }];
    watching.forEach(w => w());
    return true;
}
function shutSheet(id = sheets.at(-1)?.id) {
    sheets = sheets.filter(s => s.id !== id);
    watching.forEach(w => w());
}
function Sheet({ id, name, Show }: (typeof sheets)[number]) {
    const box = useRef<HTMLDivElement>(null), shut = () => shutSheet(id);
    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        box.current?.focus({ preventScroll: true });
        return () => before?.focus?.({ preventScroll: true });
    }, []);
    return (
        <div className="fatal-over" onMouseDown={e => { if (e.target === e.currentTarget) shut(); }}>
            <div ref={box} className="fatal-sheet" role="dialog" aria-modal="true" aria-label={name} tabIndex={-1}>
                <ErrorBoundary message="This didn't load">{Show(shut)}</ErrorBoundary>
                <button className="fatal-sheet-close" aria-label="Close" onClick={shut}><LunarIcon name="close" size={20} /></button>
            </div>
        </div>
    );
}

/** Pages with a place inside another one, and that one */
const INSIDE: Record<string, string> = { lunar_archive: "tools", lunar_stats: "tools", vencord_themes: APP_AREA.key, vencord_backup_restore: APP_AREA.key };
/** The Tools page. It's handed over, since the plugins it switches are built on top of this window */
let ToolsPage: ComponentType = () => null;
export const giveTools = (t: ComponentType) => void (ToolsPage = t);

const DIALOGS = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], .vc-settings-modal-content';
/**
 * Keeps april's window under anything opened from it, like a plugin's settings. Discord decides the order of its own windows,
 * so this looks at what's really on top instead of trusting a number. Returns how to stop
 */
function stayUnder(box: HTMLElement) {
    // What was open before april belongs under it
    const old = new Set(document.querySelectorAll(DIALOGS));
    let frame = 0, until = 0, above: Element | undefined, wait: ReturnType<typeof setInterval> | undefined;
    const others = () => [...document.querySelectorAll(DIALOGS)].filter(d => !old.has(d) && !box.contains(d) && !d.contains(box));
    const covers = (d: Element) => {
        const at = d.getBoundingClientRect();
        if (at.width < 40 || at.height < 40) return false;
        const x = Math.min(Math.max(at.left + at.width / 2, 1), innerWidth - 1), y = Math.min(Math.max(at.top + at.height / 2, 1), innerHeight - 1);
        return box.contains(document.elementFromPoint(x, y));
    };
    const back = () => {
        if (above?.isConnected) return;
        above = others().at(-1);
        if (above) return;
        clearInterval(wait);
        wait = undefined;
        delete box.dataset.under;
    };
    const look = () => {
        frame = 0;
        const top = others().at(-1);
        if (top && covers(top)) {
            box.dataset.under = "order";
            // Still in the way, so it steps aside until that one closes
            if (covers(top)) box.dataset.under = "hidden";
            above = top;
            wait ??= setInterval(back, 100);
        }
        if (performance.now() < until) frame = requestAnimationFrame(() => { frame = window.setTimeout(look, 60); });
    };
    const soon = () => {
        until = performance.now() + 4000;
        frame ||= requestAnimationFrame(look);
    };
    document.addEventListener("click", soon, true);
    document.addEventListener("keydown", soon, true);
    return () => {
        cancelAnimationFrame(frame);
        clearTimeout(frame);
        until = 0;
        clearInterval(wait);
        document.removeEventListener("click", soon, true);
        document.removeEventListener("keydown", soon, true);
    };
}

function Window({ shut }: { shut(): void; }) {
    const [, again] = useReducer((n: number) => n + 1, 0);
    const box = useRef<HTMLDivElement>(null), main = useRef<HTMLElement>(null);

    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        close = shut;
        watching.add(again);
        dockListeners.add(again);
        setFlag("settings-open", true);
        setFlag("fatal-open", true);
        const free = box.current ? stayUnder(box.current) : undefined;
        // Focusing makes the browser work out the whole page on the spot, so that waits until the window is on screen
        const focus = setTimeout(() => { if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true }); }, 60);
        const key = (e: KeyboardEvent) => {
            if (e.key !== "Escape" || e.defaultPrevented) return;
            // A menu, a dropdown or another window on top closes first
            const top = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(d => !box.current?.contains(d) || d === box.current).at(-1);
            if (box.current?.querySelector('[role="menu"], [role="listbox"]') || top && top !== box.current && !top.contains(box.current)) return;
            e.preventDefault();
            e.stopPropagation();
            if (sheets.length) shutSheet();
            else shut();
        };
        document.addEventListener("keydown", key);
        return () => {
            free?.();
            clearTimeout(focus);
            clearTimeout(check);
            close = undefined;
            sheets = [];
            // The long list of themes isn't needed until next time
            setTimeout(() => { if (!close) closeRows(); }, 1200);
            // Every icon, cursor and preview here is a small drawing the browser would hold on to for minutes, about 40 MB of them
            setTimeout(() => { if (!close) VencordNative.memory?.clearCache(); }, 4000);
            watching.delete(again);
            dockListeners.delete(again);
            setFlag("settings-open", false);
            setFlag("fatal-open", false);
            document.removeEventListener("keydown", key);
            before?.focus?.({ preventScroll: true });
        };
    }, []);
    useEffect(() => { if (main.current) main.current.scrollTop = 0; }, [page]);
    useEffect(() => { box.current?.querySelector(".fatal-parts [aria-current], .fatal-side [aria-current]")?.scrollIntoView({ block: "nearest" }); }, [page, section]);

    const tool = page.startsWith("tool:") ? listPanels().find(p => p.id === page.slice(5)) : undefined;
    const all = page === "tools" || page.startsWith("tool:") && !tool, Page = tool ? tool.Component : all ? ToolsPage : find(page) ?? find("vencord_main");
    const at = tool ? "tools" : INSIDE[page] ?? page;
    const button = (key: string, name: string, icon: string) => (
        <button key={key} aria-current={key === at ? "page" : undefined} title={name} onClick={() => openFatal(key)}><LunarIcon name={icon} size={18} /><span>{name}</span></button>
    );
    const known = (key: string) => { const p = pages.find(x => x.key === key); return p && find(key) ? button(p.key, p.name, p.icon) : null; };
    /** A page, and its parts under it while you're there */
    const area = (a: AreaPage) => {
        const now = page in INSIDE ? page : section || a.subs[0][0];
        return [button(a.key, a.name, a.icon), a.key === at && a.subs.length > 1 && <div key={`${a.key}-parts`} className="fatal-parts" role="group" aria-label={a.name}>
            {a.subs.map(([id, name]) => <button key={id} aria-current={id === now ? "true" : undefined} onClick={() => id in INSIDE ? openFatal(id) : openFatal(a.key, id)}>{name}</button>)}
        </div>];
    };

    return (
        <div ref={box} className="fatal-window" role="dialog" aria-modal="true" aria-label="april" tabIndex={-1} data-lunar-settings="" onContextMenu={e => e.stopPropagation()}>
            <nav className="fatal-side" aria-label="april">
                <FatalLogo height={40} />
                {known("vencord_main")}
                <h2>Appearance</h2>
                {known("lunar_themes")}
                {LOOK_AREAS.map(area)}
                <h2>Behavior</h2>
                {USE_AREAS.map(area)}
                <h2>Features</h2>
                {known("vencord_plugins")}
                {button("tools", "Tools", "archive")}
                {area(APP_AREA)}
                <small>april {shownVersion(VERSION)}</small>
            </nav>
            <main ref={main} className="fatal-main">
                <div className="fatal-in">
                    {(tool || all) && <div className="lunar-head"><div className="lunar-head-top"><header>{tool && <button className="lunar-back" aria-label="Back to Tools" title="Back to Tools" onClick={() => openFatal("tools")}><LunarIcon name="back" size={20} /></button>}<div><h1>{tool?.name ?? "Tools"}</h1><p>{tool ? TOOLS[tool.id] : "Small extras that open in here. Switch on the ones you want"}</p></div></header><Finder /></div></div>}
                    {Page && <ErrorBoundary key={page} message="This page didn't load">{tool || all ? <div className="fatal-tool-out"><div className="fatal-tool-in lunar-dock-body"><Page /></div></div> : <Page />}</ErrorBoundary>}
                </div>
            </main>
            <button className="fatal-close" aria-label="Close april" onClick={shut}><LunarIcon name="close" size={20} /><kbd>Esc</kbd></button>
            {sheets.map(s => <Sheet key={s.id} {...s} />)}
        </div>
    );
}

/** If Discord ever changes its windows, april still opens in one of its own */
function alone() {
    const host = document.createElement("div");
    host.className = "fatal-alone theme-dark";
    document.body.append(host);
    const root = createRoot(host);
    root.render(<Window shut={() => { root.unmount(); host.remove(); }} />);
}

export function openFatal(to = "vencord_main", part = "") {
    if (to === "lunar_personal") { part = nowCalled(part || "Whole looks"); to = areaOf(part).key; }
    page = to;
    section = STUDIO.some(a => a.key === to) ? part : "";
    sheets = [];
    if (close) return watching.forEach(w => w());
    try {
        openModal(props => <ErrorBoundary message="april's window didn't open"><Window shut={props.onClose} /></ErrorBoundary>);
    } catch {
        return alone();
    }
    clearTimeout(check);
    check = setTimeout(() => {
        const at = document.querySelector(".fatal-window")?.getBoundingClientRect();
        if (at && at.width > innerWidth * 0.5) return;
        close?.();
        alone();
    }, 700);
}
