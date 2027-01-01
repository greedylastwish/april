/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { shownVersion } from "@shared/shownVersion";
import { SelectedChannelStore } from "@webpack/common";

import { isWatching } from "./lunarRest";
import { hasFlag } from "./lunarRoot";
import { relaunch } from "./native";

export interface Found { version: string; notes: string[]; }
const Native = () => VencordNative.pluginHelpers.LunarTheme as any as { newest(): Promise<Found | null>; upgrade(): Promise<string>; upgradeProgress(): Promise<number>; };

export const isNewer = (a: string, b = VERSION) => { const [x, y] = [a, b].map(v => v.split(".").map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

let asked: Promise<Found | null> | undefined;
export function findNewest(again = false) {
    if (again) asked = undefined;
    return asked ??= Promise.resolve(Native().newest?.() ?? null).catch(() => null);
}

const WRONG: Record<string, string> = {
    launcher: "This one is too big for here. Open your launcher and press Update now",
    damaged: "The download was damaged, so it wasn't used. Nothing changed",
    failed: "That didn't work, and nothing changed. Try again, or press Update now in your launcher"
};
/** Downloads and puts in the newest one. Says how far it is, and gives back what went wrong, if anything did */
export async function upgrade(tell: (text: string) => void): Promise<string | undefined> {
    tell("Downloading the new april");
    const timer = setInterval(() => Native().upgradeProgress().then(n => n > 0 && n < 100 && tell(`Downloading the new april, ${n}%`)).catch(() => { }), 400);
    try {
        const how = await Native().upgrade();
        return how === "done" ? undefined : WRONG[how] ?? WRONG.failed;
    } catch {
        return WRONG.failed;
    } finally {
        clearInterval(timer);
    }
}
/** Restarting throws you out of a call, so then it's up to you when */
export const inCall = () => !!SelectedChannelStore.getVoiceChannelId();

const STAYS = 8000;
let box: HTMLElement | undefined, closing: ReturnType<typeof setTimeout> | undefined, busy = false;
export function closeNotice() {
    clearTimeout(closing);
    const old = box;
    box = undefined;
    busy = false;
    if (!old) return;
    old.dataset.leaving = "";
    setTimeout(() => old.remove(), 200);
}
function closeSoon() {
    clearTimeout(closing);
    if (!box || busy) return;
    // The line along the bottom shows how long it stays
    const line = box.querySelector("i")!;
    line.style.animation = "none";
    void line.offsetWidth;
    line.style.animation = "";
    closing = setTimeout(closeNotice, STAYS);
}
/** A small one in the corner, above the message box. It closes by itself, but not while you're pointing at it */
export function showNotice(version: string) {
    closeNotice();
    const me = box = document.createElement("div");
    me.className = "lunar-newer";
    me.setAttribute("role", "status");
    me.innerHTML = `<button class="lunar-newer-go"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>April has a newer version</b><small></small></span></button><button class="lunar-newer-x" aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><i></i>`;
    me.style.setProperty("--stays", `${STAYS}ms`);
    const [title, text] = [me.querySelector("b")!, me.querySelector("small")!], go = me.querySelector<HTMLButtonElement>(".lunar-newer-go")!;
    text.textContent = "Click here to upgrade";
    go.title = `april ${shownVersion(version)}. Discord restarts when it's ready`;
    let ready = false;
    go.onclick = async () => {
        if (busy) return;
        if (ready) return relaunch();
        busy = true;
        me.dataset.busy = "";
        clearTimeout(closing);
        const wrong = await upgrade(t => { text.textContent = t; });
        busy = false;
        delete me.dataset.busy;
        if (wrong) {
            title.textContent = "Couldn't upgrade";
            text.textContent = wrong;
        } else if (inCall() || box !== me) {
            ready = true;
            title.textContent = "The new april is ready";
            text.textContent = `${inCall() ? "You're in a call. " : ""}Click to restart now, or it starts next time`;
        } else {
            title.textContent = "Restarting Discord";
            text.textContent = "The new april is in";
            setTimeout(relaunch, 700);
            return;
        }
        // Closed while it was busy: there's still something to say
        if (!me.isConnected) { delete me.dataset.leaving; document.body.append(me); }
        box = me;
        closeSoon();
    };
    me.querySelector<HTMLButtonElement>(".lunar-newer-x")!.onclick = closeNotice;
    me.onpointerenter = () => { clearTimeout(closing); me.dataset.held = ""; };
    me.onpointerleave = () => { delete me.dataset.held; closeSoon(); };
    document.body.append(me);
    closeSoon();
}

let timer: ReturnType<typeof setTimeout> | undefined;
const told = new Set<string>();
/** Looks a little after starting and a few times a day. Each version is mentioned once until Discord restarts */
export function watchForNewer(on: boolean) {
    clearTimeout(timer);
    if (!on) return closeNotice();
    const again = (ms: number, f: () => void) => { clearTimeout(timer); timer = setTimeout(f, ms); };
    const ask = async () => {
        const found = await findNewest(true);
        if (found && isNewer(found.version) && !told.has(found.version)) return again(0, () => wait(found.version));
        again(6 * 3_600_000, ask);
    };
    // Not while nobody's looking, during a stream, in full screen or over april's own window
    const wait = (version: string) => {
        if (!document.hasFocus() || isWatching() || document.fullscreenElement || hasFlag("settings-open") || document.querySelector(".fatal-window")) return again(5000, () => wait(version));
        told.add(version);
        showNotice(version);
        again(6 * 3_600_000, ask);
    };
    again(25_000, ask);
}
