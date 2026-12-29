/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationStreamingStore, UserStore } from "@webpack/common";

/*
 * When what april moves should hold still: while you're in another window, and the whole time you watch someone's screen.
 * Switching it at every tab in and out made the stream flicker, since the picture has to be put together anew at that very moment.
 */
const waiting = new Set<(resting: boolean) => void>();
let watching = false, was: boolean | undefined, stop: (() => void) | undefined;

export const isWatching = () => watching;
export const isResting = () => watching || !document.hasFocus();

function look() {
    try {
        const me = UserStore?.getCurrentUser?.()?.id;
        watching = !!ApplicationStreamingStore?.getAllActiveStreams?.().some((s: any) => s.ownerId !== me);
    } catch { watching = false; }
    const now = isResting();
    // Coming back while a stream is on, or leaving then, isn't a change
    if (now === was) return;
    was = now;
    waiting.forEach(f => f(now));
}
/** Calls back when it starts or ends, and right away with how it is. Gives back what stops it */
export function onRest(f: (resting: boolean) => void) {
    if (!waiting.size) {
        const store = ApplicationStreamingStore as any;
        window.addEventListener("focus", look);
        window.addEventListener("blur", look);
        try { store?.addChangeListener?.(look); } catch { /* Not there yet. Focus still works, and looks again */ }
        // The store can arrive after this starts
        const later = store?.addChangeListener ? undefined : setInterval(() => { if ((ApplicationStreamingStore as any)?.addChangeListener) { clearInterval(later); (ApplicationStreamingStore as any).addChangeListener(look); look(); } }, 2000);
        stop = () => {
            clearInterval(later);
            window.removeEventListener("focus", look);
            window.removeEventListener("blur", look);
            (ApplicationStreamingStore as any)?.removeChangeListener?.(look);
            was = undefined;
        };
    }
    waiting.add(f);
    look();
    f(isResting());
    return () => { waiting.delete(f); if (!waiting.size) stop?.(); };
}
