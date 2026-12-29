/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ColorField, GradientEditor, Range } from "@components/lunar/colors";
import { LunarIcon } from "@components/lunar/icons";
import { Picker } from "@components/lunar/picker";
import { currentTheme } from "@plugins/lunarThemes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { showToast, useEffect, useRef, useState } from "@webpack/common";

import { chooseFile } from "@utils/web";
import { keepTexture, loadTexture } from "./index";
import { FONTS } from "./choices";
import { ENTER, HOVER } from "./motion";
import { AREAS, CASES, CORNERS, FILLS, GLOWS, isBig, LINES, MORE, SECTIONS, SHADOWS, SPOTS, Style, Styles, TEXTURES, TONES } from "./sections";
import { showIn } from "@utils/lunarScroll";
import { finds } from "@utils/lunarSearch";
import { sceneOf } from "./mini";
import { LivePreview } from "./preview";
import { Fold } from "@components/lunar/places";
import { offered } from "./retired";

/** The style that was copied last, to put on another part */
let copied: Style | undefined;

const names = (list: Record<string, readonly [string, ...any[]]>) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, v[0]]));
/** Asks for the picture the first time. Pressing it again while it's on picks another */
export async function ownTexture(again: boolean, use: () => void) {
    if (!again && await loadTexture()) return use();
    const file = await chooseFile("image/*");
    if (file) await keepTexture(file).then(use, () => showToast({ text: "That picture didn't open", variant: "critical" }));
}

export function SectionsPage({ styles, set, find }: { styles: Styles; set(v: Styles): void; find?: string; }) {
    const [id, choose] = useState(find && SECTIONS[find] ? find : "chat"), [near, setNear] = useState<string>(), [open, setOpen] = useState(""), [query, setQuery] = useState("");
    const list = useRef<HTMLDivElement>(null);
    const pick = (k: string) => { choose(k); setOpen(""); setNear(undefined); };
    useEffect(() => { if (find && SECTIONS[find]) choose(find); }, [find]);
    // Picked in the preview, so the list follows
    useEffect(() => showIn(list.current?.querySelector('[aria-pressed="true"]'), "nearest"), [id]);
    const part = SECTIONS[id], s: Style = styles[id] ?? {}, theme = currentTheme(), two = (theme?.accent ?? ["#c7d2fe", "#818cf8"]).slice(0, 2), used = Object.keys(styles).length;
    const put = (change: Style) => { const next = Object.fromEntries(Object.entries({ ...s, ...change }).filter(([, v]) => v !== undefined && v !== "" && v !== false)); const all = { ...styles }; delete all[id]; set(Object.keys(next).length ? { ...all, [id]: next } : all); };
    const colors = (s.colors ?? two.join(", ")).split(",").map(c => c.trim());
    const chips = (list: Record<string, string>, value: string, key: keyof Style, off = "none") => <div className="lunar-chips" style={{ margin: 0 }}>{Object.entries(list).map(([k, name]) => <button key={k} className="lunar-chip" aria-pressed={value === k} onClick={() => put({ [key]: k === off ? undefined : k })}>{name}</button>)}</div>;
    const color = (key: "ink" | "shadowColor" | "lineColor" | "moreColor" | "cornerColor" | "glowColor" | "edgeColor", label: string, usual: string) => <ColorField key={key + id} label={label} about={s[key] ? "Your color" : "The theme's"} value={s[key]?.split(",")[0] || usual} open={open === key} onOpen={o => setOpen(o ? key : "")} live={() => { }} set={v => put({ [key]: v })} reset={() => put({ [key]: undefined })} />;
    const range = (key: keyof Style, title: string, min: number, max: number, usual: number, unit = "%", step = 1) => <Range key={key + id} title={title} value={(s[key] as number) ?? usual} min={min} max={max} step={step} show={v => `${v}${unit}`} set={v => put({ [key]: v })} />;

    return (<>
        <LivePreview lit={[id]} near={near} scene={sceneOf(near ?? id)} pick={pick} note="Click a part to change it" />
        <div className="ls-edit">
            <div ref={list} className="ls-parts" onPointerLeave={() => setNear(undefined)}>
                <input className="lunar-input" type="search" aria-label="Find a part" placeholder={`Find one of ${Object.keys(SECTIONS).length} parts`} value={query} onChange={e => setQuery(e.currentTarget.value)} />
                {AREAS.map((area, a) => {
                    const shown = Object.entries(SECTIONS).filter(([k, x]) => (x.area ?? 0) === a && (!query.trim() || finds(`${x.name} ${x.about}`, query) || !!styles[k] && finds("changed", query)));
                    return !!shown.length && <div key={area} role="group" aria-label={area}><small>{area}</small>{shown.map(([k, { name, icon }]) => <button key={k} aria-pressed={k === id} onPointerEnter={() => setNear(k)} onClick={() => pick(k)}><LunarIcon name={icon} size={17} />{name}{!!styles[k] && <i aria-label="Changed" />}</button>)}</div>;
                })}
            </div>
            <div className="lunar-group">
                <header><h3>{part.name}</h3><p>{part.about}</p></header>
                <div className="lunar-chips" style={{ margin: 0 }}>
                    <button className="lunar-chip" disabled={!styles[id]} onClick={() => { copied = { ...s }; showToast({ text: `Copied. Pick another part and press Paste`, variant: "success" }); setOpen(open ? "" : " "); }}>Copy style</button>
                    <button className="lunar-chip" disabled={!copied} onClick={() => withUndo(`Style put on ${part.name}`, () => set({ ...styles, [id]: { ...copied } }))}>Paste style</button>
                    <button className="lunar-chip" disabled={!styles[id]} onClick={() => withUndo(`${part.name} is back to normal`, () => { const { [id]: _, ...rest } = styles; set(rest); })}>Reset this part</button>
                    <button className="lunar-chip" disabled={!used} onClick={() => withUndo("Every part is back to normal", () => set({}))}>Reset all {used || ""}</button>
                    {part.hide && <button className="lunar-chip" aria-pressed={!!s.hide} onClick={() => put({ hide: !s.hide })}>{s.hide ? "Hidden" : "Hide it"}</button>}
                </div>
                <Fold key={`a${id}`} title="Fill and texture" icon="palette" about="Colors, gradients, light and materials" open>
                    {chips(FILLS, s.fill ?? "none", "fill")}
                    {s.fill === "plain" && <ColorField key={`fill${id}`} label="Color" value={colors[0]} open={open === "fill"} onOpen={o => setOpen(o ? "fill" : "")} live={() => { }} set={v => put({ colors: v })} reset={() => put({ colors: undefined })} />}
                    {!!s.fill && s.fill !== "plain" && <GradientEditor key={`g${id}`} colors={colors.length > 1 ? colors : two} set={c => put({ colors: c.join(", ") })} reset={() => put({ colors: undefined })} />}
                    {["linear", "conic", "bands"].includes(s.fill ?? "") && range("turn", "Direction", 0, 360, 135, "°", 5)}
                    {(["radial", "rings"].includes(s.fill ?? "") || s.more === "spot") && chips(names(SPOTS), s.at ?? (s.fill === "rings" ? "middle" : "top"), "at", "")}
                    {!!s.fill && range("solid", "How solid", 0, 100, 100)}
                    <h4>On top of it</h4>
                    {chips(MORE, s.more ?? "", "more", "")}
                    {!!s.more && <>{range("moreSize", "How strong", 5, 100, 30)}{color("moreColor", "Its color", s.more === "shade" ? "#000000" : s.more === "shine" || s.more === "spot" ? "#ffffff" : two[0])}</>}
                    <h4>Texture</h4>
                    <div className="ls-textures" role="group" aria-label="Texture">
                        <button aria-pressed={!s.texture} onClick={() => put({ texture: undefined })}><i />None</button>
                        {Object.entries(TEXTURES).map(([k, [name, draw]]) => <button key={k} aria-pressed={s.texture === k} onClick={() => k === "own" ? ownTexture(s.texture === "own", () => put({ texture: k })) : put({ texture: k })}><i style={{ backgroundImage: draw(0.8) }} />{name}</button>)}
                    </div>
                    {!!s.texture && range("grain", "How strong", 5, 100, 40)}
                    {!isBig(id) && <><h4>Colors inside it</h4>{chips(names(TONES), s.tone ?? "", "tone", "")}</>}
                </Fold>
                <Fold key={`b${id}`} title="Edge and corners" icon="panel" about="Lines, roundness and corner marks">
                    {chips({ "": "Theme's own", ...LINES }, s.line ?? "", "line", "")}
                    {!!s.line && s.line !== "none" && <>{range("lineWidth", "Thickness", 1, 8, 2, " px")}{s.line === "gradient" ? <GradientEditor key={`l${id}`} colors={(s.lineColor ?? two.join(",")).split(",").map(c => c.trim())} set={c => put({ lineColor: c.join(", ") })} reset={() => put({ lineColor: undefined })} /> : color("lineColor", "Edge color", two[0])}</>}
                    {range("round", "Corners", 0, 40, 18, " px")}
                    <h4>Marks in the corners</h4>
                    {chips(Object.fromEntries(offered("Corner ornaments", CORNERS as any, s.corner)) as any, s.corner ?? "", "corner", "")}
                    {!!s.corner && color("cornerColor", "Their color", two[0])}
                </Fold>
                <Fold key={`c${id}`} title="Shadow and light" icon="lamp" about="Around it, below it or inside">
                    {chips({ "": "Theme's own", ...SHADOWS }, s.shadow ?? "", "shadow", "")}
                    {!!s.shadow && s.shadow !== "none" && <>{range("shadowSize", "Size", 2, 40, 12, " px")}{color("shadowColor", "Its color", ["glow", "hard", "under"].includes(s.shadow) ? two[0] : s.shadow === "lit" ? "#ffffff" : "#000000")}</>}
                </Fold>
                <Fold key={`d${id}`} title="Letters" icon="type" about="Font, weight, spacing, glow and outline">
                    {color("ink", "Text color", theme?.text ?? "#ffffff")}
                    <label className="lunar-field"><span>Font<small>Only for this part</small></span><Picker label="Font" options={[{ label: "Same as the rest", value: "" }, ...FONTS.map(([n, kind]) => ({ label: n, value: n, hint: kind }))]} value={s.font ?? ""} set={v => put({ font: v || undefined })} /></label>
                    {range("size", "Text size", 70, 150, 100, "%", 5)}
                    {range("weight", "Weight", 100, 900, 400, "", 100)}
                    {range("space", "Between letters", -5, 30, 0, "")}
                    {range("lead", "Between lines", 90, 220, 138, "%", 2)}
                    {chips(CASES, s.case ?? "", "case", "")}
                    <div className="lunar-chips" style={{ margin: 0 }}><button className="lunar-chip" aria-pressed={!!s.slant} onClick={() => put({ slant: !s.slant })}>Slanted</button></div>
                    <h4>Behind the letters</h4>
                    {chips(GLOWS, s.glow ?? "", "glow", "")}
                    {!!s.glow && <>{range("glowSize", "Size", 1, 24, 6, " px")}{color("glowColor", "Its color", s.glow === "soft" || s.glow === "hard" ? "#000000" : two[0])}</>}
                    {range("edge", "Outline around letters", 0, 3, 0, " px", 0.5)}
                    {!!s.edge && color("edgeColor", "Outline color", "#000000")}
                </Fold>
                <Fold key={`e${id}`} title="Size and place" icon="sliders" about="Room inside and around, scale and tilt">
                    {range("pad", "Room inside", 0, 40, 8, " px")}
                    {range("gap", "Room above and below", 0, 40, 0, " px")}
                    {!isBig(id) && range("scale", "Size of the whole part", 60, 150, 100, "%", 5)}
                    {!isBig(id) && range("turnBy", "Tilt", -20, 20, 0, "°")}
                    {range("fade", "Fade it", 0, 80, 0, "%", 5)}
                    <div><button className="lunar-mini" onClick={() => put({ pad: undefined, gap: undefined, scale: undefined, turnBy: undefined, fade: undefined })}>Size and place back to normal</button></div>
                </Fold>
                <Fold key={`f${id}`} title="Movement" icon="sparkle" about="When it appears, and when you point at it">
                    <b className="lunar-label">When it appears</b>
                    {chips(names(Object.fromEntries(offered("Appearing", ENTER, s.enter)) as any), s.enter ?? "", "enter", "")}
                    {!!s.enter && range("enterTime", "How long it takes", 60, 900, 220, " ms", 20)}
                    {!isBig(id) && <><b className="lunar-label">When you point at it</b>
                        {chips(names(Object.fromEntries(offered("Pointing", HOVER, s.hover)) as any), s.hover ?? "", "hover", "")}
                        {!!s.hover && range("hoverForce", "How strong", 20, 250, 100, "%", 10)}</>}
                </Fold>
            </div>
        </div>
    </>);
}
