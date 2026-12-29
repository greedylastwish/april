/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { finds } from "@utils/lunarSearch";
import { BuiltIn } from "@components/lunar/extras";
import { PluginCard } from "@components/settings/tabs/plugins/PluginCard";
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
import { jump, usePlace } from "@components/lunar/places";
import { SettingsTab } from "@components/settings/tabs/BaseTab";
import { previewTrail, TRAILS } from "@plugins/cursorTrails";
import { PingOptions } from "@plugins/loudPings";
import { applyLook, colorsOf, LookEditor } from "@plugins/messageLogger/look";
import { pair as gradientPair } from "@plugins/lunarLook";
import { frameElement, FRAMES } from "@plugins/lunarThemes/frames";
import { GROUPS, isLocked } from "@plugins/lunarThemes/groups";
import { Stage } from "@plugins/lunarThemes/stage";
import { byId } from "@plugins/lunarThemes/themes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { pictureUrl, usePictures } from "@plugins/lunarThemes/wall";
import { GARLANDS, garland, season } from "@plugins/seasonalDecor";
import { borderArt, BORDERS, packArt, PACKS as CORNERS, type Paint } from "@plugins/seasonalDecor/packs";
import { CARETS, demoType, stillType, TYPING } from "@plugins/typingAnimations";
import { accents } from "@utils/lunarRoot";
import { chooseFile } from "@utils/web";
import { showToast, useEffect, useRef, useState, UserStore } from "@webpack/common";

import { CLICKS, EXTRAS, FONT_KINDS, FONTS, FRAME_REACH, frameImage, LOOK_KINDS, PAIRS, PIC_FRAMES, PIECES, piecesOf, pointerImages, pointerOf, POINTERS, PRESETS, SHAPES, shapeOf } from "./choices";
import { Demo, DemoCss, IconArt, IconsPage, PartsPage } from "./demos";
import { clean } from "./clean";
import { FOLLOW } from "./follow";
import { burstAt, copyLook, FILE, googleUrl, loadFile, PairPicker, roundness, TextColors, useLook } from "./index";
import { FoldersPage } from "./folders";
import { isRetired, offered } from "./retired";
import { PAINT_WORDS, PaintsPage } from "./paints";
import { iconStyle, PACKS as ICONS, PARTS, realPack } from "./parts";
import { currentTheme, playOpen } from "@plugins/lunarThemes";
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
    const [ref, seen] = useSeen<HTMLDivElement>(), active = useActive(ref);
    useEffect(() => { if (seen && ref.current) return active ? demoType(ref.current, effect) : stillType(ref.current, effect); }, [active, seen]);
    return <div ref={ref} className="lp-type"><span>say it</span></div>;
}
function ClickArt({ kind }: { kind: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>(), active = useActive(ref);
    useEffect(() => {
        const box = ref.current;
        if (!active || !box) return;
        const go = () => burstAt(box.clientWidth / 2, box.clientHeight / 2 - 4, kind, box, 0.95);
        go();
        const timer = setInterval(go, 900);
        return () => clearInterval(timer);
    }, [active]);
    // Before you point at it, the same burst stopped where it's widest
    useEffect(() => {
        const box = ref.current;
        if (!box || !seen) return;
        burstAt(box.clientWidth / 2, box.clientHeight / 2 + 4, kind, box, 1.25);
        const now = [...box.children].flatMap(c => c.getAnimations());
        now.forEach((a, i) => { a.pause(); a.currentTime = kind === "ring" ? 110 + i * 100 : kind === "pulse" ? 70 : kind === "ticks" ? 60 : (a.effect!.getComputedTiming().duration as number) * 0.46; });
        // Some rise and some fall, so what there is goes to the middle
        const all = [...box.children].map(c => c.getBoundingClientRect()), own = box.getBoundingClientRect(), mid = (Math.min(...all.map(r => r.top)) + Math.max(...all.map(r => r.bottom))) / 2;
        const off = (own.top + own.height / 2 - mid) / (own.width / (box.offsetWidth || 1) || 1);
        for (const c of box.children) (c as HTMLElement).style.marginTop = `${off}px`;
        return () => box.replaceChildren();
    }, [seen]);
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
/** Corners and strips as they sit in the chat, with messages in front of them */
function DecorArt({ corner, border, paint, spot = "behind" }: { corner?: string; border?: string; paint?: Paint; spot?: string; }) {
    const [ref, seen] = useSeen<HTMLDivElement>();
    return <div ref={ref} className="lp-scene" data-spot={corner ? spot : undefined} aria-hidden="true">{seen && <>
        {border && <b style={{ backgroundImage: borderArt(border, paint) }} />}
        {corner && [0, 1, 2, 3].map(i => <i key={i} style={{ backgroundImage: packArt(corner, paint) }} />)}
        <span><u /><s /></span><span><u /><s /></span></>}
    </div>;
}

/** One moment out of each startup animation */
function OpeningArt({ kind }: { kind: string; }) {
    const theme = currentTheme(), own = theme && pictureUrl(theme.id, { ...Settings.plugins.LunarThemes, backdrop: "own" } as any), picture = own || pictureUrl("lilypond", { ...Settings.plugins.LunarThemes, backdrop: "own" } as any);
    return <div className="lp-open" data-kind={kind} style={kind === "glass" || kind === "film" ? { backgroundImage: `url("${picture}")` } : undefined} aria-hidden="true">{kind === "theme" ? theme && <b><Motif name={theme.mark} size={34} />{theme.name.split(" — ")[0]}</b> : <><i /><img src={LOGO} alt="" /></>}</div>;
}
const DECOR_SPOTS = [["behind", "Behind the chat", "Under the text"], ["front", "In front of the chat", "Over everything in it"], ["window", "Around the window", "Hugs the outer edges"], ["list", "Channel list", ""], ["members", "Member list", "In servers"], ["all", "Window and chat", ""]] as const;
/** The whole window, small, with the corners where they would be */
function SpotArt({ spot, art }: { spot: string; art: string; }) {
    const pieces = (small?: boolean) => [0, 1, 2, 3].map(i => <u key={i} data-small={small || undefined} style={{ backgroundImage: art }} />);
    return <div className="lp-spot" data-spot={spot} aria-hidden="true"><i /><i>{spot === "list" && pieces(true)}</i><i>{(spot === "behind" || spot === "front" || spot === "all") && pieces()}</i><i>{spot === "members" && pieces(true)}</i>{(spot === "window" || spot === "all") && pieces()}</div>;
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

const MoveArt = ({ values }: { values: Record<string, any>; }) => { const h = HOVER[values.hoverButtons]?.[2](values.force / 100) ?? ""; return <div className="fatal-move" style={Object.fromEntries(h.split("; ").filter(r => /^(translate|scale|rotate|--)/.test(r)).map(r => { const at = r.indexOf(":"); return [`--m-${r.slice(0, at).replace("--", "")}`, r.slice(at + 1).trim()]; })) as any}><span>{values.enter ? ENTER[values.enter][0] : "Normal"}</span></div>; };
function EnterDemo({ way, time }: { way: string; time: number; }) {
    const ref = useRef<HTMLDivElement>(null), [n, again] = useState(0);
    useEffect(() => { const [, , from, ease] = ENTER[way] ?? ENTER[""]; if (from) ref.current?.animate([Object.fromEntries(from.split("; ").map(r => { const at = r.indexOf(":"); return [r.slice(0, at).replace(/-(\w)/g, (_, c) => c.toUpperCase()), r.slice(at + 1).trim()]; })), {}], { duration: time, easing: ease ?? "cubic-bezier(0.2, 0.9, 0.3, 1)" }); }, [way, time, n]);
    return <div className="fatal-enter-demo"><div ref={ref}><b>Mark as read</b><span>Mute channel</span><span>Copy link</span></div><button className="lunar-button" onClick={() => again(n + 1)}>Play it</button></div>;
}

// ---------- The menu on the left ----------
type Sub = [id: string, name: string, about: string, icon: string];
/**
 * Every line in the menu is one thing, under its own name, so nothing has to be looked for inside something else. Parts only fold
 * open where they really belong to the same thing. Something new gets a line of its own
 */
const GROUPED: [heading: string, list: [icon: string, name: string, pages: Sub[]][]][] = [
    ["Whole look", [
        ["wand", "Ready-made looks", [["Whole looks", "Ready-made looks", "", "wand"]]],
        ["search", "Every pack", [["Packs", "Every pack", "", "search"]]],
        ["refresh", "Mix and lock", [["Mix", "Mix and lock", "", "refresh"]]],
        ["archive", "Setups", [["Setups", "Setups", "", "archive"]]],
        ["share", "Share", [["Share", "Share", "", "share"]]],
        ["undo", "Undo history", [["History", "Undo history", "", "undo"]]]
    ]],
    ["Colors and letters", [
        ["palette", "Colors", [["Color palettes", "Colors", "", "palette"]]],
        ["brush", "Color anything", [["Paints", "Color anything", "", "brush"]]],
        ["type", "Fonts", [["Typography", "Fonts", "", "type"]]]
    ]],
    ["Cursor", [
        ["pointer", "Cursor", [["Pointers", "Cursor", "", "pointer"]]],
        ["sparkle", "Cursor trails", [["Trails", "Cursor trails", "", "sparkle"]]],
        ["target", "Click effects", [["Clicks", "Click effects", "", "target"]]]
    ]],
    ["Chat", [
        ["inbox", "Message bubbles", [["Bubbles", "Message bubbles", "", "inbox"]]],
        ["sliders", "Message style", [["Message looks", "Style and spacing", "Cards, bars, zebra, and room between people", "sliders"], ["Message marks", "Lines, mentions and quotes", "Day lines, new messages, pings and quotes", "note"], ["Reading", "Easier to read", "Shade, times, links and stripes", "search"], ["Message plugins", "Frames, labels and times", "And small pictures next to mentions", "puzzle"]]],
        ["trash", "Deleted messages", [["Deleted", "Deleted messages", "", "trash"]]],
        ["image", "Pictures and emoji", [["Chat pictures", "Pictures and emoji", "Frames, sizes and shapes", "image"], ["Emoji plugins", "Moving emoji", "Emoji effects and word bursts", "sparkle"]]],
        ["note", "Message box", [["Box look", "How it looks", "Its shape, glow and buttons", "note"], ["Box plugins", "While typing", "Letter counter, and who else is typing", "puzzle"]]],
        ["type", "Typing animations", [["Typing", "Typing animations", "", "type"]]]
    ]],
    ["Lists", [
        ["compass", "Servers", [["Server looks", "How they look", "Size and shape of the icons", "compass"], ["Server plugins", "Folder strip and counters", "Above and beside your servers", "puzzle"]]],
        ["folder", "Folder icons", [["Folder icons", "Folder icons", "", "folder"]]],
        ["more", "Channels and DMs", [["Channel looks", "How they look", "Rows, category names and what's open", "more"], ["Channel plugins", "Pins, hidden channels and typing", "And where people are typing", "puzzle"]]],
        ["person", "Member list", [["Member looks", "Member list", "", "person"]]],
        ["star", "Names and badges", [["People plugins", "Names and badges", "", "star"]]],
        ["face", "Profile pictures", [["Profile pictures", "Profile pictures", "", "face"]]]
    ]],
    ["Panels and icons", [
        ["star", "Icons", [["Icons", "Icons", "", "star"]]],
        ["window", "Panel style", [["Panel style", "Panel style", "", "window"]]],
        ["window", "Transparency", [["Transparency", "Transparency", "", "window"]]],
        ["panel", "Corners", [["Corners", "Corners", "", "panel"]]],
        ["target", "Outlines", [["Outlines", "Outlines", "", "target"]]],
        ["sparkle", "Decorations", [["Decorations", "Decorations", "", "sparkle"]]],
        ["sliders", "Layout", [["Layouts", "Layout", "", "sliders"]]],
        ["more", "Menus and hover text", [["Window looks", "Menus and hover text", "", "more"]]],
        ["chevron", "Scrollbars and loading", [["Scrolling", "Scrollbars and loading", "", "chevron"]]],
        ["bell", "Pings and unread", [["Pings", "Pings and unread", "", "bell"]]],
        ["brush", "Part by part", [["Parts", "Part by part", "", "brush"]]]
    ]],
    ["Movement", [
        ["play", "Startup", [["Startup", "Startup", "", "play"]]],
        ["calm", "Speed and calm mode", [["Motion", "Speed and calm mode", "", "calm"]]],
        ["window", "How things appear", [["Appearing", "How things appear", "", "window"]]],
        ["pointer", "When you point at things", [["Pointing", "When you point at things", "", "pointer"]]]
    ]],
    ["When and where", [
        ["home", "Per server", [["Places", "Per server", "", "home"]]],
        ["moon", "Day and night", [["By time", "Change by itself", "Day and night, or a new look now and then", "moon"], ["Night plugins", "Night light", "Warmer and dimmer at night", "lamp"]]]
    ]],
    ["Extras", [
        ["hidden", "Hide things", [["Hide", "Hide things", "", "hidden"]]],
        ["shield", "Privacy", [["Privacy", "Privacy", "", "shield"]]],
        ["paw", "Just for fun", [["Fun", "Just for fun", "", "paw"]]]
    ]]
];
const MENU = GROUPED.flatMap(g => g[1]);
/** Names from before, for links that still use them */
const WAS: Record<string, string> = { Details: "Window looks", Switches: "Hide", Lists: "People plugins", "Cursor effects": "Trails" };
const homeOf = (section: string) => MENU.find(m => m[2].some(p => p[0] === section)) ?? MENU[0];
/** Which small looks are on which page */
const PARTS_ON: Record<string, string[]> = {
    Layouts: ["arrange", "gaps"], "Message looks": ["messages", "groups"], "Message marks": ["dividers", "fresh", "mentions", "pings", "quotes"], "Chat pictures": ["media", "emoji"], "Box look": ["input"], "Server looks": ["servers", "icons", "picks"],
    "Channel looks": ["channels", "select", "hover", "headers"], "Member looks": ["members", "profiles", "status"], "Window looks": ["menus", "tips", "window", "notes"], Scrolling: ["scroll", "loading"], Pings: ["badges"], Motion: ["motion"]
};
const partHome = (id: string) => Object.keys(PARTS_ON).find(k => PARTS_ON[k].includes(id)) ?? "Layouts";
/** Which switches are on which page. The first set they come from is in choices.ts */
const EXTRAS_ON: Record<string, [title: string, keys: string[]][]> = {
    Hide: [["Above your DMs", ["nitro", "shop", "quests", "active"]], ["In the message box", ["gift", "gif", "sticker", "apps"]], ["Around names", ["tags", "decorations", "nameplates"]], ["Everywhere else", ["help", "typing", "bars"]]],
    Reading: [["", ["backing", "links", "dividers", "stripes", "times", "notimes", "avatars"]]], "Chat pictures": [["Size and shadow", ["emoji", "small", "shadow"]]], Privacy: [["", Object.values(EXTRAS.privacy[1]).map(x => x[0])]], Fun: [["", Object.values(EXTRAS.fun[1]).map(x => x[0])]]
};
const allExtras = Object.values(EXTRAS).flatMap(([, list]) => list);
const extraHome = (id: string) => Object.keys(EXTRAS_ON).find(k => EXTRAS_ON[k].some(([, keys]) => keys.includes(id))) ?? "Hide";
/** Plugins that change how something looks sit beside the rest of it */
const PLUGINS_ON: Record<string, string[]> = {
    "Night plugins": ["NightLight"], "Message plugins": ["MessageFrames", "Labels", "TimeFormat", "MentionAvatars"], "Emoji plugins": ["EmojiEffects"], "Box plugins": ["CharacterCounter", "TypingTweaks"], "Server plugins": ["BetterFolders", "PlainFolderIcon", "ServerListIndicators"], "Channel plugins": ["TypingIndicator", "PinDMs", "HideChannels"],
    "People plugins": ["EditUsers", "ShowMeYourName", "RoleColorEverywhere", "PlatformIndicators", "MyBadges", "UserMessagesPronouns", "MemberCount", "AlwaysExpandRoles"]
};
/** What it's called, extra words to find it by, where it is, and the exact choice there */
type Hit = [name: string, words: string, section: string, find?: string];
const words = (r: Record<string, any>, section: string, kind: string, name = (v: any) => v[0] as string): Hit[] => Object.entries(r).map(([id, v]) => [name(v), kind, section, id]);
const live = <T,>(label: string, list: Record<string, T>) => Object.fromEntries(offered(label, list));
const INDEX = (): Hit[] => [
    ...PRESETS.map(([n, about]): Hit => [n, `whole look ${about}`, "Whole looks"]),
    ...Object.entries(PARTS).flatMap(([id, p]): Hit[] => [[p.title, p.about, partHome(id), `${id}/`], ...p.looks.filter(l => !isRetired(p.title, l[0])).map(([look, n, about]): Hit => [`${p.title}: ${n}`, about, partHome(id), `${id}/${look}`])]),
    ...PAINT_WORDS.map(([n, w, id]): Hit => [n, w, "Paints", id]), ["Folder icons", "custom folder icon color picture upload background", "Folder icons"],
    ...words(ICONS, "Icons", "icon pack"), ...words(live("Outline", FRAMES), "Outlines", "panel outline border"), ...words(live("Corner ornaments", CORNERS), "Decorations", "corner ornament decoration"), ...words(BORDERS, "Decorations", "border strip trim decoration"), ...words(GARLANDS, "Decorations", "garland hanging decoration"),
    ...words(SHAPES, "Profile pictures", "avatar picture shape", v => v.name), ...words(live("Picture frame", PIC_FRAMES), "Profile pictures", "avatar picture frame"), ...words(live("Cursor", POINTERS), "Pointers", "cursor pointer mouse", v => v.name),
    ...TRAILS.filter(t => !isRetired("Trail", t.value)).map((t): Hit => [t.label, "cursor trail pointer mouse", "Trails", t.value]), ...words(live("Click effect", CLICKS), "Clicks", "click effect"), ...words(FOLLOW, "Trails", "follows the cursor cursor"),
    ...TYPING.filter(t => !isRetired("Typing animation", t.value)).map((t): Hit => [t.name, "typing animation letters", "Typing", t.value]), ...Object.entries(CARETS).map(([id, n]): Hit => [n, "text cursor caret blinking typing", "Typing", id]), ...FONTS.map(([n, kind]): Hit => [n, `font typeface ${kind}`, "Typography"]),
    ...Object.values(EXTRAS).flatMap(([t, list]) => list.map(([id, n, about]): Hit => [n, `${t} ${about}`, extraHome(id)])),
    ["A look for one server, channel or chat", "per server different theme dm place own look", "Places"], ["Every pack in one place", "packs library all icons cursors pointers trails decorations frames borders browse favorites collection", "Packs"], ["Undo history", "undo redo go back previous versions restore", "History"], ["Your own icons", "custom icon upload svg png picture button server folder channel pack", "Icons"], ["Day and night looks", "schedule automatic time rotate rotation", "By time"], ["Mix me a look", "random randomizer surprise shuffle roulette", "Mix"], ["Lock pieces", "keep protect overwrite", "Mix"], ["Setups", "profiles gaming work plugins preset manager", "Setups"], ["Saved pieces", "components part fonts only", "Setups"],
    ["How menus appear", "entrance animation popup transition", "Appearing"], ["When you point at buttons", "hover animation effect", "Pointing"], ["Pressing a button", "click press animation", "Pointing"], ["When you right-click", "right click effect burst", "Clicks"],
    ["Clock in the title bar", "time", "Window looks"], ["Quieter message box", "fade buttons", "Box look"], ["Panel style", "shape layout islands glass bubbles neon crystal terminal", "Panel style"], ["Startup animation", "intro opening blossom piano", "Startup"], ["Hide the ads above my name", "quest promotion", "Hide"], ["Matching statuses", "online idle dots theme color", "Member looks"], ["Calm mode", "stop animations motion", "Motion"], ["How fast menus open", "speed animation duration transition", "Motion"], ["New messages slide in", "animation entrance", "Appearing"], ["Server icons lift", "animation hover", "Pointing"], ["Light around what you point at", "hover edge", "Pointing"], ...PAIRS.map(([n, h, b]): Hit => [`${n} fonts`, `font pair ${h} ${b}`, "Typography"]), ["Turn off all cursor effects", "disable pointer mouse", "Pointers"], ["Deleted messages", "deleted removed message color rainbow style outline customize log history edited", "Deleted"], ["Color of deleted messages", "deleted rainbow gold hex customize", "Deleted"], ["Roundness", "corners radius", "Corners"], ["Message text size", "font bigger smaller", "Typography"], ["Gradient", "accent colors palette", "Color palettes"], ["Text color", "palette", "Color palettes"]
];

const KIND: Record<string, string> = { "icon pack": "A set of icons for calls, the message box and the top bar", "panel outline border": "An animated outline for the panels", "corner ornament decoration": "An ornament in the corners of the chat", "garland hanging decoration": "Hangs along the top of the window", "avatar picture shape": "A shape for profile pictures", "avatar picture frame": "A frame around profile pictures", "cursor pointer mouse": "A mouse cursor", "cursor trail pointer mouse": "A trail behind the cursor", "click effect": "What happens when you click", "follows the cursor cursor": "Follows the cursor around", "typing animation letters": "How letters appear while you type", "text cursor caret blinking typing": "The blinking line in the message box" };
addEntries(() => [
    ...Object.entries(SECTIONS).map(([id, x]): Entry => [`${x.name}: its own look`, "Color, gradient, texture, edge, shadow, corners and font of just that part", "Personalize, Part by part", { page: "lunar_personal", section: "Parts", find: id }, `${x.about} style element texture gradient shadow border font`]),
    ...INDEX().map(([n, w, section, find]): Entry => [n, KIND[w] ?? (w.startsWith("font typeface") ? "A font for all of Discord" : w[0].toUpperCase() + w.slice(1)), `Personalize, ${homeOf(section)[1]}`, { page: "lunar_personal", section, find, text: find ? undefined : n }, w]),
    ["Corners", "How round panels, buttons, menus, servers, folders and badges are", `Personalize, ${homeOf("Corners")[1]}`, { page: "lunar_personal", section: "Corners", text: "Roundness" }, "roundness radius round square folders badges"],
    ["Transparency", "Panels, message bubbles, outlines and the background, all in one place", `Personalize, ${homeOf("Transparency")[1]}`, { page: "lunar_personal", section: "Transparency" }, "transparent see-through opacity opaque solid clear glass translucent invisible fade alpha panels bubbles background"],
    ["Message bubbles", "How see-through, round and colored the boxes around messages are", `Personalize, ${homeOf("Bubbles")[1]}`, { page: "lunar_personal", section: "Bubbles" }, "chat bubble color edge round cards box background messages"],
    ["Outline thickness", "The line around the panels", `Personalize, ${homeOf("Outlines")[1]}`, { page: "lunar_personal", section: "Outlines", text: "Thickness" }, "border width"],
    ...Object.entries(PLUGINS_ON).flatMap(([where, list]) => list.filter(n => plugins[n]).map(n => [n, where] as const)).map(([n, where]): Entry => [n.replace(/([a-z])([A-Z])/g, "$1 $2"), plugins[n].description, `Personalize, ${homeOf(where)[1]}`, { page: "lunar_personal", section: where }, "names folders members servers"]),
    ["Cursor size", "In pixels", `Personalize, ${homeOf("Pointers")[1]}`, { page: "lunar_personal", section: "Pointers", text: "Size" }, "cursor pointer mouse bigger"],
    ["Share your look", "Copy everything as a code, or paste a friend's", `Personalize, ${homeOf("Share")[1]}`, { page: "lunar_personal", section: "Share" }, "import export code"]
]);

export function PersonalTab() {
    const s = useSettings(["plugins.LunarPersonal.*"]).plugins.LunarPersonal as any;
    const all = useSettings(["plugins.LunarThemes.*", "plugins.LunarLook.*", "plugins.CursorTrails.*", "plugins.TypingAnimations.*", "plugins.SeasonalDecor.*", "plugins.LoudPings.enabled" as any, "plugins.MessageLogger.*" as any]).plugins as any;
    const { LunarThemes: themes, LunarLook: gradient, CursorTrails: trail, TypingAnimations: typing, SeasonalDecor: decor } = all;
    const [section, setSection] = useState("Whole looks");
    const [find, setFind] = useState<string>();
    const [near, setNear] = useState<string>();
    const [sure, setSure] = useState(false), [shut, setShut] = useState(false);
    const top = useRef<HTMLDivElement>(null);
    usePictures();
    const go = (name: string, exact?: string) => {
        name = WAS[name] ?? name;
        setSection(name);
        setShut(false);
        setFind(exact);
        if (!exact) showIn(top.current, "start");
    };
    usePlace("lunar_personal", p => { if (p.section) go(p.section, p.find); });
    const [, group, tabs] = homeOf(section), shown = shut ? "" : section;
    // Search can bring you to a category further down the menu
    useEffect(() => showIn(top.current?.querySelector("nav [aria-current]"), "nearest"), [group]);
    const body = (id: string, name: string) => <>
        <Page {...{ section: id, s, themes, gradient, trail, typing, decor, find, go }} />
        {OF[id] && <button className="lunar-mini lunar-studio-page" onClick={() => withUndo(`${name} is back to normal`, () => resetPage(id))}><LunarIcon name="undo" size={15} />Put this back to normal</button>}
    </>;

    return (
        <SettingsTab>
            <div ref={top} className="lunar-studio">
                <nav aria-label="Personalize">
                    {GROUPED.map(([heading, list]) => <div key={heading} role="group" aria-label={heading}><h4>{heading}</h4>{list.map(([icon, name, pages]) => <button key={name} aria-current={name === group ? "page" : undefined} onClick={() => go(pages[0][0])}><LunarIcon name={icon} size={17} />{name}</button>)}</div>)}
                    <button className="lunar-studio-reset" onBlur={() => setSure(false)} onClick={() => { if (!sure) return setSure(true); setSure(false); withUndo("Everything in Personalize is back to normal", resetAll); }}><LunarIcon name={sure ? "warn" : "undo"} size={18} />{sure ? "Click again to reset" : "Reset all of this"}</button>
                </nav>
                <main onPointerOver={e => { if (SPOTS[shown]) setNear(spotOf(e.target as Element)); }}>
                    {group !== "Per server" && <PlaceBar />}
                    {!!SPOTS[shown] && <LivePreview lit={SPOTS[shown]} near={near} pick={id => go("Parts", id)} note="Red is what this page changes. Click a part to style just that" />}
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
    Typing: { TypingAnimations: ["effect", "duration", "caret", "blink", "glide", "letters"] },
"Panel style": { LunarThemes: ["layout"] }, Corners: { LunarPersonal: ["corners", "round"], LunarTheme: ["menus", "chat"] }, Outlines: { LunarThemes: ["frame", "frameSpeed", "frameWidth"] }, Pointing: { LunarPersonal: ["hoverButtons", "hoverRows", "hoverServers", "hoverMessages", "pressed", "force"], LunarLook: ["edge", "messageEdge", "edgeSpeed", "servers"] }, Appearing: { LunarPersonal: ["enter", "enterTime", "enterDelay"], LunarLook: ["entrance"] }, Startup: { LunarThemes: ["intro", "opening"] },
    Transparency: { LunarPersonal: ["bubbleFill"], LunarThemes: ["clear", "lineAlpha"] }, Bubbles: { LunarPersonal: BUBBLE_KEYS }, Icons: { LunarPersonal: ["iconPack", "iconPaint", "iconMove"] }, Decorations: { SeasonalDecor: ["corner", "spot", "kind", "border", "borderSize", "themed", "tints", "cornerSize", "cornerAlpha", "corners"], LunarThemes: ["trim"] },
    "Profile pictures": { LunarPersonal: ["avatar", "avatarFrame", "frameTint"] }, Pointers: { LunarPersonal: ["cursor", "cursorFill", "cursorEdge", "cursorLight", "cursorSize", "noCursor"] },
    Trails: { LunarPersonal: ["follow"], CursorTrails: ["shape", "amount", "size", "length", "speed", "alpha", "color"] }, Clicks: { LunarPersonal: ["click", "clickRight", "clickColors"] },
    Deleted: { MessageLogger: ["deletedColor", "customColors", "deletedStyle", "deletedOutline", "deletedMotion", "rainbowSpeed", "deletedFade"] },
    Motion: { LunarPersonal: ["calm", "pace"] }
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

// ---------- Every pack in one place ----------
interface Pack { key: string; kind: string; id: string; name: string; about: string; section: string; find: string; on: boolean; use(): void; off(): void; preview(): any; }
/** The same lists, previews and switches as the pages they're from, so a pack behaves the same wherever you pick it */
function allPacks({ s, themes, trail, typing, decor }: any): Pack[] {
    const me = (UserStore.getCurrentUser() as any)?.getAvatarURL?.(undefined, 128) ?? pictureUrl("lilypond", { ...themes, backdrop: "own" });
    const runs = (plugin: string, store: any) => isPluginEnabled(plugin) && store.enabled !== false, decorOn = runs("SeasonalDecor", decor), art: Paint = decor.themed || decor.tints || false;
    const pointer = pointerOf(s.cursor)?.[0];
    const row = (kind: string, section: string, label: string, list: [id: string, name: string, about: string][], now: string | undefined, set: (id: string) => void, none: string, preview: (id: string) => any, part = ""): Pack[] =>
        list.filter(([id]) => id === now || !isRetired(label, id)).map(([id, name, about]) => ({ key: `${kind}/${part}${id}`, kind, id, name, about, section, find: part ? `${part}${id}` : id, on: id === now, use: () => set(id), off: () => set(none), preview: () => preview(id) }));
    const pairs = (o: Record<string, any>) => Object.entries(o).filter(([id]) => id !== "none").map(([id, v]): [string, string, string] => [id, Array.isArray(v) ? v[0] : v.name, (Array.isArray(v) ? typeof v[1] === "string" ? v[1] : "" : v.about) ?? ""]);
    return [
        ...row("Icons", "Icons", "Icon pack", pairs(ICONS), realPack(s.iconPack ?? ""), id => { s.iconPack = id; }, "", id => <IconArt id={id} paint={s.iconPaint ?? {}} move={s.iconMove ?? ""} />),
        ...row("Cursors", "Pointers", "Cursor", pairs(POINTERS), pointer && Object.keys(POINTERS).find(k => POINTERS[k] === pointer), id => { s.cursor = id; if (id !== "normal") s.noCursor = false; }, "normal", id => <CursorArt p={POINTERS[id]} fill={s.cursorFill || undefined} edge={s.cursorEdge || undefined} size={s.cursorSize || 32} />),
        ...row("Trails", "Trails", "Trail", TRAILS.map(t => [t.value, t.label, "Follows the cursor"]), runs("CursorTrails", trail) ? trail.shape ?? "sparkle" : "none", id => use("CursorTrails", "shape", id), "none", id => <TrailArt shape={id} />),
        ...row("Clicks", "Clicks", "Click effect", pairs(CLICKS).map(([id, name]) => [id, name, "When you click"]), s.click, id => { s.click = id; }, "none", id => <ClickArt kind={id} />),
        ...row("Typing", "Typing", "Typing animation", TYPING.map(t => [t.value, t.name, t.about]), runs("TypingAnimations", typing) && typing.letters !== false ? typing.effect ?? "fade" : "none", id => { if (id === "none" && (typing.caret ?? "none") !== "none") typing.letters = false; else { typing.letters = true; use("TypingAnimations", "effect", id); } }, "none", id => <TypeArt effect={id} />),
        ...row("Corners", "Decorations", "Corner ornaments", pairs(CORNERS), decorOn ? decor.corner ?? "none" : "none", id => id === "none" ? void (decor.corner = id) : use("SeasonalDecor", "corner", id), "none", id => <DecorArt corner={id} paint={art} spot={decor.spot} />),
        ...row("Strips", "Decorations", "Border", pairs(BORDERS), decorOn ? decor.border ?? "none" : "none", id => id === "none" ? void (decor.border = id) : use("SeasonalDecor", "border", id), "none", id => <DecorArt border={id} paint={art} />),
        ...row("Garlands", "Decorations", "Garland", pairs(GARLANDS).map(([id, name]) => [id, name, "Along the top of the window"]), decorOn ? decor.kind ?? "auto" : "none", id => id === "none" ? void (decor.kind = id) : use("SeasonalDecor", "kind", id), "none", id => <GarlandArt kind={id} />),
        ...row("Outlines", "Outlines", "Outline", pairs(FRAMES).map(([id, name]) => [id, name, "Around the panels"]), themes.frame ?? "orbit", id => { themes.frame = id; }, "none", id => <FrameArt name={id} />),
        ...row("Picture frames", "Profile pictures", "Picture frame", pairs(PIC_FRAMES), s.avatarFrame ?? "none", id => { s.avatarFrame = id; }, "none", id => <FramePic style={() => picStyle(s.avatar, id, 72, me, s.frameTint)} />),
        ...row("Picture shapes", "Profile pictures", "Picture shape", pairs(SHAPES).filter(([id]) => id !== "circle"), s.avatar, id => { s.avatar = id; }, "circle", id => <i className="lp-pic" style={picStyle(id, "none", 66, me)} />),
        ...Object.entries(PARTS).flatMap(([part, p]) => row("Small looks", partHome(part), p.title, p.looks.map(([look, name, about]) => [look, `${p.title}: ${name}`, about]), s.parts?.[part] || undefined, id => { const { [part]: _, ...rest } = s.parts ?? {}; s.parts = id ? { ...rest, [part]: id } : rest; }, "", id => <Demo part={part} look={id} />, `${part}/`))
    ];
}
const PAGE = 48;
function PacksPage(props: any) {
    const { themes, go } = props, [kind, setKind] = useState("All"), [text, setText] = useState(""), [shown, setShown] = useState(PAGE);
    const list = allPacks(props), stars: string[] = themes.packStars ?? [], kinds = [...new Set(list.map(p => p.kind))];
    const found = list.filter(p => (kind === "All" || kind === "Favorites" && stars.includes(p.key) || kind === "In use" && p.on || p.kind === kind) && (!text.trim() || finds(text, `${p.name} ${p.about} ${p.kind}`)));
    const pick = (k: string) => { setKind(k); setShown(PAGE); };
    const star = (key: string) => { themes.packStars = stars.includes(key) ? stars.filter(k => k !== key) : [...stars, key]; };
    return (
        <Group big title="Every pack" about="All packs in one place. Press one to use it, and press it again to take it off. Point at the ones that move.">
            <input className="lunar-input" type="search" aria-label="Search packs" placeholder="Search packs, such as petals or gold" value={text} onChange={e => { setText(e.currentTarget.value); setShown(PAGE); }} />
            <div className="lunar-chips" role="group" aria-label="Which packs" style={{ margin: 0 }}>{["All", "In use", "Favorites", ...kinds].map(k => <button key={k} className="lunar-chip" aria-pressed={k === kind} onClick={() => pick(k)}>{k}</button>)}</div>
            <p className="lunar-quiet" role="status">{found.length ? `${found.length} ${found.length === 1 ? "pack" : "packs"}` : kind === "Favorites" && !text ? "No favorites yet. Press the star on a pack to keep it here." : kind === "In use" && !text ? "None in use." : "Nothing found. Try another word, or All."}</p>
            <DemoCss ids={[...new Set(found.slice(0, shown).filter(p => p.kind === "Small looks").map(p => p.key.split("/")[1]))]} />
            <div className="fatal-packs">{found.slice(0, shown).map(p => (
                <div key={p.key} className="fatal-pack lunar-tilegrid">
                    <button type="button" aria-pressed={p.on} onClick={() => withUndo(p.on ? `${p.name} taken off` : `${p.name} put on`, p.on ? p.off : p.use)}><div className="lunar-tile-art">{p.preview()}</div><b>{p.name}</b>{p.about && <small>{p.about}</small>}</button>
                    <div><span>{p.kind}</span><button className="lunar-mini" onClick={() => go(p.section, p.find)}>Options</button></div>
                    <button className="fatal-star" aria-label={stars.includes(p.key) ? `Remove ${p.name} from favorites` : `Add ${p.name} to favorites`} aria-pressed={stars.includes(p.key)} onClick={() => star(p.key)}><LunarIcon name="star" size={17} /></button>
                </div>
            ))}</div>
            {found.length > shown && <div><button className="lunar-button" onClick={() => setShown(shown + PAGE)}>Show more</button></div>}
        </Group>
    );
}

/** How deleted messages look, and what's kept of them. The same settings as in the plugin, where people look for them */
function DeletedPage() {
    const s = useSettings(["plugins.MessageLogger.*" as any]).plugins.MessageLogger as any, d = plugins.MessageLogger?.settings?.def as any, restart = () => promptToRestart("relaunch"), blends = colorsOf(s.deletedColor ?? "rainbow").length > 1;
    useEffect(applyLook, []);
    if (!d) return null;
    const set = (key: string, v: any) => { s[key] = v; applyLook(); };
    return <>
        {!isPluginEnabled("MessageLogger") && <div className="lunar-tip" role="status">Discord removes deleted messages until you turn on Deleted Messages here. What you pick below then applies to them.</div>}
        <div className="lunar-look-cards">{["MessageLogger", "MessageArchive"].filter(n => plugins[n]).map(n => <PluginCard key={n} plugin={plugins[n]} disabled={false} onRestartNeeded={restart} />)}</div>
        <Group big title="Deleted messages" about="How a message looks once someone deletes it.">
            <LookEditor />
            <label className="lunar-field"><span>Where the color goes</span><Picker label="Where the color goes" options={d.deletedStyle.options} value={s.deletedStyle ?? "letters"} set={v => set("deletedStyle", v)} /></label>
            <BuiltIn name="MessageLogger" only={["deletedOutline"]} />
            <Range title="How solid they are" value={s.deletedFade ?? 1} min={0.2} max={1} step={0.05} show={v => `${Math.round(v * 100)}%`} set={v => set("deletedFade", v)} />
            {blends && <label className="lunar-field"><span>Movement<small>For colors that blend, like rainbow and gold</small></span><Picker label="Movement" options={d.deletedMotion.options} value={s.deletedMotion ?? "once"} set={v => set("deletedMotion", v)} /></label>}
            {blends && s.deletedMotion !== "never" && <Range title="Seconds for the colors to go around" value={s.rainbowSpeed ?? 6} min={1} max={15} step={1} show={v => `${v} s`} set={v => set("rainbowSpeed", v)} />}
        </Group>
        <Group title="What's kept"><BuiltIn name="MessageLogger" only={["logDeletes", "logEdits", "logDeletedAttachments", "inlineEdits", "collapseDeleted", "ignoreBots", "ignoreSelf"]} /></Group>
    </>;
}

function Page({ section, s, themes, gradient, trail, typing, decor, find, go }: any) {
    const [query, setQuery] = useState(""), [kind, setKind] = useState("All"), [keep, setKeep] = useState(Object.keys(PIECES)), [share, setShare] = useState(Object.keys(GROUPS)), [code, setCode] = useState(""), [open, setOpen] = useState("");
    /** Two colors kept as one text, "#aabbcc,#ddeeff" */
    const pair = (id: string, value: string, set: (v: string) => void, names: [string, string]) => value.split(",").slice(0, 2).map((hex, i, both) => (
        <ColorField key={id + i} label={names[i]} value={hex.trim()} open={open === id + i} onOpen={o => setOpen(o ? id + i : "")} set={v => set(both.map((x, n) => n === i ? v : x.trim()).join())} />
    ));
    const slider = (store: any, key: string, title: string, min: number, max: number, step: number, show: (v: number) => string, usual = 1) => <Range key={key} title={title} value={store[key] ?? usual} min={min} max={max} step={step} show={show} set={v => { store[key] = v; }} />;
    const on = (plugin: string, setting: string, store: any, usual: string) => !isPluginEnabled(plugin) || store.enabled === false ? "none" : store[setting] ?? usual;
    const percent = (v: number) => `${Math.round(v * 100)}%`;
    const def = (plugin: string, setting: string) => ((plugins[plugin]?.settings?.def as any)?.[setting]?.options ?? []) as { label: string; value: string; }[];

    const Manage = MANAGE[section];
    if (Manage) return <Manage />;
    if (section === "Whole looks") return (
        <Group big title="Whole looks" about="Each one sets the theme, panels, layout, font, icons, picture shape and frame, cursor, outline, trail, typing effect and decorations together. You can undo it, and change any single part afterwards.">
                <Chips list={["All", "Favorites", ...Object.keys(LOOK_KINDS)].map(k => [k, k] as const)} value={kind} set={setKind} />
                <div className="lp-take" role="group" aria-label="What to take from a look"><span>Take</span>{Object.entries(PIECES).map(([id, [name]]) => <button key={id} className="lunar-chip" aria-pressed={keep.includes(id)} onClick={() => setKeep(keep.includes(id) ? keep.filter(k => k !== id) : [...keep, id])}>{keep.includes(id) && <LunarIcon name="check" size={14} />}{name}</button>)}</div>
            <div className="lp-looks">
                {PRESETS.filter(([name]) => kind === "All" || kind === "Favorites" && themes.lookStars?.includes(name) || LOOK_KINDS[kind]?.includes(name)).map(([name, hint, values]) => {
                    const v = values.LunarPersonal, theme = byId(values.LunarThemes.theme), [a, b] = theme.accent, pointer = pointerOf(v.cursor), art = frameImage(v.avatarFrame, a, b), shape = shapeOf(v.avatar, !!art, v.avatarFrame);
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
    if (section === "Packs") return <PacksPage {...{ s, themes, trail, typing, decor, go }} />;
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
    if (section === "Folder icons") return <FoldersPage s={s} find={find} />;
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
    const switches = EXTRAS_ON[section]?.map(([title, keys]) => <Group key={title} title={title || homeOf(section)[2].find(p => p[0] === section)![1]}><div className="lunar-switches">{keys.map(k => allExtras.find(x => x[0] === k)!).map(([key, name, description]) => <FormSwitch key={key} title={name} description={title.toLowerCase().startsWith(description.toLowerCase()) ? undefined : description} value={!!s.extras?.[key]} hideBorder onChange={v => { s.extras = { ...s.extras, [key]: v }; }} />)}</div></Group>);
    const cards = PLUGINS_ON[section] && <div className="lunar-look-cards">{PLUGINS_ON[section].filter(n => plugins[n]).map(n => <PluginCard key={n} plugin={plugins[n]} disabled={false} onRestartNeeded={() => promptToRestart("relaunch")} />)}</div>;
    const flag = (store: any, key: string, title: string, description: string, usual = false) => <FormSwitch key={key} title={title} description={description} value={store[key] ?? usual} hideBorder onChange={v => { store[key] = v; }} />;
    if (cards) return cards;
    if (section === "Hide") return <><Group title="Ads">{flag(themes, "hideAds", "Hide the ads above my name", "Discord's Quest ads. Changes after a restart", true)}</Group>{switches}</>;
    if (section === "Member looks") return <>{looks}<Group title="Status colors">{flag(themes, "statuses", "Matching statuses", "Online, idle and other dots in the theme's colors", true)}</Group></>;
    if (section === "Box look") return <>{looks}<Group title="Buttons and glow">{flag(s, "quiet", "Quieter message box", "Its buttons fade until you point at it")}<BuiltIn name="LunarLook" only={["chatBox"]} /></Group></>;
    if (section === "Server looks") return <>{looks}<Group title="Folders"><BuiltIn name="LunarLook" only={["folders"]} /></Group></>;
    if (section === "Message marks") return <>{looks}<Group title="Behind messages that ping you"><BuiltIn name="LunarLook" only={["mentions"]} /></Group></>;
    if (section === "Window looks") return <>{looks}<Group title="Clock">{flag(s, "clock", "Clock in the title bar", "Next to the inbox and help buttons")}{!!s.clock && flag(s, "seconds", "Show seconds", "On that clock")}</Group></>;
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
    if (looks && !["Pings", "Motion"].includes(section)) return <>{looks}{switches}</>;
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
            <Group big title="Movement" about="Everything april animates, in one place. Windows' own setting for fewer animations is always respected.">
                <FormSwitch title="Calm mode" description="Nothing of april's moves. Also the lightest way to run it" value={!!s.calm} hideBorder onChange={v => { s.calm = v; }} />
                <div><b className="lunar-label">How fast menus open</b><Chips list={[["At once", 0], ["Quick", 60], ["Normal", 100], ["Slow", 200]]} value={s.pace ?? 100} set={v => { s.pace = v; }} /></div>
            </Group>
            <Group title="Sets" about="Movement that goes together. Change any part of it below.">
                <Tiles label="Sets" size="small" value={Object.keys(MOVES).find(n => Object.entries(MOVES[n][1]).every(([k, v]) => (s[k] ?? "") === v)) ?? ""} find={find} set={n => withUndo(`Movement set to ${n}`, () => { for (const [k, v] of Object.entries(MOVES[n][1])) s[k] = v; })} list={Object.entries(MOVES).map(([id, [about]]): Tile => ({ id, name: id, about, preview: <MoveArt values={MOVES[id][1]} /> }))} />
            </Group>
            {looks}
        </>
    );
    if (section === "Appearing") return (
        <>
            <Group title="How menus and windows appear" about="Right-click menus, tooltips, dropdowns and small windows.">
                <Chips list={offered("Appearing", ENTER, s.enter).map(([k, v]) => [v[0], k] as const)} value={s.enter ?? ""} set={v => { s.enter = v; }} />
                {!!s.enter && <>{slider(s, "enterTime", "How long it takes", 60, 900, 20, v => `${v} ms`, 180)}{slider(s, "enterDelay", "Wait before that", 0, 400, 20, v => v ? `${v} ms` : "None", 0)}<div><b className="lunar-label">Try it</b><EnterDemo way={s.enter} time={s.enterTime ?? 180} /></div></>}
            </Group>
            <Group title="New messages">{flag(gradient, "entrance", "New messages slide in", "In the chat you have open", true)}</Group>
        </>
    );
    if (section === "Pointing") return (
        <>
            <Group title="When you point at things" about="Each kind has its own. For a single part of Discord, see Part by part.">
                {Object.entries(TARGETS).map(([key, [name, about]]) => <label key={key} className="lunar-field"><span>{name}<small>{about}</small></span><Picker label={name} options={offered("Pointing", HOVER, s[key]).map(([k, v]) => ({ label: v[0], value: k, hint: v[1] }))} value={s[key] ?? ""} set={v => { s[key] = v; }} /></label>)}
                <label className="lunar-field"><span>Pressing a button<small>While you hold it down</small></span><Picker label="Pressing a button" options={offered("Pressing", PRESS, s.pressed).map(([k, v]) => ({ label: v[0], value: k }))} value={s.pressed ?? ""} set={v => { s.pressed = v; }} /></label>
                {slider(s, "force", "How strong", 20, 250, 10, v => `${v}%`, 100)}
            </Group>
            <Group title="Light when you point at something">
                <label className="lunar-field"><span>Rows, buttons and menus<small>A light that runs around whatever is under your cursor</small></span><Picker label="Light on rows" options={def("LunarLook", "edge")} value={gradient.edge ?? "theme"} set={v => { gradient.edge = v; }} /></label>
                {slider(gradient, "edgeSpeed", "Seconds for one lap", 1, 8, 0.5, v => `${v} s`, 3)}
                <label className="lunar-field"><span>Messages<small>The same, for messages in chat</small></span><Picker label="Light on messages" options={def("LunarLook", "messageEdge")} value={gradient.messageEdge ?? "theme"} set={v => { gradient.messageEdge = v; }} /></label>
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
                {s.calm && <div className="lunar-tip">Calm mode is on, so outlines hold still. <button className="lunar-chip" onClick={() => { s.calm = false; }}>Turn it off</button></div>}
                <Tiles label="Outline" value={themes.frame ?? "orbit"} find={find} set={v => { themes.frame = v; }} list={Object.entries({ none: ["None", 0] as [string, number], ...FRAMES }).map(([id, [name]]) => ({ id, name, preview: <FrameArt name={id} /> }))} />
                {slider(themes, "frameSpeed", "Seconds for one round", 2, 20, 1, v => `${v}`, 6)}
                {slider(themes, "frameWidth", "Thickness", 1, 6, 0.5, v => `${v} px`, 2)}
                <div><button className="lunar-mini" onClick={() => go("Transparency")}>How see-through they are</button></div>
            </Group>
    );
    if (section === "Decorations") {
        const paint: Paint = decor.themed || decor.tints || false;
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
                <Group big title="Corner ornaments" about="Each is a drawing in its own colors. Choose where they sit first, and the cards show them there. They never catch a click.">
                    <h4>Where they sit</h4>
                    <Tiles label="Where the corners sit" size="small" value={decor.spot ?? "behind"} set={v => { decor.spot = v; }} list={DECOR_SPOTS.map(([id, name, about]): Tile => ({ id, name, about, preview: <SpotArt spot={id} art={packArt(corner === "none" ? "baroque" : corner, paint)!} /> }))} />
                    <h4>Which one</h4>
                    <Tiles label="Corner ornaments" value={corner} find={find} set={v => set("corner", v)} list={[{ id: "none", name: "None", about: "Plain corners", preview: null }, ...Object.entries(CORNERS).map(([id, [name, about]]): Tile => ({ id, name, about, preview: <DecorArt corner={id} paint={paint} spot={decor.spot} /> }))]} />
                    {corner !== "none" && <>
                        {slider(decor, "cornerSize", "Size", 60, 260, 10, v => `${v} px`, 160)}
                        {slider(decor, "cornerAlpha", "How visible", 10, 100, 5, v => `${v}%`, 85)}
                        <Chips list={[["All four", "all"], ["Top two", "top"], ["Bottom two", "bottom"], ["Right side", "right"], ["Two across from each other", "cross"]]} value={decor.corners ?? "all"} set={v => { decor.corners = v; }} />
                    </>}
                </Group>
                <Group title="Along the top of the chat" about="A strip that repeats, behind the text.">
                    <Tiles label="Border" value={isPluginEnabled("SeasonalDecor") ? decor.border ?? "none" : "none"} find={find} set={v => { if (v !== "none") use("SeasonalDecor", "border", v); else decor.border = v; }} list={[{ id: "none", name: "None", preview: null }, ...Object.entries(BORDERS).map(([id, [name, about]]): Tile => ({ id, name, about, preview: <DecorArt border={id} paint={paint} /> }))]} />
                    {(decor.border ?? "none") !== "none" && slider(decor, "borderSize", "Height", 14, 60, 2, v => `${v} px`, 26)}
                </Group>
                <Group title="Colors" about="For corners and strips. Light and shade are worked out from the two you pick.">
                    <Chips list={[["Their own", ""], ["My theme's", "theme"], ["Colors I pick", "own"]]} value={decor.themed ? "theme" : decor.tints ? "own" : ""} set={v => { decor.themed = v === "theme"; decor.tints = v === "own" ? accents().slice(0, 2).join() : ""; }} />
                    {!decor.themed && !!decor.tints && pair("tints", decor.tints, v => { decor.tints = v; }, ["Main color", "Gems and flowers"])}
                </Group>
                <Group title="Along the top of the window" about="Strung across the title bar. It leaves room for the window buttons.">
                    <Tiles label="Garland" value={top} find={find} set={v => set("kind", v)} list={[{ id: "none", name: "Nothing", preview: null }, { id: "auto", name: "With the seasons", about: "Fairy lights now, blossoms in spring", preview: <GarlandArt kind={season()} /> }, ...Object.entries(GARLANDS).map(([id, [name]]): Tile => ({ id, name, preview: <GarlandArt kind={id} /> }))]} />
                </Group>
                <Group title="More">{flag(themes, "trim", "Theme's edge on the chat", "Icicles, lace or thorns, on themes that have them", true)}
                    <div><button className="lunar-mini" onClick={() => jump({ page: "lunar_themes", section: "effects" })}>Floating things and other effects</button></div>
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
                <Group big title="Cursor trails" about="Point at one to see it move. Nothing runs while your mouse is still.">
                    {off}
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
                <Group title="Following the cursor"><Tiles label="Follower" value={s.follow ?? "none"} find={find} set={v => { s.follow = v; }} list={Object.entries(FOLLOW).map(([id, [name, about]]) => ({ id, name, about, preview: id === "none" ? null : <div className="lp-follow" aria-hidden="true"><span>Link</span><div className="lunar-follow" data-kind={id}><i /></div><div className="lunar-follow" data-kind={id} data-over=""><i /></div></div> }))} /></Group>
            </>
        );
    }
    if (section === "Clicks") return (
            <>
                <Group big title="When you click">{off}<Tiles label="Click effect" size="small" value={CLICKS[s.click] ? s.click : "none"} find={find} set={v => { s.click = v; }} list={[{ id: "none", name: "Nothing", preview: null }, ...Object.entries(CLICKS).map(([id, [name]]): Tile => ({ id, name, preview: <ClickArt kind={id} /> }))]} /></Group>
                <Group title="When you right-click"><Chips list={[["Nothing", "none"], ...offered("Click effect", CLICKS, s.clickRight).map(([id, [name]]) => [name, id] as const)]} value={s.clickRight ?? "none"} set={v => { s.clickRight = v; }} /></Group>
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
    return null;
}
