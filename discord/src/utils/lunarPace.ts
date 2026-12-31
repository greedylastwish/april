/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { hasFlag } from "./lunarRoot";

/**
 * Something that never stops moving has the whole window put together anew for every picture the screen shows, up to 240 times a
 * second. What april moves is slow, so 30 steps a second look the same, and in between the graphics card has nothing to do.
 * Performance goes down to 20. They all step at the same moments, as otherwise each would ask for a picture of its own.
 * Safe to call again: new parts get it, and the rest stay as they are
 */
const paced = new WeakMap<Animation, number>();
export function pace(root: Element | undefined | null) {
    const rate = hasFlag("thrifty") ? 20 : 30, step = 1000 / rate, onStep = (ms: number) => Math.round(ms / step) * step;
    for (const a of root?.getAnimations?.({ subtree: true }) ?? []) {
        if (paced.get(a) === rate) continue;
        const { duration, iterations, delay } = a.effect!.getTiming();
        if (iterations !== Infinity || typeof duration !== "number") continue;
        const steps = Math.max(2, Math.round(duration / step));
        a.effect!.updateTiming({ duration: steps * step, delay: onStep(delay ?? 0), easing: `steps(${steps})` });
        // One that's paused would start again from this
        if (a.playState === "running") { a.startTime = onStep(Number(a.startTime ?? document.timeline.currentTime ?? 0)); paced.set(a, rate); }
    }
}
