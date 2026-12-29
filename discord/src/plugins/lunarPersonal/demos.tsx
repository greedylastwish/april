/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./demos.css";

import { Motif } from "@components/lunar/motif";

import { OwnIcons } from "./ownIcons";
import { iconStyle, LINES, PACKS, PARTS, realPack } from "./parts";
import { Tiles, useSeen } from "./tiles";

/** A small drawing of what each choice does. The styles for each one are in demos.css */
function Demo({ part, look }: { part: string; look: string; }) {
    const rows = (n: number, body: (i: number) => any) => Array.from({ length: n }, (_, i) => <div key={i} data-on={i === 1 || undefined}>{body(i)}</div>);
    const inside: Record<string, () => any> = {
        arrange: () => null, gaps: () => null,
        select: () => <div className="sel-s" data-select={look || undefined} style={{ "--so": "var(--lunar-a)", "--son": "var(--lu-on)", padding: 0, display: "contents" } as any}>{["Friends", "general", "pictures"].map((t, i) => <div key={t} data-on={i === 1 || undefined}>{t}</div>)}</div>,
        hover: () => ["Friends", "general", "pictures"].map((t, i) => <div key={t} data-on={i === 1 || undefined}>{t}</div>),
        dividers: () => <><p>good night</p><div><span>December 23</span></div><p>morning!</p></>,
        headers: () => <><b>Text channels</b><span># general</span><b>Voice channels</b><span>Lounge</span></>,
        input: () => <div>Message #general</div>, badges: () => <><div><u>3</u></div><div><u>12</u></div></>, window: () => <><i /><i /><i /></>,
        servers: () => rows(5, () => null), icons: () => rows(3, i => "LMS"[i]),
        channels: () => rows(4, i => <><i>#</i>{["welcome", "general", "art", "music"][i]}</>),
        members: () => rows(3, i => <><i /><span>{["mira", "sam", "kex"][i]}<small>Playing</small></span></>),
        messages: () => rows(3, i => <><i /><span>{["hey!", "this one", "nice"][i]}</span></>),
        profiles: () => <div><u /><i /><b>mira</b><small>she/her</small></div>,
        menus: () => rows(3, i => ["Reply", "Copy text", "Pin"][i]), tips: () => <><span>Mute</span><b>Mic</b></>,
        scroll: () => <><p>{"Lines of text ".repeat(9)}</p><i /></>, status: () => rows(3, () => <i />),
        emoji: () => <><p>good night <i><Motif name="moon" size="1em" /></i></p><b><Motif name="bunny" size="1em" /></b></>, notes: () => <div><i /><span><b>Reminder</b><small>Drink some water</small></span></div>,
        loading: () => <i />, picks: () => rows(3, i => "LMS"[i]), fresh: () => <><p>see you soon</p><div><span>New</span></div><p>I'm back</p></>,
        mentions: () => <p>hey <b>@mira</b>, look</p>, pings: () => <><p>hello</p><p data-on>you're up next</p></>, groups: () => <><p><b>mira</b> hey</p><p>how are you</p><p data-on><b>sam</b> good!</p></>,
        media: () => <div style={{ background: "linear-gradient(135deg, var(--lunar-a), var(--lunar-b))" }} />, quotes: () => <><blockquote>see you at eight</blockquote><p>works for me</p></>,
        motion: () => <><b>Menu</b><div>Opens</div></>
    };
    if (part === "arrange" || part === "gaps") return <div className="lp-wire" data-look={part === "arrange" ? look : undefined} data-gap={part === "gaps" ? look : undefined} aria-hidden="true"><i /><i /><i /><i /><i /></div>;
    return <div className={`lunar-demo lunar-demo-${part}`} data-look={look} aria-hidden="true">{inside[part]?.()}</div>;
}

export function PartsPage({ ids, chosen, set, find }: { ids: string[]; chosen: Record<string, string>; set(v: Record<string, string>): void; find?: string; }) {
    const list = ids.map(id => [id, PARTS[id]] as const).filter(([, p]) => p), used = ids.some(id => chosen[id]);
    const [where, which] = find?.split("/") ?? [];
    return (
        <>
            {used && <div><button className="lunar-mini" onClick={() => set(Object.fromEntries(Object.entries(chosen).filter(([k]) => !ids.includes(k))))}>Put these back to normal</button></div>}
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

function IconArt({ id }: { id: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>();
    return <div ref={ref} className="lp-iconart" aria-hidden="true">{seen && <>
        <div className="lp-icons">{LINES.map((_, i) => <i key={i} style={iconStyle(i, id)} />)}</div>
        <div className="lp-states">{["", "over", "on", "off"].map(k => <span key={k} data-state={k || undefined}><i style={iconStyle(1, id, k === "on")} /></span>)}</div>
    </>}</div>;
}

export function IconsPage({ pack, setPack, find }: { pack: string; setPack(v: string): void; find?: string; }) {
    return (
        <>
            <div className="lunar-group">
                <header><h2>Icons</h2><p>For calls, the message box, your account and the top bar. Every pack has its own drawings, most of them by icon designers who share their work, named on each card. The row below shows a button resting, pointed at, switched on and unavailable. Fatal finds the buttons by their English names, so Discord has to be in English.</p></header>
                <Tiles
                    label="Icon pack" size="large" value={realPack(pack)} set={setPack} find={find}
                    list={[{ id: "", name: "Normal", about: "Discord's own icons", preview: <span className="lp-icons-own">No changes</span> }, ...Object.entries(PACKS).map(([id, [name, about, by]]) => ({ id, name, about: by === "Fatal" ? about : `${about}. By ${by}`, preview: <IconArt id={id} /> }))]}
                />
            </div>
            <OwnIcons />
        </>
    );
}
