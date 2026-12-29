/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { BORDERS, borderSvg, CORNERS, cornerSvg } from "@utils/art/corners";
import { PALS, palFrom, svgUrl } from "@utils/art/kit";
import { accents } from "@utils/lunarRoot";

/** Corner pieces and borders. The drawings are in utils/art/corners.ts, and they sit behind the text of the chat */
export const PACKS: Record<string, [name: string, about: string]> = Object.fromEntries(Object.entries(CORNERS).map(([id, [name, about]]) => [id, [name, about]]));
export { BORDERS };

const made = new Map<string, string>();
const keep = (key: string, draw: () => string) => {
    let url = made.get(key);
    if (!url) {
        if (made.size > 90) made.clear();
        made.set(key, url = draw());
    }
    return url;
};
/** Each has its own colors. They can also be painted in the theme's, or in two of yours: "#aabbcc,#ddeeff" */
export type Paint = boolean | string;
const two = (paint: Paint) => (typeof paint === "string" ? paint.split(",") : accents()) as [string, string];
const colors = (own: string, paint: Paint) => paint ? palFrom(...two(paint)) : PALS[own];
export const packArt = (id: string, paint: Paint = false) => CORNERS[id] && keep(`${id}${paint && two(paint)}`, () => svgUrl(cornerSvg(id, colors(CORNERS[id][2], paint)), "0 0 120 120"));
export const borderArt = (id: string, paint: Paint = false) => BORDERS[id] && keep(`b${id}${paint && two(paint)}`, () => svgUrl(borderSvg(id, colors(BORDERS[id][2], paint)), `0 0 ${BORDERS[id][3]} 26`, `width='${BORDERS[id][3]}' height='26'`));
