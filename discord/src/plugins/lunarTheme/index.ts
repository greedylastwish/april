/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { setFlag, whenPlain } from "@utils/lunarRoot";
import { watchForNewer } from "@utils/lunarUpdate";
import definePlugin, { OptionType } from "@utils/types";

const toggle = (description: string) => ({ type: OptionType.BOOLEAN as const, description, default: true, onChange: () => apply() });

const settings = definePluginSettings({
    menus: toggle("Rounder menus and windows that pop open"),
    chat: toggle("Rounder images, embeds, code blocks, replies and reactions"),
    scrollbars: toggle("Accent colored scrollbars"),
    updates: {
        type: OptionType.BOOLEAN,
        description: "Tell me in Discord when there's a newer april",
        default: true,
        onChange: (on: boolean) => watchForNewer(on)
    },
    appIcon: {
        type: OptionType.BOOLEAN,
        description: "Use the april icon for Discord in the taskbar",
        default: true,
        restartNeeded: true
    }
});

const OPTIONS = ["menus", "chat", "scrollbars"] as const;
let running = false;

function apply() {
    for (const option of OPTIONS) setFlag(`theme-${option}`, running && settings.store[option]);
}

let forgetPlain: (() => void) | undefined;
export default definePlugin({
    name: "LunarTheme",
    hidden: true,
    required: true,
    description: "Rounder menus, images and reactions, themed scrollbars and april's taskbar icon",
    tags: ["Appearance", "Customisation"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    settings,

    start() {
        running = true;
        forgetPlain = whenPlain(on => { running = !on; apply(); });
        apply();
        watchForNewer(settings.store.updates);
    },

    stop() {
        watchForNewer(false);
        forgetPlain?.();
        running = false;
        apply();
    }
});
