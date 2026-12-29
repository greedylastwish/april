/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { ComponentType } from "react";

export interface DockPanel {
    id: string;
    icon: string;
    name: string;
    /** Shown inside the dock. Leave it out to run `open` instead */
    Component?: ComponentType;
    open?(): void;
}

const panels = new Map<string, DockPanel>();
export const listeners = new Set<() => void>();
const changed = () => listeners.forEach(l => l());

export function addPanel(panel: DockPanel) {
    panels.set(panel.id, panel);
    changed();
}

export function removePanel(id: string) {
    panels.delete(id);
    changed();
}

const ORDER = ["themes", "unread", "bookmarks", "labels", "quickjump", "quicksettings", "search", "pet", "notes", "timer", "reminders", "sounds", "countdowns", "fortune", "badges", "voices", "clock", "archive", "stats"];
const rank = (id: string) => (ORDER.indexOf(id) + 1) || 99;
export const listPanels = () => [...panels.values()].sort((a, b) => rank(a.id) - rank(b.id));

/** Whether april's button has shown up in the server list. Without it, its pages go into Discord's settings instead */
let shown = false;
export const hasButton = () => shown;
export const buttonShown = () => void (shown = true);

/** What each tool is for, under its name */
export const TOOLS: Record<string, string> = {
    notes: "Private notes, one page for each chat and one for everything else", timer: "Switches between focus and breaks for you", reminders: "april tells you when it's time",
    music: "Search Spotify, your queue, friends' songs and the ones you kept", diary: "What you listened to, and your top songs and artists",
    countdowns: "Days left until things you look forward to", fortune: "One cookie at a time. None repeats until you've seen them all", clock: "The time, the date and tonight's real moon",
    unread: "Every unread chat in one list, pings first", bookmarks: "Messages you kept for later", badges: "Badges on your own profile that only you see", voices: "How loud everyone in your call is, on one page", labels: "Your labels for messages and people, and words that light up", quickjump: "Chats you can reach with one shortcut", quicksettings: "The settings you change most",
    pet: "Look after the one on your message box", sounds: "Rain, ocean, fire and more to relax to", hidden: "Channels you took out of your own list", search: "Builds a Discord search from simple boxes", nightlight: "Warmer and dimmer at night", archive: "Deleted and edited messages april kept", stats: "How much you've talked, and streaks"
};
/** In the order they're shown. A tool in none of these comes last, under More */
export const TOOL_GROUPS: [string, string[]][] = [
    ["Finding chats", ["unread", "quickjump", "search", "hidden"]], ["Saved for later", ["bookmarks", "labels", "notes", "reminders", "archive"]], ["Calls and sound", ["voices", "sounds"]],
    ["Music", ["music", "diary"]], ["Focus and time", ["timer", "countdowns", "clock", "nightlight"]], ["You and fun", ["badges", "stats", "pet", "fortune"]], ["Settings", ["quicksettings"]]
];
/** What has its own place in the sidebar already */
export const listTools = () => listPanels().filter(p => !["themes", "personal", "settings"].includes(p.id));
