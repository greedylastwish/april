/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./preview.css";

import { useSettings } from "@api/Settings";
import { canUndo, undo } from "@plugins/lunarThemes/undo";
import { setFlag } from "@utils/lunarRoot";
import { showToast, useEffect, useState } from "@webpack/common";

import { Mini } from "./mini";

/** Shows colors on the small preview only. The real thing changes once you let go */
export function previewVars(vars: Record<string, string>) {
    for (const stage of document.querySelectorAll<HTMLElement>(".lunar-live-stage")) for (const [k, v] of Object.entries(vars)) stage.style.setProperty(k, v);
}
const clearVars = () => { for (const stage of document.querySelectorAll<HTMLElement>(".lunar-live-stage")) for (const k of [...stage.style]) if (k.startsWith("--")) stage.style.removeProperty(k); };

let back: ReturnType<typeof setTimeout> | undefined;

/** Hides the settings for a moment, so you see Discord itself. Any click or key brings them back */
function peek(e: any, text = "Peeking. Click anywhere to go back", done?: () => void) {
    const box = document.querySelector<HTMLElement>("[data-lunar-settings]") ?? e.currentTarget.closest('[role="dialog"]');
    if (!box) return;
    const note = document.createElement("div");
    note.className = "lunar-peek";
    note.textContent = text;
    const end = (e?: Event) => {
        e?.preventDefault();
        e?.stopPropagation();
        clearTimeout(back);
        note.remove();
        done?.();
        box.classList.remove("lunar-peeking");
        setFlag("settings-open", box.isConnected);
        setFlag("peeking", false);
        removeEventListener("click", end, true);
        removeEventListener("keydown", end, true);
    };
    box.classList.add("lunar-peeking");
    setFlag("settings-open", false);
    setFlag("peeking", true);
    document.body.append(note);
    back = setTimeout(end, 15_000);
    // The click that opened this is still on its way
    setTimeout(() => {
        addEventListener("click", end, true);
        addEventListener("keydown", end, true);
    });
}

/** Shows a part where it really is: Fatal steps aside for a moment and the part gets a red edge */
export function showReal(at: string, name: string, e: any) {
    const found = [...document.querySelectorAll<HTMLElement>(at)].filter(x => !x.closest(".fatal-window, [data-lunar-settings]") && x.getBoundingClientRect().width > 0).slice(0, 60);
    if (!found.length) return showToast({ text: `${name} isn't on screen right now. Open it in Discord first`, variant: "info" });
    peek(e, `Red is: ${name}. Click anywhere to go back`, () => found.forEach(x => x.classList.remove("lunar-found")));
    found.forEach(x => x.classList.add("lunar-found"));
}

/**
 * The preview on every page that changes how Discord looks. `lit` are the parts this page is about, `near` the one belonging
 * to the setting you're pointing at. Clicking a part goes to its own settings
 */
export function LivePreview({ lit = [], near, scene, pick, note }: { lit?: string[]; near?: string; scene?: string; pick?(id: string): void; note?: any; }) {
    const { LunarThemes: t } = useSettings(["plugins.LunarThemes.*", "plugins.LunarPersonal.*", "plugins.LunarLook.*"]).plugins as any;
    const [open, setOpen] = useState(true), [marked, setMarked] = useState(true);
    // Whatever was only shown here is now real, or was taken back
    useEffect(clearVars);
    return (
        <div className="lunar-live">
            <div className="lunar-live-bar">
                <b>Live preview{note && <small>{note}</small>}</b>
                {canUndo() && <button className="lunar-mini" onClick={undo}>Undo last change</button>}
                {!!lit.length && <button className="lunar-mini" aria-pressed={marked} onClick={() => setMarked(!marked)}>Red outline</button>}
                <button className="lunar-mini" onClick={e => peek(e)}>Peek at Discord</button>
                <button className="lunar-mini" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</button>
            </div>
            {open && <Mini frame={t.frame ?? "orbit"} lit={marked ? near ? [near] : lit : []} scene={scene} pick={pick} />}
        </div>
    );
}
