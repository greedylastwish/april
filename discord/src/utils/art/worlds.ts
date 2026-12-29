/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { WORLDS } from "./worlds.data";

/** How each set is made, so they differ in construction and color and not only in what they show */
interface Finish { body(d: string): string; box?: string; }
const fade = (id: string, from: string, to: string) => `<linearGradient id="${id}" x2="0.35" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
/** The drawing, smaller and in the middle */
const inside = (d: string, size: number, extra: string, y = 0) => `<path transform="translate(${256 - 256 * size} ${256 - 256 * size + y}) scale(${size})" d="${d}" ${extra}/>`;
const FINISH: Record<string, Finish> = {
    // Old brass, lit from the top left
    gothic: { body: d => `${fade("g", "#f6e3b4", "#a87a3c")}<path d="${d}" fill="url(#g)"/>` },
    // Ivory on a red sun
    samurai: { body: d => `${fade("g", "#e8394a", "#a5121f")}<circle cx="256" cy="256" r="250" fill="url(#g)"/>${inside(d, 0.72, 'fill="#fff4e0"')}` },
    // Bleached bone with a darker underside
    bones: { body: d => `<path d="${d}" fill="#7d7460" transform="translate(10 14)"/><path d="${d}" fill="#f3ecda"/>` },
    // Light from the surface
    sea: { body: d => `${fade("g", "#9ff4ea", "#1b78c9")}<path d="${d}" fill="url(#g)"/>` },
    // Cut out of a silver coin
    sky: { body: d => `${fade("g", "#eceaff", "#8a84d8")}<mask id="m"><circle cx="256" cy="256" r="250" fill="#fff"/>${inside(d, 0.7, 'fill="#000"')}</mask><circle cx="256" cy="256" r="250" fill="url(#g)" mask="url(#m)"/>` },
    // New leaves at the top, old ones below
    garden: { body: d => `${fade("g", "#d6f0a2", "#4f9a55")}<path d="${d}" fill="url(#g)"/>` },
    // Embossed on a shield
    beasts: { body: d => `${fade("g", "#d98b4b", "#7a3b1f")}<path d="M256 4C330 40 410 52 482 50 492 250 440 420 256 508 72 420 20 250 30 50 102 52 182 40 256 4Z" fill="url(#g)"/>${inside(d, 0.64, 'fill="#fff0d8"', -14)}` },
    // Die-cut stickers with a thick white edge
    bakery: { box: "-34 -34 580 580", body: d => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="58" stroke-linejoin="round"/><path d="${d}" fill="#d4567c"/>` }
};
export const isWorld = (id: string) => id in FINISH;
export const worldIcon = (id: string, i: number): [box: string, body: string] => [FINISH[id].box ?? "0 0 512 512", FINISH[id].body(WORLDS[id][i])];
