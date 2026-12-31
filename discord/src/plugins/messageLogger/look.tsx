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
    gold: ["Metals", "Gold", ["#c8932b", "#f6d877", "#fff8d6", "#eec04e"]],
    silver: ["Metals", "Silver", ["#9ba2ad", "#dfe4ea", "#ffffff", "#b9c0ca"]],
    bronze: ["Metals", "Bronze", ["#b06a35", "#e3a26b", "#ffdcb8", "#c67f45"]],
    rosegold: ["Metals", "Rose gold", ["#d0847c", "#f7c1b5", "#fff0ea", "#e29d92"]],
    platinum: ["Metals", "Platinum", ["#a9b8c9", "#e9f3ff", "#ffffff", "#c3d3e6"]],
    copper: ["Metals", "Copper", ["#c85a2e", "#f59a66", "#ffd3b3", "#dd7443"]],
    red: ["One color", "Red", ["#f2474c"]], blood: ["One color", "Blood", ["#c9182b"]], orange: ["One color", "Orange", ["#ff8b3d"]], yellow: ["One color", "Yellow", ["#ffd84a"]], green: ["One color", "Green", ["#3fd07a"]], cyan: ["One color", "Cyan", ["#3fd6e6"]],
    blue: ["One color", "Blue", ["#4f8dff"]], purple: ["One color", "Purple", ["#a56bff"]], pink: ["One color", "Pink", ["#ff6fb1"]], white: ["One color", "White", ["#f4f4f8"]], grey: ["One color", "Grey", ["#9a9ca6"]],
    theme: ["Yours", "My theme's colors", []], custom: ["Yours", "My own", []]
};
const own = () => (settings.store.customColors ?? "").split(",").map(c => readColor(c.trim())).filter((c): c is string => !!c).slice(0, 6);
export const colorsOf = (id: string): Colors => id === "theme" ? ["var(--lunar-a, #c7d2fe)", "var(--lunar-b, #818cf8)"] : id === "custom" ? own().length ? own() : ["#ff3355", "#ffb02e"] : COLORS[id]?.[2] ?? COLORS.rainbow[2];
/** Ends on the color it started with, so there's no seam where it repeats */
const blend = (c: Colors) => `linear-gradient(90deg, ${[...c, c[0]].join(", ")})`;
/** Gold and silver can't be read on white, so a light Discord gets a darker cut of the same */
const deep = (c: Colors) => c.map(x => `color-mix(in oklab, ${x} 62%, #000)`);

export function applyLook() {
    const old = settings.store.deletedLook;
    if (old) {
        // One list used to hold the color and the style together
        const was = ({ theme: ["theme", "letters"], ghost: ["grey", "ghost"], text: ["red", "letters"], overlay: ["red", "tint"] } as Record<string, [string, string]>)[old];
        if (was) [settings.store.deletedColor, settings.store.deletedStyle] = was as any;
        settings.store.deletedLook = "";
    }
    const { deletedColor, deletedStyle, deletedMotion, deletedOutline, deletedFade, rainbowSpeed } = settings.store, colors = colorsOf(deletedColor);
    setVar("--lunar-del", blend(colors));
    setVar("--lunar-del-deep", blend(deep(colors)));
    setVar("--lunar-del-one", colors[Math.floor((colors.length - 1) / 2)]);
    setVar("--lunar-del-fade", `${deletedFade}`);
    setVar("--lunar-deleted-speed", `${rainbowSpeed}s`);
    for (const style of STYLES) setFlag(`del-${style}`, style === deletedStyle);
    setFlag("del-moves", deletedMotion !== "never" && colors.length > 1);
    setFlag("del-always", deletedMotion === "always");
    setFlag("del-edge", deletedOutline);
}
export const STYLES = ["letters", "tint", "bar", "marker", "glow", "cross", "ghost", "plain"];

export function LookEditor() {
    const s = settings.use(["deletedColor", "deletedStyle", "customColors", "deletedMotion", "deletedOutline", "deletedFade", "rainbowSpeed"]), [open, setOpen] = useState(false);
    const mine = own().length ? own() : colorsOf("custom"), save = (c: Colors) => { settings.store.customColors = c.join(","); applyLook(); };
    return (
        <div className="lunar-stack">
            <b>Color</b>
            <div className="fml-try" aria-label="Preview">
                <div><i /><p><b>Kaori</b><span>did you see that?</span></p></div>
                <div className="messagelogger-deleted"><i /><p><b>Ryota</b><span data-del="">this message was deleted, and here's how it looks</span></p></div>
                <div><i /><p><b>Kaori</b><span>too late, I read it</span></p></div>
            </div>
            {["Moving", "Metals", "One color", "Yours"].map(g => (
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
