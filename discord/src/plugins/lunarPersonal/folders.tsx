/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ColorField, GradientEditor, Range } from "@components/lunar/colors";
import { LunarIcon } from "@components/lunar/icons";
import { MOTIFS, motifUrl } from "@utils/lunarMotifs";
import { SortedGuildStore, useEffect, useReducer, useState } from "@webpack/common";

import { askIcon, dropIcon, iconUrl, onIcons } from "./ownIcons";

/** How one folder looks. "all" is every folder without a look of its own. An uploaded picture is kept with your other icons */
export interface FolderLook { icon?: string; tint?: string; back?: string[]; size?: number; /** Up to four letters or an emoji, in place of an icon */ text?: string; /** A name of your own, on the folder */ name?: string; angle?: number; ring?: string; /** Behind its servers while it's open */ open?: string; }
export type Folders = Record<string, FolderLook>;
const ALL = "all", HEX = /^#[\da-f]{6}$/i;
/** Uploaded pictures are filed by folder number, and 0 is the one for all */
const fileOf = (id: string) => `f:${id === ALL ? 0 : id}`;
const usual = () => { const s = getComputedStyle(document.documentElement); const get = (n: string, or: string) => { const v = s.getPropertyValue(n).trim(); return HEX.test(v) ? v : or; }; return [get("--lunar-a", "#ff9fdc"), get("--lunar-b", "#82ccff")]; };
const colorsOf = (l: FolderLook) => l.back?.length && l.back.every(c => HEX.test(c)) ? l.back : undefined;
const backOf = (l: FolderLook) => { const c = colorsOf(l), turn = `${Math.round(l.angle ?? 135)}deg`; return c ? `linear-gradient(${turn}, ${c.length > 1 ? c.join(", ") : `${c[0]}, ${c[0]}`})` : `linear-gradient(${turn}, var(--lunar-a, #ff9fdc), var(--lunar-b, #82ccff))`; };
/** Letters as people see them, so an emoji made of several signs counts as one */
const some = (t: string | undefined, most: number) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment((t ?? "").trim())].slice(0, most).map(x => x.segment).join("");
/** Text for CSS: nothing in it can end the string */
const quoted = (t: string) => `"${[...t].map(c => /[\p{L}\p{N} ]/u.test(c) ? c : `\\${c.codePointAt(0)!.toString(16)} `).join("")}"`;
const sizeOfText = (t: string) => ["22px", "22px", "18px", "14px", "12px"][Math.min(4, [...t].length)];

export function foldersCss(folders: Folders = {}) {
    const all = folders[ALL], out: string[] = [];
    // The one for all comes first, and each folder's own says it a little more firmly
    for (const [id, look] of [...all ? [[ALL, all] as const] : [], ...Object.entries(folders).filter(([id]) => id !== ALL)]) {
        if (id !== ALL && !/^\d{1,25}$/.test(id)) continue;
        const nav = `html[data-lunar]:not(#_):not(#_)${id === ALL ? "" : ":not(#_)"} nav[class*="guilds_"]`, at = `${nav} ${id === ALL ? "" : `[data-list-item-id="guildsnav___${id}"] `}[class*="folderButtonInner_"]`;
        const text = !look.icon && some(look.text, 4), photo = !look.icon && !text && iconUrl(fileOf(id)), name = some(look.name, 14), ring = HEX.test(look.ring ?? "") && look.ring, open = HEX.test(look.open ?? "") && look.open, size = Math.min(100, Math.max(30, look.size ?? 62));
        const box = `${nav} ${id === ALL ? "" : `:has(> * [data-list-item-id="guildsnav___${id}"], > [data-list-item-id="guildsnav___${id}"]) > `}`;
        if (open) out.push(`${box}:is([class*="folderGroupBackground_"], [class*="expandedFolderBackground"]) { background: color-mix(in srgb, ${open} 34%, transparent) !important; }`);
        if (ring) out.push(`${at} { box-shadow: inset 0 0 0 2px ${ring} !important; }`);
        // The name is on the folder itself, along its lower edge, so nothing in the list has to move
        if (name) out.push(`${at} { position: relative; overflow: hidden; } ${at}::before { content: ${quoted(name)}; position: absolute; inset: auto ${ring ? "2px 2px" : "0 0"}; z-index: 1; padding: 0 2px 1px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: center; font-size: 9px; font-weight: 600; line-height: 13px; color: #fff; background: #000000b3; pointer-events: none; }`);
        if (!photo && !text && !(look.icon && MOTIFS[look.icon]) && !colorsOf(look)) continue;
        if (photo) { out.push(`${at} { background: ${photo} center / cover no-repeat !important; } ${at} > * { opacity: 0 !important; }`); continue; }
        out.push(`${at} { position: relative; background: ${backOf(look)} !important; }`);
        if (text) out.push(`${at} > * { opacity: 0 !important; } ${at}::after { content: ${quoted(text)}; position: absolute; inset: 0 0 ${name ? 11 : 0}px; display: grid; place-items: center; pointer-events: none; font-size: ${sizeOfText(text)}; font-weight: 700; line-height: 1; color: ${HEX.test(look.tint ?? "") ? look.tint : "#ffffff"}; }`);
        if (look.icon && MOTIFS[look.icon]) out.push(`${at} > * { opacity: 0 !important; } ${at}::after { content: ""; position: absolute; inset: 0 0 ${name ? 11 : 0}px; width: ${name ? size * 0.82 : size}%; height: ${name ? size * 0.82 : size}%; margin: auto; pointer-events: none; background: ${HEX.test(look.tint ?? "") ? look.tint : "#ffffff"}; mask: ${motifUrl(look.icon)} center / contain no-repeat; }`);
    }
    return out;
}

/** What suits a folder of servers best comes first */
const SHELVES: [string, string][] = [
    ["Favorites", "star heart crown gem moon sun blossom petal rose butterfly"], ["Music and games", "note disc controller cup candle lantern book quill gear key"],
    ["Animals", "cat bunny paw fish bat duck ghost"], ["Nature", "leaf maple clover tree flake drop flame cloud mushroom shell feather lily"], ["Sweet things", "candy berry gift bow bubble pumpkin"], ["Signs", "bolt diamond club ring eclipse comet spark slash torii peak square dot"]
];
const LABEL: Record<string, string> = { eclipse: "Dark sun" };
const Look = ({ id, look }: { id: string; look: FolderLook; }) => {
    const text = !look.icon && some(look.text, 4), photo = !look.icon && !text && iconUrl(fileOf(id)), name = some(look.name, 14);
    return <i className="fatal-folder" data-named={!!name || undefined} data-photo={!!photo || undefined} style={{ "--back": photo ? "none" : backOf(look), "--art": photo || motifUrl(look.icon && MOTIFS[look.icon] ? look.icon : "square"), "--tint": look.icon ? look.tint ?? "#ffffff" : "#0000", "--size": `${(look.size ?? 62) * (name ? 0.82 : 1)}%`, boxShadow: look.ring ? `inset 0 0 0 2px ${look.ring}` : undefined } as any}>{text && <b style={{ fontSize: sizeOfText(text), color: look.tint ?? "#fff" }}>{text}</b>}{name && <span>{name}</span>}</i>;
};

export function FoldersPage({ s, find }: { s: any; find?: string; }) {
    const folders: Folders = s.folders ?? {}, list = (SortedGuildStore?.getGuildFolders?.() ?? []).filter((f: any) => f.folderId != null) as any[];
    const [at, setAt] = useState(ALL), [picking, setPicking] = useState(""), [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { if (find && list.some(f => `${f.folderId}` === find)) setAt(find); }, [find]);
    useEffect(() => onIcons(again), []);
    const look: FolderLook = folders[at] ?? {}, photo = !look.icon && !look.text && !!iconUrl(fileOf(at)), used = !!folders[at] || photo;
    const put = (next: Partial<FolderLook>) => { s.folders = { ...folders, [at]: { ...look, ...next } }; };
    const clear = async () => { const { [at]: _, ...rest } = folders; await dropIcon(fileOf(at)); s.folders = rest; };
    const name = at === ALL ? "All folders" : list.find(f => `${f.folderId}` === at)?.folderName || "Folder";
    return (
        <>
            <section className="lunar-group" aria-label="Which folder">
                <header><h3>Which folder</h3><p>Pick one, or all of them at once. A folder with its own look keeps it. You can also right-click a folder. Only you see this.</p></header>
                <div className="fatal-folder-list">
                    <button aria-pressed={at === ALL} onClick={() => setAt(ALL)}><Look id={ALL} look={folders[ALL] ?? {}} /><span>All folders</span></button>
                    {list.map((f, i) => { const id = `${f.folderId}`; return <button key={id} aria-pressed={at === id} onClick={() => setAt(id)}><Look id={id} look={folders[id] ?? folders[ALL] ?? {}} /><span>{f.folderName || `Folder ${i + 1}`}</span></button>; })}
                </div>
            </section>
            <section className="lunar-group" aria-label="How it looks">
                <header><h3>{name}</h3></header>
                <div className="fatal-folders">
                    <div className="fatal-folder-now"><Look id={at} look={look} /><span>{used ? "How it looks" : "Still Discord's own"}</span><button className="lunar-mini" disabled={!used} onClick={clear}>Put it back</button></div>
                    <div>
                        <div className="fatal-folder-words">
                            <label><span>Name on the folder</span><input className="lunar-input" maxLength={28} placeholder={at === ALL ? "The same on all of them" : name} value={look.name ?? ""} onChange={e => put({ name: e.currentTarget.value || undefined })} /></label>
                            <label><span>Letters or an emoji as its icon</span><input className="lunar-input" maxLength={24} placeholder="Up to four" value={look.text ?? ""} onChange={e => put({ text: some(e.currentTarget.value, 4) || undefined, icon: undefined })} /></label>
                        </div>
                        <div className="lunar-tools">
                            <button className="lunar-button" onClick={async () => { if (await askIcon(fileOf(at), name)) put({ icon: undefined, text: undefined }); }}><LunarIcon name="image" size={16} />{photo ? "Change your picture" : "Use a picture of yours"}</button>
                            {!!look.icon && <button className="lunar-button" onClick={() => put({ icon: undefined })}>No icon, only the color</button>}
                        </div>
                        {SHELVES.map(([title, names]) => (
                            <div key={title}><h4>{title}</h4><div className="fatal-folder-icons">
                                {names.split(" ").filter(n => MOTIFS[n]).map(n => <button key={n} aria-pressed={look.icon === n} aria-label={LABEL[n] ?? n} title={LABEL[n] ?? n[0].toUpperCase() + n.slice(1)} style={{ "--art": motifUrl(n) } as any} onClick={() => put({ icon: n, text: undefined })}><i /></button>)}
                            </div></div>
                        ))}
                    </div>
                </div>
            </section>
            {!photo && <section className="lunar-group" aria-label="Colors">
                <header><h3>Colors</h3><p>Behind the icon, one color into the next.</p></header>
                <GradientEditor colors={colorsOf(look) ?? usual()} set={back => put({ back })} reset={look.back ? () => put({ back: undefined }) : undefined} />
                <Range title="Which way the colors run" min={0} max={360} step={15} value={look.angle ?? 135} show={v => `${v}\u00b0`} set={angle => put({ angle })} />
                {!!(look.icon || look.text) && <ColorField label={look.icon ? "The icon itself" : "The letters"} open={picking === "tint"} onOpen={o => setPicking(o ? "tint" : "")} value={look.tint ?? "#ffffff"} set={tint => put({ tint })} reset={() => put({ tint: undefined })} />}
                {!!look.icon && <Range title="Size of the icon" min={30} max={100} value={look.size ?? 62} show={v => `${v}%`} set={size => put({ size })} />}
            </section>}
            <section className="lunar-group" aria-label="Around it">
                <header><h3>Around it</h3><p>A line around the folder, and the color behind its servers while it's open.</p></header>
                <ColorField label={look.ring ? "Outline" : "Outline: none"} open={picking === "ring"} onOpen={o => setPicking(o ? "ring" : "")} value={look.ring ?? "#ffffff"} set={ring => put({ ring })} reset={() => put({ ring: undefined })} />
                <ColorField label={look.open ? "While it's open" : "While it's open: Discord's own"} open={picking === "open"} onOpen={o => setPicking(o ? "open" : "")} value={look.open ?? usual()[0]} set={open => put({ open })} reset={() => put({ open: undefined })} />
            </section>
        </>
    );
}
