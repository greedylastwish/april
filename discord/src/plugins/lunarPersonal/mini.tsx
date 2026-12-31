/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./mini.css";

import { LunarIcon } from "@components/lunar/icons";
import { frameElement } from "@plugins/lunarThemes/frames";
import { useEffect, useLayoutEffect, useRef, UserStore, useState } from "@webpack/common";

import { SECTIONS } from "./sections";

/** The four pages of the small Discord. Every part that can be styled is on one of them */
export const SCENES: Record<string, [name: string, icon: string]> = { main: ["Discord", "window"], message: ["Inside messages", "inbox"], over: ["Menus and pop-ups", "chevron"], people: ["Friends and calls", "person"] };
const OVER = new Set(["settings", "settingsMenu", "results"]);
export const sceneOf = (id: string) => { const area = SECTIONS[id]?.area ?? 0; return OVER.has(id) ? "over" : area === 3 ? id === "words" || id === "times" ? "main" : "message" : area === 4 ? "over" : area === 5 ? "people" : "main"; };
const NAMES: Record<string, string> = { faces: "Profile pictures" };
const nameOf = (id: string) => SECTIONS[id]?.name ?? NAMES[id] ?? id;

interface Mark { x: number; y: number; w: number; h: number; name: string; soft?: boolean; }
/** Red boxes around parts of the preview, measured from what's really there */
function useMarks(stage: { current: HTMLElement | null; }, lit: string[], near: string | undefined, scene: string) {
    const [marks, setMarks] = useState<Mark[]>([]);
    useLayoutEffect(() => {
        const box = stage.current;
        if (!box) return;
        const measure = () => {
            const home = box.getBoundingClientRect(), next: Mark[] = [];
            for (const [id, soft] of [...lit.map(id => [id, false] as const), ...near && !lit.includes(near) ? [[near, true] as const] : []]) {
                [...box.querySelectorAll<HTMLElement>(`[data-part~="${id}"]`)].slice(0, 6).forEach((el, i) => {
                    const r = el.getBoundingClientRect();
                    if (r.width) next.push({ x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height, name: i ? "" : nameOf(id), soft });
                });
            }
            setMarks(old => JSON.stringify(old) === JSON.stringify(next) ? old : next);
        };
        measure();
        // Styles and fonts land a moment later
        const late = [60, 260].map(t => setTimeout(measure, t)), watch = new ResizeObserver(measure);
        watch.observe(box);
        return () => { late.forEach(clearTimeout); watch.disconnect(); };
    });
    return marks;
}

function Panel({ part, className, frame, children }: { part: string; className: string; frame: string; children: any; }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const made = frame === "none" ? undefined : frameElement(frame);
        if (made) ref.current?.append(made);
        return () => made?.remove();
    }, [frame]);
    return <div ref={ref} data-part={part} className={`${className}${frame === "none" ? " lunar-live-still" : ""}`}>{children}</div>;
}
const Face = ({ url, hue = 0 }: { url?: string; hue?: number; }) => <i className="lunar-live-face" data-part="faces" style={url ? { backgroundImage: `url("${url}")` } : { filter: `hue-rotate(${hue}deg)` }} />;

/** A small Discord that uses the same styles as the real one. `lit` is outlined in red, and clicking a part gives you its name */
export function Mini({ frame, lit, near, scene: asked, pick }: { frame: string; lit: string[]; near?: string; scene?: string; pick?(id: string): void; }) {
    const stage = useRef<HTMLDivElement>(null), [scene, setScene] = useState(asked ?? "main"), [over, setOver] = useState<string>();
    useEffect(() => { if (asked) setScene(asked); }, [asked, lit.join()]);
    const marks = useMarks(stage, lit, over ?? near, scene);
    const me = UserStore.getCurrentUser() as any, name = me?.globalName ?? me?.username ?? "You", mine = me?.getAvatarURL?.(undefined, 64);
    const partOf = (e: any) => (e.target as Element).closest?.<HTMLElement>("[data-part]")?.dataset.part!.split(" ").find(p => SECTIONS[p]);
    const line = (id: string, who: string, text: any, extra: { className?: string; part?: string; hue?: number; } = {}) => (
        <li id={`chat-messages-lunar-${id}`} data-part={extra.part ?? "messages"} className={`lunar-live-message ${extra.className ?? ""}`}>
            <Face url={who === name ? mine : undefined} hue={extra.hue} />
            <div><header><b>{who}</b><time data-part="times">1:24 PM</time></header><div id={`message-content-lunar-${id}`} data-part="words">{text}</div></div>
        </li>
    );
    const inside = (part: string, body: any) => <li className="lunar-live-bit"><small>{nameOf(part)}</small>{body}</li>;

    return (
        <>
            <div className="lunar-mini-tabs" role="tablist" aria-label="Part of Discord in the preview">{Object.entries(SCENES).map(([id, [label, icon]]) => <button key={id} role="tab" aria-selected={scene === id} onClick={() => setScene(id)}><LunarIcon name={icon} size={15} />{label}</button>)}</div>
            <div
                ref={stage} className="lunar-live-stage lunar-mini-stage" data-scene={scene} data-pick={pick ? "" : undefined}
                onPointerMove={e => { const p = pick && partOf(e); if (p !== over) setOver(p || undefined); }} onPointerLeave={() => setOver(undefined)}
                onClick={e => { const p = partOf(e); if (p && pick) pick(p); }}
            >
                {scene === "main" && <>
                    <div className="lunar-mini-title" data-part="title"><span>Discord</span><u /><u /><u /></div>
                    <div className="lunar-mini-servers" data-part="servers"><i data-on /><span data-part="folders"><i /><i /><i /><i /></span><i>M<b data-part="pings">3</b></i><i>K</i><i>+</i></div>
                    <div className="lunar-mini-left">
                        <Panel part="channels" className="lunar-live-panel lunar-live-side" frame={frame}>
                            <small data-part="categories">TEXT CHANNELS</small>
                            <span className="lunar-live-row" data-part="rows"># welcome</span>
                            <span className="lunar-live-row" data-part="open" data-on># general</span>
                            <span className="lunar-mini-thread" data-part="threads">late night talks</span>
                            <span className="lunar-live-row" data-part="rows"># pictures</span>
                        </Panel>
                        <div className="lunar-live-panel lunar-live-still lunar-mini-account" data-part="account"><Face url={mine} /><span>{name}<small>Online</small></span><LunarIcon name="headphones" size={14} /><LunarIcon name="gear" size={14} /></div>
                    </div>
                    <Panel part="chat" className="lunar-live-panel lunar-live-chat" frame={frame}>
                        <div className="lunar-mini-head" data-part="header"><b># general</b><span data-part="search">Search</span></div>
                        <div className="lunar-mini-bar" data-part="bars">3 new messages since 1:20 PM</div>
                        <ul>
                            <li className="lunar-mini-day" data-part="days"><span>December 28</span></li>
                            {line("1", "Kaori", "did you see the new cursors?")}
                            {line("2", name, "yeah, the violin goes hard", { part: "messages pointed", className: "lunar-mini-pointed" })}
                            <li className="lunar-mini-day lunar-mini-fresh" data-part="fresh"><span>New</span></li>
                            {line("3", "Ryota", <><em>@{name}</em> you're up next</>, { part: "messages pinged", className: "lunar-mini-pinged", hue: 90 })}
                            {line("4", "Kaori", "this one was deleted", { className: "messagelogger-deleted" })}
                        </ul>
                        <div className="lunar-mini-reply" data-part="replying">Replying to <b>Ryota</b></div>
                        <Panel part="box" className="lunar-live-box" frame={frame}><span>Message #general</span><button className="lunar-button lunar-button-main" data-part="buttons" tabIndex={-1}>Send</button></Panel>
                        <div className="lunar-mini-typing" data-part="typing">Tsubaki is typing…</div>
                    </Panel>
                    <div className="lunar-live-panel lunar-live-still lunar-mini-members" data-part="members"><small>ONLINE, 3</small>{["Kaori", "Ryota", "Tsubaki"].map((n, i) => <span key={n} data-part="people"><Face hue={i * 90} />{n}</span>)}</div>
                </>}
                {scene === "message" && <div className="lunar-live-panel lunar-live-still lunar-mini-bits"><ul>
                    {inside("replies", <div data-part="replies" className="lunar-mini-replied">↱ <b>Kaori</b> what time?</div>)}
                    {inside("mentions", <p>ask <em data-part="mentions">@Ryota</em> about it</p>)}
                    {inside("links", <p>it's on <a data-part="links">rw-designer.com</a></p>)}
                    {inside("inline", <p>type <code data-part="inline">/help</code> first</p>)}
                    {inside("quotes", <blockquote data-part="quotes">see you at eight</blockquote>)}
                    {inside("spoilers", <p>he was <s data-part="spoilers">the ghost</s> all along</p>)}
                    {inside("code", <pre data-part="code">{"const late = true;\nsleep(late ? 4 : 8);"}</pre>)}
                    {inside("embeds", <div data-part="embeds" className="lunar-mini-embed"><small>Trailer</small><b>The Last Duel</b><i /></div>)}
                    {inside("pictures", <div data-part="pictures" className="lunar-mini-shot" />)}
                    {inside("stickers", <div data-part="stickers" className="lunar-mini-sticker"><LunarIcon name="star" size={34} /></div>)}
                    {inside("files", <div data-part="files" className="lunar-mini-file"><LunarIcon name="folder" size={18} /><span>notes.txt<small>2 KB</small></span></div>)}
                    {inside("sounds", <div data-part="sounds" className="lunar-mini-file"><LunarIcon name="play" size={18} /><u /></div>)}
                    {inside("polls", <div data-part="polls" className="lunar-mini-poll"><b>Movie night?</b><span style={{ "--w": "72%" } as any}>Friday</span><span style={{ "--w": "28%" } as any}>Sunday</span></div>)}
                    {inside("reactions", <p className="lunar-mini-reacts"><span data-part="reactions"><LunarIcon name="star" size={13} />4</span><span data-part="reactions"><LunarIcon name="paw" size={13} />2</span><span data-part="reactions mine" data-on><LunarIcon name="moon" size={13} />3</span></p>)}
                </ul></div>}
                {scene === "over" && <div className="lunar-mini-over">
                    <div><small>{nameOf("menus")}</small><div data-part="menus" className="lunar-mini-menu"><span data-part="choices">Reply</span><span data-part="choices" data-on>Copy text</span><span data-part="choices">Pin message</span></div></div>
                    <div><small>{nameOf("windows")}</small><div data-part="windows" className="lunar-mini-window"><b>Leave the server?</b><p>You can come back with an invite.</p><span data-part="fields">Say why, if you like</span><button className="lunar-button lunar-button-main" data-part="buttons" tabIndex={-1}>Leave</button></div></div>
                    <div><small>{nameOf("emoji")}</small><div data-part="emoji" className="lunar-mini-emoji">{["star", "moon", "paw", "face", "sparkle", "bell", "image", "lamp"].map(i => <LunarIcon key={i} name={i} size={18} />)}</div><small>{nameOf("tips")}</small><span data-part="tips" className="lunar-mini-tip">Mute</span></div>
                    <div><small>{nameOf("jump")}</small><div data-part="jump" className="lunar-mini-window"><span data-part="fields">Where would you like to go?</span><p># general</p></div><small>{nameOf("suggest")}</small><div data-part="suggest" className="lunar-mini-menu"><span data-on>@Kaori</span><span>@mina</span></div></div>
                    <div><small>{nameOf("notices")}</small><div data-part="notices" className="lunar-mini-file"><LunarIcon name="bell" size={18} /><span>Reminder<small>Drink some water</small></span></div><small>{nameOf("results")}</small><div data-part="results" className="lunar-mini-menu"><span>Kaori: the violin</span><span>Ryota: found it</span></div></div>
                    <div><small>{nameOf("settings")}</small><div data-part="settings" className="lunar-mini-settings"><span data-part="settingsMenu"><u data-on /><u /><u /><u /></span><span><b>My account</b><u /><u /></span></div></div>
                </div>}
                {scene === "people" && <div className="lunar-mini-folk">
                    <div className="lunar-live-panel lunar-live-still" data-part="friends"><small>ONLINE, 3</small>{["Kaori", "Ryota", "Tsubaki"].map((n, i) => <span key={n} data-part="friend"><Face hue={i * 90} /><span>{n}<small>{["Playing Roblox", "Idle", "Online"][i]}</small></span></span>)}</div>
                    <div className="lunar-live-panel lunar-live-still" data-part="active"><b>Active Now</b><span><Face /><span>Kaori<small>Listening to music</small></span></span></div>
                    <div className="lunar-mini-call" data-part="call">{[0, 90, 180].map(h => <span key={h} data-part="tiles"><Face hue={h} /></span>)}</div>
                </div>}
                <div className="lunar-marks" aria-hidden="true">{marks.map((m, i) => <i key={i} data-soft={m.soft || undefined} data-low={m.y < 20 || undefined} style={{ transform: `translate(${m.x - 3}px, ${m.y - 3}px)`, width: m.w + 6, height: m.h + 6 }}>{m.name && <b>{m.name}</b>}</i>)}</div>
            </div>
        </>
    );
}
