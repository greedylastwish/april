/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { finds } from "@utils/lunarSearch";
import { BuiltIn } from "@components/lunar/extras";
import { APP_AREA, AreaPage, areaOf, BUILT_IN, nowCalled, whereIs } from "@components/lunar/areas";
import { Features } from "@components/lunar/features";
import { openPluginModal } from "@components/settings/tabs/plugins/PluginModal";
import { openFatal, useSection } from "@components/lunar/window";
import { promptToRestart } from "@utils/promptToRestart";
import * as DataStore from "@api/DataStore";
import { showIn } from "@utils/lunarScroll";
import { isPluginEnabled, plugins, startPlugin, stopPlugin } from "@api/PluginManager";
import { Settings, useSettings } from "@api/Settings";
import { Motif } from "@components/lunar/motif";
import { LOGO } from "@utils/fatalArt";
import { FormSwitch } from "@components/FormSwitch";
import { ColorField, Range } from "@components/lunar/colors";
import { Picker } from "@components/lunar/picker";
import { addEntries, Entry } from "@components/lunar/finder";
import { LunarIcon } from "@components/lunar/icons";
import { jump, usePlace, useTrail } from "@components/lunar/places";
import { SettingsTab } from "@components/settings/tabs/BaseTab";
import { previewTrail, TRAIL_GROUPS, TRAILS } from "@plugins/cursorTrails";
import { PingOptions } from "@plugins/loudPings";
import { ALSO, applyLook, COLOR_NAMES, colorsOf, EDGES, edgeNow, LookEditor } from "@plugins/messageLogger/look";
import { pair as gradientPair } from "@plugins/lunarLook";
import { frameElement, frameNow, FRAMES } from "@plugins/lunarThemes/frames";
import { GROUPS } from "@plugins/lunarThemes/groups";
import { Stage } from "@plugins/lunarThemes/stage";
import { byId } from "@plugins/lunarThemes/themes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { pictureUrl, usePictures } from "@plugins/lunarThemes/wall";
import { GARLANDS, garland, season } from "@plugins/seasonalDecor";
import { CARETS, demoType, stillType, TYPING, typingNow } from "@plugins/typingAnimations";
import { accents } from "@utils/lunarRoot";
import { chooseFile } from "@utils/web";
import { showToast, useEffect, useRef, useState, UserStore } from "@webpack/common";

import { CLICKS, CLICK_MOVED } from "./clicks";
import { EXTRAS, FONT_KINDS, FONTS, FRAME_REACH, frameImage, LOOK_KINDS, PAIRS, PIC_FRAMES, PIECES, piecesOf, pointerImages, pointerOf, POINTERS, PRESETS, SHAPES, shapeOf } from "./choices";
import { IconsPage, PartsPage } from "./demos";
import { clean } from "./clean";
import { FOLLOW } from "./follow";
import { burstAt, copyLook, FILE, googleUrl, loadFile, PairPicker, roundness, still, TextColors, useLook } from "./index";
import { FoldersPage } from "./folders";
import { isRetired, offered } from "./retired";
import { PAINT_WORDS, PaintsPage } from "./paints";
import { iconStyle, PACKS as ICONS, PARTS } from "./parts";
import { AppPage, NoticesPage, SpeedPage, Tracking } from "./behavior";
import { currentTheme, playOpen } from "@plugins/lunarThemes";
import { BUBBLE_KEYS, bubbleOf, BUBBLES, USUAL } from "./bubbles";
import { MANAGE, PlaceBar } from "./manage";
import { ENTER, HOVER, MOVES, PRESS, TARGETS } from "./motion";
import { LivePreview } from "./preview";
import { SECTIONS } from "./sections";
import { SectionsPage } from "./sectionsPage";
import { Tile, Tiles, useActive, useLoop, useSeen } from "./tiles";

// ---------- Previews ----------
const image = (css: string) => css.slice(0, css.lastIndexOf(")") + 1);

function TrailArt({ shape }: { shape: string; }) {
    const [ref, seen] = useSeen<HTMLCanvasElement>(), active = useActive(ref);
    const store = useSettings(["plugins.CursorTrails.*"]).plugins.CursorTrails as any;
    useEffect(() => {
        if (seen && ref.current) return previewTrail(ref.current, shape, active);
    }, [seen, active, shape, store.color, store.size, store.length, store.alpha, store.speed, store.extra]);
    return <canvas ref={ref} width={200} height={128} aria-hidden="true" />;
}
function TypeArt({ effect }: { effect: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>(), active = useActive(ref);
    useEffect(() => { if (seen && ref.current) return active ? demoType(ref.current, effect) : stillType(ref.current, effect); }, [active, seen]);
    return <div ref={ref} className="lp-type"><span>hello</span></div>;
}
function ClickArt({ kind }: { kind: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>(), active = useActive(ref), s = useSettings(["plugins.LunarPersonal.clickSize", "plugins.LunarPersonal.clickTime", "plugins.LunarPersonal.clickAlpha", "plugins.LunarPersonal.clickAmount", "plugins.LunarPersonal.clickColors"] as any).plugins.LunarPersonal as any, how = [s.clickSize, s.clickTime, s.clickAlpha, s.clickAmount, s.clickColors];
    useLoop(ref, active, Math.max(850, (CLICKS[kind]?.[2] ?? 600) * (s.clickTime ?? 1) + 380), box => { box.querySelectorAll("[data-held]").forEach(c => c.remove()); burstAt(box.clientWidth / 2, box.clientHeight / 2, kind, box); }, how);
    // While it isn't playing, one moment of it stays
    useEffect(() => {
        const box = ref.current;
        if (!box || !seen || active) return;
        burstAt(box.clientWidth / 2, box.clientHeight / 2, kind, box, 0.32);
        (box.lastElementChild as HTMLElement | null)?.setAttribute("data-held", "");
        return () => box.querySelectorAll("[data-held]").forEach(c => c.remove());
    }, [seen, active, ...how]);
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
/** One moment out of each startup animation */
function OpeningArt({ kind }: { kind: string; }) {
    const theme = currentTheme(), own = theme && pictureUrl(theme.id, { ...Settings.plugins.LunarThemes, backdrop: "own" } as any), picture = own || pictureUrl("lilypond", { ...Settings.plugins.LunarThemes, backdrop: "own" } as any);
    return <div className="lp-open" data-kind={kind} style={kind === "glass" || kind === "film" ? { backgroundImage: `url("${picture}")` } : undefined} aria-hidden="true">{kind === "theme" ? theme && <b><Motif name={theme.mark} size={34} />{theme.name.split(" — ")[0]}</b> : <><i /><img src={LOGO} alt="" /></>}</div>;
}
/** Three states of a pointer. The card itself uses it too, so you can try it before you choose it */
function CursorArt({ p, fill, edge, size }: { p: any; fill?: string; edge?: string; size: number; }) {
    const [ref, seen] = useSeen<HTMLDivElement>(), light = accents()[0];
    useEffect(() => {
        const host = ref.current?.closest("button");
        if (!seen || !host) return;
        const [plain, , press] = pointerImages(p, fill, edge, size, light);
        const down = () => host.style.setProperty("cursor", `${press}, pointer`, "important"), up = () => host.style.setProperty("cursor", `${plain}, pointer`, "important");
        up();
        host.addEventListener("pointerdown", down);
        host.addEventListener("pointerup", up);
        host.addEventListener("pointerleave", up);
        return () => { for (const [n, f] of [["pointerdown", down], ["pointerup", up], ["pointerleave", up]] as const) host.removeEventListener(n, f); };
    }, [seen, p, fill, edge, size, light]);
    return <div ref={ref} className="lp-cursor">{seen && pointerImages(p, fill, edge, 64, light).map((a, i) => <i key={i} style={{ backgroundImage: image(a) }} />)}</div>;
}
function FramePic({ style }: { style(): any; }) {
    const [ref, seen] = useSeen<HTMLSpanElement>();
    return <span ref={ref} className="lp-frame-pic">{seen && <i className="lp-pic" style={style()} />}</span>;
}
/** Ready-made amounts, for any trail */
const TRAIL_KINDS: Record<string, Record<string, number>> = { Normal: { length: 1, amount: 3, alpha: 100 }, Short: { length: 0.4, amount: 3, alpha: 100 }, Long: { length: 2.2, amount: 3, alpha: 100 }, Dense: { length: 1, amount: 5, alpha: 100 }, Light: { length: 1, amount: 1, alpha: 50 } };
const FRAME_SHELVES: [string, string][] = [["Simple rings", "none line solid double broken ticks beads orbit corners"], ["Carved and built", "victorian cathedral portrait points rays gears"], ["Flowers", "wreath laurel petals nouveau thorn"], ["Glass, lace and porcelain", "glass crystal lace porcelain shards ribbon"], ["Sky and creatures", "astrolabe stars moth crown cat bear bunny"]];
const FRAMES_OF = (id: string) => FRAME_SHELVES.find(([, ids]) => ids.split(" ").includes(id))?.[0];

/** Profile pictures as the preview: yours, and two plain ones to show how the shape treats different pictures */
function picStyle(shape: string, frame: string, size: number, url?: string, tint?: string): any {
    const [a, b] = accents(), art = frameImage(frame, a, b, tint), { radius, mask } = shapeOf(shape, !!art, frame);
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

/** Puts the CSS of a hover or press choice on something, or takes it off again */
const wear = (el: HTMLElement, rules: string) => { el.removeAttribute("style"); for (const r of rules.split("; ").filter(Boolean)) { const at = r.indexOf(":"); el.style.setProperty(r.slice(0, at), r.slice(at + 1).trim()); } };
/** Plays one way of appearing on an element */
function enter(el: Element, way: string, time: number, delay = 0) {
    const [, , from, ease] = ENTER[way] ?? ENTER[""];
    if (from) el.animate([Object.fromEntries(from.split("; ").map(r => { const at = r.indexOf(":"); return [r.slice(0, at).replace(/-(\w)/g, (_, c) => c.toUpperCase()), r.slice(at + 1).trim()]; })), {}], { duration: time, delay, easing: ease ?? "cubic-bezier(0.2, 0.9, 0.3, 1)", fill: "backwards" });
}
const Hand = () => <svg className="lp-hand" viewBox="0 0 24 24"><path d="M4 2v17l4.600-4.200 3 7 3.400-1.500-3-6.800H18.500Z" fill="#fff" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
const Menu = () => <div className="lp-menu"><span>Reply</span><span>Copy text</span><span>Pin</span></div>;
function EnterArt({ way, time, delay }: { way: string; time: number; delay: number; }) {
    const ref = useRef<HTMLDivElement>(null), active = useActive(ref);
    // Gone for a moment, then it opens again
    useLoop(ref, active, Math.max(1600, time + delay + 1000), el => { const menu = el.firstElementChild!; menu.animate([{ opacity: 0 }, { opacity: 0 }], 260); setTimeout(() => enter(menu, way, time, delay), 260); }, [way, time, delay]);
    return <div ref={ref} className="lp-act" aria-hidden="true"><Menu /></div>;
}
const THINGS: Record<string, any> = { hoverButtons: "Button", hoverRows: "# general", hoverServers: "A", hoverMessages: () => <><b>Kaori</b><span>hey, you up?</span></> };
/** Something small that gets pointed at, and pressed if there's a rule for that */
function HoverArt({ kind, over, down = "" }: { kind: string; over: string; down?: string; }) {
    const ref = useRef<HTMLDivElement>(null), active = useActive(ref);
    useLoop(ref, active, 1900, el => {
        const thing = el.firstElementChild as HTMLElement;
        el.toggleAttribute("data-over", true);
        const later = (ms: number, f: () => void) => setTimeout(() => el.isConnected && f(), ms);
        later(260, () => wear(thing, over));
        if (down) { later(760, () => { el.toggleAttribute("data-down", true); wear(thing, down); }); later(1060, () => { el.removeAttribute("data-down"); wear(thing, over); }); }
        later(1420, () => { wear(thing, ""); el.removeAttribute("data-over"); });
    }, [over, down]);
    return <div ref={ref} className="lp-act" aria-hidden="true"><div data-kind={kind}>{typeof THINGS[kind] === "function" ? THINGS[kind]() : THINGS[kind]}</div><Hand /></div>;
}
/** A whole set: its menu opens, then its button is pointed at and pressed */
function MoveArt({ values }: { values: Record<string, any>; }) {
    const ref = useRef<HTMLDivElement>(null), active = useActive(ref), f = (values.force ?? 100) / 100, over = HOVER[values.hoverButtons]?.[2](f) ?? "", down = PRESS[values.pressed]?.[1](f) ?? "";
    useLoop(ref, active, 2700, el => {
        const [menu, button] = el.children as any as HTMLElement[], later = (ms: number, g: () => void) => setTimeout(() => el.isConnected && g(), ms);
        menu.animate([{ opacity: 0 }, { opacity: 0 }], 260);
        later(260, () => enter(menu, values.enter, values.enterTime));
        later(1000, () => { el.toggleAttribute("data-over", true); });
        later(1200, () => wear(button, over));
        later(1650, () => { el.toggleAttribute("data-down", true); wear(button, down || over); });
        later(1900, () => { el.removeAttribute("data-down"); wear(button, over); });
        later(2300, () => { wear(button, ""); el.removeAttribute("data-over"); });
    });
    return <div ref={ref} className="lp-act lp-set" aria-hidden="true"><div className="lp-menu"><span>Reply</span><span>Copy</span></div><div data-kind="hoverButtons">Button</div><Hand /></div>;
}
/** The light that runs around what you point at, on a small row. It's the same light the page uses */
function LightArt({ kind }: { kind: string; }) { return <div className="lp-light" style={{ "--k": `lunar-edge-${kind}` } as any} aria-hidden="true"># general</div>; }

// ---------- What is on which page ----------
/** Which small looks are on which page */
const PARTS_ON: Record<string, string[]> = {
    Layouts: ["arrange", "gaps"], "Message looks": ["messages", "groups"], "Message marks": ["dividers", "fresh", "mentions", "pings", "quotes"], "Chat pictures": ["media", "emoji"], "Box look": ["input"], "Server looks": ["servers", "icons", "picks"],
    "Channel looks": ["channels", "select", "hover", "headers"], "Member looks": ["members", "status"], "People plugins": ["profiles"], "Window looks": ["menus", "tips"], "Title bar": ["window"], Notices: ["notes"], Scrolling: ["scroll", "loading"], Pings: ["badges"], Motion: ["motion"]
};
const partHome = (id: string) => Object.keys(PARTS_ON).find(k => PARTS_ON[k].includes(id)) ?? "Layouts";
/** Which switches are on which page. The first set they come from is in choices.ts */
const EXTRAS_ON: Record<string, [title: string, keys: string[]][]> = {
    Hide: [["Above your DMs", ["nitro", "shop", "quests", "active"]], ["In the message box", ["gift", "gif", "sticker", "apps"]], ["Around names", ["tags", "decorations", "nameplates"]], ["Everywhere else", ["help", "typing"]]],
    Reading: [["Make chat easier to read", ["backing", "links", "times", "notimes", "avatars"]]], "Chat pictures": [["Size", ["small"]]], Privacy: [["Blur", Object.values(EXTRAS.privacy[1]).map(x => x[0])]]
};
const allExtras = Object.values(EXTRAS).flatMap(([, list]) => list);
const extraHome = (id: string) => Object.keys(EXTRAS_ON).find(k => EXTRAS_ON[k].some(([, keys]) => keys.includes(id))) ?? "Hide";
/** What it's called, extra words to find it by, where it is, and the exact choice there */
type Hit = [name: string, words: string, section: string, find?: string];
const words = (r: Record<string, any>, section: string, kind: string, name = (v: any) => v[0] as string): Hit[] => Object.entries(r).map(([id, v]) => [name(v), kind, section, id]);
const live = <T,>(label: string, list: Record<string, T>) => Object.fromEntries(offered(label, list));
const INDEX = (): Hit[] => [
    ...PRESETS.map(([n, about]): Hit => [n, `whole look ${about}`, "Whole looks"]),
    ...Object.entries(PARTS).flatMap(([id, p]): Hit[] => [[p.title, p.about, partHome(id), `${id}/`], ...p.looks.filter(l => !isRetired(p.title, l[0])).map(([look, n, about]): Hit => [`${p.title}: ${n}`, about, partHome(id), `${id}/${look}`])]),
    ...PAINT_WORDS.map(([n, w, id]): Hit => [n, w, "Paints", id]), ["Folder icons", "custom folder icon color picture upload background", "Folder icons"],
    ...words(ICONS, "Icons", "icon pack"), ...words(live("Outline", FRAMES), "Outlines", "panel outline border"), ...words(GARLANDS, "Title bar", "garland hanging decoration"),
    ...words(SHAPES, "Profile pictures", "avatar picture shape", v => v.name), ...words(live("Picture frame", PIC_FRAMES), "Profile pictures", "avatar picture frame"), ...words(live("Cursor", POINTERS), "Pointers", "cursor pointer mouse", v => v.name),
    ...TRAILS.filter(t => !isRetired("Trail", t.value)).map((t): Hit => [t.label, "cursor trail pointer mouse", "Trails", t.value]), ...words(live("Click effect", CLICKS), "Clicks", "click effect"), ...words(FOLLOW, "Trails", "follows the cursor cursor"),
    ...TYPING.filter(t => !isRetired("Typing animation", t.value)).map((t): Hit => [t.name, "typing animation letters", "Typing", t.value]), ...Object.entries(CARETS).map(([id, n]): Hit => [n, "text cursor caret blinking typing", "Typing", id]), ...FONTS.map(([n, kind]): Hit => [n, `font typeface ${kind}`, "Typography"]),
    ...Object.values(EXTRAS).flatMap(([t, list]) => list.map(([id, n, about]): Hit => [n, `${t} ${about}`, extraHome(id)])),
    ["A look for one server, channel or chat", "per server different theme dm place own look", "Places"], ["Undo history", "undo redo go back previous versions restore", "History"], ["Your own icons", "custom icon upload svg png picture button server folder channel pack", "Icons"], ["Day and night looks", "schedule automatic time rotate rotation", "By time"], ["Setups", "profiles gaming work plugins preset manager", "Setups"], ["Saved pieces", "components part fonts only", "Setups"],
    ["How menus appear", "entrance animation popup transition", "Appearing"], ["When you point at buttons", "hover animation effect", "Pointing"], ["Pressing a button", "click press animation", "Pointing"], ["When you right-click", "right click effect burst", "Clicks"],
    ["Clock in the title bar", "time", "Title bar"], ["Quieter message box", "fade buttons", "Box look"], ["Panel style", "shape layout islands glass bubbles neon crystal terminal", "Panel style"], ["Startup animation", "intro opening blossom piano", "Startup"], ["Hide the ads above my name", "quest promotion", "Hide"], ["Matching statuses", "online idle dots theme color", "Member looks"], ["How fast menus open", "speed animation duration transition", "Appearing"], ["New messages slide in", "animation entrance", "Appearing"], ["Server icons lift", "animation hover", "Pointing"], ["Light around what you point at", "hover edge", "Pointing"], ...PAIRS.map(([n, h, b]): Hit => [`${n} fonts`, `font pair ${h} ${b}`, "Typography"]), ["Turn off all cursor effects", "disable pointer mouse", "Pointers"], ["Deleted messages", "deleted removed message color rainbow style outline customize log history edited", "Deleted"], ["Color of deleted messages", "deleted rainbow gold hex customize", "Deleted"], ["Roundness", "corners radius", "Corners"], ["Message text size", "font bigger smaller", "Typography"], ["Gradient", "accent colors palette", "Color palettes"], ["Text color", "palette", "Color palettes"]
];

const KIND: Record<string, string> = { "icon pack": "A set of icons for calls, the message box and the top bar", "panel outline border": "An animated outline for the panels", "garland hanging decoration": "Hangs along the top of the window", "avatar picture shape": "A shape for profile pictures", "avatar picture frame": "A frame around profile pictures", "cursor pointer mouse": "A mouse cursor", "cursor trail pointer mouse": "A trail behind the cursor", "click effect": "What happens when you click", "follows the cursor cursor": "Follows the cursor around", "typing animation letters": "How letters appear while you type", "text cursor caret blinking typing": "The blinking line in the message box" };
addEntries(() => [
    ...Object.entries(SECTIONS).map(([id, x]): Entry => [`${x.name}: its own look`, "Color, gradient, texture, edge, shadow, corners and font of just that part", whereIs("Parts"), { page: "lunar_personal", section: "Parts", find: id }, `${x.about} style element texture gradient shadow border font`]),
    ...INDEX().map(([n, w, section, find]): Entry => [n, KIND[w] ?? (w.startsWith("font typeface") ? "A font for all of Discord" : w[0].toUpperCase() + w.slice(1)), whereIs(section), { page: "lunar_personal", section, find, text: find ? undefined : n }, w]),
    ["Corners", "How round panels, buttons, menus, servers, folders and badges are", whereIs("Corners"), { page: "lunar_personal", section: "Corners", text: "Roundness" }, "roundness radius round square folders badges"],
    ["Transparency", "Panels, message bubbles, outlines and the background, all in one place", whereIs("Transparency"), { page: "lunar_personal", section: "Transparency" }, "transparent see-through opacity opaque solid clear glass translucent invisible fade alpha panels bubbles background"],
    ["Message bubbles", "How see-through, round and colored the boxes around messages are", whereIs("Bubbles"), { page: "lunar_personal", section: "Bubbles" }, "chat bubble color edge round cards box background messages"],
    ["Outline thickness", "The line around the panels", whereIs("Outlines"), { page: "lunar_personal", section: "Outlines", text: "Thickness" }, "border width"],
    ["Cursor size", "In pixels", whereIs("Pointers"), { page: "lunar_personal", section: "Pointers", text: "Size" }, "cursor pointer mouse bigger"],
    ["Share your look", "Copy everything as a code, or paste a friend's", whereIs("Share"), { page: "lunar_personal", section: "Share" }, "import export code"]
]);

/** One page of the sidebar. Which part of it is open is up to the window, so the sidebar and links decide */
export function StudioPage({ area }: { area: AreaPage; }) {
    const s = useSettings(["plugins.LunarPersonal.*"]).plugins.LunarPersonal as any;
    const all = useSettings(["plugins.LunarThemes.*", "plugins.LunarLook.*", "plugins.CursorTrails.*", "plugins.TypingAnimations.*", "plugins.SeasonalDecor.*", "plugins.LoudPings.enabled" as any, "plugins.MessageLogger.*" as any]).plugins as any;
    const { LunarThemes: themes, LunarLook: gradient, CursorTrails: trail, TypingAnimations: typing, SeasonalDecor: decor } = all;
    const open = useSection(area.subs[0][0]), section = area.subs.some(x => x[0] === open) ? open : area.subs[0][0], name = area.subs.find(x => x[0] === section)![1];
    const [find, setFind] = useState<string>(), [near, setNear] = useState<string>();
    const top = useRef<HTMLDivElement>(null);
    usePictures();
    useTrail(area.subs.length > 1 ? [[name]] : []);
    const go = (to: string, exact?: string) => jump({ page: "lunar_personal", section: nowCalled(to), find: exact });
    usePlace(area.key, p => setFind(p.find));
    // Another part starts at its top, unless you were sent to something in it
    useEffect(() => { if (!find) showIn(top.current, "start"); return () => setFind(undefined); }, [section]);

    return (
        <SettingsTab>
            <div ref={top} key={section} className="lunar-studio" onPointerOver={e => { if (SPOTS[section]) setNear(spotOf(e.target as Element)); }}>
                {themes.plain && LOOKS_LIKE.has(area.key) && <div className="lunar-tip" role="status"><span>Discord's own look is on, so what you pick here only shows once you switch april's look on.</span><button className="lunar-chip" onClick={() => { themes.plain = false; }}>Use april's look</button></div>}
                {LOOKS_LIKE.has(area.key) && <PlaceBar />}
                {!!SPOTS[section] && <LivePreview lit={SPOTS[section]} near={near} pick={id => go("Parts", id)} note="Red is what this page changes. Click a part to style just that" />}
                <Page {...{ section, s, themes, gradient, trail, typing, decor, find, go }} />
                {OF[section] && <button className="lunar-mini lunar-studio-page" onClick={() => withUndo(`${name} is back to normal`, () => resetPage(section))}><LunarIcon name="undo" size={15} />Put this page back to normal</button>}
            </div>
        </SettingsTab>
    );
}
/** Pages whose choices can belong to one server or chat only */
const LOOKS_LIKE = new Set(["april_colors", "april_layout", "april_chat", "april_people", "april_icons", "april_motion"]);

/** Pages with a live preview, and the parts of Discord each one changes */
const SPOTS: Record<string, string[]> = {
    "Color palettes": ["channels", "chat", "box"], Typography: ["words", "rows", "open"], "Panel style": ["channels", "chat"], Corners: ["channels", "chat", "account", "box"], Outlines: ["channels", "chat", "box"], "Profile pictures": ["faces"], Bubbles: ["messages"], Transparency: ["channels", "chat"],
    Reading: ["words", "messages"], "Box look": ["box"], "Member looks": ["members", "people"]
};
/** Words in a setting, and the part they're about, so pointing at a setting shows what it touches */
const HINTS: [RegExp, string][] = [[/message box|text box|typing box/i, "box"], [/folder/i, "folders"], [/server/i, "servers"], [/badge|ping number/i, "pings"], [/account/i, "account"], [/member/i, "people"], [/bubble|messages?\b/i, "messages"], [/title bar/i, "title"], [/channel|sidebar|dms?\b/i, "channels"], [/picture|avatar|frame/i, "faces"], [/link/i, "words"], [/heading/i, "header"], [/time/i, "times"]];
function spotOf(at: Element) {
    if (at.closest(".lunar-live")) return;
    const row = at.closest("label, [class*='range'], [class*='switch'], [class*='color-field'], .lunar-chips"), words = (row?.getAttribute("aria-label") ?? row?.textContent ?? "").slice(0, 60);
    return words ? HINTS.find(([r]) => r.test(words))?.[1] : undefined;
}
/** The settings on each page, for putting just that page back */
const OF: Record<string, Record<string, string[]>> = {
    Paints: { LunarPersonal: ["paints"] }, "Folder icons": { LunarPersonal: ["folders"] },
    "Color palettes": { LunarLook: ["colors", "customColors"], LunarThemes: ["textColor", "quietColor", "linkColor", "lineColors", "boxColors"] },
    Typography: { LunarPersonal: ["font", "fontFrom", "headFont", "fontWeight", "textSize", "lineGap", "letterGap", "chatWidth", "codeFont"] },
    Typing: { TypingAnimations: ["effect", "duration", "caret", "blink", "glide", "letters", "wait", "way", "shine", "pieces"] },
"Panel style": { LunarThemes: ["layout"] }, Corners: { LunarPersonal: ["corners", "round"], LunarTheme: ["menus", "chat"] }, Outlines: { LunarThemes: ["frame", "frameSpeed", "frameWidth"] }, Pointing: { LunarPersonal: ["hoverButtons", "hoverRows", "hoverServers", "hoverMessages", "pressed", "force"], LunarLook: ["edge", "messageEdge", "edgeSpeed", "servers"] }, Appearing: { LunarPersonal: ["enter", "enterTime", "enterDelay", "pace"], LunarLook: ["entrance"] }, Startup: { LunarThemes: ["intro", "opening"] },
    Transparency: { LunarPersonal: ["bubbleFill"], LunarThemes: ["clear", "lineAlpha"] }, Bubbles: { LunarPersonal: BUBBLE_KEYS }, Icons: { LunarPersonal: ["iconPack", "iconPaint", "iconMove"] }, "Title bar": { SeasonalDecor: ["kind", "garlandSize", "garlandCount", "garlandMove"], LunarPersonal: ["clock", "seconds"] },
    "Profile pictures": { LunarPersonal: ["avatar", "avatarFrame", "frameTint"] }, Pointers: { LunarPersonal: ["cursor", "cursorFill", "cursorEdge", "cursorLight", "cursorSize", "noCursor"] },
    Trails: { LunarPersonal: ["follow"], CursorTrails: ["shape", "amount", "size", "length", "speed", "alpha", "color", "extra"] }, Clicks: { LunarPersonal: ["click", "clickRight", "clickColors", "clickSize", "clickTime", "clickAlpha", "clickAmount"] },
    Deleted: { MessageLogger: ["deletedColor", "customColors", "deletedStyle", "deletedOutline", "deletedEdge", "deletedAlso", "deletedBack", "deletedTurn", "deletedStrength", "deletedMotion", "rainbowSpeed", "deletedFade"] },
    
};
const usual = (o: any) => o.default ?? o.options?.find((x: any) => x.default)?.value;
function resetPage(section: string) {
    for (const [plugin, keys] of Object.entries(OF[section])) {
        const store = Settings.plugins[plugin] as any, def = (plugins[plugin]?.settings?.def ?? {}) as any;
        for (const k of keys) if (def[k]) store[k] = structuredClone(usual(def[k]));
        if (["CursorTrails", "TypingAnimations", "SeasonalDecor"].includes(plugin)) { store.enabled = false; if (plugins[plugin].started) stopPlugin(plugins[plugin]); }
    }
}
/** Puts every choice made here back to how a new copy of april starts. The theme stays */
function resetAll() {
    const back = (plugin: string, keys?: string[]) => { const store = Settings.plugins[plugin] as any, def = (plugins[plugin].settings?.def ?? {}) as any; for (const k of keys ?? Object.keys(def)) if (def[k] && usual(def[k]) !== undefined) store[k] = structuredClone(usual(def[k])); };
    for (const name of ["LunarPersonal", "LunarLook", "LoudPings"]) if (plugins[name]) back(name);
    back("LunarThemes", ["frame", "frameSpeed", "frameWidth", "lineAlpha", "lineColors", "boxColors", "textColor", "quietColor", "linkColor", "clear", "layout", "drift", "trim", "fonts"]);
    for (const name of ["CursorTrails", "TypingAnimations", "SeasonalDecor"]) { Settings.plugins[name].enabled = false; if (plugins[name].started) stopPlugin(plugins[name]); }
}

const Group = ({ title, about, big, children }: { title: string; about?: string; big?: boolean; children?: any; }) => <section className="lunar-group" aria-label={title}><header>{big ? <h2>{title}</h2> : <h3>{title}</h3>}{about && <p>{about}</p>}</header>{children}</section>;
const Chips = ({ list, value, set }: { list: readonly (readonly [string, any])[]; value: any; set(v: any): void; }) => <div className="lunar-chips" style={{ margin: 0 }}>{list.map(([label, v]) => <button key={label} className="lunar-chip" aria-pressed={value === v} onClick={() => set(v)}>{label}</button>)}</div>;

/** How deleted messages look, and what's kept of them. The same settings as in the plugin, where people look for them */
function DeletedPage() {
    const s = useSettings(["plugins.MessageLogger.*" as any]).plugins.MessageLogger as any, d = plugins.MessageLogger?.settings?.def as any, blends = colorsOf(s.deletedColor ?? "rainbow").length > 1;
    useEffect(applyLook, []);
    if (!d) return null;
    const set = (key: string, v: any) => { s[key] = v; applyLook(); };
    return <>
        {!isPluginEnabled("MessageLogger") && <div className="lunar-tip" role="status">Discord removes deleted messages until you turn on Deleted Messages here. What you pick below then applies to them.</div>}
        <Features list={BUILT_IN.Deleted} title="Keep them" about="Shows deleted and edited messages in the chat, and keeps them on this PC so they're still there after a restart. Nothing is uploaded." />
        {isPluginEnabled("MessageArchive") && <div className="lunar-tools"><button className="lunar-button" onClick={() => openFatal("lunar_archive")}>See everything it kept</button><button className="lunar-button" onClick={() => openPluginModal(plugins.MessageArchive, undefined, "")}>What gets saved</button></div>}
        <Group big title="Deleted messages" about="How a message looks once someone deletes it.">
            <LookEditor />
            <label className="lunar-field"><span>Where the color goes</span><Picker label="Where the color goes" options={d.deletedStyle.options} value={s.deletedStyle ?? "letters"} set={v => set("deletedStyle", v)} /></label>
            <div><b className="lunar-label">Also color</b><div className="lunar-chips" style={{ margin: 0 }}>{ALSO.map(([id, name, about]) => { const now = (s.deletedAlso ?? "").split(",").filter(Boolean); return <button key={id} className="lunar-chip" title={about} aria-pressed={now.includes(id)} onClick={() => set("deletedAlso", (now.includes(id) ? now.filter((x: string) => x !== id) : [...now, id]).join(","))}>{name}</button>; })}</div></div>
            <div><b className="lunar-label">Outline</b><Chips list={EDGES.map(([id, name]) => [name, id] as const)} value={edgeNow(s)} set={v => set("deletedEdge", v)} /></div>
            {(s.deletedStyle === "tint" || (s.deletedAlso ?? "").includes("back")) && <>
                <label className="lunar-field"><span>Color of the background</span><Picker label="Color of the background" options={[{ label: "The same", value: "" }, ...COLOR_NAMES.map(([value, label]) => ({ value, label }))]} value={s.deletedBack ?? ""} set={v => set("deletedBack", v)} /></label>
                <Range title="How strong the background is" value={s.deletedStrength ?? 20} min={5} max={60} step={5} show={v => `${v}%`} set={v => set("deletedStrength", v)} />
            </>}
            {blends && s.deletedMotion === "never" && <Range title="Which way the colors run" value={s.deletedTurn ?? 90} min={0} max={180} step={15} show={v => v === 90 ? "Across" : v === 0 || v === 180 ? "Up and down" : `${v}\u00b0`} set={v => set("deletedTurn", v)} />}
            <Range title="How solid they are" value={s.deletedFade ?? 1} min={0.2} max={1} step={0.05} show={v => `${Math.round(v * 100)}%`} set={v => set("deletedFade", v)} />
            {blends && <label className="lunar-field"><span>Movement<small>For colors that blend, like rainbow and gold</small></span><Picker label="Movement" options={d.deletedMotion.options} value={s.deletedMotion ?? "once"} set={v => set("deletedMotion", v)} /></label>}
            {blends && s.deletedMotion !== "never" && <Range title="Seconds for the colors to go around" value={s.rainbowSpeed ?? 6} min={1} max={15} step={1} show={v => `${v} s`} set={v => set("rainbowSpeed", v)} />}
        </Group>
        <Group title="What's kept"><BuiltIn name="MessageLogger" only={["logDeletes", "logEdits", "logDeletedAttachments", "inlineEdits", "collapseDeleted", "ignoreBots", "ignoreSelf"]} /></Group>
    </>;
}

function Page({ section, s, themes, gradient, trail, typing, decor, find, go }: any) {
    const [query, setQuery] = useState(""), [kind, setKind] = useState("All"), [keep, setKeep] = useState(Object.keys(PIECES)), [over, setOver] = useState("hoverButtons"), [lit, setLit] = useState("edge"), [button, setButton] = useState("click"), [share, setShare] = useState(Object.keys(GROUPS)), [code, setCode] = useState(""), [open, setOpen] = useState("");
    /** Two colors kept as one text, "#aabbcc,#ddeeff" */
    const pair = (id: string, value: string, set: (v: string) => void, names: [string, string]) => value.split(",").slice(0, 2).map((hex, i, both) => (
        <ColorField key={id + i} label={names[i]} value={hex.trim()} open={open === id + i} onOpen={o => setOpen(o ? id + i : "")} set={v => set(both.map((x, n) => n === i ? v : x.trim()).join())} />
    ));
    const slider = (store: any, key: string, title: string, min: number, max: number, step: number, show: (v: number) => string, usual = 1) => <Range key={key} title={title} value={store[key] ?? usual} min={min} max={max} step={step} show={show} set={v => { store[key] = v; }} />;
    const on = (plugin: string, setting: string, store: any, usual: string) => !isPluginEnabled(plugin) || store.enabled === false ? "none" : store[setting] ?? usual;
    const percent = (v: number) => `${Math.round(v * 100)}%`;
    const def = (plugin: string, setting: string) => ((plugins[plugin]?.settings?.def as any)?.[setting]?.options ?? []) as { label: string; value: string; }[];

    const Manage = MANAGE[section];
    if (Manage) return <><Manage />{!!BUILT_IN[section] && <Features list={BUILT_IN[section]} />}</>;
    if (section === "Whole looks") return (
        <Group title="Pick one" about="Each sets the theme, layout, font, icons, cursor and effects together. You can undo it, and change any part afterwards.">
                <Chips list={["All", "Favorites", ...Object.keys(LOOK_KINDS)].map(k => [k, k] as const)} value={kind} set={setKind} />
                <div className="lp-take" role="group" aria-label="What to take from a look"><span>Take</span>{Object.entries(PIECES).map(([id, [name]]) => <button key={id} className="lunar-chip" aria-pressed={keep.includes(id)} onClick={() => setKeep(keep.includes(id) ? keep.filter(k => k !== id) : [...keep, id])}>{keep.includes(id) && <LunarIcon name="check" size={14} />}{name}</button>)}</div>
            <div className="lp-looks">
                {PRESETS.filter(([name]) => kind === "All" || kind === "Favorites" && themes.lookStars?.includes(name) || LOOK_KINDS[kind]?.includes(name)).map(([name, hint, values]) => {
                    const v = values.LunarPersonal, theme = byId(values.LunarThemes.theme), [a, b] = theme.accent, pointer = pointerOf(v.cursor), art = frameImage(v.avatarFrame, a, b), shape = shapeOf(v.avatar, !!art, v.avatarFrame);
                    return (
                        <div key={name} className="fatal-look"><button aria-label={`Use the look ${name}`} disabled={!keep.length} onClick={() => withUndo(`Look changed to ${name}`, () => {
                            for (const [plugin, set] of Object.entries(piecesOf(values, keep))) Object.assign(Settings.plugins[plugin], set);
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
        <Group big title="Share your look" about="Copies your theme, colors, font, packs and cursor as a code. Your own pictures and font files stay with you.">
            <div className="lunar-wall-link">
                <input className="lunar-input" aria-label="Look code" placeholder="Paste a friend's code" value={code} onChange={e => setCode(e.currentTarget.value)} />
                <button className="lunar-button" disabled={!code.trim() || !share.length} onClick={() => { if (useLook(code, share)) setCode(""); }}>Use it</button>
                <button className="lunar-button lunar-button-main" disabled={!share.length} onClick={() => copyLook(share)}>Copy mine</button>
            </div>
            <div className="lp-take" role="group" aria-label="What to copy or use"><span>Only</span>{Object.entries(GROUPS).map(([id, [name]]) => <button key={id} className="lunar-chip" aria-pressed={share.includes(id)} onClick={() => setShare(share.includes(id) ? share.filter(k => k !== id) : [...share, id])}>{share.includes(id) && <LunarIcon name="check" size={14} />}{name}</button>)}</div>
        </Group>
    </>);
    if (section === "Paints") return <><Group title="Color anything" about="One thing at a time, with a color picker or a hex code. Whatever you don't touch keeps following your theme."><></></Group><PaintsPage s={s} find={find} /></>;
    if (section === "Folder icons") return <><FoldersPage s={s} find={find} /><Group title="Closed folders"><BuiltIn name="LunarLook" only={["folders"]} /></Group></>;
    if (section === "Color palettes") return (
        <>
            <Group big title="Color palettes" about="Two to six colors, used for buttons, outlines, icons, trails and frames. More than two show in the outlines.">
                <PairPicker value={gradient.colors === "theme" ? "theme" : gradientPair().join(", ")} set={v => { if (v !== "theme") gradient.customColors = v; gradient.colors = v === "theme" ? "theme" : "custom"; }} options={[["theme", "Match each theme"]]} vars={([a, b, c, ...more]) => ({ "--lunar-stops": [a, b, c, ...more].filter(Boolean).join(", "), "--lunar-a": a, "--lunar-b": b, ...c && { "--lunar-c": c } })} />
            </Group>
            <Group title="Text" about="Names with their own colors or gradients stay as they are."><TextColors store={themes} /><BuiltIn name="LunarLook" only={["selection"]} /></Group>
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
    const looks = PARTS_ON[section] && <PartsPage ids={PARTS_ON[section]} chosen={s.parts ?? {}} set={v => { s.parts = v; }} find={find} />;
    const switches = EXTRAS_ON[section]?.map(([title, keys]) => <Group key={title} title={title || ""}><div className="lunar-switches">{keys.map(k => allExtras.find(x => x[0] === k)!).map(([key, name, description]) => <FormSwitch key={key} title={name} description={title.toLowerCase().startsWith(description.toLowerCase()) ? undefined : description} value={!!s.extras?.[key]} hideBorder onChange={v => { s.extras = { ...s.extras, [key]: v }; }} />)}</div></Group>);
    const features = !!BUILT_IN[section] && <Features list={BUILT_IN[section]} />;
    const flag = (store: any, key: string, title: string, description: string, usual = false) => <FormSwitch key={key} title={title} description={description} value={store[key] ?? usual} hideBorder onChange={v => { store[key] = v; }} />;
    if (section === "Speed") return <SpeedPage />;
    if (section === "App") return <AppPage />;
    if (section === "Notices") return <><NoticesPage />{looks}</>;
    if (section === "Alerts") return <Features list={BUILT_IN.Alerts} title="Alerts" about="Choose what gets your attention, and what stays quiet." />;
    if (section === "Privacy") return <><Tracking />{switches}{features}</>;
    if (section === "Hide") return <><Group title="Ads">{flag(themes, "hideAds", "Hide the ads above my name", "Discord's Quest ads. Changes after a restart", true)}</Group>{switches}</>;
    if (section === "Member looks") return <>{looks}<Group title="Status colors">{flag(themes, "statuses", "Match statuses to my theme", "Online, idle and other dots take the theme's colors", true)}</Group>{features}</>;
    if (section === "Box look") return <>{looks}<Group title="Buttons and glow">{flag(s, "quiet", "Fade the buttons", "They come back when you point at the message box")}<BuiltIn name="LunarLook" only={["chatBox"]} /></Group>{features}</>;
    if (section === "Message marks") return <>{looks}<Group title="Behind messages that ping you"><BuiltIn name="LunarLook" only={["mentions"]} /></Group>{features}</>;
    if (section === "Title bar") {
        const top = isPluginEnabled("SeasonalDecor") ? decor.kind ?? "auto" : "none";
        return (
            <>
                {looks}
                <Group title="Clock">{flag(s, "clock", "Show the time", "In the title bar, next to the inbox and help buttons")}{!!s.clock && flag(s, "seconds", "Show seconds", "On that clock")}</Group>
                <Group title="Garland" about="Strung along the top of the window. It leaves room for the window buttons and never catches a click.">
                    <Tiles label="Garland" value={top} find={find} set={v => use("SeasonalDecor", "kind", v)} list={[{ id: "none", name: "None", preview: null }, { id: "auto", name: "With the seasons", about: "Fairy lights in winter, blossoms in spring", preview: <GarlandArt kind={season()} /> }, ...Object.entries(GARLANDS).map(([id, [name]]): Tile => ({ id, name, preview: <GarlandArt kind={id} /> }))]} />
                    {top !== "none" && <>
                        {slider(decor, "garlandSize", "Size", 60, 180, 10, v => `${v}%`, 100)}
                        {slider(decor, "garlandCount", "How many", 10, 44, 2, v => `${v}`, 26)}
                        {flag(decor, "garlandMove", "Sway", "They swing gently, and lights twinkle", true)}
                    </>}
                </Group>
            </>
        );
    }
    if (section === "Scrolling") return <>{looks}<Group title="Scrollbar color"><BuiltIn name="LunarTheme" only={["scrollbars"]} /></Group></>;
    if (section === "Startup") return (
        <Group title="When Discord opens">
            {flag(themes, "intro", "Startup animation", "Plays when Discord opens", true)}
            <Tiles label="Which startup animation" size="large" value={themes.opening ?? "fatal"} set={v => { themes.opening = v; }} list={[
                { id: "fatal", name: "Under the stars", about: "A petal lands, a blossom opens onto Kousei and Kaori, and five piano notes turn into the name", preview: <OpeningArt kind="fatal" /> }, { id: "glass", name: "Broken glass", about: "Your background flies together from pieces, and bursts apart at the end", preview: <OpeningArt kind="glass" /> },
                { id: "film", name: "Film", about: "Black bars, slow movement across your background, light and a title", preview: <OpeningArt kind="film" /> }, { id: "theme", name: "The theme's emblem", about: "Its sign and name on its own color. The shortest", preview: <OpeningArt kind="theme" /> }
            ]} />
            <div><button className="lunar-button" onClick={playOpen}>Play it now</button></div>
        </Group>
    );
    if (section === "Panel style") return <Group title="Panel style" about="The shape of the panels and messages. Every theme picks one, and this overrides it."><Picker label="Panel style" options={def("LunarThemes", "layout")} value={themes.layout ?? "theme"} set={v => { themes.layout = v; }} /></Group>;
    if (looks && !["Pings", "Motion"].includes(section)) return <>{looks}{switches}{features}</>;
    if (switches) return <>{switches}</>;
    if (section === "Parts") return <SectionsPage styles={s.sections ?? {}} set={v => { s.sections = v; }} find={find} />;
    if (section === "Icons") return <><IconsPage s={s} find={find} /><Group title="Color, and the taskbar"><BuiltIn name="LunarLook" only={["icons"]} /><BuiltIn name="LunarTheme" only={["appIcon"]} /></Group></>;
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
            <div className="lunar-tools"><button className="lunar-mini" onClick={() => go("Bubbles")}>Bubble color, edge and shape</button><button className="lunar-mini" onClick={() => jump({ page: "lunar_themes", section: "background" })}>Darken the background</button></div>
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
    if (section === "Pings") return (<>
        <Group big title="Pings and unread" about="Makes them hard to miss. Muted servers and channels stay quiet.">
            {isPluginEnabled("LoudPings") ? <PingOptions /> : <div><button className="lunar-button lunar-button-main" onClick={() => { Settings.plugins.LoudPings.enabled = true; startPlugin(plugins.LoudPings); }}>Turn on loud pings</button></div>}
        </Group>{looks}</>
    );
    if (section === "Motion") return (
        <>
            <Group title="Sets" about="Opening, hover and press animations that go together. The other pages change them one by one.">
                <Tiles label="Sets" size="small" value={Object.keys(MOVES).find(n => Object.entries(MOVES[n][1]).every(([k, v]) => (s[k] ?? "") === v)) ?? ""} find={find} set={n => withUndo(`Movement set to ${n}`, () => { for (const [k, v] of Object.entries(MOVES[n][1])) s[k] = v; })} list={Object.entries(MOVES).map(([id, [about]]): Tile => ({ id, name: id, about, preview: <MoveArt values={MOVES[id][1]} /> }))} />
            </Group>
            {looks}
        </>
    );
    if (section === "Appearing") return (
        <>
            <Group title="How menus and windows appear" about="Right-click menus, tooltips, dropdowns and small windows.">
                <div><b className="lunar-label">How fast april's own menus open</b><Chips list={[["At once", 0], ["Quick", 60], ["Normal", 100], ["Slow", 200]]} value={s.pace ?? 100} set={v => { s.pace = v; }} /></div>
                <Tiles label="Appearing" value={s.enter ?? ""} find={find} set={v => { s.enter = v; }} list={Object.entries(ENTER).map(([id, [name, about]]): Tile => ({ id, name, about, preview: <EnterArt way={id} time={s.enterTime ?? 180} delay={s.enterDelay ?? 0} /> }))} />
                {!!s.enter && <>{slider(s, "enterTime", "How long it takes", 60, 900, 20, v => `${v} ms`, 180)}{slider(s, "enterDelay", "Wait before that", 0, 400, 20, v => v ? `${v} ms` : "None", 0)}</>}
            </Group>
            <Group title="New messages">{flag(gradient, "entrance", "New messages slide in", "In the chat you have open", true)}</Group>
        </>
    );
    if (section === "Pointing") return (
        <>
            <Group title="When you point at things" about="Pick what it's for, then how it moves. Each kind has its own.">
                <Chips list={Object.entries(TARGETS).map(([key, [name]]) => [name, key] as const)} value={over} set={setOver} />
                <Tiles label="Pointing" value={s[over] ?? ""} find={find} set={v => { s[over] = v; }} list={Object.entries(HOVER).map(([id, [name, about, css]]): Tile => ({ id, name, about, preview: <HoverArt kind={over} over={css((s.force ?? 100) / 100)} /> }))} />
                {slider(s, "force", "How strong", 20, 250, 10, v => `${v}%`, 100)}
            </Group>
            <Group title="When you press a button" about="While you hold it down. How strong it is follows the slider above.">
                <Tiles label="Pressing" value={s.pressed ?? ""} find={find} set={v => { s.pressed = v; }} list={Object.entries(PRESS).map(([id, [name, css]]): Tile => ({ id, name, preview: <HoverArt kind="hoverButtons" over={HOVER[s.hoverButtons]?.[2]((s.force ?? 100) / 100) ?? ""} down={css((s.force ?? 100) / 100) || "opacity: 1"} /> }))} />
            </Group>
            <Group title="Light when you point at something">
                <Chips list={[["Rows, buttons and menus", "edge"], ["Messages in chat", "messageEdge"]]} value={lit} set={setLit} />
                <Tiles label="Light" size="small" value={gradient[lit] ?? "theme"} find={find} set={v => { gradient[lit] = v; }} list={def("LunarLook", lit).map(({ label, value }): Tile => { const [name, about] = label.split(": "); return { id: value, name, about: about && about[0].toUpperCase() + about.slice(1), preview: value === "none" ? null : <LightArt kind={value === "theme" ? lit === "messageEdge" && gradient.edge !== "theme" ? gradient.edge ?? "run" : currentTheme()?.edge ?? "run" : value} /> }; })} />
                {slider(gradient, "edgeSpeed", "Seconds for one lap", 1, 8, 0.5, v => `${v} s`, 3)}
            </Group>
            <Group title="Servers">{flag(gradient, "servers", "Server icons lift when you point at them", "On the left", true)}</Group>
        </>
    );
    if (section === "Corners") return (
        <>
            <Group big title="Corners" about="One slider for everything: panels, buttons, menus, profiles, servers, folders, badges and pictures in chat.">
                <Range title="Roundness" value={Math.max(0, roundness())} min={0} max={40} show={v => roundness() < 0 && !v ? "Whatever suits the theme" : !v ? "Square" : `${v} px`} set={v => { s.round = v; }} />
                <Chips list={[["Theme's own", -1], ["Square", 0], ["Slightly round", 10], ["Round", 22], ["Very round", 40]]} value={roundness()} set={r => { s.round = r; if (r < 0) s.corners = "theme"; }} />
            </Group>
            <Group title="Where they show"><BuiltIn name="LunarTheme" only={["menus", "chat"]} /></Group>
        </>
    );
    if (section === "Outlines") return (
            <Group title="Outlines" about="The line around the channel list, the chat and the message box.">
                {still() && <div className="lunar-tip">Animations are off, so outlines hold still. <button className="lunar-chip" onClick={() => go("Speed")}>Performance</button></div>}
                <Tiles label="Outline" value={frameNow(themes.frame ?? "chase")} find={find} set={v => { themes.frame = v; }} list={[{ id: "none", name: "None", preview: null }, ...Object.entries(FRAMES).map(([id, [name, , about, group]]): Tile => ({ id, name, about, group, preview: <FrameArt name={id} /> }))]} />
                {slider(themes, "frameSpeed", "Seconds for one round", 2, 20, 1, v => `${v}`, 6)}
                {slider(themes, "frameWidth", "Thickness", 1, 6, 0.5, v => `${v} px`, 2)}
                <div><button className="lunar-mini" onClick={() => go("Transparency")}>How see-through they are</button></div>
            </Group>
    );
    if (section === "Profile pictures") {
        const me = (UserStore.getCurrentUser() as any)?.getAvatarURL?.(undefined, 128);
        const faces = [me, pictureUrl("lilypond", { ...themes, backdrop: "own" }), pictureUrl("letterwriter", { ...themes, backdrop: "own" })];
        return (
            <>
                <Group big title="Shape" about="Every shape keeps the middle of the picture and never stretches it. The number is how much of the original picture stays visible. Discord's own circle keeps 79%.">
                    <Tiles label="Picture shape" size="large" value={s.avatar} find={find} set={v => { s.avatar = v; }} list={Object.entries(SHAPES).map(([id, { name, about, keeps }]) => ({ id, name: `${name}, ${keeps}%`, about, preview: <div className="lp-pics">{faces.map((f, i) => <i key={i} className="lp-pic" style={picStyle(id, "none", 50, f)} />)}</div> }))} />
                </Group>
                <Group title="Frame" about="On messages in chat. Nothing is ever drawn over the picture itself. The big preview below shows the one you use, at both sizes. Drawn frames are made for round pictures, so they use a circle.">
                    <div className="lp-frame-try"><i className="lp-pic" style={picStyle(s.avatar, s.avatarFrame ?? "none", 104, me, s.frameTint)} /><div><i className="lp-pic" style={picStyle(s.avatar, s.avatarFrame ?? "none", 40, me, s.frameTint)} /><span><b>{(UserStore.getCurrentUser() as any)?.globalName ?? "You"}</b><small>In chat</small></span></div></div>
                    <Chips list={[["Its own colors", ""], ["My theme's", "theme"], ["A color I pick", "own"]]} value={!s.frameTint ? "" : s.frameTint === "theme" ? "theme" : "own"} set={v => { s.frameTint = v === "own" ? accents().slice(0, 2).join() : v; }} />
                    {!!s.frameTint && s.frameTint !== "theme" && pair("frame", s.frameTint.includes(",") ? s.frameTint : `${s.frameTint},${accents()[1]}`, v => { s.frameTint = v; }, ["Frame color", "Gems and flowers"])}
                    <Tiles label="Picture frame" value={s.avatarFrame ?? "none"} find={find} set={v => { s.avatarFrame = v; }} list={Object.entries(PIC_FRAMES).map(([id, [name, about]]) => ({ id, name, about, preview: <FramePic style={() => picStyle(s.avatar, id, 72, me, s.frameTint)} />, group: FRAMES_OF(id) }))} />
                </Group>
            </>
        );
    }
    const off = s.noCursor && <div className="lunar-tip" role="status">All cursor effects are switched off. <button className="lunar-chip" onClick={() => { s.noCursor = false; }}>Turn them back on</button></div>;
    if (section === "Pointers") {
        const now = pointerOf(s.cursor), id = now ? Object.keys(POINTERS).find(k => POINTERS[k] === now[0])! : "normal";
        return (
            <Group big title="Cursors" about="Normal, over something you can click, and while you press. Point at a card to use that cursor, and press to feel it.">
                {off}
                <ColorField label="Color" about={s.cursorFill ? "Painted over any drawn cursor" : "Each cursor's own"} value={s.cursorFill || now?.[1] || now?.[0].fill || "#ffffff"} open={open === "fill"} onOpen={o => setOpen(o ? "fill" : "")} set={v => { s.cursorFill = v; }} reset={() => { s.cursorFill = ""; }} />
                <ColorField label="Outline" about="Keep it far from the main color, so you can see it on light and dark" value={s.cursorEdge || "#17181f"} open={open === "edge"} onOpen={o => setOpen(o ? "edge" : "")} set={v => { s.cursorEdge = v; }} reset={() => { s.cursorEdge = ""; }} />
                <ColorField label="Rim over things you can click" about={s.cursorLight ? "Your own" : "Follows your theme"} value={s.cursorLight || accents()[0]} open={open === "light"} onOpen={o => setOpen(o ? "light" : "")} set={v => { s.cursorLight = v; }} reset={() => { s.cursorLight = ""; }} />
                    <FormSwitch title="Turn off all cursor effects" description="Cursor, trail, follower and clicks, all at once. The command menu can do this too, with Ctrl+Shift+E" value={!!s.noCursor} hideBorder onChange={v => { s.noCursor = v; }} />
                {slider(s, "cursorSize", "Size", 20, 64, 2, v => `${v} px`, 32)}
                <Tiles label="Cursor" value={id} find={find} set={v => { s.cursor = v; if (v !== "normal") s.noCursor = false; }} list={[{ id: "normal", name: "Normal", about: "Windows' own", preview: <span className="lp-icons-own">No changes</span> }, ...Object.entries(POINTERS).map(([key, p]): Tile => { return { id: key, name: p.name, about: p.about, group: p.kind, preview: <CursorArt p={p} fill={s.cursorFill || undefined} edge={s.cursorEdge || undefined} size={s.cursorSize || 32} /> }; })]} />
                <p className="lunar-quiet">The ones from the Open Cursor Library were made by other people and given to the public domain on rw-designer.com: {[...new Set(Object.values(POINTERS).map(p => p.by).filter(Boolean))].join(", ")}.</p>
            </Group>
        );
    }
    if (section === "Trails") {
        const shape = on("CursorTrails", "shape", trail, "sparkle"), own = (trail.color ?? "").match(/#[\da-f]{6}/i)?.[0];
        return (
            <>
                <Group big title="Cursor trails" about="They follow your mouse exactly, and nothing runs while it's still.">
                    {off}
                    <Tiles label="Trail" value={shape} find={find} set={v => use("CursorTrails", "shape", v)} list={[{ id: "none", name: "No trail", preview: null }, ...TRAIL_GROUPS.flatMap(g => TRAILS.filter(t => t.group === g)).map(({ label, value, group }): Tile => ({ id: value, name: label, group, preview: <TrailArt shape={value} /> }))]} />
                    {shape !== "none" && <>
                        <div><b className="lunar-label">Kind of trail</b><Chips list={Object.entries(TRAIL_KINDS).map(([name, v]) => [name, name] as const)} value={Object.keys(TRAIL_KINDS).find(n => Object.entries(TRAIL_KINDS[n]).every(([k, v]) => (trail[k] ?? (k === "amount" ? 3 : k === "alpha" ? 100 : 1)) === v))} set={n => Object.assign(trail, TRAIL_KINDS[n])} /></div>
                        <div><b className="lunar-label">Added to it</b><Chips list={def("CursorTrails", "extra").map(o => [o.label, o.value] as const)} value={trail.extra ?? "none"} set={v => { trail.extra = v; }} /></div>
                        {slider(trail, "length", "Length and fade time", 0.3, 2.5, 0.1, percent)}
                        {slider(trail, "amount", "Density", 1, 5, 1, v => ["Sparse", "Light", "Normal", "Close", "Dense"][Math.round(v) - 1], 3)}
                        {slider(trail, "size", "Size", 0.4, 2, 0.1, percent)}
                        {slider(trail, "speed", "Drift speed", 0, 2.5, 0.1, percent)}
                        {slider(trail, "alpha", "How solid", 10, 100, 5, v => `${v}%`, 100)}
                        <ColorField label="Color" about={own ? "Your own color" : "Follows your palette"} value={own ?? accents()[0]} open={open === "trail"} onOpen={o => setOpen(o ? "trail" : "")} set={v => { trail.color = v; }} reset={() => { trail.color = ""; }} />
                    </>}
                </Group>
                <Group title="Following the cursor"><Tiles label="Follower" value={s.follow ?? "none"} find={find} set={v => { s.follow = v; }} list={Object.entries(FOLLOW).map(([id, [name, about]]) => ({ id, name, about, preview: id === "none" ? null : <div className="lp-follow" aria-hidden="true"><span>Link</span><div className="lunar-follow" data-kind={id}><i /></div><div className="lunar-follow" data-kind={id} data-over=""><i /></div></div> }))} /></Group>
            </>
        );
    }
    if (section === "Clicks") return (
            <>
                <Group big title="Click effects" about="Pick one for each mouse button. All of them play right here.">
                    {off}
                    <Chips list={[["When I click", "click"], ["When I right-click", "clickRight"]]} value={button} set={setButton} />
                    <Tiles label="Click effect" size="small" value={CLICKS[s[button]] ? s[button] : CLICK_MOVED[s[button]] ?? "none"} find={find} set={v => { s[button] = v; if (v !== "none") s.noCursor = false; }} list={[{ id: "none", name: "Nothing", preview: null }, ...Object.entries(CLICKS).map(([id, [name, group]]): Tile => ({ id, name, group, preview: <ClickArt kind={id} /> }))]} />
                </Group>
                <Group title="Size and speed">
                    <div><b className="lunar-label">Size</b><Chips list={[["Small", 0.7], ["Medium", 1], ["Large", 1.5]]} value={s.clickSize ?? 1} set={v => { s.clickSize = v; }} /></div>
                    <div><b className="lunar-label">Speed</b><Chips list={[["Quick", 0.6], ["Normal", 1], ["Slow", 1.6]]} value={s.clickTime ?? 1} set={v => { s.clickTime = v; }} /></div>
                    {slider(s, "clickAmount", "How many pieces", 0.4, 2, 0.1, percent)}
                    {slider(s, "clickAlpha", "How solid", 0.2, 1, 0.05, percent)}
                </Group>
                <Group title="Colors of clicks">
                    <Chips list={[["My theme's", ""], ["Colors I pick", "own"]]} value={s.clickColors ? "own" : ""} set={v => { s.clickColors = v ? accents().slice(0, 2).join() : ""; }} />
                    {!!s.clickColors && pair("clicks", s.clickColors, v => { s.clickColors = v; }, ["First color", "Second color"])}
                </Group>
            </>
    );
    if (section === "Deleted") return <DeletedPage />;
    if (section === "Typing") {
        const letters = on("TypingAnimations", "effect", typing, "fade");
        return (
            <>
                <Group big title="Typing animations" about="They only draw over the message box for a moment. What you type is never held up or changed.">
                    <Tiles label="Typing animation" value={letters !== "none" && typing.letters === false ? "none" : letters === "none" ? letters : typingNow(letters)} find={find} set={v => { if (v === "none" && (typing.caret ?? "none") !== "none") typing.letters = false; else { typing.letters = true; use("TypingAnimations", "effect", v); } }} list={[{ id: "none", name: "None", about: "Letters just appear", preview: <div className="lp-type"><span>hello</span></div> }, ...TYPING.map((t): Tile => ({ id: t.value, name: t.name, about: t.about, group: t.group, preview: <TypeArt effect={t.value} /> }))]} />
                    {letters !== "none" && <>
                        {slider(typing, "duration", "How long each one lasts", 150, 1200, 50, v => `${v} ms`, 600)}
                        {slider(typing, "wait", "Wait before each letter", 0, 300, 10, v => v ? `${v} ms` : "None", 0)}
                        <div><b className="lunar-label">Where letters come from</b><Chips list={def("TypingAnimations", "way").map(o => [o.label, o.value] as const)} value={typing.way ?? "usual"} set={v => { typing.way = v; }} /></div>
                        {slider(typing, "shine", "Light around them", 0, 200, 10, v => v ? `${v}%` : "None", 0)}
                        {slider(typing, "pieces", "Small pieces that fly off", 25, 200, 25, v => `${v}%`, 100)}
                    </>}
                </Group>
                <Group title="Text cursor" about="The blinking line in the message box. Yours glides to the next letter instead of jumping.">
                    <Tiles label="Text cursor" size="small" value={isPluginEnabled("TypingAnimations") ? typing.caret ?? "none" : "none"} find={find} set={v => { if (v !== "none" && !isPluginEnabled("TypingAnimations")) { typing.letters = false; use("TypingAnimations", "caret", v, "\0"); } else typing.caret = v; }} list={[{ id: "none", name: "Discord's own", preview: <div className="lp-caret">moon<div className="lunar-caret lunar-caret-line" style={{ filter: "grayscale(1)" }} /></div> }, ...Object.entries(CARETS).map(([id, name]): Tile => ({ id, name, preview: <div className="lp-caret">moon<div className={`lunar-caret lunar-caret-${id}`} /></div> }))]} />
                    <label className="lunar-field"><span>Blinking<small>It holds still while you type</small></span><Picker label="Blinking" options={def("TypingAnimations", "blink")} value={typing.blink ?? "smooth"} set={v => { typing.blink = v; }} /></label>
                    {slider(typing, "glide", "Glide time", 0, 200, 10, v => v ? `${v} ms` : "Jumps", 90)}
                </Group>
            </>
        );
    }
    return null;
}
