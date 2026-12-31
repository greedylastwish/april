/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { NavContextMenuPatchCallback } from "@api/ContextMenu";
import * as DataStore from "@api/DataStore";
import { managedStyleRootNode } from "@api/Styles";
import { LunarIcon } from "@components/lunar/icons";
import { jump } from "@components/lunar/places";
import { dropCss, setCss } from "@utils/lunarCss";
import { isPlain, whenPlain } from "@utils/lunarRoot";
import { chooseFile, saveFile } from "@utils/web";
import { ChannelStore, GuildStore, Menu, showToast, useEffect, useReducer } from "@webpack/common";

import { iconStyle, LINES } from "./parts";

/*
 * Pictures of yours in place of Discord's icons. Buttons are b:0 to b:17, servers g:id, folders f:id and channels c:id.
 * They're kept on this PC, and nobody else sees them
 */
interface Icon { name: string; picture: Blob; /** Takes the color of the button, like Discord's own icons */ tint?: boolean; }
const KEY = "FatalOwnIcons", MOST = 200;
let kept: Record<string, Icon> = {};
const urls = new Map<string, [Blob, string]>(), watching = new Set<() => void>();
let style: HTMLStyleElement | undefined, forget: (() => void) | undefined;
const NAMES = LINES.map(([l]) => l.split("|")[0].replace("Show Member List", "Member list").replace("Select emoji", "Emoji").replace("Open GIF picker", "GIFs").replace("Open sticker picker", "Stickers").replace("Add Friends to DM", "Add people").replace("Turn On Camera", "Camera").replace("Open Soundboard", "Soundboard").replace("Share Your Screen", "Share screen"));

const urlOf = (key: string) => {
    const { picture } = kept[key], had = urls.get(key);
    if (had?.[0] === picture) return had[1];
    if (had) URL.revokeObjectURL(had[1]);
    const url = URL.createObjectURL(picture);
    urls.set(key, [picture, url]);
    return url;
};
/** For the folder page: a picture of yours as CSS, and word when one changes */
export const iconUrl = (key: string) => kept[key] ? `url("${urlOf(key)}")` : "";
export const onIcons = (f: () => void) => { watching.add(f); return () => void watching.delete(f); };
/** Only ids and numbers reach the CSS */
const right = (key: string) => /^(b:\d{1,2}|[gfc]:\d{1,25})$/.test(key);
export function ownIconsCss() {
    return Object.keys(kept).filter(right).filter(key => key[0] !== "f").map(key => {
        const [kind, id] = key.split(":"), url = `url("${urlOf(key)}")`;
        if (kind === "b") {
            if (!LINES[+id]) return "";
            const at = `#app-mount#app-mount [aria-label]:is(button, [role="button"], [role="switch"]):is(${LINES[+id][0].split("|").map(l => `[aria-label="${l}"]`).join(", ")})`;
            return `${at} { position: relative; } ${at} > * { opacity: 0 !important; } ${at}::after { content: ""; position: absolute; inset: 0; width: 22px; height: 22px; margin: auto; pointer-events: none; ${kept[key].tint ? `background: currentColor; mask: ${url} center / contain no-repeat;` : `background: ${url} center / contain no-repeat; mask: none;`} }`;
        }
        if (kind === "c") { const at = `[data-list-item-id="channels___${id}"] [class*="iconContainer_"]`; return `${at} > * { opacity: 0 !important; } ${at} { ${kept[key].tint ? `background: currentColor; mask: ${url} center / 20px 20px no-repeat;` : `background: ${url} center / 20px 20px no-repeat;`} }`; }
        const at = `[data-list-item-id="guildsnav___${id}"]`;
        // A server with a picture has an img, one without has its letters in a box
        if (kind === "g") return `${at} img { content: ${url}; object-fit: cover; } ${at} [class*="childWrapper_"]:not(:has(img)) { background: ${url} center / cover no-repeat !important; color: transparent !important; }`;
        return `${at} [class*="folderButtonInner_"] { background: ${url} center / cover no-repeat !important; } ${at} [class*="folderButtonInner_"] > * { opacity: 0 !important; }`;
    }).filter(Boolean).join("\n");
}
function draw() {
    if (!style) return;
    const any = Object.keys(kept).length && !isPlain();
    if (any && !style.isConnected) managedStyleRootNode.append(style);
    if (any) setCss(style, ownIconsCss());
    else { dropCss(style); style.remove(); }
}
async function changed(next: Record<string, Icon>) {
    for (const [key, [, url]] of urls) if (!next[key]) { URL.revokeObjectURL(url); urls.delete(key); }
    kept = next;
    draw();
    watching.forEach(f => f());
    await DataStore.set(KEY, kept).catch(() => showToast({ text: "Your icons couldn't be saved", variant: "critical" }));
}

/** Made small once, so a big photo doesn't sit in memory for a 20 pixel icon. Moving GIFs stay as they are, if they're small */
async function shrink(file: Blob, size: number, cover: boolean): Promise<Blob> {
    if (file.type === "image/gif" && cover && file.size < 1_500_000) return file;
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        // Drawings may not say how big they are
        const w = img.naturalWidth || size, h = img.naturalHeight || size, by = cover ? Math.max(size / w, size / h) : Math.min(size / w, size / h);
        const canvas = new OffscreenCanvas(size, size), g = canvas.getContext("2d")!;
        g.imageSmoothingQuality = "high";
        g.drawImage(img, (size - w * by) / 2, (size - h * by) / 2, w * by, h * by);
        return await canvas.convertToBlob({ type: "image/webp", quality: 0.92 });
    } finally { URL.revokeObjectURL(url); }
}
const ONE = "image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg,.ico";
const sizeFor = (key: string): [number, boolean] => key[0] === "b" || key[0] === "c" ? [64, false] : [128, true];
/** One color on see-through is meant to follow the theme. Anything else keeps its colors */
async function isPlainShape(picture: Blob) {
    const pic = await createImageBitmap(picture), c = new OffscreenCanvas(24, 24), g = c.getContext("2d")!;
    g.drawImage(pic, 0, 0, 24, 24);
    pic.close();
    const d = g.getImageData(0, 0, 24, 24).data;
    let clear = 0, first: number[] | undefined, same = true;
    for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 40) { clear++; continue; }
        if (d[i + 3] < 200) continue;
        first ??= [d[i], d[i + 1], d[i + 2]];
        if (Math.abs(d[i] - first[0]) + Math.abs(d[i + 1] - first[1]) + Math.abs(d[i + 2] - first[2]) > 70) same = false;
    }
    return clear > 60 && same;
}
export async function setIcon(key: string, file: Blob, name = "") {
    if (!right(key)) return;
    if (!kept[key] && Object.keys(kept).length >= MOST) return void showToast({ text: `That's the most there can be, ${MOST}. Remove one first`, variant: "critical" });
    try {
        const picture = await shrink(file, ...sizeFor(key));
        await changed({ ...kept, [key]: { name, picture, tint: "bc".includes(key[0]) && await isPlainShape(picture) } });
    } catch { showToast({ text: "That picture didn't open. PNG, JPG, WebP, GIF and SVG work", variant: "critical" }); }
}
export const dropIcon = (key: string) => { const { [key]: _, ...rest } = kept; return changed(rest); };
const ask = async (key: string, name: string) => { const file = await chooseFile(ONE); if (file) await setIcon(key, file, name); return !!file; };
export const askIcon = ask;

// ---------- Sets, as one file ----------
const read = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b); });
async function saveSet() {
    const icons: Record<string, any> = {};
    // Servers and channels are only yours, so a set holds the buttons
    for (const [k, i] of Object.entries(kept)) if (k[0] === "b") icons[k] = { tint: !!i.tint, picture: await read(i.picture) };
    saveFile(new File([JSON.stringify({ fatalIcons: 1, icons })], "april icons.json", { type: "application/json" }));
}
async function openSet() {
    const file = await chooseFile(".json");
    if (!file) return;
    try {
        const { icons } = JSON.parse(await file.text()), next = { ...kept };
        let n = 0;
        for (const [k, i] of Object.entries(icons as Record<string, any>)) {
            const m = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z\d+/=]{20,400000})$/.exec(String(i?.picture));
            if (!m || !/^b:\d{1,2}$/.test(k) || !LINES[+k.slice(2)]) continue;
            next[k] = { name: NAMES[+k.slice(2)], tint: i.tint === true, picture: await shrink(new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }), 64, false) };
            n++;
        }
        if (!n) throw 0;
        await changed(next);
        showToast({ text: `Added ${n} ${n === 1 ? "icon" : "icons"}`, variant: "success" });
    } catch { showToast({ text: "That isn't a set of april icons", variant: "critical" }); }
}
/** Many pictures at once, matched by their file names, such as mute.png */
async function many() {
    const input = document.createElement("input");
    Object.assign(input, { type: "file", multiple: true, accept: ONE });
    input.onchange = async () => {
        const plain = (s: string) => s.toLowerCase().replace(/\.[a-z]+$/, "").replace(/[^a-z]/g, "");
        let n = 0;
        for (const f of [...input.files ?? []]) {
            const word = plain(f.name), at = word.length < 3 ? -1 : LINES.findIndex(([l], i) => [NAMES[i], ...l.split("|")].some(x => plain(x) === word)), near = at >= 0 || word.length < 3 ? at : LINES.findIndex(([l], i) => [NAMES[i], ...l.split("|")].some(x => plain(x).includes(word) || word.includes(plain(x))));
            if (near >= 0) { await setIcon(`b:${near}`, f, NAMES[near]); n++; }
        }
        showToast(n ? { text: `Matched ${n} of ${input.files!.length} by name`, variant: "success" } : { text: "None of the names matched. Call them mute.png, inbox.png and so on", variant: "critical" });
    };
    input.click();
}

const place = (key: string) => {
    const id = key.slice(2);
    if (key[0] === "g") return GuildStore.getGuild(id)?.name ?? kept[key].name;
    if (key[0] === "c") { const c = ChannelStore.getChannel(id) as any; return c?.name ? `#${c.name}` : kept[key].name; }
    return kept[key].name || "Folder";
};
export function OwnIcons() {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []);
    const others = Object.keys(kept).filter(k => !"bf".includes(k[0])), any = Object.keys(kept).some(k => k[0] === "b");
    return (
        <>
            <section className="lunar-group" aria-label="Your own icons">
                <header><h3>Your own icons</h3><p>Press one and pick a picture. PNG, JPG, WebP and SVG work, on top of any pack. Drawings in one color follow your theme.</p></header>
                <div className="fatal-icons">{LINES.map((_, i) => {
                    const key = `b:${i}`, icon = kept[key];
                    return (
                        <div key={key} data-own={!!icon || undefined}>
                            <button onClick={() => ask(key, NAMES[i])} aria-label={`Change the icon for ${NAMES[i]}`}><i style={icon ? icon.tint ? { background: "currentColor", WebkitMask: `url("${urlOf(key)}") center / contain no-repeat` } : { background: `url("${urlOf(key)}") center / contain no-repeat` } : iconStyle(i, "regular")} />{NAMES[i]}</button>
                            {icon && <span><button className="lunar-x" title={icon.tint ? "Keep its own colors" : "Use the theme's color"} aria-label={icon.tint ? "Keep its own colors" : "Use the theme's color"} aria-pressed={!!icon.tint} onClick={() => changed({ ...kept, [key]: { ...icon, tint: !icon.tint } })}><LunarIcon name="palette" size={14} /></button><button className="lunar-x" title="Back to normal" aria-label={`Put ${NAMES[i]} back`} onClick={() => dropIcon(key)}><LunarIcon name="close" size={14} /></button></span>}
                        </div>
                    );
                })}</div>
                <div className="lunar-tools">
                    <button className="lunar-button" onClick={many}>Add many by file name</button>
                    <button className="lunar-button" onClick={openSet}>Open a set</button>
                    <button className="lunar-button" disabled={!any} onClick={saveSet}>Save as a set</button>
                    <button className="lunar-button" disabled={!any} onClick={() => changed(Object.fromEntries(Object.entries(kept).filter(([k]) => k[0] !== "b")))}>All back to normal</button>
                </div>
            </section>
            <section className="lunar-group" aria-label="Servers, folders and channels">
                <header><h3>Servers and channels</h3><p>Right-click one and choose Change its icon for me. Folders have a page of their own under Servers. Only you see it.</p></header>
                {!others.length && <p className="lunar-quiet">None yet.</p>}
                {others.map(k => <div key={k} className="fatal-place"><div><img src={urlOf(k)} alt="" /><span><b>{place(k)}</b><small>{{ g: "Server", f: "Folder", c: "Channel" }[k[0]]}</small></span><button className="lunar-mini" onClick={() => ask(k, kept[k].name)}>Change</button><button className="lunar-mini" onClick={() => dropIcon(k)}>Remove</button></div></div>)}
            </section>
        </>
    );
}

const items = (key: string, name: string) => [
    <Menu.MenuItem id="fatal-own-icon" key="fatal-own-icon" label="Change its icon for me" action={() => ask(key, name)} />,
    ...kept[key] ? [<Menu.MenuItem id="fatal-own-icon-off" key="fatal-own-icon-off" label="Put its icon back" action={() => dropIcon(key)} />] : []
];
export const iconMenus: Record<string, NavContextMenuPatchCallback> = {
    "guild-context": (children, props: any) => {
        if (props.folderId != null) children.push(<Menu.MenuItem id="fatal-folder-look" key="fatal-folder-look" label="Folder name, icon and color" action={() => jump({ page: "lunar_personal", section: "Folder icons", find: `${props.folderId}` })} />);
        else if (props.guild) children.push(...items(`g:${props.guild.id}`, props.guild.name));
    },
    "channel-context": (children, { channel }: any) => { if (channel?.guild_id && channel.type !== 4) children.push(...items(`c:${channel.id}`, channel.name)); }
};
export async function startIcons() {
    style = document.createElement("style");
    kept = await DataStore.get<Record<string, Icon>>(KEY).catch(() => undefined) ?? {};
    if (!style) return;
    draw();
    forget = whenPlain(draw);
}
export function stopIcons() {
    forget?.();
    if (style) dropCss(style);
    style?.remove();
    style = undefined;
    urls.forEach(([, url]) => URL.revokeObjectURL(url));
    urls.clear();
}
