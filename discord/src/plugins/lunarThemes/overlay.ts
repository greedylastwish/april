/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`).replaceAll("'", "%27")}")`;
const noise = (freq: string, size: number, values: string) => svg(size, size, `<filter id='f'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${values}'/></filter><rect width='100%' height='100%' filter='url(#f)'/>`);

/** Laid over the background once. None of them move, so they cost nothing after that */
export const OVERLAYS: Record<string, [name: string, about: string, css: (a: string, b: string, c: string) => string]> = {
    none: ["None", "Only the picture", () => ""],
    vignette: ["Dark edges", "Fades to black around the sides", () => "background: radial-gradient(ellipse at 50% 50%, transparent 42%, rgb(0 0 0 / 88%))"],
    frame: ["Glowing edges", "Your two colors around the sides", (a, b) => `background: linear-gradient(90deg, ${a}, transparent 16%, transparent 84%, ${b}), linear-gradient(${a}, transparent 18%, transparent 82%, ${b})`],
    top: ["Light from above", "Shines down from the top", a => `background: radial-gradient(ellipse 80% 70% at 50% -10%, ${a}, transparent)`],
    side: ["Light from the side", "Comes in from the left", (_a, _b, c) => `background: linear-gradient(105deg, ${c}, transparent 55%)`],
    rays: ["Light rays", "Slanted beams from a corner", (_a, _b, c) => `background: repeating-conic-gradient(from 118deg at -4% -8%, ${c} 0 2.5deg, transparent 4.5deg 8deg, ${c} 9deg 10deg, transparent 13deg 17deg); -webkit-mask: linear-gradient(125deg, #000, transparent 72%)`],
    under: ["Rising dark", "The bottom sinks into black", () => "background: linear-gradient(transparent 35%, #000)"],
    grain: ["Film grain", "Like an old photo", () => `background: ${noise("0.9", 180, "1.1 -0.25")}`],
    dust: ["Dust and scratches", "Specks on old film", () => `background: ${noise("0.02 0.9", 300, "5 -3.4")}, ${noise("0.5", 240, "9 -6.2")}`],
    lines: ["Scan lines", "Like an old screen", () => "background: repeating-linear-gradient(rgb(0 0 0 / 70%) 0 1px, transparent 1px 3px)"],
    vhs: ["VHS tape", "Lines, noise and split color", () => `background: linear-gradient(90deg, rgb(255 0 60 / 30%), transparent 6%, transparent 94%, rgb(0 220 255 / 30%)), repeating-linear-gradient(rgb(0 0 0 / 60%) 0 1px, transparent 1px 3px), ${noise("0.008 0.8", 260, "2.4 -1.3")}`],
    dots: ["Manga dots", "Printed halftone", () => "background: radial-gradient(circle, #000 1.3px, transparent 1.6px) 0 0 / 6px 6px; -webkit-mask: linear-gradient(150deg, transparent 25%, #000)"],
    holo: ["Holographic", "Bands of shifting color", () => "background: repeating-linear-gradient(115deg, rgb(255 0 128 / 45%) 0, rgb(255 230 0 / 45%) 60px, rgb(0 255 200 / 45%) 120px, rgb(80 90 255 / 45%) 180px, rgb(255 0 128 / 45%) 240px); mix-blend-mode: soft-light"],
    own: ["My picture", "A picture of yours, repeated. Press it again to pick another", () => "background: var(--lunar-own-texture, none)"],
    letterbox: ["Cinema bars", "Black at the top and bottom", () => "background: linear-gradient(#000 0 8.5%, transparent 8.5% 91.5%, #000 91.5%)"]
};
/** What the picture's own colors turn into. A plain filter on a still picture is worked out once */
export const TONES: Record<string, [name: string, filter: string, tint?: boolean]> = {
    none: ["As it is", ""], grey: ["Black and white", "grayscale(1)"], sepia: ["Old photo", "sepia(0.85) saturate(0.9)"], soft: ["Faded", "saturate(0.45) contrast(0.88) brightness(1.06)"],
    rich: ["Rich", "saturate(1.55) contrast(1.06)"], noir: ["Noir", "grayscale(1) contrast(1.45) brightness(0.8)"], bright: ["Brighter", "brightness(1.28)"], dim: ["Darker", "brightness(0.6)"], turned: ["Swapped colors", "hue-rotate(180deg)"], tint: ["In my colors", "grayscale(1) contrast(1.1)", true]
};
/** Moving effects that can go over a picture. Each only slides, which is the graphics card's work alone */
export const WEATHER: Record<string, string> = { none: "None", rain: "Rain", storm: "Storm", snow: "Snow", petals: "Petals", leaves: "Falling leaves", stars: "Stars", shooting: "Shooting stars", embers: "Embers", dust: "Floating dust", fog: "Fog", bubbles: "Bubbles", code: "Falling code", speed: "Speed lines", tape: "Tape glitch", feathers: "Feathers", aurora: "Northern lights" };
/** What drifts in front, instead of the theme's own shapes */
export const FLOATERS: Record<string, [name: string, shapes: string[], move: "fall" | "rise" | "float" | "twinkle"]> = {
    theme: ["The theme's own", [], "fall"], petals: ["Petals", ["petal", "blossom"], "fall"], leaves: ["Leaves", ["maple", "leaf"], "fall"], snow: ["Snowflakes", ["flake", "dot"], "fall"], rain: ["Rain", ["streak", "drop"], "fall"], roses: ["Roses", ["rose", "petal"], "fall"],
    stars: ["Stars", ["star", "spark"], "twinkle"], sparks: ["Sparks", ["spark", "dot"], "twinkle"], comets: ["Comets", ["comet"], "fall"], bats: ["Bats", ["bat"], "float"], butterflies: ["Butterflies", ["butterfly"], "float"], feathers: ["Feathers", ["feather"], "fall"],
    embers: ["Embers", ["flame", "dot"], "rise"], bubbles: ["Bubbles", ["bubble", "ring"], "rise"], ghosts: ["Ghosts", ["ghost"], "float"], moons: ["Moons", ["moon", "star"], "twinkle"], gems: ["Crystals", ["gem", "diamond"], "float"], notes: ["Music notes", ["note"], "rise"], swords: ["Swords", ["katana", "slash"], "fall"], thorns: ["Thorns", ["thorn"], "fall"], lanterns: ["Lanterns", ["lantern"], "rise"], cats: ["Cats and paws", ["cat", "paw"], "float"]
};
export const overlayCss = (id: string, colors: string[]) => OVERLAYS[id]?.[2](colors[0], colors[1], colors[2]) ?? "";
