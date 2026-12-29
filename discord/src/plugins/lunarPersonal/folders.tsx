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
export interface FolderLook { icon?: string; tint?: string; back?: string[]; size?: number; }
export type Folders = Record<string, FolderLook>;
const ALL = "all", HEX = /^#[\da-f]{6}$/i;
/** Uploaded pictures are filed by folder number, and 0 is the one for all */
const fileOf = (id: string) => `f:${id === ALL ? 0 : id}`;
const usual = () => { const s = getComputedStyle(document.documentElement); const get = (n: string, or: string) => { const v = s.getPropertyValue(n).trim(); return HEX.test(v) ? v : or; }; return [get("--lunar-a", "#ff9fdc"), get("--lunar-b", "#82ccff")]; };
const colorsOf = (l: FolderLook) => l.back?.length && l.back.every(c => HEX.test(c)) ? l.back : undefined;
const backOf = (l: FolderLook) => { const c = colorsOf(l); return c ? `linear-gradient(135deg, ${c.length > 1 ? c.join(", ") : `${c[0]}, ${c[0]}`})` : "linear-gradient(135deg, var(--lunar-a, #ff9fdc), var(--lunar-b, #82ccff))"; };

export function foldersCss(folders: Folders = {}) {
    const all = folders[ALL], out: string[] = [];
    // The one for all comes first, and each folder's own says it a little more firmly
    for (const [id, look] of [...all ? [[ALL, all] as const] : [], ...Object.entries(folders).filter(([id]) => id !== ALL)]) {
        if (id !== ALL && !/^\d{1,25}$/.test(id)) continue;
        const nav = `html[data-lunar]:not(#_):not(#_)${id === ALL ? "" : ":not(#_)"} nav[class*="guilds_"]`, at = `${nav} ${id === ALL ? "" : `[data-list-item-id="guildsnav___${id}"] `}[class*="folderButtonInner_"]`;
        const photo = !look.icon && iconUrl(fileOf(id)), size = Math.min(100, Math.max(30, look.size ?? 62));
        if (!photo && !(look.icon && MOTIFS[look.icon]) && !colorsOf(look)) continue;
        if (photo) { out.push(`${at} { background: ${photo} center / cover no-repeat !important; } ${at} > * { opacity: 0 !important; }`); continue; }
        out.push(`${at} { position: relative; background: ${backOf(look)} !important; }`);
        if (look.icon && MOTIFS[look.icon]) out.push(`${at} > * { opacity: 0 !important; } ${at}::after { content: ""; position: absolute; inset: 0; width: ${size}%; height: ${size}%; margin: auto; pointer-events: none; background: ${HEX.test(look.tint ?? "") ? look.tint : "#ffffff"}; mask: ${motifUrl(look.icon)} center / contain no-repeat; }`);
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
    const photo = !look.icon && iconUrl(fileOf(id));
    return <i className="fatal-folder" data-photo={!!photo || undefined} style={{ "--back": photo ? "none" : backOf(look), "--art": photo || motifUrl(look.icon && MOTIFS[look.icon] ? look.icon : "square"), "--tint": look.icon ? look.tint ?? "#ffffff" : "#0000", "--size": `${look.size ?? 62}%` } as any} />;
};

export function FoldersPage({ s, find }: { s: any; find?: string; }) {
    const folders: Folders = s.folders ?? {}, list = (SortedGuildStore?.getGuildFolders?.() ?? []).filter((f: any) => f.folderId != null) as any[];
    const [at, setAt] = useState(ALL), [tinting, setTinting] = useState(false), [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { if (find && list.some(f => `${f.folderId}` === find)) setAt(find); }, [find]);
    useEffect(() => onIcons(again), []);
    const look: FolderLook = folders[at] ?? {}, photo = !look.icon && !!iconUrl(fileOf(at)), used = !!folders[at] || photo;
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
                        {SHELVES.map(([title, names]) => (
                            <div key={title}><h4>{title}</h4><div className="fatal-folder-icons">
                                {names.split(" ").filter(n => MOTIFS[n]).map(n => <button key={n} aria-pressed={look.icon === n} aria-label={LABEL[n] ?? n} title={LABEL[n] ?? n[0].toUpperCase() + n.slice(1)} style={{ "--art": motifUrl(n) } as any} onClick={() => put({ icon: n })}><i /></button>)}
                            </div></div>
                        ))}
                        <div className="lunar-tools">
                            <button className="lunar-button" onClick={async () => { if (await askIcon(fileOf(at), name)) put({ icon: undefined }); }}><LunarIcon name="image" size={16} />{photo ? "Change your picture" : "Use a picture of yours"}</button>
                            {!!look.icon && <button className="lunar-button" onClick={() => put({ icon: undefined })}>No icon, only the color</button>}
                        </div>
                    </div>
                </div>
            </section>
            {!photo && <section className="lunar-group" aria-label="Colors">
                <header><h3>Colors</h3><p>Behind the icon, one color into the next.</p></header>
                <GradientEditor colors={colorsOf(look) ?? usual()} set={back => put({ back })} reset={look.back ? () => put({ back: undefined }) : undefined} />
                {!!look.icon && <><ColorField label="The icon itself" open={tinting} onOpen={setTinting} value={look.tint ?? "#ffffff"} set={tint => put({ tint })} reset={() => put({ tint: undefined })} /><Range title="Size of the icon" min={30} max={100} value={look.size ?? 62} show={v => `${v}%`} set={size => put({ size })} /></>}
            </section>}
        </>
    );
}
