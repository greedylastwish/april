/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Where everything in april's window is. The sidebar, the search, the breadcrumbs and links from other places all read this one
 * list, so they can't disagree. A page has a key, and its parts are the sections studio.tsx draws
 */
export interface AreaPage { key: string; name: string; icon: string; about: string; words?: string; subs: [section: string, name: string][]; }
export const LOOK_AREAS: AreaPage[] = [
    { key: "april_looks", name: "Looks", icon: "wand", about: "Change everything at once, save it, and go back", words: "preset style whole share setup history", subs: [["Whole looks", "Ready-made looks"], ["Setups", "Saved setups"], ["Share", "Share a look"], ["Places", "Per server or chat"], ["By time", "Day and night"], ["History", "Undo history"]] },
    { key: "april_colors", name: "Colors and fonts", icon: "palette", about: "Colors, text and how see-through things are", words: "color hex gradient text typeface", subs: [["Color palettes", "Main colors"], ["Paints", "Color one thing"], ["Typography", "Fonts"], ["Transparency", "Transparency"]] },
    { key: "april_layout", name: "Layout", icon: "panel", about: "Panels, lists, menus and the space between them", words: "panel sidebar spacing arrange", subs: [["Layouts", "Layout and spacing"], ["Panel style", "Panel style"], ["Corners", "Corners"], ["Outlines", "Outlines"], ["Server looks", "Servers"], ["Folder icons", "Folders"], ["Channel looks", "Channels and DMs"], ["Window looks", "Menus and tooltips"], ["Title bar", "Title bar"], ["Scrolling", "Scroll and loading"], ["Parts", "Style one part"]] },
    { key: "april_chat", name: "Chat", icon: "inbox", about: "How messages look, and what happens while you type", words: "message bubble text", subs: [["Message looks", "Message style"], ["Bubbles", "Message bubbles"], ["Message marks", "Dividers and mentions"], ["Reading", "Readability"], ["Deleted", "Deleted messages"], ["Chat pictures", "Pictures and emoji"], ["Box look", "Message box"], ["Typing", "Typing animations"]] },
    { key: "april_people", name: "People", icon: "person", about: "Profile pictures, names and the member list", words: "avatar profile name badge", subs: [["Profile pictures", "Profile pictures"], ["People plugins", "Names and badges"], ["Member looks", "Member list"]] },
    { key: "april_icons", name: "Icons and cursor", icon: "pointer", about: "Button icons, your cursor, its trail and clicks", words: "mouse pointer icon pack", subs: [["Icons", "Icons"], ["Pointers", "Cursor"], ["Trails", "Cursor trails"], ["Clicks", "Click effects"]] }
];
export const USE_AREAS: AreaPage[] = [
    { key: "april_speed", name: "Performance", icon: "gauge", about: "Memory, graphics and how much april animates", words: "fps lag ram gpu lite calm slow speed", subs: [["Speed", "Performance"]] },
    { key: "april_motion", name: "Animations", icon: "play", about: "How things open, move and react to you", words: "movement motion transition", subs: [["Appearing", "Opening menus"], ["Pointing", "Hover and press"], ["Motion", "Discord's animations"], ["Startup", "Startup"]] },
    { key: "april_notify", name: "Notifications", icon: "bell", about: "Pings, alerts and the pop-ups april shows", words: "ping sound alert unread badge", subs: [["Pings", "Pings and unread"], ["Alerts", "Alerts"], ["Notices", "april's pop-ups"]] },
    { key: "april_privacy", name: "Privacy and safety", icon: "shield", about: "Dangerous files, scams, leaks, and what others can see", words: "security virus scam download token safety tracking blur stream typing hidden", subs: [["Privacy", "Privacy"]] },
    { key: "april_hide", name: "Hide elements", icon: "hidden", about: "Take buttons and sections you don't use out of Discord", words: "remove nitro shop quests gift clean tidy", subs: [["Hide", "Hide elements"]] }
];
export const APP_AREA: AreaPage = { key: "april_app", name: "Settings", icon: "gear", about: "The window, backups, custom CSS and updates", words: "update version window backup css", subs: [["App", "Window and updates"], ["vencord_backup_restore", "Backup"], ["vencord_themes", "Custom CSS"]] };
export const STUDIO: AreaPage[] = [...LOOK_AREAS, ...USE_AREAS, APP_AREA];

/** Names from before, for links that still use them */
const WAS: Record<string, string> = { Details: "Window looks", Switches: "Hide", Lists: "People plugins", "Cursor effects": "Trails", Decorations: "Title bar", Packs: "Whole looks", Mix: "Whole looks", "Night plugins": "By time", "Message plugins": "Message looks", "Box plugins": "Box look", "Server plugins": "Server looks", "Channel plugins": "Channel looks", Fun: "Pointing" };
export const nowCalled = (section: string) => WAS[section] ?? section;
export const areaOf = (section: string) => STUDIO.find(a => a.subs.some(s => s[0] === section)) ?? STUDIO[0];
export const subName = (section: string) => areaOf(section).subs.find(s => s[0] === section)?.[1] ?? section;
/** "Chat, Message box", or only the page if that's all there is */
export const whereIs = (section: string) => { const a = areaOf(section), s = subName(section); return a.subs.length > 1 ? `${a.name}, ${s}` : a.name; };

/**
 * Features that are part of a page instead of something to look for between the plugins. They're still switched on and off, and
 * keep their settings, but right where the rest of their subject is
 */
export const BUILT_IN: Record<string, string[]> = {
    "Message looks": ["TimeFormat"], "Message marks": ["MentionAvatars"], "Box look": ["TypingTweaks"], "Server looks": ["ServerListIndicators"], "Channel looks": ["TypingIndicator"], "Member looks": ["MemberCount"],
    "People plugins": ["AprilUsers", "OwnProfile", "ShowMeYourName", "RoleColorEverywhere", "PlatformIndicators", "AlwaysExpandRoles"],
    Alerts: ["RelationshipNotifier", "OnePingPerDM", "NotificationVolume", "ReadAllNotificationsButton"], Privacy: ["FileCheck", "ClearURLs", "StrangerSafety", "SecretGuard", "SilentTyping", "BlurNSFW"], Deleted: ["MessageLogger"]
};
/** The plugin behind each tool. A tool that's off is still on the Tools page, with a switch */
export const TOOL_OF: Record<string, string> = { quickjump: "QuickJump", labels: "Labels", voices: "VolumeBooster", sounds: "AmbientSounds", music: "SpotifyBrowser", diary: "SpotifyDiary", countdowns: "Countdowns", cosmetics: "CosmeticPreview", pet: "LunarPet", quicksettings: "QuickSettings" };
const placed = new Map<string, string>(Object.entries(BUILT_IN).flatMap(([section, list]) => list.map(n => [n, section] as const)));
/** The section a built-in feature is in, or nothing if it's a plugin like any other */
export const builtInAt = (plugin: string) => placed.get(plugin);
export const isTool = (plugin: string) => Object.values(TOOL_OF).includes(plugin);
/** Everything that isn't on the Plugins page, because it has a place of its own */
export const hasOwnPlace = (plugin: string) => placed.has(plugin) || isTool(plugin);
