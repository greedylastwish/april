/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { at, C, oval, P, PALS, poly, Pt, ringOf, round, S, mix } from "./kit";

/*
 * The icon pack drawn for Fatal: leaded glass. All the others are by the designers named in
 * parts.ts. The order is the same as LINES there: mute, deafen, settings, inbox, pins, threads, bell, members, call, video,
 * invite, emoji, gif, sticker, help, hang up, share, sounds
 */
const K = "#1c1410";

// ---------- Stained glass, 48 wide: pieces of colored glass with lead between them ----------
const T: Record<string, string> = { r: "#d2374a", o: "#ee8b34", y: "#f7cf52", g: "#3fa56c", t: "#2aa5a8", b: "#2f78c9", n: "#25459a", v: "#7d4cc0", p: "#ee7fa8", w: "#f6f1df", k: "#101525" };
const lead = (d: string, color: string, w = 1.9) => P(d, T[color], `stroke='#14151b' stroke-width='${w}' stroke-linejoin='round'`);
const shine = (d: string) => P(d, "#ffffff", "opacity='.34'");
/** Rays of pale glass behind the shape, cut to an outline that's different for every icon */
const field = (edge: Pt[], x: number, y: number, tones: string) => edge.map((p, i) => lead(poly([[x, y], p, edge[(i + 1) % edge.length]]), tones[i % tones.length], 1.5)).join("");
const reg = (n: number, r: number, from = -90, x = 24, y = 24) => ringOf(n, x, y, r, r, from);
export const GLASS: string[] = [
    field([[24, 1], [42, 10], [44, 30], [24, 47], [4, 30], [6, 10]], 24, 22, "bntnbt") + lead("M17 12A7 7 0 0 1 31 12V18H17Z", "y") + lead("M17 18H31V24A7 7 0 0 1 17 24Z", "o") + lead("M10 22H14C14 34 34 34 34 22H38C38 36 27 36 26 36V42H22V36C21 36 10 36 10 22Z", "w"),
    field(reg(8, 23), 24, 24, "vnvb") + lead("M8 28C6 4 42 4 40 28H35C36 12 12 12 13 28Z", "y") + lead("M6 25H15V41H11Q6 38 6 33Z", "r") + lead("M42 25H33V41H37Q42 38 42 33Z", "r"),
    round(8, i => lead("M24 24 16 6 24 1 32 6Z", "oryr"[i % 4]), 0, 24, 24) + lead(oval(24, 24, 10), "t") + lead(oval(24, 24, 4.5), "k"),
    field([[2, 14], [24, 2], [46, 14], [46, 44], [2, 44]], 24, 24, "tbbnb") + lead("M8 24H40V42H8Z", "w") + lead("M8 24 24 35 40 24Z", "p") + lead("M8 42 20 32M40 42 28 32", "w") + lead("M20 6H28V16H33L24 25 15 16H20Z", "y"),
    field(reg(5, 24, 90), 24, 24, "gtg") + lead("M15 6H33L30 12H18Z", "r") + lead("M18 12H30L32 22H16Z", "o") + lead("M12 22H36L34 28H14Z", "r") + lead("M22 28H26L24 45Z", "w"),
    lead("M3 6H34V28H18L9 37V28H3Z", "b") + lead("M3 6H34V13H3Z", "t") + lead("M20 20H46V40H42V47L33 40H20Z", "y") + lead("M20 20H46V26H20Z", "o") + lead("M8 17H20V21H8Z", "w", 1.4) + lead("M26 31H40V35H26Z", "w", 1.4),
    field([[24, 1], [38, 8], [46, 30], [40, 44], [8, 44], [2, 30], [10, 8]], 24, 26, "nvn") + lead("M24 6C34 6 34 18 35 26L24 26 13 26C14 18 14 6 24 6Z", "y") + lead("M13 26H35L40 35H8Z", "o") + lead("M18 35H30A6 6 0 0 1 18 35Z", "r") + shine("M18 12Q20 9 23 9L20 24H16Z"),
    lead("M2 46V38Q4 28 16 28L18 46Z", "b") + lead("M18 46 16 28Q28 28 30 38V46Z", "t") + lead(oval(16, 17, 8.5), "p") + lead("M30 46V36Q30 30 26 27 38 24 46 34V46Z", "v") + lead(oval(35, 15, 7.5), "y"),
    field(reg(6, 24, 0), 24, 24, "gtg") + lead("M9 6 18 5 21 16 15 20Z", "y") + lead("M15 20C18 28 22 31 28 34L24 40C12 36 6 22 9 6Z", "w") + lead("M28 34 32 28 43 31 42 40C38 44 30 43 24 40Z", "y"),
    lead("M3 10H32V24H3Z", "n") + lead("M3 24H32V38H3Z", "b") + lead(oval(17.5, 24, 7.5), "r") + lead(oval(17.5, 24, 3.4), "w", 1.4) + lead("M32 21 46 11V24H32Z", "y") + lead("M32 27V24H46V37Z", "o"),
    lead("M3 45V38Q5 28 17 28L18 45Z", "g") + lead("M18 45 17 28Q30 28 32 38V45Z", "t") + lead(oval(17, 16, 9), "p") + lead("M33 4H39V11H33Z", "y", 1.5) + lead("M33 17H39V24H33Z", "y", 1.5) + lead("M25 11H33V17H25ZM39 11H47V17H39Z", "o", 1.5) + lead("M33 11H39V17H33Z", "w", 1.5),
    [0, 1, 2, 3, 4, 5].map(i => lead(poly([[24, 24], at(24, 24, 22, i * 60 - 90), at(24, 24, 23.5, i * 60 - 60), at(24, 24, 22, i * 60 - 30)]), "yoyoyo"[i])).join("") + lead(oval(16, 18, 2.8, 3.8), "k", 1.2) + lead(oval(32, 18, 2.8, 3.8), "k", 1.2) + lead("M11 27H37Q34 40 24 40T11 27Z", "r") + lead("M14 27H34L32 32H16Z", "w", 1.4),
    lead("M2 8H18V24H2Z", "r") + lead("M18 8H32V24H18Z", "y") + lead("M32 8H46V24H32Z", "g") + lead("M2 24H18V40H2Z", "v") + lead("M18 24H32V40H18Z", "b") + lead("M32 24H46V40H32Z", "o") + lead("M17 14 34 24 17 34Z", "w"),
    lead("M4 4H44V28H28V44H4Z", "g") + lead("M4 4H44V16H4Z", "t") + lead("M28 28H44L28 44Z", "w") + lead("M14 12 17 20 25 22 17 25 14 33 11 25 5 22 11 20Z", "y", 1.5),
    field(reg(8, 23, -67.5), 24, 24, "bn") + lead("M13 18C12 6 36 4 36 17 36 25 28 24 28 31H20C20 21 28 22 28 17 28 12 21 12 21 18Z", "y") + lead(oval(24, 39, 4.4), "r"),
    lead("M2 30C2 16 14 13 24 13L24 22C18 22 16 23 16 25V32L5 36Z", "r") + lead("M46 30C46 16 34 13 24 13L24 22C30 22 32 23 32 25V32L43 36Z", "o") + lead("M21 34H27V46H21Z", "k", 1.4) + lead("M17 38 24 47 31 38Z", "w"),
    field([[2, 6], [46, 6], [46, 34], [2, 34]], 24, 20, "bnbt") + lead("M24 9 35 20H29V29H19V20H13Z", "y") + lead("M18 34H30L34 43H14Z", "v"),
    lead("M3 18H12V31H3Z", "o") + lead("M12 18 24 7V42L12 31Z", "y") + lead("M24 14Q32 24 24 35Z", "r") + lead("M27 10Q38 24 27 39L32 43Q46 24 32 6Z", "t") + lead("M34 5Q48 24 34 44L38 46Q48 34 48 24T38 3Z", "b", 1.4)
];
