/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { finds } from "@utils/lunarSearch";
import { BuiltIn, LOOK_PLUGINS } from "@components/lunar/extras";
import { PluginCard } from "@components/settings/tabs/plugins/PluginCard";
import { promptToRestart } from "@utils/promptToRestart";
import * as DataStore from "@api/DataStore";
import { showIn } from "@utils/lunarScroll";
import { isPluginEnabled, plugins, startPlugin, stopPlugin } from "@api/PluginManager";
import { Settings, useSettings } from "@api/Settings";
import { FormSwitch } from "@components/FormSwitch";
import { ColorField, Range } from "@components/lunar/colors";
import { Picker } from "@components/lunar/picker";
import { addEntries, Entry } from "@components/lunar/finder";
import { LunarIcon } from "@components/lunar/icons";
import { usePlace } from "@components/lunar/places";
import { SettingsTab } from "@components/settings/tabs/BaseTab";
import { previewTrail, TRAILS } from "@plugins/cursorTrails";
import { PingOptions } from "@plugins/loudPings";
import { pair as gradientPair } from "@plugins/lunarLook";
import { frameElement, FRAMES } from "@plugins/lunarThemes/frames";
import { GROUPS, isLocked } from "@plugins/lunarThemes/groups";
import { Stage } from "@plugins/lunarThemes/stage";
import { byId } from "@plugins/lunarThemes/themes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { pictureUrl, usePictures } from "@plugins/lunarThemes/wall";
import { GARLANDS, garland, season } from "@plugins/seasonalDecor";
import { packArt, PACKS as CORNERS } from "@plugins/seasonalDecor/packs";
import { CARETS, demoType, TYPING } from "@plugins/typingAnimations";
import { accents } from "@utils/lunarRoot";
import { chooseFile } from "@utils/web";
import { showToast, useEffect, useRef, useState, UserStore } from "@webpack/common";

import { CLICKS, EXTRAS, FONT_KINDS, FONTS, FRAME_REACH, frameImage, LOOK_KINDS, PAIRS, PIC_FRAMES, PIECES, piecesOf, pointerImages, pointerOf, POINTERS, PRESETS, SHAPES, shapeOf } from "./choices";
import { IconsPage, PartsPage } from "./demos";
import { clean } from "./clean";
import { FOLLOW } from "./follow";
import { burstAt, copyLook, FILE, googleUrl, loadFile, PairPicker, roundness, TextColors, useLook } from "./index";
import { iconStyle, PACKS as ICONS, PARTS } from "./parts";
import { currentTheme } from "@plugins/lunarThemes";
import { BUBBLE_KEYS, bubbleOf, BUBBLES, USUAL } from "./bubbles";
import { MANAGE, PlaceBar } from "./manage";
import { ENTER, HOVER, MOVES, PRESS, TARGETS } from "./motion";
import { LivePreview } from "./preview";
import { SECTIONS } from "./sections";
import { SectionsPage } from "./sectionsPage";
import { Tile, Tiles, useActive, useSeen } from "./tiles";

// ---------- Previews ----------
const image = (css: string) => css.slice(0, css.lastIndexOf(")") + 1);

function TrailArt({ shape }: { shape: string; }) {
    const [ref, seen] = useSeen<HTMLCanvasElement>(), active = useActive(ref);
    const store = useSettings(["plugins.CursorTrails.*"]).plugins.CursorTrails as any;
    useEffect(() => {
        if (seen && ref.current) return previewTrail(ref.current, shape, active);
    }, [seen, active, shape, store.color, store.size, store.length, store.alpha, store.speed]);
    return <canvas ref={ref} width={300} height={192} aria-hidden="true" />;
}
function TypeArt({ effect }: { effect: string; }) {
    const ref = useRef<HTMLDivElement>(null), active = useActive(ref);
    useEffect(() => { if (active && ref.current) return demoType(ref.current, effect); }, [active]);
    return <div ref={ref} className="lp-type"><span>say it</span></div>;
}
function ClickArt({ kind }: { kind: string; }) {
    const ref = useRef<HTMLDivElement>(null), active = useActive(ref);
    useEffect(() => {
        const box = ref.current;
        if (!active || !box) return;
        const go = () => burstAt(box.clientWidth / 2, box.clientHeight / 2 - 4, kind, box, 0.95);
        go();
        const timer = setInterval(go, 900);
        return () => clearInterval(timer);
    }, [active]);
    // Before you point at it, the same burst stopped halfway
    useEffect(() => {
        const box = ref.current;
        if (!box) return;
        burstAt(box.clientWidth / 2, box.clientHeight / 2 - 4, kind, box, 0.8);
        const now = [...box.children].flatMap(c => c.getAnimations());
        now.forEach((a, i) => { a.pause(); a.currentTime = kind === "ring" ? 110 + i * 100 : kind === "pulse" ? 90 : kind === "ticks" ? 60 : 105; });
        return () => box.replaceChildren();
    }, []);
    useEffect(() => { if (active) [...ref.current!.children].forEach(c => c.getAnimations().some(a => a.playState === "paused") && c.remove()); }, [active]);
    return <div ref={ref} className="lp-click" aria-hidden="true" />;
}
function FrameArt({ name }: { name: string; }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => { ref.current?.replaceChildren(frameElement(name)); }, [name]);
    return <div ref={ref} className="lunar-frame-demo" />;
}
function GarlandArt({ kind }: { kind: string; }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => { ref.current?.replaceChildren(garland(kind, 8)); }, [kind]);
    return <div ref={ref} className="lp-garland" aria-hidden="true" />;
}
const CornerArt = ({ kind }: { kind: string; }) => <div className="lp-corner" aria-hidden="true">{[0, 1].map(i => <i key={i} style={{ mask: `${packArt(kind)} center / contain no-repeat` }} />)}</div>;

/** Profile pictures as the preview: yours, and two plain ones to show how the shape treats different pictures */
function picStyle(shape: string, frame: string, size: number, url?: string): any {
    const [a, b] = accents(), art = frameImage(frame, a, b), { radius, mask } = shapeOf(shape, !!art);
    return {
        width: size, height: size, ...url && { backgroundImage: `url("${url}")` }, borderRadius: mask ? 0 : radius,
        ...mask && { mask: `${mask} center / 100% 100% no-repeat` },
        ...art && { borderImage: `${art} 50% / 50% / ${size * FRAME_REACH}px stretch` }
    };
}

/** Turns a plugin and one of its settings on together */
function use(plugin: string, setting: string, value: string, off = "none") {
    const p = plugins[plugin], store = Settings.plugins[plugin] as any;
    const on = value !== off;
    if (on) store[setting] = value;
    store.enabled = on;
    if (p && on && !p.started) startPlugin(p);
    else if (p && !on && p.started) stopPlugin(p);
}

const MoveArt = ({ values }: { values: Record<string, any>; }) => { const h = HOVER[values.hoverButtons]?.[2](values.force / 100) ?? ""; return <div className="fatal-move" style={Object.fromEntries(h.split("; ").filter(r => /^(translate|scale|rotate|--)/.test(r)).map(r => { const at = r.indexOf(":"); return [`--m-${r.slice(0, at).replace("--", "")}`, r.slice(at + 1).trim()]; })) as any}><span>{ENTER[values.enter][0]}</span></div>; };
function EnterDemo({ way, time }: { way: string; time: number; }) {
    const ref = useRef<HTMLDivElement>(null), [n, again] = useState(0);
    useEffect(() => { const [, , from, ease] = ENTER[way] ?? ENTER[""]; if (from) ref.current?.animate([Object.fromEntries(from.split("; ").map(r => { const at = r.indexOf(":"); return [r.slice(0, at).replace(/-(\w)/g, (_, c) => c.toUpperCase()), r.slice(at + 1).trim()]; })), {}], { duration: time, easing: ease ?? "cubic-bezier(0.2, 0.9, 0.3, 1)" }); }, [way, time, n]);
    return <div className="fatal-enter-demo"><div ref={ref}><b>Mark as read</b><span>Mute channel</span><span>Copy link</span></div><button className="lunar-button" onClick={() => again(n + 1)}>Play it</button></div>;
}

// ---------- The menu on the left ----------
/** Icon, name, and what's inside. With more than one, they fold open one at a time */
const MENU: [icon: string, name: string, pages: [id: string, name: string, about: string, icon: string][]][] = [
    ["wand", "Whole looks", [["Whole looks", "Pick a look", "Everything at once, from 32 ready-made ones", "sparkle"], ["Share", "Share or import", "Your look as a code, or a friend's", "share"]]],
    ["palette", "Colors", [["Color palettes", "Colors", "Buttons, outlines, text and links", "palette"], ["Transparency", "See-through", "How much of the background shows", "window"], ["Bubbles", "Message bubbles", "The boxes around messages", "inbox"]]],
    ["type", "Text", [["Typography", "Fonts and size", "Fonts, pairs, spacing and your own file", "type"], ["Typing", "Typing animations", "How letters appear while you type", "sparkle"]]],
    ["panel", "Shape and layout", [["Outlines", "Corners and outlines", "Roundness, and the line around the panels", "panel"], ["Layouts", "Layout", "Where things are and how much room they get", "sliders"], ["Icons", "Icons", "Packs, and your own pictures for buttons, servers and channels", "puzzle"], ["Details", "Small details", "Dividers, badges, scrollbars, menus", "more"], ["Decorations", "Decorations", "Corners of the chat, and along the top", "sparkle"]]],
    ["brush", "Part by part", [["Parts", "Part by part", "One piece of Discord at a time", "brush"]]],
    ["face", "Pictures and pointer", [["Profile pictures", "Profile pictures", "Their shape and frame", "face"], ["Pointers", "Pointer", "Shape, color and size", "pointer"], ["Pointer effects", "Trails and clicks", "What follows the pointer", "sparkle"]]],
    ["calm", "Movement and pings", [["Motion", "Movement", "Speed, and calm mode", "calm"], ["Pings", "Pings and unread", "How loud they look", "bell"]]],
    ["sliders", "Hide, blur and more", [["Switches", "Hide, blur and extras", "Buttons you don't use, privacy and fun", "hidden"], ["Lists", "Names and lists", "Names, folders and the member list", "person"]]],
    ["undo", "Switching and undo", [["Places", "Looks for one server or chat", "A different look in every place you like", "home"], ["History", "Undo history", "Go back to any point", "undo"], ["By time", "Day, night and rotation", "Changes the look by itself", "moon"], ["Mix", "Mix and lock", "Something new, without losing what you like", "wand"], ["Setups", "Setups and saved pieces", "Look and plugins together, or only a part", "archive"]]]
];
const homeOf = (section: string) => MENU.find(m => m[2].some(p => p[0] === section)) ?? MENU[0];
/** What it's called, extra words to find it by, where it is, and the exact choice there */
type Hit = [name: string, words: string, section: string, find?: string];
const words = (r: Record<string, any>, section: string, kind: string, name = (v: any) => v[0] as string): Hit[] => Object.entries(r).map(([id, v]) => [name(v), kind, section, id]);
const INDEX = (): Hit[] => [
    ...PRESETS.map(([n, about]): Hit => [n, `whole look ${about}`, "Whole looks"]),
    ...Object.entries(PARTS).flatMap(([id, p]): Hit[] => [[p.title, `${p.about} ${p.page}`, p.page === "Layout" ? "Layouts" : "Details", `${id}/`], ...p.looks.map(([look, n, about]): Hit => [`${p.title}: ${n}`, about, p.page === "Layout" ? "Layouts" : "Details", `${id}/${look}`])]),
    ...words(ICONS, "Icons", "icon pack"), ...words(FRAMES, "Outlines", "panel outline border"), ...words(CORNERS, "Decorations", "corner ornament decoration"), ...words(GARLANDS, "Decorations", "garland hanging decoration"),
    ...words(SHAPES, "Profile pictures", "avatar picture shape", v => v.name), ...words(PIC_FRAMES, "Profile pictures", "avatar picture frame"), ...words(POINTERS, "Pointers", "cursor pointer mouse", v => v.name),
    ...TRAILS.map((t): Hit => [t.label, "cursor trail pointer mouse", "Pointer effects", t.value]), ...words(CLICKS, "Pointer effects", "click effect"), ...words(FOLLOW, "Pointer effects", "follows the pointer cursor"),
    ...TYPING.map((t): Hit => [t.name, "typing animation letters", "Typing", t.value]), ...Object.entries(CARETS).map(([id, n]): Hit => [n, "text cursor caret blinking typing", "Typing", id]), ...FONTS.map(([n, kind]): Hit => [n, `font typeface ${kind}`, "Typography"]),
    ...Object.values(EXTRAS).flatMap(([t, list]) => list.map(([, n, about]): Hit => [n, `${t} ${about}`, "Switches"])),
    ["A look for one server, channel or chat", "per server different theme dm place own look", "Places"], ["Undo history", "undo redo go back previous versions restore", "History"], ["Your own icons", "custom icon upload svg png picture button server folder channel pack", "Icons"], ["Day and night looks", "schedule automatic time rotate rotation", "By time"], ["Mix me a look", "random randomizer surprise shuffle roulette", "Mix"], ["Lock pieces", "keep protect overwrite", "Mix"], ["Setups", "profiles gaming work plugins preset manager", "Setups"], ["Saved pieces", "components part fonts only", "Setups"],
    ["How menus appear", "entrance animation popup transition", "Motion"], ["When you point at buttons", "hover animation effect", "Motion"], ["Pressing a button", "click press animation", "Motion"], ["When you right-click", "right click effect burst", "Pointer effects"],
    ["Clock in the title bar", "time", "Switches"], ["Calm mode", "stop animations motion", "Motion"], ["How fast menus open", "speed animation duration transition", "Motion"], ["New messages slide in", "animation entrance", "Motion"], ["Server icons lift", "animation hover", "Motion"], ["Light around what you point at", "hover edge", "Motion"], ...PAIRS.map(([n, h, b]): Hit => [`${n} fonts`, `font pair ${h} ${b}`, "Typography"]), ["Turn off all pointer effects", "disable cursor", "Pointer effects"], ["Roundness", "corners radius", "Outlines"], ["Message text size", "font bigger smaller", "Typography"], ["Gradient", "accent colors palette", "Color palettes"], ["Text color", "palette", "Color palettes"]
];

const KIND: Record<string, string> = { "icon pack": "A set of icons for calls, the message box and the top bar", "panel outline border": "An animated outline for the panels", "corner ornament decoration": "An ornament in the corners of the chat", "garland hanging decoration": "Hangs along the top of the window", "avatar picture shape": "A shape for profile pictures", "avatar picture frame": "A frame around profile pictures", "cursor pointer mouse": "A mouse pointer", "cursor trail pointer mouse": "A trail behind the pointer", "click effect": "What happens when you click", "follows the pointer cursor": "Follows the pointer around", "typing animation letters": "How letters appear while you type", "text cursor caret blinking typing": "The blinking line in the message box" };
addEntries(() => [
    ...Object.entries(SECTIONS).map(([id, x]): Entry => [`${x.name}: its own look`, "Color, gradient, texture, edge, shadow, corners and font of just that part", "Personalize, Part by part", { page: "lunar_personal", section: "Parts", find: id }, `${x.about} style element texture gradient shadow border font`]),
    ...INDEX().map(([n, w, section, find]): Entry => [n, KIND[w] ?? (w.startsWith("font typeface") ? "A font for all of Discord" : w[0].toUpperCase() + w.slice(1)), `Personalize, ${homeOf(section)[1]}`, { page: "lunar_personal", section, find, text: find ? undefined : n }, w]),
    ["Corners", "How round panels, buttons, menus, servers, folders and badges are", `Personalize, ${homeOf("Outlines")[1]}`, { page: "lunar_personal", section: "Outlines", text: "Roundness" }, "roundness radius round square folders badges"],
    ["Transparency", "Panels, message bubbles, outlines and the background, all in one place", `Personalize, ${homeOf("Transparency")[1]}`, { page: "lunar_personal", section: "Transparency" }, "transparent see-through opacity opaque solid clear glass translucent invisible fade alpha panels bubbles background"],
    ["Message bubbles", "How see-through, round and colored the boxes around messages are", `Personalize, ${homeOf("Bubbles")[1]}`, { page: "lunar_personal", section: "Bubbles" }, "chat bubble color edge round cards box background messages"],
    ["Outline thickness", "The line around the panels", `Personalize, ${homeOf("Outlines")[1]}`, { page: "lunar_personal", section: "Outlines", text: "Thickness" }, "border width"],
    ...LOOK_PLUGINS.filter(n => plugins[n]).map((n): Entry => [n.replace(/([a-z])([A-Z])/g, "$1 $2"), plugins[n].description, `Personalize, ${homeOf("Lists")[1]}`, { page: "lunar_personal", section: "Lists" }, "names folders members servers"]),
    ["Pointer size", "In pixels", `Personalize, ${homeOf("Pointers")[1]}`, { page: "lunar_personal", section: "Pointers", text: "Size" }, "cursor mouse bigger"],
    ["Share your look", "Copy everything as a code, or paste a friend's", `Personalize, ${homeOf("Share")[1]}`, { page: "lunar_personal", section: "Share" }, "import export code"]
]);

export function PersonalTab() {
    const s = useSettings(["plugins.LunarPersonal.*"]).plugins.LunarPersonal as any;
    const all = useSettings(["plugins.LunarThemes.*", "plugins.LunarLook.*", "plugins.CursorTrails.*", "plugins.TypingAnimations.*", "plugins.SeasonalDecor.*", "plugins.LoudPings.enabled" as any]).plugins as any;
    const { LunarThemes: themes, LunarLook: gradient, CursorTrails: trail, TypingAnimations: typing, SeasonalDecor: decor } = all;
    const [section, setSection] = useState("Whole looks");
    const [find, setFind] = useState<string>();
    const [sure, setSure] = useState(false), [shut, setShut] = useState(false);
    const top = useRef<HTMLDivElement>(null);
    usePictures();
    const go = (name: string, exact?: string) => {
        setSection(name);
        setShut(false);
        setFind(exact);
        if (!exact) showIn(top.current, "start");
    };
    usePlace("lunar_personal", p => { if (p.section) go(p.section, p.find); });
    const [, group, tabs] = homeOf(section), shown = shut ? "" : section;
    const body = (id: string, name: string) => <>
        <Page {...{ section: id, s, themes, gradient, trail, typing, decor, find, go }} />
        {OF[id] && <button className="lunar-mini lunar-studio-page" onClick={() => withUndo(`${name} is back to normal`, () => resetPage(id))}><LunarIcon name="undo" size={15} />Put this back to normal</button>}
    </>;

    return (
        <SettingsTab>
            <div ref={top} className="lunar-studio">
                <nav aria-label="Personalize">
                    {MENU.map(([icon, name, pages]) => <button key={name} aria-current={name === group ? "page" : undefined} onClick={() => go(pages[0][0])}><LunarIcon name={icon} size={18} />{name}</button>)}
                    <button className="lunar-studio-reset" onBlur={() => setSure(false)} onClick={() => { if (!sure) return setSure(true); setSure(false); withUndo("Everything in Personalize is back to normal", resetAll); }}><LunarIcon name={sure ? "warn" : "undo"} size={18} />{sure ? "Click again to reset" : "Reset all of this"}</button>
                </nav>
                <main>
                    {group !== "Switching and undo" && <PlaceBar />}
                    {tabs.some(([id]) => PREVIEWED.includes(id)) && PREVIEWED.includes(shown) && <LivePreview />}
                    {tabs.length === 1 ? body(section, group) : tabs.map(([id, name, about, icon]) => (
                        <section key={id} className="lunar-acc" data-open={id === shown || undefined}>
                            <button aria-expanded={id === shown} onClick={() => { setFind(undefined); setSection(id); setShut(id === shown); }}><LunarIcon name={icon} size={20} /><span>{name}<small>{about}</small></span><LunarIcon name="chevron" size={18} /></button>
                            {id === shown && <div>{body(id, name)}</div>}
                        </section>
                    ))}
                </main>
            </div>
        </SettingsTab>
    );
}

const PREVIEWED = ["Color palettes", "Typography", "Outlines", "Profile pictures", "Bubbles", "Transparency", "Parts"];
/** The settings on each page, for putting just that page back */
const OF: Record<string, Record<string, string[]>> = {
    "Color palettes": { LunarLook: ["colors", "customColors"], LunarThemes: ["textColor", "quietColor", "linkColor", "lineColors", "boxColors"] },
    Typography: { LunarPersonal: ["font", "fontFrom", "headFont", "fontWeight", "textSize", "lineGap", "letterGap", "chatWidth", "codeFont"] },
    Typing: { TypingAnimations: ["effect", "duration", "caret", "blink", "glide", "letters"] },
    Outlines: { LunarPersonal: ["corners", "round"], LunarThemes: ["frame", "frameSpeed", "frameWidth", "lineAlpha", "clear"], LunarLook: ["edge", "messageEdge"] },
    Transparency: { LunarPersonal: ["bubbleFill"], LunarThemes: ["clear", "lineAlpha", "dim"] }, Bubbles: { LunarPersonal: BUBBLE_KEYS }, Icons: { LunarPersonal: ["iconPack"] }, Decorations: { SeasonalDecor: ["corner", "kind", "cornerSize", "cornerAlpha", "corners"], LunarThemes: ["trim", "drift"] },
    "Profile pictures": { LunarPersonal: ["avatar", "avatarFrame"] }, Pointers: { LunarPersonal: ["cursor", "cursorFill", "cursorEdge", "cursorSize"] },
    "Pointer effects": { LunarPersonal: ["follow", "click", "clickRight", "noCursor"], CursorTrails: ["shape", "amount", "size", "length", "speed", "alpha", "color"] },
    Motion: { LunarPersonal: ["calm", "pace", "enter", "enterTime", "enterDelay", "hoverButtons", "hoverRows", "hoverServers", "hoverMessages", "pressed", "force"], LunarLook: ["entrance", "servers", "edgeSpeed"] }, Switches: { LunarPersonal: ["extras", "clock", "seconds", "quiet"] }
};
const usual = (o: any) => o.default ?? o.options?.find((x: any) => x.default)?.value;
function resetPage(section: string) {
    for (const [plugin, keys] of Object.entries(OF[section])) {
        const store = Settings.plugins[plugin] as any, def = (plugins[plugin]?.settings?.def ?? {}) as any;
        for (const k of keys) if (def[k]) store[k] = structuredClone(usual(def[k]));
        if (["CursorTrails", "TypingAnimations", "SeasonalDecor"].includes(plugin)) { store.enabled = false; if (plugins[plugin].started) stopPlugin(plugins[plugin]); }
    }
}
/** Puts every choice made here back to how a new copy of Fatal starts. The theme stays */
function resetAll() {
    const back = (plugin: string, keys?: string[]) => { const store = Settings.plugins[plugin] as any, def = (plugins[plugin].settings?.def ?? {}) as any; for (const k of keys ?? Object.keys(def)) if (def[k] && usual(def[k]) !== undefined) store[k] = structuredClone(usual(def[k])); };
    for (const name of ["LunarPersonal", "LunarLook", "LoudPings"]) if (plugins[name]) back(name);
    back("LunarThemes", ["frame", "frameSpeed", "frameWidth", "lineAlpha", "lineColors", "boxColors", "textColor", "quietColor", "linkColor", "clear", "layout", "drift", "trim", "fonts"]);
    for (const name of ["CursorTrails", "TypingAnimations", "SeasonalDecor"]) { Settings.plugins[name].enabled = false; if (plugins[name].started) stopPlugin(plugins[name]); }
}

const Group = ({ title, about, big, children }: { title: string; about?: string; big?: boolean; children?: any; }) => <section className="lunar-group" aria-label={title}><header>{big ? <h2>{title}</h2> : <h3>{title}</h3>}{about && <p>{about}</p>}</header>{children}</section>;
const Chips = ({ list, value, set }: { list: readonly (readonly [string, any])[]; value: any; set(v: any): void; }) => <div className="lunar-chips" style={{ margin: 0 }}>{list.map(([label, v]) => <button key={label} className="lunar-chip" aria-pressed={value === v} onClick={() => set(v)}>{label}</button>)}</div>;

function Page({ section, s, themes, gradient, trail, typing, decor, find, go }: any) {
    const [query, setQuery] = useState(""), [kind, setKind] = useState("All"), [keep, setKeep] = useState(Object.keys(PIECES)), [share, setShare] = useState(Object.keys(GROUPS)), [code, setCode] = useState(""), [open, setOpen] = useState("");
    const slider = (store: any, key: string, title: string, min: number, max: number, step: number, show: (v: number) => string, usual = 1) => <Range key={key} title={title} value={store[key] ?? usual} min={min} max={max} step={step} show={show} set={v => { store[key] = v; }} />;
    const on = (plugin: string, setting: string, store: any, usual: string) => !isPluginEnabled(plugin) || store.enabled === false ? "none" : store[setting] ?? usual;
    const percent = (v: number) => `${Math.round(v * 100)}%`;
    const def = (plugin: string, setting: string) => ((plugins[plugin]?.settings?.def as any)?.[setting]?.options ?? []) as { label: string; value: string; }[];

    const Manage = MANAGE[section];
    if (Manage) return <Manage />;
    if (section === "Whole looks") return (
        <Group big title="Whole looks" about="Each one sets the theme, panels, layout, font, icons, picture shape and frame, pointer, outline, trail, typing effect and decorations together. You can undo it, and change any single part afterwards.">
                <Chips list={["All", "Favorites", ...Object.keys(LOOK_KINDS)].map(k => [k, k] as const)} value={kind} set={setKind} />
                <div className="lp-take" role="group" aria-label="What to take from a look"><span>Take</span>{Object.entries(PIECES).map(([id, [name]]) => <button key={id} className="lunar-chip" aria-pressed={keep.includes(id)} onClick={() => setKeep(keep.includes(id) ? keep.filter(k => k !== id) : [...keep, id])}>{keep.includes(id) && <LunarIcon name="check" size={14} />}{name}</button>)}</div>
            <div className="lp-looks">
                {PRESETS.filter(([name]) => kind === "All" || kind === "Favorites" && themes.lookStars?.includes(name) || LOOK_KINDS[kind]?.includes(name)).map(([name, hint, values]) => {
                    const v = values.LunarPersonal, theme = byId(values.LunarThemes.theme), [a, b] = theme.accent, pointer = pointerOf(v.cursor), art = frameImage(v.avatarFrame, a, b), shape = shapeOf(v.avatar, !!art);
                    return (
                        <div key={name} className="fatal-look"><button aria-label={`Use the look ${name}`} disabled={!keep.length} onClick={() => withUndo(`Look changed to ${name}`, () => {
                            for (const [plugin, set] of Object.entries(piecesOf(values, keep))) Object.assign(Settings.plugins[plugin], Object.fromEntries(Object.entries(set).filter(([k]) => !isLocked(plugin, k))));
                            for (const plugin of ["CursorTrails", "TypingAnimations", "SeasonalDecor"]) { const p = plugins[plugin], want = Settings.plugins[plugin].enabled; if (want && !p.started) startPlugin(p); else if (!want && p.started) stopPlugin(p); }
                        })}>
                            <Stage theme={theme} mini layout={values.LunarThemes.layout} clear={themes.clear} picture={pictureUrl(theme.id, { ...themes, backdrop: "own" })} />
                            <div className="lp-chips" style={{ color: "var(--text-default)" }}>
                                {ICONS[v.iconPack] && [0, 1, 2, 11].map(i => <i key={i} style={iconStyle(i, v.iconPack)} />)}
                                <i className="lp-pic" style={{ ...picStyle(v.avatar, "none", 22), ...shape.radius && { borderRadius: shape.radius }, margin: "0 8px", background: `linear-gradient(135deg, ${a}, ${b})`, ...art && { borderImage: `${art} 50% / 50% / ${22 * FRAME_REACH}px stretch` } }} />
                                {pointer && <i className="lp-cur" style={{ backgroundImage: image(pointerImages(pointer[0], pointer[1])[0]) }} />}
                            </div>
                            <b style={v.font ? { fontFamily: `"${v.headFont || v.font}"` } : undefined}>{name}</b><small>{hint}</small>
                        </button>
                        <button className="fatal-star" aria-label={themes.lookStars?.includes(name) ? `Remove ${name} from favorites` : `Add ${name} to favorites`} aria-pressed={!!themes.lookStars?.includes(name)} onClick={() => { const now = themes.lookStars ?? []; themes.lookStars = now.includes(name) ? now.filter((n: string) => n !== name) : [...now, name]; }}><LunarIcon name="star" size={16} /></button>
                        </div>
                    );
                })}
            </div>
        </Group>
    );
    if (section === "Share") return (<>
        <Group big title="Share your look" about="Copies your theme, colors, font, packs and pointer as a code. Your own pictures and font files stay with you.">
            <div className="lunar-wall-link">
                <input className="lunar-input" aria-label="Look code" placeholder="Paste a friend's code" value={code} onChange={e => setCode(e.currentTarget.value)} />
                <button className="lunar-button" disabled={!code.trim() || !share.length} onClick={() => { if (useLook(code, share)) setCode(""); }}>Use it</button>
                <button className="lunar-button lunar-button-main" disabled={!share.length} onClick={() => copyLook(share)}>Copy mine</button>
            </div>
            <div className="lp-take" role="group" aria-label="What to copy or use"><span>Only</span>{Object.entries(GROUPS).map(([id, [name]]) => <button key={id} className="lunar-chip" aria-pressed={share.includes(id)} onClick={() => setShare(share.includes(id) ? share.filter(k => k !== id) : [...share, id])}>{share.includes(id) && <LunarIcon name="check" size={14} />}{name}</button>)}</div>
        </Group>
    </>);
    if (section === "Color palettes") return (
        <>
            <Group big title="Color palettes" about="Two to six colors, used for buttons, outlines, icons, trails and frames. More than two show in the outlines.">
                <PairPicker value={gradient.colors === "theme" ? "theme" : gradientPair().join(", ")} set={v => { if (v !== "theme") gradient.customColors = v; gradient.colors = v === "theme" ? "theme" : "custom"; }} options={[["theme", "Match each theme"]]} vars={([a, b, c, ...more]) => ({ "--lunar-stops": [a, b, c, ...more].filter(Boolean).join(", "), "--lunar-a": a, "--lunar-b": b, ...c && { "--lunar-c": c } })} />
            </Group>
            <Group title="Text" about="Names with their own colors or gradients stay as they are."><TextColors store={themes} /></Group>
            <Group title="Panel outlines"><PairPicker value={themes.lineColors ?? ""} set={v => { themes.lineColors = v; }} options={[["", "Same as my palette"], ["theme", "Match each theme"]]} vars={([a, b, c, ...more]) => ({ "--lunar-line-stops": [a, b, c, ...more].filter(Boolean).join(", "), "--lunar-line-a": a, "--lunar-line-b": b, "--lunar-line-c": c ?? b })} /></Group>
            <Group title="Message box outline"><PairPicker value={themes.boxColors ?? ""} set={v => { themes.boxColors = v; }} options={[["", "Same as the panels"], ["theme", "Match each theme"]]} vars={([a, b, c, ...more]) => ({ "--lunar-box-stops": [a, b, c, ...more].filter(Boolean).join(", "), "--lunar-box-a": a, "--lunar-box-b": b, "--lunar-box-c": c ?? b })} /></Group>
        </>
    );
    if (section === "Typography") {
        const f = query.trim(), current = clean(s.font);
        const ownFont = async () => {
            const file = await chooseFile(".ttf,.otf,.woff,.woff2");
            if (!file) return;
            try {
                await new FontFace("Lunar Test", await file.arrayBuffer()).load();
            } catch {
                return showToast({ text: "That file isn't a font Discord can read", variant: "critical" });
            }
            await DataStore.set(FILE, new Blob([file]));
            await loadFile();
            s.fontFrom = "file";
            s.font = "Lunar Own Font";
        };
        return (
            <>
                <link rel="stylesheet" href={googleUrl(FONTS.filter(x => x[2]).map(x => x[0]).concat("Nunito"))} />
                <Group big title="Typography" about="Every name below is set in its own font. All but the Windows ones come from Google Fonts.">
                    <div className="lunar-font-sample">The quick brown fox jumps over 13 lazy dogs. Good night, moon!</div>
                    <div className="lunar-wall-link">
                        <input className="lunar-input" aria-label="Find a font" placeholder="Search, or type the name of any font on your PC" value={query} onChange={e => setQuery(e.currentTarget.value)} />
                        <button className="lunar-button" disabled={!clean(query)} onClick={() => { s.fontFrom = "pc"; s.font = clean(query); }}>Use it from my PC</button>
                        <button className="lunar-button" disabled={!clean(query)} onClick={() => { s.fontFrom = "web"; s.font = clean(query); }}>From Google Fonts</button>
                    </div>
                    <Chips list={["All", ...FONT_KINDS].map(k => [k, k] as const)} value={kind} set={setKind} />
                    <div className="lunar-fonts">
                        <button aria-pressed={!current} onClick={() => { s.font = ""; }}><b>Theme's own</b><small>Changes with the theme</small></button>
                        <button aria-pressed={s.fontFrom === "file" && !!current} onClick={ownFont}><b>A font file</b><small>TTF, OTF or WOFF</small></button>
                        {FONTS.filter(([n, k]) => (kind === "All" || k === kind) && (!f || finds(`${n} ${k}`, f))).map(([name, k, web]) => <button key={name} aria-pressed={current === name} style={{ fontFamily: `"${name}"` }} onClick={() => { s.fontFrom = web ? "web" : "pc"; s.font = name; }}><b>{name}</b><small>{k}</small></button>)}
                    </div>
                </Group>
                <Group title="Pairs" about="One font for headings, another for everything you read. Picking a single font above keeps your heading font.">
                    <div className="lunar-fontpairs">{PAIRS.map(([name, head, body, about]) => (
                        <button key={name} aria-pressed={current === body && s.headFont === head} onClick={() => { s.fontFrom = "web"; s.font = body; s.headFont = head; }}><b style={{ fontFamily: `"${head}"` }}>{name}</b><span style={{ fontFamily: `"${body}"` }}>{about}</span><small>{head} and {body}</small></button>
                    ))}</div>
                    {!!s.headFont && <div><button className="lunar-mini" onClick={() => { s.headFont = ""; }}>Use one font for everything</button></div>}
                </Group>
                <Group title="Size and spacing" about="Of messages.">
                    <Chips list={[["Normal weight", 0], ["Light", 300], ["Medium", 500], ["Bold", 700]]} value={s.fontWeight} set={v => { s.fontWeight = v; }} />
                    {slider(s, "textSize", "Text size", 80, 160, 5, v => `${v}%`)}
                    {slider(s, "lineGap", "Space between lines", 80, 180, 5, v => `${v}%`)}
                    {slider(s, "letterGap", "Space between letters", -4, 16, 1, v => v ? `${v > 0 ? "+" : ""}${v}` : "Normal")}
                    {slider(s, "chatWidth", "Widest messages can be", 0, 1600, 100, v => v ? `${v} px, centered` : "No limit")}
                </Group>
                <Group title="Font for code"><div className="lunar-chips" style={{ margin: 0 }}>{["", "JetBrains Mono", "Fira Code", "Space Mono", "VT323", "Pixelify Sans", "Consolas"].map(name => <button key={name} className="lunar-chip" aria-pressed={s.codeFont === name} style={name ? { fontFamily: `"${name}"` } : undefined} onClick={() => { s.codeFont = name; }}>{name || "Normal"}</button>)}</div></Group>
            </>
        );
    }
    if (section === "Layouts" || section === "Details") return <PartsPage page={section === "Layouts" ? "Layout" : "Details"} chosen={s.parts ?? {}} set={v => { s.parts = v; }} find={find} />;
    if (section === "Parts") return <SectionsPage styles={s.sections ?? {}} set={v => { s.sections = v; }} find={find} />;
    if (section === "Icons") return <IconsPage pack={s.iconPack ?? ""} setPack={v => { s.iconPack = v; }} find={find} />;
    const layout = themes.layout && themes.layout !== "theme" ? themes.layout : currentTheme()?.layout, boxes = bubbleOf(s, layout);
    const through = (v: number) => v === 0 ? "Solid" : v === 100 ? "Fully see-through" : `${v}%`;
    /** Kept as how solid they are. Every slider about this goes the same way, with see-through on the right */
    const bubbleClear = (title = "How see-through they are") => boxes !== "none" && <Range key="bubbleClear" title={title} value={100 - (s.bubbleFill >= 0 ? s.bubbleFill : USUAL[boxes].bubbleFill)} min={0} max={100} step={1} show={through} set={v => { s.bubbleFill = 100 - v; }} />;
    if (section === "Transparency") return (
        <>
            <Group big title="Transparency" about="How much of your background shows through each part. Further right is more see-through.">
                {slider(themes, "clear", "Panels: chat, channels and members", 0, 100, 1, through, 82)}
                {bubbleClear("Message bubbles")}
                {boxes === "none" && <div className="lunar-tip">There are no boxes around messages right now. <button className="lunar-chip" onClick={() => { s.bubble = "card"; }}>Turn them on</button></div>}
                <Range title="Outlines around panels" value={100 - (themes.lineAlpha ?? 100)} min={0} max={90} step={5} show={through} set={v => { themes.lineAlpha = 100 - v; }} />
            </Group>
            <Group title="Background" about="Darker makes text easier to read when a lot shows through.">
                {slider(themes, "dim", "Darken the background", 0, 90, 5, v => v ? `${v}%` : "Not at all", 0)}
            </Group>
            <div><button className="lunar-mini" onClick={() => go("Bubbles")}>Bubble color, edge and shape</button></div>
        </>
    );
    if (section === "Bubbles") {
        const own = (key: keyof typeof USUAL.card, title: string, max: number, show: (v: number) => string) => boxes !== "none" && <Range key={key} title={title} value={s[key] >= 0 ? s[key] : USUAL[boxes][key]} min={0} max={max} step={1} show={show} set={v => { s[key] = v; }} />;
        const color = (key: "bubbleColor" | "bubbleLineColor", label: string, usual: string) => (
            <ColorField
                key={key} label={label} about={s[key] ? "Your color" : "Follows the theme"} value={s[key] || usual} open={open === key} onOpen={o => setOpen(o ? key : "")}
                live={() => { }} set={hex => { s[key] = hex; }} reset={() => { s[key] = ""; }} extra={!!s[key] && <button className="lunar-mini" onClick={() => { s[key] = ""; }}>Theme's own</button>}
            />
        );
        return (
            <>
                <Group big title="Message bubbles" about="The boxes around messages in chat. Pings and deleted messages keep the color that marks them.">
                    <Chips list={BUBBLES} value={s.bubble ?? ""} set={v => { s.bubble = v; }} />
                    {boxes === "none" && <p className="lunar-empty">{s.bubble === "none" ? "There are no boxes around messages." : "Your theme has no boxes around messages. Pick a kind above to get them."}</p>}
                    {bubbleClear()}
                    {own("bubbleRound", "Roundness", 40, v => `${v} px`)}
                </Group>
                {boxes !== "none" && <Group title="Color">{color("bubbleColor", "Bubble", currentTheme()?.surface[0] ?? "#111111")}</Group>}
                {boxes !== "none" && <Group title="Edge">
                    {own("bubbleLine", "How strong it is", 100, v => v ? `${v}%` : "None")}
                    {own("bubbleWidth", "Thickness", 5, v => v ? `${v} px` : "None")}
                    {color("bubbleLineColor", "Edge", gradientPair()[0])}
                </Group>}
                {boxes !== "none" && <Group title="Space">
                    {own("bubblePad", "Inside each one", 24, v => `${v} px`)}
                    {own("bubbleGap", "Between them", 24, v => `${v} px`)}
                </Group>}
            </>
        );
    }
    if (section === "Lists") return (
        <Group big title="Names and lists" about="Small changes to names, folders, servers and the member list. Some need a restart.">
            <div className="lunar-look-cards">{LOOK_PLUGINS.filter(n => plugins[n]).map(n => <PluginCard key={n} plugin={plugins[n]} disabled={false} onRestartNeeded={() => promptToRestart("relaunch")} />)}</div>
        </Group>
    );
    if (section === "Pings") return (
        <Group big title="Pings and unread" about="Makes them hard to miss. Muted servers and channels stay quiet.">
            {isPluginEnabled("LoudPings") ? <PingOptions /> : <div><button className="lunar-button lunar-button-main" onClick={() => { Settings.plugins.LoudPings.enabled = true; startPlugin(plugins.LoudPings); }}>Turn on loud pings</button></div>}
        </Group>
    );
    if (section === "Motion") return (
        <>
            <Group big title="Movement" about="Everything Fatal animates, in one place. Windows' own setting for fewer animations is always respected.">
                <FormSwitch title="Calm mode" description="Nothing of Fatal's moves. Also the lightest way to run it" value={!!s.calm} hideBorder onChange={v => { s.calm = v; }} />
                <div><b className="lunar-label">How fast menus open</b><Chips list={[["At once", 0], ["Quick", 60], ["Normal", 100], ["Slow", 200]]} value={s.pace ?? 100} set={v => { s.pace = v; }} /></div>
            </Group>
            <Group title="Sets" about="Movement that goes together. Change any part of it below.">
                <Tiles label="Sets" size="small" value={Object.keys(MOVES).find(n => Object.entries(MOVES[n][1]).every(([k, v]) => (s[k] ?? "") === v)) ?? ""} find={find} set={n => withUndo(`Movement set to ${n}`, () => { for (const [k, v] of Object.entries(MOVES[n][1])) s[k] = v; })} list={Object.entries(MOVES).map(([id, [about]]): Tile => ({ id, name: id, about, preview: <MoveArt values={MOVES[id][1]} /> }))} />
            </Group>
            <Group title="How menus and windows appear" about="Right-click menus, tooltips, dropdowns and small windows.">
                <Chips list={Object.entries(ENTER).map(([k, v]) => [v[0], k] as const)} value={s.enter ?? ""} set={v => { s.enter = v; }} />
                {!!s.enter && <>{slider(s, "enterTime", "How long it takes", 60, 900, 20, v => `${v} ms`, 180)}{slider(s, "enterDelay", "Wait before that", 0, 400, 20, v => v ? `${v} ms` : "None", 0)}<div><b className="lunar-label">Try it</b><EnterDemo way={s.enter} time={s.enterTime ?? 180} /></div></>}
            </Group>
            <Group title="When you point at things" about="Each kind has its own. For a single part of Discord, see Part by part.">
                {Object.entries(TARGETS).map(([key, [name, about]]) => <label key={key} className="lunar-field"><span>{name}<small>{about}</small></span><Picker label={name} options={Object.entries(HOVER).map(([k, v]) => ({ label: v[0], value: k, hint: v[1] }))} value={s[key] ?? ""} set={v => { s[key] = v; }} /></label>)}
                <label className="lunar-field"><span>Pressing a button<small>While you hold it down</small></span><Picker label="Pressing a button" options={Object.entries(PRESS).map(([k, v]) => ({ label: v[0], value: k }))} value={s.pressed ?? ""} set={v => { s.pressed = v; }} /></label>
                {slider(s, "force", "How strong", 20, 250, 10, v => `${v}%`, 100)}
            </Group>
            <Group title="In the chat and lists">
                {([["entrance", "New messages slide in"], ["servers", "Server icons lift when you point at them"]] as const).map(([key, title]) => <FormSwitch key={key} title={title} value={gradient[key] ?? true} hideBorder onChange={v => { gradient[key] = v; }} />)}
                {slider(gradient, "edgeSpeed", "Light around what you point at, seconds for one lap", 1, 8, 0.5, v => `${v} s`, 3)}
            </Group>
            <Group title="Around the panels" about="Which outline runs there is under Corners and outlines.">
                {slider(themes, "frameSpeed", "Seconds for one round of the outline", 2, 20, 1, v => `${v}`, 6)}
                <div><b className="lunar-label">Things that drift by</b><Chips list={[["None", "none"], ["A few", "few"], ["Lots", "lots"]]} value={themes.drift ?? "few"} set={v => { themes.drift = v; }} /></div>
            </Group>
        </>
    );
    if (section === "Outlines") return (
        <>
            <Group big title="Corners" about="One slider for everything: panels, buttons, menus, profiles, servers, folders, badges and pictures in chat.">
                <Range title="Roundness" value={Math.max(0, roundness())} min={0} max={40} show={v => roundness() < 0 && !v ? "Whatever suits the theme" : !v ? "Square" : `${v} px`} set={v => { s.round = v; }} />
                <Chips list={[["Theme's own", -1], ["Square", 0], ["Slightly round", 10], ["Round", 22], ["Very round", 40]]} value={roundness()} set={r => { s.round = r; if (r < 0) s.corners = "theme"; }} />
            </Group>
            <Group title="Outlines" about="The line around the channel list, the chat and the message box.">
                {s.calm && <div className="lunar-tip">Calm mode is on, so outlines hold still. <button className="lunar-chip" onClick={() => { s.calm = false; }}>Turn it off</button></div>}
                <Tiles label="Outline" value={themes.frame ?? "orbit"} find={find} set={v => { themes.frame = v; }} list={Object.entries({ none: ["None", 0] as [string, number], ...FRAMES }).map(([id, [name]]) => ({ id, name, preview: <FrameArt name={id} /> }))} />
                {slider(themes, "frameSpeed", "Seconds for one round", 2, 20, 1, v => `${v}`, 6)}
                {slider(themes, "frameWidth", "Thickness", 1, 6, 0.5, v => `${v} px`, 2)}
                {slider(themes, "lineAlpha", "How solid they are", 10, 100, 5, v => `${v}%`, 100)}
                {slider(themes, "clear", "How clear the panels are", 0, 100, 2, v => `${v}%`, 82)}
            </Group>
            <Group title="Light when you point at something">
                <label className="lunar-field"><span>Rows, buttons and menus<small>A light that runs around whatever is under your pointer</small></span><Picker label="Light on rows" options={def("LunarLook", "edge")} value={gradient.edge ?? "theme"} set={v => { gradient.edge = v; }} /></label>
                <label className="lunar-field"><span>Messages<small>The same, for messages in chat</small></span><Picker label="Light on messages" options={def("LunarLook", "messageEdge")} value={gradient.messageEdge ?? "theme"} set={v => { gradient.messageEdge = v; }} /></label>
            </Group>
        </>
    );
    if (section === "Decorations") {
        const corner = isPluginEnabled("SeasonalDecor") ? decor.corner ?? "none" : "none", top = isPluginEnabled("SeasonalDecor") ? decor.kind ?? "auto" : "none";
        const set = (key: string, v: string) => {
            const other = key === "corner" ? top : corner;
            // Turning the plugin on for one shouldn't bring the other along
            if (!isPluginEnabled("SeasonalDecor")) decor[key === "corner" ? "kind" : "corner"] = "none";
            decor[key] = v;
            use("SeasonalDecor", key, v !== "none" || other !== "none" ? v : "none", v === "none" && other === "none" ? "none" : "\0");
        };
        return (
            <>
                <Group big title="Corner ornaments" about="They sit behind the text of the chat, in your colors, so they never cover a message.">
                    <Tiles label="Corner ornaments" value={corner} find={find} set={v => set("corner", v)} list={[{ id: "none", name: "None", about: "Plain corners", preview: null }, ...Object.entries(CORNERS).map(([id, [name, about]]): Tile => ({ id, name, about, preview: <CornerArt kind={id} /> }))]} />
                    {corner !== "none" && <>
                        {slider(decor, "cornerSize", "Size", 60, 260, 10, v => `${v} px`, 140)}
                        {slider(decor, "cornerAlpha", "How visible", 10, 100, 5, v => `${v}%`, 45)}
                        <Chips list={[["All four", "all"], ["Top two", "top"], ["Two across from each other", "cross"]]} value={decor.corners ?? "all"} set={v => { decor.corners = v; }} />
                    </>}
                </Group>
                <Group title="Along the top of the window" about="Strung across the title bar. It leaves room for the window buttons.">
                    <Tiles label="Garland" value={top} find={find} set={v => set("kind", v)} list={[{ id: "none", name: "Nothing", preview: null }, { id: "auto", name: "With the seasons", about: "Fairy lights now, blossoms in spring", preview: <GarlandArt kind={season()} /> }, ...Object.entries(GARLANDS).map(([id, [name]]): Tile => ({ id, name, preview: <GarlandArt kind={id} /> }))]} />
                </Group>
                <Group title="Along the top of the chat, and floating things" about="Icicles, lace, thorns and what drifts by belong to the theme.">
                    <FormSwitch title="Theme's edge on the chat" value={themes.trim ?? true} hideBorder onChange={v => { themes.trim = v; }} />
                    <Chips list={[["A few floating things", "few"], ["Lots", "lots"], ["None", "none"]]} value={themes.drift ?? "few"} set={v => { themes.drift = v; }} />
                </Group>
            </>
        );
    }
    if (section === "Profile pictures") {
        const me = (UserStore.getCurrentUser() as any)?.getAvatarURL?.(undefined, 128);
        const faces = [me, pictureUrl("lilypond", { ...themes, backdrop: "own" }), pictureUrl("letterwriter", { ...themes, backdrop: "own" })];
        return (
            <>
                <Group big title="Shape" about="Every shape keeps the middle of the picture and never stretches it. The number is how much of the original picture stays visible. Discord's own circle keeps 79%.">
                    <Tiles label="Picture shape" size="large" value={s.avatar} find={find} set={v => { s.avatar = v; }} list={Object.entries(SHAPES).map(([id, { name, about, keeps }]) => ({ id, name: `${name}, ${keeps}%`, about, preview: <div className="lp-pics">{faces.map((f, i) => <i key={i} className="lp-pic" style={picStyle(id, "none", 50, f)} />)}</div> }))} />
                </Group>
                <Group title="Frame" about="Drawn outside the picture in your colors, on messages in chat. Nothing covers the picture itself. Cut and wavy shapes use their closest round corner while a frame is on.">
                    <Tiles label="Picture frame" size="small" value={s.avatarFrame ?? "none"} find={find} set={v => { s.avatarFrame = v; }} list={Object.entries(PIC_FRAMES).map(([id, [name, about]]) => ({ id, name, about, preview: <i className="lp-pic" style={picStyle(s.avatar, id, 42, me)} /> }))} />
                </Group>
            </>
        );
    }
    const off = s.noCursor && <div className="lunar-tip" role="status">All pointer effects are switched off. <button className="lunar-chip" onClick={() => { s.noCursor = false; }}>Turn them back on</button></div>;
    if (section === "Pointers") {
        const now = pointerOf(s.cursor), id = now ? Object.keys(POINTERS).find(k => POINTERS[k] === now[0])! : "normal";
        return (
            <Group big title="Pointers" about="The first picture is the normal pointer, the second is what you see over anything you can click. Point at one to try it.">
                {off}
                <ColorField label="Color" about={s.cursorFill ? "For any pointer you pick" : "Each pointer's own"} value={s.cursorFill || now?.[1] || now?.[0].fill || "#ffffff"} open={open === "fill"} onOpen={o => setOpen(o ? "fill" : "")} set={v => { s.cursorFill = v; }} reset={() => { s.cursorFill = ""; }} />
                <ColorField label="Outline" about="Keep it far from the main color, so you can see it on light and dark" value={s.cursorEdge || "#17181f"} open={open === "edge"} onOpen={o => setOpen(o ? "edge" : "")} set={v => { s.cursorEdge = v; }} reset={() => { s.cursorEdge = ""; }} />
                {slider(s, "cursorSize", "Size", 20, 64, 2, v => `${v} px`, 32)}
                <Tiles label="Pointer" value={id} find={find} set={v => { s.cursor = v; if (v !== "normal") s.noCursor = false; }} list={[{ id: "normal", name: "Normal", about: "Windows' own", preview: <span className="lp-icons-own">No changes</span> }, ...Object.entries(POINTERS).map(([key, p]): Tile => { const art = pointerImages(p, s.cursorFill || undefined, s.cursorEdge || undefined, 38); return { id: key, name: p.name, about: p.about, group: p.kind, style: { cursor: `${art[0]}, pointer` }, preview: <div className="lp-cursor">{art.map(a => <i key={a} style={{ backgroundImage: image(a) }} />)}</div> }; })]} />
            </Group>
        );
    }
    if (section === "Pointer effects") {
        const shape = on("CursorTrails", "shape", trail, "sparkle"), own = (trail.color ?? "").match(/#[\da-f]{6}/i)?.[0];
        return (
            <>
                <Group big title="Pointer effects" about="Nothing runs while your mouse is still, and none of it gets in the way of clicking, dragging or selecting text.">
                    <FormSwitch title="Turn off all pointer effects" description="Pointer, trail, follower and clicks, all at once. The command menu can do this too, with Ctrl+Shift+E" value={!!s.noCursor} hideBorder onChange={v => { s.noCursor = v; }} />
                </Group>
                <Group title="Trail" about="Point at one to see it move.">
                    <Tiles label="Trail" value={shape} find={find} set={v => use("CursorTrails", "shape", v)} list={[{ id: "none", name: "No trail", preview: null }, ...TRAILS.map(({ label, value }): Tile => ({ id: value, name: label, preview: <TrailArt shape={value} /> }))]} />
                    {shape !== "none" && <>
                        {slider(trail, "length", "Length and fade time", 0.3, 2.5, 0.1, percent)}
                        {slider(trail, "amount", "Density", 1, 5, 1, v => ["Sparse", "Light", "Normal", "Close", "Dense"][Math.round(v) - 1], 3)}
                        {slider(trail, "size", "Size", 0.4, 2, 0.1, percent)}
                        {slider(trail, "speed", "Drift speed", 0, 2.5, 0.1, percent)}
                        {slider(trail, "alpha", "How solid", 10, 100, 5, v => `${v}%`, 100)}
                        <ColorField label="Color" about={own ? "Your own color" : "Follows your palette"} value={own ?? accents()[0]} open={open === "trail"} onOpen={o => setOpen(o ? "trail" : "")} set={v => { trail.color = v; }} reset={() => { trail.color = ""; }} />
                    </>}
                </Group>
                <Group title="Following the pointer"><Tiles label="Follower" value={s.follow ?? "none"} find={find} set={v => { s.follow = v; }} list={Object.entries(FOLLOW).map(([id, [name, about]]) => ({ id, name, about, preview: id === "none" ? null : <div className="lp-follow" aria-hidden="true"><span>Link</span><div className="lunar-follow" data-kind={id}><i /></div><div className="lunar-follow" data-kind={id} data-over=""><i /></div></div> }))} /></Group>
                <Group title="When you right-click"><Chips list={[["Nothing", "none"], ...Object.entries(CLICKS).map(([id, [name]]) => [name, id] as const)]} value={s.clickRight ?? "none"} set={v => { s.clickRight = v; }} /></Group>
                <Group title="When you click"><Tiles label="Click effect" size="small" value={CLICKS[s.click] ? s.click : "none"} find={find} set={v => { s.click = v; }} list={[{ id: "none", name: "Nothing", preview: null }, ...Object.entries(CLICKS).map(([id, [name]]): Tile => ({ id, name, preview: <ClickArt kind={id} /> }))]} /></Group>
            </>
        );
    }
    if (section === "Typing") {
        const letters = on("TypingAnimations", "effect", typing, "fade");
        return (
            <>
                <Group big title="Typing animations" about="They only draw over the message box for a moment. What you type is never held up or changed. Point at one to see it.">
                    <Tiles label="Typing animation" value={letters !== "none" && typing.letters === false ? "none" : letters} find={find} set={v => { if (v === "none" && (typing.caret ?? "none") !== "none") typing.letters = false; else { typing.letters = true; use("TypingAnimations", "effect", v); } }} list={[{ id: "none", name: "None", about: "Letters just appear", preview: <div className="lp-type"><span>say it</span></div> }, ...TYPING.map((t): Tile => ({ id: t.value, name: t.name, about: t.about, preview: <TypeArt effect={t.value} /> }))]} />
                    {letters !== "none" && slider(typing, "duration", "How long each one lasts", 150, 1200, 50, v => `${v} ms`, 600)}
                </Group>
                <Group title="Text cursor" about="The blinking line in the message box. Yours glides to the next letter instead of jumping.">
                    <Tiles label="Text cursor" size="small" value={isPluginEnabled("TypingAnimations") ? typing.caret ?? "none" : "none"} find={find} set={v => { if (v !== "none" && !isPluginEnabled("TypingAnimations")) { typing.letters = false; use("TypingAnimations", "caret", v, "\0"); } else typing.caret = v; }} list={[{ id: "none", name: "Discord's own", preview: <div className="lp-caret">moon<div className="lunar-caret lunar-caret-line" style={{ filter: "grayscale(1)" }} /></div> }, ...Object.entries(CARETS).map(([id, name]): Tile => ({ id, name, preview: <div className="lp-caret">moon<div className={`lunar-caret lunar-caret-${id}`} /></div> }))]} />
                    <label className="lunar-field"><span>Blinking<small>It holds still while you type</small></span><Picker label="Blinking" options={def("TypingAnimations", "blink")} value={typing.blink ?? "smooth"} set={v => { typing.blink = v; }} /></label>
                    {slider(typing, "glide", "Glide time", 0, 200, 10, v => v ? `${v} ms` : "Jumps", 90)}
                </Group>
            </>
        );
    }
    return (
        <>
            <Group big title="Extras" about="Small things to turn on or off.">
                <div className="lunar-switches">
                    {([["clock", "Clock in the title bar", "Next to the inbox and help buttons"], ["seconds", "Show seconds", "On that clock"], ["quiet", "Quieter message box", "Its buttons fade until you point at it"]] as const).map(([key, title, description]) => <FormSwitch key={key} title={title} description={description} value={s[key]} hideBorder onChange={v => { s[key] = v; }} />)}
                </div>
            </Group>
            <Group title="Where your colors and round corners show"><div className="lunar-switches"><BuiltIn name="LunarLook" skip={["entrance", "servers"]} /><BuiltIn name="LunarTheme" skip={["report"]} /></div></Group>
            {Object.entries(EXTRAS).map(([id, [title, list]]) => <Group key={id} title={title}><div className="lunar-switches">{list.map(([key, name, description]) => <FormSwitch key={key} title={name} description={description} value={!!s.extras?.[key]} hideBorder onChange={v => { s.extras = { ...s.extras, [key]: v }; }} />)}</div></Group>)}
        </>
    );
}
