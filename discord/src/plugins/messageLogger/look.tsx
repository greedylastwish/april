/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ColorField, GradientEditor } from "@components/lunar/colors";
import { readColor } from "@utils/lunarColor";
import { accents, setFlag, setVar } from "@utils/lunarRoot";
import { useState } from "@webpack/common";

import { settings } from ".";

type Colors = string[];
/** Metals go dark, light, dark, so they catch the light as they move */
const COLORS: Record<string, [group: string, name: string, colors: Colors]> = {
    rainbow: ["Moving", "Rainbow", ["#ff5f6d", "#ffb347", "#ffe66d", "#5ef38c", "#4fc3ff", "#a57bff", "#ff6ec7"]],
    pastel: ["Moving", "Soft rainbow", ["#ffc2d1", "#ffe0b5", "#fff6bd", "#c8f7d2", "#c3e6ff", "#dcccff"]],
    holo: ["Moving", "Holographic", ["#f7b8ff", "#b9fbff", "#f4ffc9", "#ffc9e3", "#c4c8ff"]],
    fire: ["Moving", "Fire", ["#ff3b1f", "#ff8a1f", "#ffd84a", "#ff8a1f"]],
    ocean: ["Moving", "Ocean", ["#2f7dff", "#37c8ff", "#8ff7ee", "#37c8ff"]],
    sunset: ["Moving", "Sunset", ["#ff5e8a", "#ff9966", "#ffd27a", "#b07bff"]],
    galaxy: ["Moving", "Galaxy", ["#7a5cff", "#c86bff", "#ff8ae0", "#6fb7ff"]],
    toxic: ["Moving", "Toxic", ["#a6ff3b", "#3bff9a", "#e6ff5c"]],
    cotton: ["Blends", "Cotton candy", ["#ffb3d9", "#9fdcff"]], lavender: ["Blends", "Lavender dream", ["#c9a7ff", "#e8dcff"]], blossom: ["Blends", "Cherry blossom", ["#ffc1d8", "#f0668f"]], blueberry: ["Blends", "Blueberry", ["#a3adff", "#3f56d8"]], strawberry: ["Blends", "Strawberry", ["#f2334f", "#ff9bb5"]],
    peach: ["Blends", "Peach", ["#ffcba4", "#ff8465"]], mint: ["Blends", "Mint", ["#8ff0b9", "#b5f1ec"]], aurora: ["Blends", "Aurora", ["#2fd6b8", "#9a63ff", "#4f9bff"]], twilight: ["Blends", "Twilight", ["#3a4fa5", "#96719f"]], rosewater: ["Blends", "Rosewater", ["#cf8f9b", "#ffdbe3"]],
    gold: ["Metals", "Gold", ["#c8932b", "#f6d877", "#fff8d6", "#eec04e"]],
    silver: ["Metals", "Silver", ["#9ba2ad", "#dfe4ea", "#ffffff", "#b9c0ca"]],
    bronze: ["Metals", "Bronze", ["#b06a35", "#e3a26b", "#ffdcb8", "#c67f45"]],
    rosegold: ["Metals", "Rose gold", ["#d0847c", "#f7c1b5", "#fff0ea", "#e29d92"]],
    platinum: ["Metals", "Platinum", ["#a9b8c9", "#e9f3ff", "#ffffff", "#c3d3e6"]],
    copper: ["Metals", "Copper", ["#c85a2e", "#f59a66", "#ffd3b3", "#dd7443"]],
    gunmetal: ["Metals", "Gunmetal", ["#4b525c", "#8d96a3", "#b9c1cc", "#626a76"]], titanium: ["Metals", "Titanium", ["#878d93", "#c4cad0", "#eef1f4", "#a2a8af"]], pewter: ["Metals", "Pewter", ["#7c7d78", "#adaea6", "#d2d3c9", "#92938c"]], champagne: ["Metals", "Champagne", ["#cdb58a", "#f3e3c0", "#fffaf0", "#e2cda3"]],
    antique: ["Metals", "Antique gold", ["#7d5a1c", "#b98f3d", "#e2c274", "#946e28"]], blackchrome: ["Metals", "Black chrome", ["#3a3d45", "#777c88", "#e2e5ea", "#50545e"]], whitegold: ["Metals", "White gold", ["#c2bda9", "#f0ecdd", "#fffdf4", "#dbd3b8"]],
    red: ["One color", "Red", ["#f2474c"]], blood: ["One color", "Blood", ["#c9182b"]], orange: ["One color", "Orange", ["#ff8b3d"]], yellow: ["One color", "Yellow", ["#ffd84a"]], green: ["One color", "Green", ["#3fd07a"]], cyan: ["One color", "Cyan", ["#3fd6e6"]],
    blue: ["One color", "Blue", ["#4f8dff"]], purple: ["One color", "Purple", ["#a56bff"]], pink: ["One color", "Pink", ["#ff6fb1"]], white: ["One color", "White", ["#f4f4f8"]], grey: ["One color", "Grey", ["#9a9ca6"]],
    burgundy: ["One color", "Burgundy", ["#8f1d3f"]], wine: ["One color", "Wine", ["#a32a55"]], crimson: ["One color", "Crimson", ["#dc143c"]], coral: ["One color", "Coral", ["#ff7f6a"]], teal: ["One color", "Teal", ["#1fb5ad"]], turquoise: ["One color", "Turquoise", ["#40e0d0"]], indigo: ["One color", "Indigo", ["#5b4bdb"]], periwinkle: ["One color", "Periwinkle", ["#a3adff"]], lilac: ["One color", "Lilac", ["#d3a9f0"]], mauve: ["One color", "Mauve", ["#c58fb5"]], sage: ["One color", "Sage", ["#a3b899"]], olive: ["One color", "Olive", ["#a0a040"]], maroon: ["One color", "Maroon", ["#8c2433"]], navy: ["One color", "Navy", ["#2f4a9e"]], charcoal: ["One color", "Charcoal", ["#5c606b"]],
    theme: ["Yours", "My theme's colors", []], custom: ["Yours", "My own", []]
};
export const COLOR_NAMES = Object.entries(COLORS).map(([id, [, name]]) => [id, name] as const);
const own = () => (settings.store.customColors ?? "").split(",").map(c => readColor(c.trim())).filter((c): c is string => !!c).slice(0, 6);
export const colorsOf = (id: string): Colors => id === "theme" ? ["var(--lunar-a, #c7d2fe)", "var(--lunar-b, #818cf8)"] : id === "custom" ? own().length ? own() : ["#ff3355", "#ffb02e"] : COLORS[id]?.[2] ?? COLORS.rainbow[2];
/** Ends on the color it started with, so there's no seam where it repeats */
const blend = (c: Colors, way = 90) => `linear-gradient(${way}deg, ${[...c, c[0]].join(", ")})`;
/** Gold and silver can't be read on white, so a light Discord gets a darker cut of the same */
const deep = (c: Colors) => c.map(x => `color-mix(in oklab, ${x} 62%, #000)`);

const lightness = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Navy or maroon letters can't be read on a dark page, so they get as much lighter as they need, and no more */
const readable = (c: Colors) => c.map(x => { if (!/^#[\da-f]{6}$/i.test(x)) return x; const l = lightness(x), need = 0.2; return l >= need ? x : `color-mix(in oklab, ${x} ${Math.round(100 - (need - l) / need * 46)}%, #fff)`; });
/** Where else the color can go, next to what the big choice above does */
export const ALSO: [string, string, string][] = [["name", "Name", "Who wrote it"], ["avatar", "Ring", "Around their picture"], ["time", "Time", "Next to the name"], ["reply", "Reply line", "When it answers something"], ["mention", "Mentions", "The names in it"], ["back", "Background", "Softly behind it all"]];
export const EDGES: [string, string][] = [["none", "None"], ["match", "Matching"], ["darker", "Darker"], ["lighter", "Lighter"], ["gradient", "Gradient"], ["glow", "Glow"], ["double", "Double"], ["inset", "Inset"], ["accent", "Left edge"]];
export const edgeNow = (s: any): string => s.deletedEdge || (s.deletedOutline === false ? "none" : "gradient");

export function applyLook() {
    const old = settings.store.deletedLook;
    if (old) {
        // One list used to hold the color and the style together
        const was = ({ theme: ["theme", "letters"], ghost: ["grey", "ghost"], text: ["red", "letters"], overlay: ["red", "tint"] } as Record<string, [string, string]>)[old];
        if (was) [settings.store.deletedColor, settings.store.deletedStyle] = was as any;
        settings.store.deletedLook = "";
    }
    const { deletedColor, deletedStyle, deletedMotion, deletedFade, rainbowSpeed, deletedAlso, deletedTurn, deletedStrength, deletedBack } = settings.store, colors = colorsOf(deletedColor), back = deletedBack ? colorsOf(deletedBack) : colors;
    // The colors slide sideways, which only lines up when they run straight across
    const moving = deletedMotion !== "never" && colors.length > 1, way = moving ? 90 : deletedTurn ?? 90;
    setVar("--lunar-del", blend(readable(colors), way));
    setVar("--lunar-del-deep", blend(deep(colors), way));
    setVar("--lunar-del-back", blend(back, way));
    setVar("--lunar-del-strength", `${(deletedStrength ?? 20) / 100}`);
    setVar("--lunar-del-hard", `linear-gradient(${way}deg, ${colors.length > 1 ? colors.join(", ") : `${colors[0]}, ${colors[0]}`})`);
    const also = (deletedAlso ?? "").split(",");
    for (const [id] of ALSO) setFlag(`del-also-${id}`, also.includes(id));
    const edge = edgeNow(settings.store);
    for (const [id] of EDGES) setFlag(`del-edge-${id}`, id === edge);
    setVar("--lunar-del-one", readable(colors)[Math.floor((colors.length - 1) / 2)]);
    setVar("--lunar-del-fade", `${deletedFade}`);
    setVar("--lunar-deleted-speed", `${rainbowSpeed}s`);
    for (const style of STYLES) setFlag(`del-${style}`, style === deletedStyle);
    setFlag("del-moves", deletedMotion !== "never" && colors.length > 1);
    setFlag("del-always", deletedMotion === "always");
    setFlag("del-edge", edge !== "none");
}
export const STYLES = ["letters", "tint", "bar", "marker", "glow", "cross", "ghost", "plain"];

export function LookEditor() {
    const s = settings.use(["deletedColor", "deletedStyle", "customColors", "deletedMotion", "deletedOutline", "deletedFade", "rainbowSpeed", "deletedEdge", "deletedAlso", "deletedTurn", "deletedStrength", "deletedBack"]), [open, setOpen] = useState(false);
    const mine = own().length ? own() : colorsOf("custom"), save = (c: Colors) => { settings.store.customColors = c.join(","); applyLook(); };
    return (
        <div className="lunar-stack">
            <b>Color</b>
            <div className="fml-both">{["dark", "light"].map(t => (
                <div key={t} className={`fml-try theme-${t}`} data-page={t} aria-label={`On a ${t} page`}>
                    <div><i /><p><b>Kaori</b><span>did you see that?</span></p></div>
                    <div className="messagelogger-deleted"><i data-del-avatar="" /><p><em data-del-reply="">Kaori: did you see that?</em><b data-del-name="">Ryota <small data-del-time="">20:41</small></b><span data-del="">this message was deleted, <u data-del-mention="">@Kaori</u></span></p></div>
                    <div><i /><p><b>Kaori</b><span>too late, I read it</span></p></div>
                </div>
            ))}</div>
            {["Moving", "Blends", "Metals", "One color", "Yours"].map(g => (
                <div key={g} className="fml-group"><small>{g}</small><div>{Object.entries(COLORS).filter(([, c]) => c[0] === g).map(([id, [, name]]) => (
                    <button key={id} aria-pressed={s.deletedColor === id} onClick={() => { settings.store.deletedColor = id; applyLook(); }}><i style={{ background: blend(colorsOf(id)) }} />{name}</button>
                ))}</div></div>
            ))}
            {s.deletedColor === "custom" && <>
                <div className="lunar-chips">{[["One color", 1], ["A blend", 2]].map(([name, n]) => <button key={name} className="lunar-chip" aria-pressed={(mine.length > 1 ? 2 : 1) === n} onClick={() => save(n === 1 ? mine.slice(0, 1) : mine.length > 1 ? mine : [mine[0], accents()[1]])}>{name}</button>)}</div>
                {mine.length > 1 ? <GradientEditor colors={mine} live={c => setVar("--lunar-del", blend(c))} set={save} reset={() => save(["#ff3355", "#ffb02e"])} /> : <ColorField label="Color" about="Any hex code" value={mine[0]} open={open} onOpen={setOpen} live={c => setVar("--lunar-del", blend([c]))} set={c => save([c])} />}
            </>}
        </div>
    );
}
