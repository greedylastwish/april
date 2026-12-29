/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { at, C, oval, P, PALS, poly, Pt, ringOf, round, S, mix } from "./kit";

/*
 * The two icon packs drawn for Fatal: engraved antiques, and leaded glass. All the others are by the designers named in
 * parts.ts. The order is the same as LINES there: mute, deafen, settings, inbox, pins, threads, bell, members, call, video,
 * invite, emoji, gif, sticker, help, hang up, share, sounds
 */
const K = "#1c1410";

// ---------- Engraved antiques, 48 wide ----------
/** Curved shading lines, closer together toward the dark side, the way a burin follows a form */
const hatch = (lines: string[], color = K, w = 0.8) => lines.map(d => S(d, color, w)).join("");
const b = PALS.gilt, st = PALS.silver, wood = "#8a5a34";
const E = (d: string, f: string, sw = 1.6) => P(d, f, `stroke='${K}' stroke-width='${sw}' stroke-linejoin='round'`);
export const ANTIQUE: string[] = [
    // A ribbon microphone on a turned stand
    E("M14 8Q24 2 34 8L35 26Q24 34 13 26Z", b.mid) + E("M16 10Q24 6 32 10L33 18H15Z", b.hi, 1) + hatch(["M18 9V27", "M21 8V29", "M24 7V30", "M27 8V29", "M30 9V27"]) + S("M13 18H35", K, 2) + E("M22 31H26V39H22Z", b.lo) + E("M12 45Q12 39 24 39T36 45Z", b.mid) + hatch(["M28 40Q33 41 34 44", "M25 41Q29 42 30 44"]),
    // An ear trumpet
    E("M4 10C16 6 22 14 26 24 30 34 36 36 42 34L44 39C34 44 26 38 21 29 17 21 13 17 6 24Z", b.mid) + E("M4 10C1 12 2 22 6 24 9 20 8 13 4 10Z", b.lo) + hatch(["M13 12C18 16 21 22 24 29", "M11 15C16 18 19 25 23 32", "M28 32C32 37 37 38 42 37"]) + S("M10 11C16 11 20 16 23 23", b.hi, 1.4) + E(oval(43, 36.5, 2.6, 3.6), b.hi),
    // A clock's winding key
    E(`${oval(15, 13, 10, 8)}${oval(13, 13, 4, 3.4)}M22 12L44 34 41 37 38 34 35 38 32 35 34 31 20 18Z`, b.mid) + P(oval(13, 13, 4, 3.4), "none", `stroke='${K}' stroke-width='1.4'`) + hatch(["M20 7Q25 10 24 16", "M17 6Q23 9 21 18", "M24 18 36 30", "M23 20 34 31"]) + S("M8 9Q12 5 17 6", b.hi, 1.4),
    // A letter rack with letters
    E("M6 22 14 6 40 10 36 26Z", "#f3e8cf") + E("M12 24 18 12 44 14 42 28Z", "#fdf7e6") + S("M22 17H38M21 21H34", K, 1) + E("M3 22H45L42 43H6Z", wood) + hatch(["M8 27Q24 24 41 27", "M8 31Q24 28 41 31", "M8 35Q24 33 40 35", "M9 39Q24 37 40 39"], mix(wood, K, 0.6)) + E("M19 29H29V35H19Z", b.mid, 1.2),
    // A hatpin with a pearl
    S("M20 26 6 44", K, 3.6) + S("M20 26 6 44", st.hi, 1.6) + E(oval(28, 16, 12), "#f4efe6") + hatch(["M36 9A12 12 0 0 1 28 27", "M38 12A12 12 0 0 1 31 26", "M33 7A12 12 0 0 1 24 26"]) + C(24, 11, 3, "#ffffff") + E("M15 23Q22 30 27 28L22 32 16 28Z", b.mid, 1.2),
    // A spool with a needle through it
    E("M10 6H34L32 12H12Z", wood) + E("M13 12H31V34H13Z", "#b3263c") + hatch([15, 18, 21, 24, 27, 30].map(y => `M13 ${y}Q22 ${y + 3} 31 ${y - 1}`), "#5a0d1c") + E("M12 34H32L34 40H10Z", wood) + S("M31 28C40 28 42 36 36 40S32 46 40 46", "#b3263c", 1.8) + S("M44 4 34 44", K, 2.8) + S("M44 4 34 44", st.hi, 1.2),
    // A hand bell
    E("M22 4H26V16H22Z", wood) + C(24, 4, 3, b.mid, `stroke='${K}' stroke-width='1.4'`) + E("M18 16H30C31 26 33 32 40 38H8C15 32 17 26 18 16Z", b.mid) + hatch(["M28 17C29 26 31 32 36 37", "M26 17C27 27 28 32 32 37", "M24 17C25 27 25 32 28 37"]) + S("M20 19C20 27 18 32 14 36", b.hi, 1.6) + E("M6 38H42V41H6Z", b.hi, 1.4) + C(24, 44, 2.6, K),
    // Two cameos
    E(oval(17, 22, 13, 17), b.mid) + E(oval(17, 22, 10, 14), "#7c4a42", 1.2) + P("M14 32C15 28 13 27 14 24 11 24 12 22 13 20 12 14 17 11 21 14 24 18 22 22 21 24 21 28 24 28 25 32Z", "#fbf3e4") + E(oval(36, 28, 10, 13), b.lo) + E(oval(36, 28, 7.5, 10.5), "#42586e", 1.2) + P("M39 36C38 32 40 31 39 28 41 28 41 26 40 25 41 20 36 18 33 20 31 23 32 26 33 28 34 31 31 32 31 35Z", "#fbf3e4") + hatch(["M27 12Q32 20 29 32", "M44 20Q48 27 45 35"]),
    // A candlestick telephone
    E("M20 14 24 4 34 8 28 18Z", K) + E("M21 16H28V38H21Z", b.mid) + hatch(["M26 17V37", "M24.5 17V37"]) + S("M21 24H14V20", K, 2.6) + E("M8 14H15V32H8Z", "#2c2a2e") + S("M10 16V29", "#7a7884", 1.2) + E("M12 44Q12 37 24.500 37T37 44Z".replace("500", "5"), "#2c2a2e") + S("M16 42Q18 39 24 39", "#7a7884", 1.2) + S("M36 42C44 42 44 34 40 32", K, 1.6),
    // A cine camera with two reels
    E(oval(14, 11, 8.5), "#2f3038") + E(oval(31, 10, 9.5), "#2f3038") + round(4, () => C(14, 7, 1.7, "#a9adb8"), 45, 14, 11) + round(5, () => C(31, 5, 1.8, "#a9adb8"), 0, 31, 10) + E("M5 19H35V38H5Z", wood) + hatch(["M8 23H32", "M8 27H32", "M8 31H32", "M8 35H32"], mix(wood, K, 0.55)) + E("M35 24 45 20V37L35 33Z", b.mid) + E(oval(14, 28, 4), b.hi, 1.2) + S("M14 38 8 46M26 38 32 46", K, 2.2),
    // A quill in an inkwell
    E("M20 34C26 20 34 8 46 2 44 14 36 28 24 36Z", "#f1ead8") + S("M20 36C28 24 36 14 44 4", K, 1.2) + hatch(["M28 24 36 22", "M31 20 39 17", "M34 16 42 12", "M26 27 33 27", "M29 19 30 13", "M33 14 36 8"]) + E("M8 32H28L31 44H5Z", "#28425e") + E("M11 28H25V32H11Z", b.mid, 1.4) + S("M10 36 9 42M14 35.500 13.500 42".replace(/(\.5)00/g, "$1"), "#8fb3d6", 1.4),
    // A theater mask on a stick
    E("M6 8Q24 2 42 8C44 24 36 38 24 40 12 38 4 24 6 8Z", "#f6eedc") + E("M12 16Q17 12 21 17 16 21 12 16ZM36 16Q31 12 27 17 32 21 36 16Z", K, 1) + E("M14 26Q24 37 34 26 24 30 14 26Z", "#a3223a", 1.2) + hatch(["M39 12C40 22 35 32 27 37", "M41 14C41 24 37 31 31 35", "M24 17V24L22 25"]) + C(12, 23, 2.4, "#e59a8c") + C(36, 23, 2.4, "#e59a8c") + S("M36 34 43 47", K, 3.4) + S("M36 34 43 47", b.mid, 1.6),
    // A zoetrope
    E("M6 12Q24 4 42 12V28Q24 36 6 28Z", "#7a2434") + E("M6 12Q24 20 42 12 24 4 6 12Z", "#2a1a18") + [10, 16, 22, 28, 34].map((x, i) => P(`M${x} ${15 + [0, 1.2, 1.8, 1.6, 0.6][i]}h2.400v7h-2.400Z`.replace(/(\.4)00/g, "$1"), K)).join("") + S("M8 25Q24 33 40 25", b.mid, 2) + E("M21 32H27V39H21Z", b.mid) + E("M12 45Q12 39 24 39T36 45Z", wood),
    // A wax seal on ribbon
    E("M17 26 10 46 18 42 24 47 26 30ZM30 26 38 46 30 42 25 47 24 30Z", "#28425e") + E(poly(ringOf(22, 24, 19, 16).map(([x, y], i) => [x + Math.sin(i * 2.3) * 1.2, y + Math.cos(i * 3.1) * 1.2] as Pt)), "#a3182c") + C(24, 19, 10.5, "#bf2a3e", "stroke='#6a0c1a' stroke-width='1.2'") + P("M24 10 26.500 16.500 33 19 26.500 21.500 24 28 21.500 21.500 15 19 21.500 16.500Z".replace(/(\.5)00/g, "$1"), "#7a0f20") + S("M12 13Q16 6 24 5.500".replace("500", "5"), "#ef8c96", 1.6),
    // A lantern
    S("M16 10C16 2 32 2 32 10", K, 2.2) + E("M14 10H34L37 16H11Z", b.mid) + E("M13 16H35V37H13Z", "#fce9a8") + P("M24 20C29 26 28 32 24 34 20 32 19 26 24 20Z", "#f08a2e") + P("M24 26C26 29 26 32 24 33 22 32 22 29 24 26Z", "#fff6cf") + S("M13 16V37M20 16V37M28 16V37M35 16V37", K, 1.4) + E("M10 37H38L36 44H12Z", b.mid) + hatch(["M28 38 27 43", "M31 38 30 43", "M34 38 33 43"]),
    // Scissors cutting a cord
    S("M2 24H18M30 24H46", "#a3182c", 3.4) + S("M2 24H18M30 24H46", "#e8929c", 1) + E("M19 4 26 24 31 33 28 35 22 26Z", st.mid) + E("M29 4 22 24 17 33 20 35 26 26Z", st.hi) + E(oval(14, 39, 6.5) + oval(14, 39, 3.6), b.mid, 1.4) + E(oval(34, 39, 6.5) + oval(34, 39, 3.6), b.mid, 1.4) + C(24, 24, 1.8, K),
    // Opera glasses
    E("M4 14 17 8 21 32 9 38Z", "#efe6d2") + E("M44 14 31 8 27 32 39 38Z", "#d9ccb0") + E("M3 13 17 7 18 12 4 18ZM45 13 31 7 30 12 44 18Z", b.mid) + E("M9 34 21 29 22 35 11 41ZM39 34 27 29 26 35 37 41Z", b.mid) + E("M20 16H28V22H20Z", b.lo, 1.4) + hatch(["M35 13 31 32", "M38 15 34 33", "M41 17 37 34", "M14 14 17 30"]),
    // A gramophone
    E("M18 26C22 16 26 10 40 4 46 10 46 20 40 26 32 24 26 26 22 30Z", b.mid) + E(oval(41, 15, 4.5, 11.5), b.lo) + hatch(["M22 24C26 18 30 13 36 9", "M23 27C28 22 33 20 37 21", "M22 26C27 20 32 16 37 15"]) + E("M6 32H34L36 42H4Z", wood) + E(oval(20, 31.5, 13, 3), "#1f1c20") + S("M14 31.500H26".replace("500", "5"), "#7a7884", 1) + hatch(["M9 36H31", "M8 39H32"], mix(wood, K, 0.55)) + S("M36 38H42V34", b.mid, 2)
];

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
