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

const ORDER = ["themes", "labels", "quickjump", "pet", "voices", "archive", "stats"];
const rank = (id: string) => (ORDER.indexOf(id) + 1) || 99;
export const listPanels = () => [...panels.values()].sort((a, b) => rank(a.id) - rank(b.id));

/** Whether april's button has shown up in the server list. Without it, its pages go into Discord's settings instead */
let shown = false;
export const hasButton = () => shown;
export const buttonShown = () => void (shown = true);

/** What each tool is for, under its name */
export const TOOLS: Record<string, string> = {
    music: "Search Spotify, your queue, friends' songs and the ones you kept", diary: "What you listened to, and your top songs and artists",
    cosmetics: "Decorations, effects and nameplates on you, before anyone pays for them",
       voices: "How loud everyone in your call is, on one page", labels: "Your labels for messages and people, and words that light up", quickjump: "Chats you can reach with one shortcut", 
    pet: "Look after the one on your message box",     archive: "Deleted and edited messages april kept", stats: "How much you've talked, and streaks"
};
/** In the order they're shown. A tool in none of these comes last, under More */
export const TOOL_GROUPS: [string, string[]][] = [
    ["Yours", ["stats", "archive", "labels"]], ["Getting around", ["quickjump"]], ["Calls and sound", ["voices"]], ["Music", ["music", "diary"]], ["Fun", ["pet", "cosmetics"]]
];
/** What has its own place in the sidebar already */
export const listTools = () => listPanels().filter(p => !["themes", "personal", "settings"].includes(p.id));
