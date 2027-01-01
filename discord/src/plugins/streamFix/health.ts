/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** What Discord counts for a stream: pictures that came in, pictures that could be shown, and ones the decoder gave up on */
export interface Counts { received: number; decoded: number; errors: number; }
export interface Health { last?: Counts; stuck: number; broken: number; stutter: number; green: number; }
export const fresh = (): Health => ({ stuck: 0, broken: 0, stutter: 0, green: 0 });

/**
 * Looks at the last three seconds and says what's wrong, once it has been wrong for long enough. A stream that's paused, or of
 * a screen where nothing moves, sends next to nothing, and that's never taken for a problem
 */
export function judge(h: Health, now: Counts, green: boolean | undefined): "stuck" | "broken" | "stutter" | "green" | undefined {
    const was = h.last;
    h.last = now;
    // Counting starts over with a new connection
    if (!was || now.received < was.received || now.decoded < was.decoded) { Object.assign(h, fresh(), { last: now }); return; }
    const came = now.received - was.received, shown = now.decoded - was.decoded, lost = now.errors - was.errors;
    h.stuck = came >= 15 && shown <= 1 ? h.stuck + 1 : 0;
    h.broken = lost >= 3 ? h.broken + 1 : 0;
    h.stutter = came >= 36 && shown < came * 0.4 ? h.stutter + 1 : 0;
    if (green !== undefined) h.green = green ? h.green + 1 : 0;
    return h.stuck >= 2 ? "stuck" : h.broken >= 2 ? "broken" : h.green >= 2 ? "green" : h.stutter >= 3 ? "stutter" : undefined;
}

/**
 * Where a decoder has nothing, the picture is all zeros, and those always come out as one of two greens: 0 135 0, or 0 77 0 for
 * HD. Green screens, grass and code are other greens, so only these two count
 */
export function isGreen(pixels: ArrayLike<number>) {
    let n = 0;
    for (let i = 0; i < pixels.length; i += 4) {
        const g = pixels[i + 1];
        if (pixels[i] <= 8 && pixels[i + 2] <= 8 && (g >= 128 && g <= 142 || g >= 71 && g <= 84)) n++;
    }
    return n / (pixels.length / 4) >= 0.12;
}
