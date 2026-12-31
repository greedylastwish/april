/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./demos.css";

import { ColorField } from "@components/lunar/colors";
import { Settings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { pictureUrl } from "@plugins/lunarThemes/wall";
import { charmUrl } from "@utils/art/charms";
import { mix } from "@utils/art/kit";
import { accents } from "@utils/lunarRoot";
import { useEffect, useLayoutEffect, useRef, useState } from "@webpack/common";

import { OwnIcons } from "./ownIcons";
import { ICON_MOVES, iconColors, IconPaint, iconStyle, LINES, PACKS, PARTS, realPack, sampleCss } from "./parts";
import { Tiles, useActive, useSeen } from "./tiles";

const charm = (id: string) => charmUrl(id).slice(5, -2);
const PICTURE = () => pictureUrl("lilypond", { ...Settings.plugins.LunarThemes, backdrop: "own" } as any);
const Who = ({ n = 0 }: { n?: number; }) => <i className="avatar_d ld-face" style={{ filter: `hue-rotate(${n * 95}deg)` }} />;
/** One message, built like Discord's, so the real rules for messages fit it */
const Said = ({ who = "Kaori", n = 0, on = "", over, children }: { who?: string; n?: number; on?: string; over?: boolean; children: any; }) => (
    <li data-id={`chat-messages-ld-${who}`} className={`ld-said ${over ? "ld-over" : ""}`}><div className={`message_d ${on}`}><div className="contents_d"><Who n={n} /><b>{who}</b><div data-id="message-content-ld">{children}</div></div></div></li>
);
const SERVERS = ["lilypond", "gojohand", "letterwriter", "luffyv", "frieren", "zoro"];
/** A server icon, built like Discord's: a picture or letters inside a drawing */
const Server = ({ n, letter }: { n: number; letter?: string; }) => {
    const picture = letter ? undefined : pictureUrl(SERVERS[n], { ...Settings.plugins.LunarThemes, backdrop: "own" } as any);
    return <div className="listItem_d"><div className="wrapper_d ld-icon"><svg className="svg_d" width="40" height="40" viewBox="0 0 40 40"><foreignObject x="0" y="0" width="40" height="40">{picture ? <img src={picture} alt="" /> : <div className="childWrapper_d">{letter ?? SERVERS[n][0].toUpperCase()}</div>}</foreignObject></svg></div></div>;
};
const rows = (list: string[], body: (name: string, i: number) => any) => list.map((x, i) => <div key={i} className="ld-row">{body(x, i)}</div>);
/** Each part of Discord, small. The class names are the ones the looks in parts.ts and looks.ts go by */
const SAMPLES: Record<string, () => any> = {
    // The real place: down the left side, next to the channels. What doesn't fit runs out at the bottom, as in Discord
    servers: () => <div className="ld-side"><nav className="guilds_d ld-rail">{SERVERS.map((x, i) => <Server key={x} n={i} />)}</nav><div className="ld-beside"><b>My server</b>{["welcome", "general", "pictures", "music"].map((x, i) => <p key={x} data-on={i === 1 || undefined}># {x}</p>)}</div></div>,
    icons: () => <nav className="guilds_d ld-servers"><Server n={0} /><Server n={1} letter="KX" /><Server n={2} /></nav>,
    channels: () => <div className="ld-list">{rows(["welcome", "general", "pictures"], (x, i) => <div data-item={`channels___${i}`} className={`link_d${i === 1 ? " interactiveSelected_d" : ""}`} data-on={i === 1 || undefined}><div className="linkTop_d"><span className="iconContainer_d">#</span><span className="name_d">{x}</span></div></div>)}</div>,
    hover: () => <div className="ld-list">{rows(["welcome", "general", "pictures"], (x, i) => <div data-item={`channels___${i}`} className={`link_d${i === 1 ? " ld-over" : ""}`}><div className="linkTop_d"><span className="iconContainer_d">#</span><span className="name_d">{x}</span></div></div>)}</div>,
    headers: () => <div className="ld-list"><div data-item="channels___1" aria-expanded="true" className="ld-cat"><div className="name_d">Text channels</div></div><p># general</p><p># pictures</p><div data-item="channels___2" aria-expanded="true" className="ld-cat"><div className="name_d">Voice channels</div></div></div>,
    members: () => <div className="membersWrap_d ld-members">{["Kaori", "Ryota", "Tsubaki"].map((x, i) => <div key={x} data-item={`members-ld-${i}`}><Who n={i} /><span>{x}<small className="subText_d">{["Playing Roblox", "Idle", "Listening"][i]}</small></span></div>)}</div>,
    messages: () => <ol className="ld-chat"><Said>hey, you up?</Said><Said who="Ryota" n={1} over>always</Said></ol>,
    groups: () => <ol className="ld-chat"><Said on="groupStart_d">hey, you up?</Said><Said who="Ryota" n={1} on="groupStart_d">always</Said></ol>,
    pings: () => <ol className="ld-chat"><Said>who's next?</Said><Said who="Ryota" n={1} on="mentioned_d"><span className="mention">@you</span> it's your turn</Said></ol>,
    mentions: () => <ol className="ld-chat"><Said>ask <span className="mention ld-at">@Ryota</span> in <span className="mention ld-at">#general</span></Said></ol>,
    quotes: () => <ol className="ld-chat"><Said><blockquote>see you at eight</blockquote>works for me</Said></ol>,
    media: () => <ol className="ld-chat"><Said>look at this<div className="imageWrapper_d ld-shot"><img src={PICTURE()} alt="" /></div></Said></ol>,
    emoji: () => <ol className="ld-chat"><Said>good night <img className="emoji ld-emoji" src={charm("moonface")} alt="" /></Said><Said who="Ryota" n={1}><img className="emoji jumboable ld-emoji" src={charm("raven")} alt="" /></Said></ol>,
    dividers: () => <div className="chatContent_d ld-lines"><p>good night</p><div className="ld-day" data-role="separator"><span>December 28</span></div><p>morning!</p></div>,
    fresh: () => <div className="ld-lines"><p>see you soon</p><div className="ld-new" data-id="---new-messages-bar"><span>NEW</span></div><p>I'm back</p></div>,
    input: () => <div className="ld-mid"><div className="channelTextArea_d ld-box">Message #general<LunarIcon name="face" size={16} /></div></div>,
    badges: () => <div className="ld-mid"><span className="ld-server">M<b className="numberBadge_d ld-badge">3</b></span><span className="ld-server" style={{ filter: "hue-rotate(80deg)" }}>K<b className="numberBadge_d ld-badge">12</b></span></div>,
    window: () => <div className="ld-mid"><div className="winButtons_d ld-win">{["M3 8h10", "M3.5 3.5h9v9h-9z", "m4 4 8 8M12 4l-8 8"].map(d => <div key={d} className="winButton_d"><svg width="16" height="16"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.3" /></svg></div>)}</div></div>,
    menus: () => <div className="ld-mid"><div className="ld-menu" data-role="menu">{["Reply", "Copy text", "Pin message"].map((x, i) => <div key={x} data-role="menuitem" className={i === 1 ? "focused_d" : ""}>{x}</div>)}</div></div>,
    tips: () => <div className="ld-mid ld-tips"><div className="tooltip_d tooltipPrimary_d ld-tip"><div className="tooltipContent_d">Mute</div><div className="tooltipPointer_d" /></div><LunarIcon name="headphones" size={20} /></div>,
    scroll: () => <div className="ld-scroll" tabIndex={-1}>{["did you see it?", "the trailer?", "yes!", "it's so good", "watch it again", "right now", "ok ok", "wow", "told you", "again?"].map(x => <p key={x}>{x}</p>)}</div>,
    status: () => <div className="ld-mid ld-stat">{["#23a55a", "#f0b232", "#f23f43"].map((c, i) => <svg key={c} className="mask_d" width="40" height="40" viewBox="0 0 40 40"><circle cx="19" cy="19" r="17" fill={`hsl(${i * 90 + 340} 45% 45%)`} /><rect x="25" y="25" width="12" height="12" rx="6" fill={c} style={{ color: c }} mask="url(#ld-status)" /></svg>)}</div>,
    notes: () => <div className="ld-mid"><div className="vc-notification-root ld-note"><div className="vc-notification"><LunarIcon name="bell" size={20} /><span><b>Reminder</b><small>Drink some water</small></span></div></div></div>,
    loading: () => <div className="ld-mid"><span className="spinner_d ld-spin"><i /><i /></span></div>,
    picks: () => <nav className="guilds_d ld-servers"><Server n={3} /><Server n={1} letter="KX" /><Server n={4} /></nav>,
    profiles: () => <div className="ld-mid"><div className="custom-user-profile-theme ld-card"><u /><div className="body_d"><Who /><b className="usernameRow_d">Kaori</b><small className="tags_d">she/her</small></div></div></div>,
    motion: () => <div className="ld-moves"><div className="sidebarList_d"><ul><li>welcome</li><li>general</li><li>pictures</li></ul></div><div className="ld-menu" data-role="menu"><div data-role="menuitem">Reply</div><div data-role="menuitem">Copy</div></div><ol><li data-id="chat-messages-ld-m"><div className="message_d">hey!</div></li></ol></div>
};
/** Pointing anywhere at a card shows what a look does when you point at that part. For rows and messages, one is always shown that way */
const shown = (css: string, part: string) => css.replace(/:hover(?=[^{}]*\{)/g, HELD.has(part) ? ":is(:hover, .ld-over)" : ":is(:hover, button:hover *, button[data-over] *)");

/** What a choice really does, on a small copy of that part. It runs the same CSS Discord gets, so it can't be wrong about it */
export function Demo({ part, look }: { part: string; look: string; }) {
    if (part === "arrange" || part === "gaps") return <Wire part={part} look={look} />;
    if (part === "select") return <div className="lunar-demo lunar-demo-select" aria-hidden="true"><div className="sel-s" data-select={look || undefined} style={{ "--so": "var(--lunar-a)", "--son": "var(--lu-on)", padding: 0, display: "contents" } as any}>{["Friends", "general", "pictures"].map((t, i) => <div key={t} data-on={i === 1 || undefined}>{t}</div>)}</div></div>;
    return <Sample part={part} look={look} />;
}
const HELD = new Set(["hover", "messages", "menus"]);
function Sample({ part, look }: { part: string; look: string; }) {
    // Things that only move once start again now and then, and what needs pointing at gets pointed at
    const [turn, setTurn] = useState(0), box = useFit(`${turn}`), active = useActive(box);
    useEffect(() => {
        const host = box.current?.closest("button"), css = PARTS[part]?.looks.find(l => l[0] === look)?.[3] ?? "";
        if (!active || !host) return;
        if (part === "motion" || part === "loading" && !look) { const timer = setInterval(() => setTurn(t => t + 1), 2000); return () => clearInterval(timer); }
        if (part === "scroll") {
            const list = box.current!.querySelector<HTMLElement>(".ld-scroll")!, from = performance.now();
            const timer = setInterval(() => { list.scrollTop = (list.scrollHeight - list.clientHeight) * (0.5 - Math.cos((performance.now() - from) / 1300) / 2); }, 33);
            return () => clearInterval(timer);
        }
        if (!css.includes(":hover") || HELD.has(part)) return;
        const timer = setInterval(() => host.toggleAttribute("data-over"), 1100);
        return () => { clearInterval(timer); host.removeAttribute("data-over"); };
    }, [active]);
    return <div ref={box} className={`ld ldx-${part}`} data-demo={`${part}-${look}`} aria-hidden="true"><div key={turn} className="ld-in">{SAMPLES[part]?.()}</div></div>;
}
/** Makes what's inside smaller until all of it fits. Fonts and pictures change its size once they're there, so then it looks again */
function useFit(again: string) {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const box = ref.current, inner = box?.firstElementChild as HTMLElement | null;
        if (!box || !inner) return;
        let gone = false;
        const fit = () => {
            if (gone) return;
            let size = 1;
            inner.style.zoom = "";
            for (let i = 0; i < 4; i++) {
                const need = Math.max(box.scrollWidth / box.clientWidth, box.scrollHeight / box.clientHeight);
                if (!(need > 1.005)) break;
                size *= Math.max(0.5, 0.98 / need);
                inner.style.zoom = `${size}`;
            }
        };
        fit();
        document.fonts?.ready.then(fit);
        for (const img of box.querySelectorAll("img")) if (!img.complete) img.addEventListener("load", fit, { once: true });
        return () => { gone = true; };
    }, [again]);
    return ref;
}
/** The whole window as blocks: servers, channels, chat, message box and members, where this layout puts them */
const WIRES: Record<string, string> = {
    clean: "--co:.8;--po:.8;--gap:7px", balanced: "--t:12px 40px 1fr 40px;--mm:7%", split: "--g:s c m p;--t:12px 34px 1fr 1fr;--gap:7px",
    mirror: "--g:m p c s;--t:1fr 34px 46px 14px", compact: "--t:10px 38px 1fr 30px;--gap:3px;--lines:7px", spacious: "--gap:9px;--lines:17px", focus: "--so:.2;--co:.2;--po:.2", reader: "--mm:13%", minimal: "--p:none;--g:s c m m",
    hidelist: "--t:14px 9px 1fr 34px;--co:.4", membersleft: "--g:s c p m;--t:14px 46px 34px 1fr", cinema: "--p:none;--g:s c m m;--t:9px 40px 1fr 0;--lines:16px;--pic:1", island: "--gap:10px;--r:9px;--shadow:0 5px 9px #0009", edge: "--gap:0px;--r:0px;--line:1", letter: "--mm:21%;--lines:15px", touch: "--t:21px 46px 1fr 34px;--b:21px", wide: "--p:none;--g:s c m m;--t:8px 42px 1fr 0;--so:.5",
    none: "--gap:0px;--r:0px;--line:1", tight: "--gap:1.5px;--back:1", small: "--gap:4px;--back:1", "": "", normal: "--gap:8px;--back:1", cozy: "--gap:11px;--back:1", wider: "--gap:14px;--back:1", huge: "--gap:20px;--back:1", frame: "--gap:7px;--line:1"
};
function Wire({ part, look }: { part: string; look: string; }) {
    const own = Object.fromEntries((WIRES[look] ?? "").split(";").filter(Boolean).map(x => { const at = x.indexOf(":"); return [x.slice(0, at), x.slice(at + 1)]; })), areas = own["--g"] ?? "s c m p";
    const { "--g": _, "--line": line, "--back": back, "--pic": pic, ...style } = own;
    return <div className="lp-plan" data-line={line} data-back={back} data-pic={pic} style={{ ...style, gridTemplateAreas: `"${areas}" "${areas.replace(/m/g, "b")}"` } as any} aria-hidden="true"><i /><i /><i /><i /><i /></div>;
}

/** What the samples of these parts need */
export const DemoCss = ({ ids }: { ids: string[]; }) => <style>{ids.filter(id => PARTS[id] && id !== "arrange" && id !== "gaps").map(id => PARTS[id].looks.map(l => l[3] ? shown(sampleCss(l[3], `[data-demo="${id}-${l[0]}"]`), id) : "").join("\n")).join("\n")}</style>;
export function PartsPage({ ids, chosen, set, find }: { ids: string[]; chosen: Record<string, string>; set(v: Record<string, string>): void; find?: string; }) {
    const list = ids.map(id => [id, PARTS[id]] as const).filter(([, p]) => p), used = ids.some(id => chosen[id]);
    const [where, which] = find?.split("/") ?? [];
    return (
        <>
            {used && <div><button className="lunar-mini" onClick={() => set(Object.fromEntries(Object.entries(chosen).filter(([k]) => !ids.includes(k))))}>Put these back to normal</button></div>}
            <DemoCss ids={list.map(l => l[0])} />
            {list.map(([id, { title, about, looks }]) => (
                <section key={id} className="lunar-group" aria-label={title}>
                    <header><h3>{title}</h3><p>{about}</p></header>
                    <Tiles
                        label={title} size={id === "arrange" || id === "gaps" ? "large" : "medium"} value={chosen[id] ?? ""} find={where === id ? which || "" : undefined}
                        list={[["", id === "select" ? "Theme's own" : "Normal", id === "select" ? "Changes with the theme" : "Discord's own"], ...looks].map(([look, name, about]) => ({ id: look, name, about, preview: <Demo part={id} look={look} /> }))}
                        set={look => { const { [id]: _, ...rest } = chosen; set(look ? { ...rest, [id]: look } : rest); }}
                    />
                </section>
            ))}
        </>
    );
}

export function IconArt({ id, paint, move }: { id: string; paint: IconPaint; move: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>();
    return <div ref={ref} className="lp-iconart" aria-hidden="true">{seen && <>
        <div className="lp-icons">{LINES.map((_, i) => <i key={i} style={iconStyle(i, id, false, paint, move)} />)}</div>
        <div className="lp-states">{["", "over", "on", "off"].map(k => <span key={k} data-state={k || undefined}><i style={iconStyle(1, id, k === "on", paint, "none")} /></span>)}</div>
    </>}</div>;
}

/** The pack you wear, large and at its real size, with every color it's made of */
function IconColors({ s, pack }: { s: any; pack: string; }) {
    const [open, setOpen] = useState(""), paint: IconPaint = s.iconPaint ?? {}, mine = paint[pack] ?? [], all = paint.all ?? [], colors = iconColors(pack), [a, b] = accents();
    const put = (id: string, list: string[]) => { const { [id]: _, ...rest } = paint; s.iconPaint = list.some(Boolean) ? { ...rest, [id]: list } : rest; };
    const at = (list: string[], i: number, v: string) => Array.from({ length: Math.max(list.length, i + 1) }, (_, n) => n === i ? v : list[n] ?? "");
    const follows = (name: string, i: number) => name === "Icons" ? "#b5bac1" : name === "Tint" ? "#a9adb8" : [a, b][i] ?? a;
    const field = (id: string, list: string[], i: number, name: string, about: string, now: string) => (
        <ColorField key={id + i} label={name} about={list[i] ? "Your own" : about} value={list[i] || now} open={open === id + i} onOpen={o => setOpen(o ? id + i : "")} set={v => put(id, at(list, i, v))} reset={() => put(id, at(list, i, ""))} />
    );
    return (
        <div className="lunar-group">
            <header><h3>Colors of {PACKS[pack][0]}</h3><p>Pick a color or type its hex code. Every pack remembers its own.</p></header>
            <div className="lp-iconshow" aria-hidden="true"><div>{LINES.map((_, i) => <i key={i} style={iconStyle(i, pack, false, paint, s.iconMove)} />)}</div><div data-small>{LINES.map((_, i) => <i key={i} style={iconStyle(i, pack, false, paint, "none")} />)}</div></div>
            <div className="lp-iconcolors">
                {colors.map(([name, hex], i) => field(pack, mine, i, name, hex ? "The pack's own" : name === "Icons" ? "Discord's own" : name === "Tint" ? "Off. Painted in its own colors" : "Follows your theme", hex || follows(name, i)))}
                {field("all", all, 0, "Switched on", "Follows your theme. For every pack", a)}
                {field("all", all, 1, "Muted line", "For every pack", "#f0505a")}
            </div>
            <div className="lunar-chips">
                {colors.length > 1 && <button className="lunar-chip" onClick={() => put(pack, colors.map((_, i) => i === colors.length - 1 && colors.length > 2 ? mix(b, "#ffffff", 0.7) : colors.length === 1 ? a : mix(a, b, colors.length > 2 ? i / (colors.length - 2) : i)))}>Use my theme's colors</button>}
                {mine.some(Boolean) && <button className="lunar-chip" onClick={() => put(pack, [])}>Put the pack's colors back</button>}
            </div>
            <h4>Movement</h4>
            <div className="lunar-chips" role="radiogroup" aria-label="Icon movement">{ICON_MOVES.map(([id, name]) => <button key={id} className="lunar-chip" role="radio" aria-checked={(s.iconMove ?? "") === id} onClick={() => { s.iconMove = id; }}>{name}</button>)}</div>
        </div>
    );
}

export function IconsPage({ s, find }: { s: any; find?: string; }) {
    const pack = realPack(s.iconPack ?? ""), paint = s.iconPaint ?? {};
    return (
        <>
            {PACKS[pack] && <IconColors s={s} pack={pack} />}
            <div className="lunar-group">
                <header><h2>Icons</h2><p>For calls, the message box, your account and the top bar. Every pack has its own drawings, and you can change every color once you pick one. The row below shows a button resting, pointed at, switched on and unavailable. Discord has to be in English, because april finds the buttons by name.</p></header>
                <Tiles
                    label="Icon pack" size="large" value={pack} set={v => { s.iconPack = v; }} find={find}
                    list={[{ id: "", name: "Normal", about: "Discord's own icons", preview: <span className="lp-icons-own">No changes</span> }, ...Object.entries(PACKS).map(([id, [name, about, by]]) => ({ id, name, about: by === "april" ? about : `${about}. By ${by}`, preview: <IconArt id={id} paint={paint} move={s.iconMove ?? ""} /> }))]}
                />
            </div>
            <OwnIcons />
        </>
    );
}
