/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PALS, palFrom } from "@utils/art/kit";
import { LIBRARY } from "@utils/art/library.data";
import { ARROWS } from "@utils/art/arrows";
import { ART, friendSvg, pointerSvg } from "@utils/art/pointers";

import { RARE } from "./rareFonts";

const GOOGLE = `Rounded: Nunito, Quicksand, Varela Round, M PLUS Rounded 1c, Dongle, Rubik, Mali
Cute: Fredoka, Baloo 2, Comfortaa, Chewy, Sniglet, Grandstander, Bubblegum Sans, Gluten, Itim, Boogaloo, Cherry Bomb One, Coiny, Titan One
Anime: Mochiy Pop One, Kiwi Maru, Zen Maru Gothic, Hachi Maru Pop, Yusei Magic, DotGothic16, Potta One, RocknRoll One, Reggae One, Dela Gothic One, Rampart One, Stick
Handwritten: Patrick Hand, Caveat, Indie Flower, Gaegu, Kalam, Shadows Into Light, Gochi Hand, Architects Daughter, Klee One
Fancy: Dancing Script, Pacifico, Great Vibes, Satisfy, Sacramento, Lobster
Clean: Inter, Poppins, Outfit, Manrope, Sora, Plus Jakarta Sans, Montserrat, Space Grotesk
Easy to read: Atkinson Hyperlegible, Lexend, Andika
Elegant: Cormorant Garamond, Playfair Display, EB Garamond, Lora, Marcellus, Philosopher
Fantasy: Cinzel, MedievalSharp, Uncial Antiqua, Almendra, Metamorphous
Gothic: UnifrakturCook, Pirata One, Creepster, Nosifer, Butcherman
Pixels: Pixelify Sans, VT323, Press Start 2P, Silkscreen, Jersey 10
Sci-fi: Orbitron, Audiowide, Exo 2, Rajdhani, Oxanium
Code: JetBrains Mono, Fira Code, Space Mono`;

/** Name, what it's like, and whether it comes from Google Fonts. The rest are part of Windows, or in rareFonts.ts */
export const FONTS: [string, string, boolean][] = [
    ...GOOGLE.split("\n").flatMap(line => {
        const [kind, names] = line.split(": ");
        return names.split(", ").map(n => [n, kind, true] as [string, string, boolean]);
    }),
    ...[...RARE].map(([n, x]) => [n, x.kind, false] as [string, string, boolean]),
    ...["Segoe UI", "Comic Sans MS", "Georgia", "Consolas", "Ink Free", "Segoe Print", "Gabriola", "Bahnschrift"].map(n => [n, "Windows", false] as [string, string, boolean])
];
export const FONT_KINDS = ["Rare", ...new Set(FONTS.map(f => f[1]))];

/** Fonts that go together: name, headings, everything else, and when it suits */
export const PAIRS: [name: string, head: string, body: string, about: string][] = [
    ["Editorial", "Playfair Display", "Inter", "A magazine headline over plain text"], ["Night paper", "Chomsky", "Bagnard", "A newspaper's title over its story"], ["Ink and curl", "Sinistre Dark", "Apfel Grotezk", "Odd, inky headings and quiet text"], ["Terminal", "Departure Mono", "Monaspace Radon", "Pixels up top, handwriting below"], ["Old office", "ChunkFive", "TT2020", "A typewriter under a wood-type title"], ["Cathedral", "Cinzel", "EB Garamond", "Carved capitals and an old book"],
    ["Blackletter", "UnifrakturCook", "Lora", "Gothic titles you can still read past"], ["Signal", "Oxanium", "Manrope", "Angular titles, calm text"],
    ["Terminal", "Space Mono", "Space Grotesk", "Typewriter titles, a relative for the text"], ["Paper lantern", "Dela Gothic One", "Zen Maru Gothic", "Heavy Japanese poster type, soft text"],
    ["Storybook", "Almendra", "Philosopher", "A fairy tale, start to finish"], ["Soft", "Fredoka", "Nunito", "Round, and friendly to read"],
    ["Quiet", "Marcellus", "Atkinson Hyperlegible", "Roman titles over the clearest text there is"], ["Arcade", "Pixelify Sans", "Rubik", "Pixels where they fit, not in your messages"]
];

const svg = (body: string, size = 100) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' width='${size}' height='${size}'>${body}</svg>`)}")`;
const path = (d: string, round = 0) => svg(`<path d='${d}'${round ? ` stroke='#000' stroke-width='${round}' stroke-linejoin='round'` : ""}/>`);
const around = (n: number, r: (i: number) => number, turn = -90) => Array.from({ length: n }, (_, i) => {
    const a = (i / n * 360 + turn) * Math.PI / 180;
    return [50 + r(i) * Math.cos(a), 50 + r(i) * Math.sin(a)].map(v => +v.toFixed(1)) as [number, number];
});
const line = (points: [number, number][]) => `M${points.map(p => p.join(" ")).join("L")}Z`;

// ---------- Profile picture shapes ----------
/**
 * Name, what it does to the picture, and a corner radius or a mask. Hearts, stars and animals used to be here, but they cut
 * off faces. Everything left shows at least as much as Discord's own circle, except Scallop and Seal, which lose a sliver at the edge
 */
export const SHAPES: Record<string, { name: string; about: string; radius?: string; mask?: string; keeps: number; }> = {
    circle: { name: "Circle", about: "Discord's own", radius: "50%", keeps: 79 },
    squircle: { name: "Squircle", about: "A square with very soft sides", mask: path("M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0Z"), keeps: 92 },
    rounded: { name: "Rounded", about: "A square with round corners", radius: "26%", keeps: 94 },
    square: { name: "Square", about: "The whole picture", radius: "3px", keeps: 100 },
    leaf: { name: "Leaf", about: "Two corners round, two almost square", radius: "46% 8%", keeps: 91 },
    ticket: { name: "Notched", about: "Small bites out of the corners", mask: path("M14 0H86A14 14 0 0 0 100 14V86A14 14 0 0 0 86 100H14A14 14 0 0 0 0 86V14A14 14 0 0 0 14 0Z"), keeps: 94 },
    octagon: { name: "Octagon", about: "Corners cut straight", mask: path("M24 0H76L100 24V76L76 100H24L0 76V24Z"), keeps: 88 },
    hexagon: { name: "Hexagon", about: "Soft points at the top and bottom", mask: path("M50 4 92 27V73L50 96 8 73V27Z", 8), keeps: 80 },
    scallop: { name: "Scallop", about: "Twelve shallow waves", mask: svg(`${around(12, () => 38).map(([x, y]) => `<circle cx='${x}' cy='${y}' r='12'/>`).join("")}<circle cx='50' cy='50' r='43'/>`), keeps: 74 },
    seal: { name: "Seal", about: "A fine stamped edge", mask: path(line(around(80, i => i % 2 ? 47.2 : 50))), keeps: 74 }
};
export const shapeOf = (id: string) => SHAPES[id] ?? SHAPES.circle;
/** What the shapes that were taken out turned into. Anything else is a circle */
export const SHAPE_MOVED: Record<string, string> = { flower: "scallop", blossom: "scallop", daisy: "scallop", clover: "scallop", cloud: "scallop", sun: "seal", gear: "seal" };

// ---------- Pointers ----------
/** The outline when you haven't picked one. Cursors with an edge of their own use that instead */
const USUAL_EDGE = "#17181f";
type Point = (fill: string, edge: string) => string;
export interface Pointer { name: string; about: string; kind: string; draw: Point; link?: Point; at?: [number, number]; fill?: string; by?: string; }
const e = (edge: string, w = 5) => `stroke='${edge}' stroke-width='${w}' stroke-linejoin='round'`;
const hand = (d: string): Point => (f, x) => `<path ${e(x)} fill='${f}' d='${d}'/>`;
const simple = (name: string, about: string, kind: string, draw: Point, extra: Partial<Pointer> = {}): Pointer => ({ name, about, kind, draw, ...extra });
const friend = (name: string, id: string): Pointer => ({ name, about: "Walks beside a small arrow, and lights up over links", kind: "Companions", draw: (f, x) => friendSvg(id, f, x, false), link: (f, x) => friendSvg(id, f, x, true) });
/** Which shelf the drawn ones are on */
const SHELVES: Record<string, string> = {
    pencil: "Tools", nib: "Tools", paintbrush: "Tools", feather: "Tools", quill: "Tools", brush: "Tools", katana: "Blades and points", needle: "Blades and points", thorn: "Blades and points", rosestem: "Flowers and leaves", fern: "Flowers and leaves", lilyPoint: "Flowers and leaves",
    crystalPoint: "Glass, metal and magic", prism: "Glass, metal and magic", chrome: "Glass, metal and magic", crescent: "Glass, metal and magic", wand: "Glass, metal and magic", crane: "Paper and ribbon", ribbon: "Paper and ribbon"
};
const shelf = Object.keys(SHELVES);
export const POINTERS: Record<string, Pointer> = {
    // An arrow, and a hand of the same material over things you can click
    ...Object.fromEntries(Object.entries(ARROWS).map(([id, [name, about, kind, draw, link]]) => [id, { name, about, kind, fill: "", draw: (f, x) => draw(f, x === USUAL_EDGE ? "" : x), link: (f, x) => link(f, x === USUAL_EDGE ? "" : x) } satisfies Pointer])),
    classic: simple("Classic", "The arrow you know, in your colors", "Simple", hand("M7 5V74L25 58 38 87 51 81 38 53H62Z")),
    slim: simple("Slim", "Narrow, no tail", "Simple", hand("M7 5 24 78 34 47 64 40Z")),
    soft: simple("Soft", "A round, friendly arrow", "Simple", (f, x) => `<path stroke='${x}' stroke-width='16' stroke-linejoin='round' fill='none' d='M14 12 72 42 45 50 34 76Z'/><path stroke='${f}' stroke-width='7' stroke-linejoin='round' fill='${f}' d='M14 12 72 42 45 50 34 76Z'/>`),
    outline: simple("Outline", "Hollow, only the edge", "Simple", (f, x) => `<path fill='none' stroke='${x}' stroke-width='13' stroke-linejoin='round' d='M9 7V70L25 56H58Z'/><path fill='none' stroke='${f}' stroke-width='5' stroke-linejoin='round' d='M9 7V70L25 56H58Z'/>`),
    pixel: simple("Pixel arrow", "The one from old computers", "Arrows", (f, x) => `<path shape-rendering='crispEdges' fill='${x}' d='M3 3h5.5v5.5h-5.5zM3 8.5h11v5.5h-11zM3 14h16.5v5.5h-16.5zM3 19.5h22v5.5h-22zM3 25h27.5v5.5h-27.5zM3 30.5h33v5.5h-33zM3 36h38.5v5.5h-38.5zM3 41.5h44v5.5h-44zM3 47h49.5v5.5h-49.5zM3 52.5h55v5.5h-55zM3 58h60.5v5.5h-60.5zM3 63.5h38.5v5.5h-38.5zM3 69h16.5v5.5h-16.5zM25 69h22v5.5h-22zM3 74.5h11v5.5h-11zM25 74.5h22v5.5h-22zM3 80h5.5v5.5h-5.5zM30.5 80h22v5.5h-22zM30.5 85.5h22v5.5h-22zM36 91h11v5.5h-11z'/><path shape-rendering='crispEdges' fill='${f}' d='M8.5 14h5.5v5.5h-5.5zM8.5 19.5h11v5.5h-11zM8.5 25h16.5v5.5h-16.5zM8.5 30.5h22v5.5h-22zM8.5 36h27.5v5.5h-27.5zM8.5 41.5h33v5.5h-33zM8.5 47h38.5v5.5h-38.5zM8.5 52.5h44v5.5h-44zM8.5 58h27.5v5.5h-27.5zM8.5 63.5h11v5.5h-11zM25 63.5h11v5.5h-11zM8.5 69h5.5v5.5h-5.5zM30.5 69h11v5.5h-11zM30.5 74.5h11v5.5h-11zM36 80h11v5.5h-11zM36 85.5h11v5.5h-11z'/>`),
    cross: simple("Crosshair", "Four lines and an open center", "Precise", (f, x) => `<g stroke='${x}' stroke-width='11'><path d='M50 6V36M50 64V94M6 50H36M64 50H94'/></g><g stroke='${f}' stroke-width='5'><path d='M50 8V36M50 64V92M8 50H36M64 50H92'/></g>`, { at: [16, 16], link: (f, x) => `<g stroke='${x}' stroke-width='11'><path d='M50 6V30M50 70V94M6 50H30M70 50H94'/></g><g stroke='${f}' stroke-width='5'><path d='M50 8V30M50 70V92M8 50H30M70 50H92'/></g><circle cx='50' cy='50' r='7' fill='${f}' stroke='${x}' stroke-width='4'/>` }),
    dot: simple("Dot", "A small dot that turns into a ring", "Precise", (f, x) => `<circle cx='50' cy='50' r='13' fill='${f}' stroke='${x}' stroke-width='5'/>`, { at: [16, 16], link: (f, x) => `<circle cx='50' cy='50' r='27' fill='none' stroke='${x}' stroke-width='13'/><circle cx='50' cy='50' r='27' fill='none' stroke='${f}' stroke-width='6'/>` }),
    hud: simple("Reticle", "Corners around a point", "Precise", (f, x) => ["15", "6"].map((w, i) => `<path d='M20 34V20H34M66 20H80V34M80 66V80H66M34 80H20V66' fill='none' stroke='${i ? f : x}' stroke-width='${w}'/>`).join("") + `<circle cx='50' cy='50' r='6' fill='${f}' stroke='${x}' stroke-width='4'/>`, { at: [16, 16], link: (f, x) => ["15", "6"].map((w, i) => `<path d='M30 40V30H40M60 30H70V40M70 60V70H60M40 70H30V60' fill='none' stroke='${i ? f : x}' stroke-width='${w}'/>`).join("") + `<circle cx='50' cy='50' r='6' fill='${f}' stroke='${x}' stroke-width='4'/>` }),
    // Their own colors, unless you pick one
    ...Object.fromEntries(shelf.map(id => [id, { name: ART[id][0], about: ART[id][1], kind: SHELVES[id], fill: "", draw: f => pointerSvg(id, f ? palFrom(f, PALS[ART[id][2]].gem) : PALS[ART[id][2]]) } satisfies Pointer])),
    ...Object.fromEntries(Object.entries(LIBRARY).map(([id, [name, by, , x, y, png]]) => [id, { name, about: `By ${by}`, by, kind: "From the Open Cursor Library", fill: "", at: [x, y], draw: () => `<image href='data:image/png;base64,${png}' width='100' height='100' style='image-rendering:pixelated'/>` } satisfies Pointer])),
    "b-cat": friend("Cat", "cat"), "b-bunny": friend("Bunny", "bunny"), "b-duck": friend("Duckling", "duck"), "b-ghost": friend("Ghost", "ghost"), "b-bat": friend("Bat", "bat"), "b-butterfly": friend("Butterfly", "butterfly"), "b-fish": friend("Fish", "fish"), "b-mushroom": friend("Mushroom", "mushroom"),
    "b-moon": friend("Moon", "moon"), "b-blossom": friend("Blossom", "blossom"), "b-rose": friend("Rose", "rose"), "b-strawberry": friend("Strawberry", "berry"), "b-snow": friend("Snowflake", "flake"), "b-pumpkin": friend("Pumpkin", "pumpkin")
};
/** Pointers from before, and what draws them now */
const POINTER_MOVED: Record<string, [string, string?]> = { arrow: ["soft", "#f9a8d4"], glow: ["soft", "#93c5fd"], lilac: ["soft", "#c4b5fd"], mint: ["soft", "#a7f3d0"], red: ["soft", "#fca5a5"], gold: ["soft", "#fde68a"], black: ["soft", "#3f3f4a"], neoncross: ["cross", "#4ade80"], halo: ["dot"], paw: ["soft"], blackpaw: ["soft", "#3f3f4a"], blade: ["katana"], spire: ["thorn"], scrollwork: ["nib"], clockhand: ["needle"], winder: ["rw-magic-key"], gearbit: ["pencil"], probe: ["chromearrow"], sword: ["katana"], redsword: ["katana", "#ef4444"], heart: ["a_heart"], star: ["a_star"], moon: ["a_moon"], "b-voidcat": ["b-cat", "#4a4760"], "b-bow": ["a_bow"], "b-tulip": ["b-blossom"], "b-leaf": ["slim"], "b-crown": ["classic", "#f3dc8a"], "b-planet": ["b-moon"], "b-star": ["wand"] };
export const pointerOf = (id: string): [Pointer, string?] | undefined => {
    if (!id || id === "normal") return;
    const [now, fill] = POINTERS[id] ? [id] : POINTER_MOVED[id] ?? ["soft"];
    return [POINTERS[now], fill];
};
/** A rim of light around the pointer, so you can tell when something can be clicked */
const lit = (body: string, color: string) => `<filter id='l' x='-30%' y='-30%' width='160%' height='160%'><feMorphology in='SourceAlpha' operator='dilate' radius='2.4'/><feGaussianBlur stdDeviation='1.7' result='e'/><feFlood flood-color='${color}'/><feComposite in2='e' operator='in' result='g'/><feMerge><feMergeNode in='g'/><feMergeNode in='g'/><feMergeNode in='SourceGraphic'/></feMerge></filter><g filter='url(#l)'>${body}</g>`;
const images = new Map<string, [string, string, string]>();
/** Three images: normal, over something you can click, and while you press. All three point at the same spot */
export function pointerImages(p: Pointer, fill?: string, edge?: string, size = 32, light = "#ffffff"): [string, string, string] {
    const key = [p.name, p.kind, fill, edge, size, light].join();
    let got = images.get(key);
    if (!got) {
        const [x, y] = (p.at ?? [2, 2]).map(v => Math.round(v * size / 32)), [tx, ty] = [x, y].map(v => v / size * 100), f = fill || (p.fill ?? "#ffffff"), rim = edge || USUAL_EDGE;
        const normal = p.draw(f, rim), link = p.link && p.kind !== "Companions" ? p.link(f, rim) : lit((p.link ?? p.draw)(f, rim), light), down = `<g transform='translate(${tx} ${ty}) scale(.86) translate(${-tx} ${-ty})'>${link}</g>`;
        got = [normal, link, down].map(b => `${svg(b, size)} ${x} ${y}`) as [string, string, string];
        if (images.size > 150) images.clear();
        images.set(key, got);
    }
    return got;
}

type Values = Record<string, any>;
/** What a look is made of, so you can take only some of it. Each is a name, and the settings that belong to it */
export const PIECES: Record<string, [string, Record<string, string[]>]> = {
    theme: ["Theme and background", { LunarThemes: ["theme", "backdrop"] }],
    text: ["Fonts and typing", { LunarPersonal: ["font", "fontFrom", "headFont"], TypingAnimations: ["*"] }],
    shape: ["Shapes, outlines and icons", { LunarThemes: ["frame", "layout"], LunarPersonal: ["corners", "round", "avatar", "parts", "iconPack"] }],
    pointer: ["Cursor and trail", { LunarPersonal: ["cursor", "cursorFill", "cursorEdge", "click"], CursorTrails: ["*"] }],
    decor: ["Floating things", { LunarThemes: ["drift"] }]
};
/** Only the settings of a look that belong to these pieces */
export function piecesOf(values: Record<string, Values>, keep: string[]) {
    if (keep.length === Object.keys(PIECES).length) return values;
    const out: Record<string, Values> = {};
    for (const id of keep) for (const [plugin, keys] of Object.entries(PIECES[id][1]))
        for (const [key, value] of Object.entries(values[plugin] ?? {})) if (keys[0] === "*" || keys.includes(key)) (out[plugin] ??= {})[key] = value;
    return out;
}
/** Which looks go together */
export const LOOK_KINDS: Record<string, string[]> = {
    Gothic: ["Only Roses", "Opera Ghost", "Mist Wood", "The Last Duel", "Black Gilt"],
    Night: ["Moon Tree", "Star Chart", "Falling Stars", "Green Night", "Night In", "Rainy Side Street", "Wide Screen"],
    Japan: ["The Last Duel", "Wisteria", "Shrine Visit", "Infrared Gate", "Violet Street", "Snowed In", "Woodblock"],
    Neon: ["The Red Train", "Endless Neon", "Sakura Line", "Cold Steel"],
    Playful: ["april", "The Blue Playroom", "The Bunny Factory", "Bottom of the Sea", "The Black Cat", "Sakura Line"],
    Quiet: ["Ash Lilies", "Snowed In", "Rainy Side Street", "The Night Stand", "Morning Paper", "Clear Glass", "Lightest"]
};
/** Whole looks: name, what it's like, theme, font, corners, picture shape, cursor, click, outline, trail, typing, icons, panel style and layout parts */
const LOOKS = `april|Pink and sky blue, falling petals and round letters|fatal||soft|circle|s_sakura|petals|flow|sakura|lift|gradient|theme|select:pill
Only Roses|Red on black, thorns and one open rose|redroses|Almendra|sharp|circle|rosestem|roses|breathe|rosepetals|inkbleed|crimson|gilded|input:line,headers:rule,dividers:double
Mist Wood|Old gates, fog and one quiet light|mistwood|Marcellus|sharp|circle|needle|softflash|flicker|smoke|dissolve|graveyard|outline|select:bracket,headers:caps,badges:outline
Opera Ghost|Velvet and candlelight|crimsoncitadel|Cinzel|sharp|circle|s_gothic|bats|heartbeat|inkline|float|gold|velvet|headers:caps,dividers:fade
The Last Duel|Ink, blades and no wasted space|whj3gv2w|Zen Maru Gothic|sharp|square|katana|crossflash|still|none|stamp|samurai|paper|input:line,select:bracket,headers:rule
Moon Tree|Deep blue, quiet and round|moontree|Nunito|soft|circle|s_celestial|softring|orbit|moondust|fade|lunar|glass|select:fade
Star Chart|Old serif letters and a ship under the moon|mb6382|Cormorant Garamond|soft|circle|crescent|minispark|starlight|zodiac|reveal|stars|outline|headers:caps,dividers:dots,select:underline
Falling Stars|Cut corners and falling stars|meteorfall|Exo 2|soft|circle|a_star|starfall|starfall|shooting|glow|sapphire|crystal|input:pill,select:plate
Green Night|Still green water and a slow glow|mp880031583439473844|Manrope|soft|circle|glass|rippleglow|aurora|aurora|shimmer|emerald|glass|gaps:normal,select:pill
Wisteria|Pink branches, petals on everything|nightblossom|Kiwi Maru|soft|scallop|b-blossom|petalburst|drift|petal|petals|garden|bubbles|input:pill,select:pill,tips:pill
Shrine Visit|Bamboo, one lantern and leaves|bamboolantern|Zen Maru Gothic|soft|circle|ribbon|leaves|cascade|maple|ink|origami|paper|select:underline,headers:rule
Snowed In|A temple roof, red leaves, soft snow|snowtemple|Quicksand|round|circle|b-snow|snow|twinkle|snowfall|snow|glass|islands|gaps:normal,dividers:dots
Night In|A dark room, one window, nowhere to be|quietroom|Lora|soft|rounded|nib|softhalo|breathe|firefly|typewriter|outline|velvet|arrange:spacious,select:plate
The Night Stand|A food stall, warm light and nowhere to be|noodlestand|EB Garamond|soft|leaf|quill|fire|shine|leaf|typewriter|bronze|gilded|headers:rule,dividers:double
Rainy Side Street|Streetlights, rain and a clear page|raindistrict|Atkinson Hyperlegible|soft|circle|glass|ministep|ripple|raindrops|slide|rain|glass|arrange:reader
Ash Lilies|No color. Nothing in the way|ashlilies|Manrope|sharp|circle|lilyPoint|none|still|none|none|mono|paper|arrange:minimal,input:line
The Red Train|Rain, glass and a red light going past|redtrain|Oxanium|sharp|octagon|chrome|flare|runner|laser|chromatic|ruby|neon|select:notch,badges:square
Endless Neon|Brackets, signs and a lot of light|neonblocks|Rajdhani|sharp|octagon|chromearrow|neoncross|electric|neon|neon|neon|neon|select:bracket,headers:caps,badges:square
Sakura Line|Pixels and cherry trees|sakuraline|VT323|sharp|square|pixel|pixelburst|candy|pixelheart|pixelate|pixel|pixel|scroll:block,badges:square
The Blue Playroom|Square, loud and full of toys|toyroom|Sniglet|sharp|square|pencil|ribbons|relay|blocks|bounce|arcade|pixel|menus:roomy,scroll:block
The Bunny Factory|Round corners and busy paws|bunnyfactory|Mali|round|squircle|b-bunny|paws|current|bentheart|hearts|bunny|bubbles|input:pill,tips:pill,select:pill
Bottom of the Sea|Deep blue, slow light|deepbench|Comfortaa|round|scallop|b-fish|bubbles|undertow|seafoam|bubbles|sapphire|bubbles|input:pill,select:fade
The Black Cat|Dark, soft and half asleep|blanketcat|Nunito|round|squircle|b-cat|paws|breathe|paw|paws|cat|velvet|arrange:compact
Violet Street|Violet light, soft lines|wh5d7991|Klee One|soft|leaf|a_butterfly|butterflies|prism|butterfly|tracking|amethyst|paper|arrange:spacious,select:underline
Infrared Gate|Red leaves, thin gold lines|redtorii|Cormorant Garamond|soft|circle|feather|leaves|comet|leaf|unfold|gold|gilded|headers:rule
Black Gilt|Gold leaf, black wood and candle smoke|whl8y212|Cinzel+EB Garamond|sharp|circle|black|sparkles|sweep|smoke|shimmer|gold|gilded|headers:caps,dividers:double
Woodblock|Printed waves, cut paper and a seal|whnrd5pw|Dela Gothic One+Zen Maru Gothic|sharp|seal|crane|ink|tide|inkline|ink|origami|paper|headers:rule,input:line
Cold Steel|Raw concrete, straight lines, no comfort|whvgwj9m|Oxanium+Manrope|sharp|octagon|cross|crosshair|chase|scanline|flickerin|silver|brutal|select:notch,badges:square,headers:caps
Wide Screen|One boat, one moon and a lot of black|whlmzkky|Marcellus+Atkinson Hyperlegible|soft|circle|a_moon|halo|glimmer|phases|focus|heavenly|outline|gaps:normal,select:underline
Morning Paper|A light page, a headline and room to read|whl391z2|Playfair Display+Inter|sharp|rounded|black|outlinepop|still|none|typewriter|bold|paper|arrange:reader,headers:rule,input:line
Clear Glass|Light through colored windows|wh5yk289|Outfit|round|squircle|prism|shatter|refraction|prism|prism|opal|glass|select:pill,input:pill
Lightest|For older PCs. Everything holds still|comet||theme|circle|normal|none|none|none|none||theme|`;

export const PRESETS: [string, string, Record<string, Values>][] = LOOKS.split("\n").map(row => {
    const [name, hint, theme, font, corners, avatar, cursor, click, frame, trail, typing, iconPack, layout, parts] = row.split("|");
    const light = name === "Lightest";
    return [name, hint, {
        LunarThemes: { theme, frame, backdrop: light ? "still" : "own", layout, drift: light || trail === "none" ? "none" : "few" },
        LunarPersonal: { font: font.split("+").at(-1), headFont: font.includes("+") ? font.split("+")[0] : "", fontFrom: "web", corners, avatar, cursor, cursorFill: "", cursorEdge: "", click, iconPack, calm: light, round: -1, parts: Object.fromEntries((parts ?? "").split(",").filter(Boolean).map(p => p.split(":"))) },
        CursorTrails: { enabled: trail !== "none", ...trail !== "none" && { shape: trail } },
        TypingAnimations: { enabled: typing !== "none", ...typing !== "none" && { effect: typing } },
        SeasonalDecor: {} as Record<string, any>
    }];
});

/** Small switches. Each is a name, what it does, and the CSS that does it */
export const EXTRAS: Record<string, [string, [string, string, string, string][]]> = {
    tidy: ["Tidy up", [
        ["nitro", "Hide Nitro Home", "Above your DMs", 'nav li:has(> div > a[href="/store"]), nav a[href="/store"] { display: none !important; }'],
        ["shop", "Hide the Shop", "Above your DMs", 'nav li:has(> div > a[href="/shop"]), nav a[href="/shop"] { display: none !important; }'],
        ["quests", "Hide Quests", "Above your DMs", 'nav li:has(> div > a[href="/quest-home"]), nav a[href="/quest-home"] { display: none !important; }'],
        ["active", "Hide Active Now", "On the friends page", '[class*="nowPlayingColumn_"] { display: none !important; }'],
        ["gift", "Hide the gift button", "In the message box", '[class*="channelTextArea_"] :is(button, [role="button"])[aria-label*="gift" i] { display: none !important; }'],
        ["gif", "Hide the GIF button", "In the message box", '[class*="channelTextArea_"] :is(button, [role="button"])[aria-label*="GIF"] { display: none !important; }'],
        ["sticker", "Hide the sticker button", "In the message box", '[class*="channelTextArea_"] :is(button, [role="button"])[aria-label*="sticker" i] { display: none !important; }'],
        ["apps", "Hide the apps button", "In the message box", '[class*="channelTextArea_"] :is(button, [role="button"])[aria-label*="app" i] { display: none !important; }'],
        ["help", "Hide the help button", "In the title bar", '[data-window-chrome] a[href*="support.discord"] { display: none !important; }'],
        ["tags", "Hide server tags", "The little labels after names", '[class*="clanTag"], [class*="chipletContainer"] { display: none !important; }'],
        ["decorations", "Hide picture decorations", "Hats and frames on profile pictures", 'svg[class*="avatarDecoration"], [class*="avatarDecoration"] { display: none !important; }'],
        ["nameplates", "Hide nameplates", "Animated backgrounds behind names", '[class*="nameplate" i]:not([class*="nameplated"]), section[class*="panels_"] video { display: none !important; }'],
        ["typing", "Hide typing dots", "Under the message box", '[class*="typingDots_"], [class*="channelTextArea_"] ~ [class*="typing_"] { display: none !important; }'],
    ]],
    reading: ["Reading", [
        ["backing", "Shade behind messages", "Easier to read over busy pictures", 'li[id^="chat-messages-"] [id^="message-content-"]:not([class*="repliedMessage"] *, [class*="repliedText"]):not(:empty) { width: fit-content; max-width: calc(100% - 16px); padding: 3px 10px; margin: 2px 0 2px -10px; border-radius: 10px; background: color-mix(in srgb, var(--t-back, #000) 62%, transparent) !important; }'],
        ["avatars", "Bigger profile pictures", "In chat", 'li[id^="chat-messages-"] img[class*="avatar_"] { transform: scale(1.16); }'],
        ["links", "Underline links", "So they stand out", '[id^="message-content-"] a { text-decoration: underline; text-underline-offset: 2px; }'],
        ["times", "Always show times", "On every message", 'li[id^="chat-messages-"] [class*="timestampVisibleOnHover"], li[id^="chat-messages-"] [class*="timestamp"][class*="alt_"] { opacity: 1 !important; }'],
        ["notimes", "Hide times", "On every message", 'li[id^="chat-messages-"] time { display: none !important; }'],
        ["small", "Smaller pictures in chat", "Up to 260 pixels tall", 'li[id^="chat-messages-"] :is([class*="imageWrapper_"], [class*="mosaicItem_"]) { max-height: 260px !important; max-width: 380px !important; }'],
    ]],
    privacy: ["Privacy", [
        ["blurchat", "Blur chat when I'm away", "Clears when you come back to Discord", 'body.lunar-away [class*="chatContent_"] { filter: blur(14px); }'],
        ["blurpics", "Blur pictures until I point", "In chat", 'li[id^="chat-messages-"] [class*="imageWrapper_"]:not(:hover) :is(img, video) { filter: blur(26px); } li[id^="chat-messages-"] [class*="imageWrapper_"] { overflow: hidden; }'],
        ["blurdms", "Blur DM names until I point", "For screen sharing", '[class*="privateChannels_"] a[data-list-item-id^="private-channels"]:not(:hover) :is([class*="name_"], [class*="subText"], img) { filter: blur(7px); }'],
        ["blurme", "Blur my own name", "In the bottom left", 'section[class*="panels_"] [class*="nameTag_"]:not(:hover) { filter: blur(7px); }']
    ]]
};
