/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ColorField, GradientEditor, Range } from "@components/lunar/colors";
import { LunarIcon } from "@components/lunar/icons";
import { Picker } from "@components/lunar/picker";
import { currentTheme } from "@plugins/lunarThemes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { showToast, useEffect, useState } from "@webpack/common";

import { FONTS } from "./choices";
import { FILLS, LINES, rulesOf, SECTIONS, SHADOWS, Style, Styles, TEXTURES } from "./sections";

/** The style that was copied last, to put on another part */
let copied: Style | undefined;

/** CSS from the style, as React wants it, for the sample */
const sample = (s: Style, two: string[]) => Object.fromEntries(rulesOf(s, two).map(r => { const i = r.indexOf(":"); return [r.slice(0, i).replace(/-(\w)/g, (_, c) => c.toUpperCase()), r.slice(i + 1).replace(" !important", "").trim()]; }));

export function SectionsPage({ styles, set, find }: { styles: Styles; set(v: Styles): void; find?: string; }) {
    const [id, pick] = useState(find && SECTIONS[find] ? find : "chat"), [open, setOpen] = useState("");
    useEffect(() => { if (find && SECTIONS[find]) pick(find); }, [find]);
    const part = SECTIONS[id], s: Style = styles[id] ?? {}, theme = currentTheme(), two = (theme?.accent ?? ["#c7d2fe", "#818cf8"]).slice(0, 2), used = Object.keys(styles).length;
    const put = (change: Style) => { const next = Object.fromEntries(Object.entries({ ...s, ...change }).filter(([, v]) => v !== undefined && v !== "" && v !== false)); const all = { ...styles }; delete all[id]; set(Object.keys(next).length ? { ...all, [id]: next } : all); };
    const colors = (s.colors ?? two.join(", ")).split(",").map(c => c.trim());
    const chips = (list: Record<string, string>, value: string, key: keyof Style, off = "none") => <div className="lunar-chips" style={{ margin: 0 }}>{Object.entries(list).map(([k, name]) => <button key={k} className="lunar-chip" aria-pressed={value === k} onClick={() => put({ [key]: k === off ? undefined : k })}>{name}</button>)}</div>;
    const color = (key: "ink" | "shadowColor" | "lineColor", label: string, usual: string) => <ColorField key={key + id} label={label} about={s[key] ? "Your color" : "The theme's"} value={s[key]?.split(",")[0] || usual} open={open === key} onOpen={o => setOpen(o ? key : "")} live={() => { }} set={v => put({ [key]: v })} reset={() => put({ [key]: undefined })} />;
    const range = (key: keyof Style, title: string, min: number, max: number, usual: number, unit = "%", step = 1) => <Range key={key + id} title={title} value={(s[key] as number) ?? usual} min={min} max={max} step={step} show={v => `${v}${unit}`} set={v => put({ [key]: v })} />;

    return (
        <div className="ls-edit">
            <div className="ls-parts" role="listbox" aria-label="Part of Discord">
                {Object.entries(SECTIONS).map(([k, { name, icon }]) => <button key={k} role="option" aria-selected={k === id} onClick={() => { pick(k); setOpen(""); }}><LunarIcon name={icon} size={17} />{name}{!!styles[k] && <i aria-label="Changed" />}</button>)}
            </div>
            <div className="lunar-group">
                <header><h3>{part.name}</h3><p>{part.about}</p></header>
                <div className="ls-sample" style={{ background: theme?.surface[0] }}><div style={{ color: s.ink ?? theme?.text, fontFamily: s.font ? `"${s.font}"` : undefined, borderRadius: 12, ...sample(s, two) } as any}><b>{part.name}</b><span>How it will look</span></div></div>
                <div className="lunar-chips" style={{ margin: 0 }}>
                    <button className="lunar-chip" disabled={!styles[id]} onClick={() => { copied = { ...s }; showToast({ text: `Copied. Pick another part and press Paste`, variant: "success" }); setOpen(open ? "" : " "); }}>Copy style</button>
                    <button className="lunar-chip" disabled={!copied} onClick={() => withUndo(`Style put on ${part.name}`, () => set({ ...styles, [id]: { ...copied } }))}>Paste style</button>
                    <button className="lunar-chip" disabled={!styles[id]} onClick={() => withUndo(`${part.name} is back to normal`, () => { const { [id]: _, ...rest } = styles; set(rest); })}>Reset this part</button>
                    <button className="lunar-chip" disabled={!used} onClick={() => withUndo("Every part is back to normal", () => set({}))}>Reset all {used || ""}</button>
                    {part.hide && <button className="lunar-chip" aria-pressed={!!s.hide} onClick={() => put({ hide: !s.hide })}>{s.hide ? "Hidden" : "Hide it"}</button>}
                </div>
                <h4>Fill</h4>
                {chips(FILLS, s.fill ?? "none", "fill")}
                {s.fill === "plain" && <ColorField key={`fill${id}`} label="Color" value={colors[0]} open={open === "fill"} onOpen={o => setOpen(o ? "fill" : "")} live={() => { }} set={v => put({ colors: v })} reset={() => put({ colors: undefined })} />}
                {!!s.fill && s.fill !== "plain" && <GradientEditor key={`g${id}`} colors={colors.length > 1 ? colors : two} set={c => put({ colors: c.join(", ") })} reset={() => put({ colors: undefined })} />}
                {(s.fill === "linear" || s.fill === "conic") && range("turn", "Direction", 0, 360, 135, "°", 5)}
                {!!s.fill && range("solid", "How solid", 0, 100, 100)}
                <h4>Texture</h4>
                <div className="ls-textures" role="group" aria-label="Texture">
                    <button aria-pressed={!s.texture} onClick={() => put({ texture: undefined })}><i />None</button>
                    {Object.entries(TEXTURES).map(([k, [name, draw]]) => <button key={k} aria-pressed={s.texture === k} onClick={() => put({ texture: k })}><i style={{ backgroundImage: draw(0.8) }} />{name}</button>)}
                </div>
                {!!s.texture && range("grain", "How strong", 5, 100, 40)}
                <h4>Edge</h4>
                {chips({ "": "Theme's own", ...LINES }, s.line ?? "", "line", "")}
                {!!s.line && s.line !== "none" && <>{range("lineWidth", "Thickness", 1, 8, 2, " px")}{s.line === "gradient" ? <GradientEditor key={`l${id}`} colors={(s.lineColor ?? two.join(",")).split(",").map(c => c.trim())} set={c => put({ lineColor: c.join(", ") })} reset={() => put({ lineColor: undefined })} /> : color("lineColor", "Edge color", two[0])}</>}
                {range("round", "Corners", 0, 40, 18, " px")}
                <h4>Shadow and light</h4>
                {chips({ "": "Theme's own", ...SHADOWS }, s.shadow ?? "", "shadow", "")}
                {!!s.shadow && s.shadow !== "none" && <>{range("shadowSize", "Size", 2, 40, 12, " px")}{color("shadowColor", "Its color", s.shadow === "glow" || s.shadow === "hard" ? two[0] : "#000000")}</>}
                <h4>Letters</h4>
                {color("ink", "Text color", theme?.text ?? "#ffffff")}
                <label className="lunar-field"><span>Font<small>Only for this part</small></span><Picker label="Font" options={[{ label: "Same as the rest", value: "" }, ...FONTS.map(([n, kind]) => ({ label: n, value: n, hint: kind }))]} value={s.font ?? ""} set={v => put({ font: v || undefined })} /></label>
                {range("size", "Text size", 70, 150, 100, "%", 5)}
                {range("fade", "Fade the whole part", 0, 80, 0, "%", 5)}
            </div>
        </div>
    );
}
