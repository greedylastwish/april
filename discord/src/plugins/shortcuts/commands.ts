/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { definePluginSettings, Settings } from "@api/Settings";
import { freeNow } from "@plugins/lunarBoost";
import { toggleFocusMode } from "@plugins/focusMode";
import { readAll } from "@plugins/readAllNotificationsButton";
import { copyWithToast } from "@utils/discord";
import { relaunch } from "@utils/native";
import { choose } from "@plugins/lunarThemes/library";
import { byId } from "@plugins/lunarThemes/themes";
import { STUDIO } from "@components/lunar/areas";
import { openFatal } from "@components/lunar/window";
import { Modal, openModal, showToast, useEffect, useMemo, useRef, useState } from "@webpack/common";

interface Command {
    icon: string;
    name: string;
    hint?: string;
    plugin?: string;
    run(): void;
}

const page = (key: string) => () => openFatal(key);

const COMMANDS: Command[] = [
    { icon: "gear", name: "Open april", hint: "Themes, plugins and everything else", run: () => openFatal() },
    { icon: "check", name: "Mark everything as read", plugin: "ReadAllNotificationsButton", run: readAll },
    {
        icon: "broom", name: "Free memory", plugin: "LunarBoost",
        run: () => freeNow()
            .then(mb => showToast({ text: mb ? `Freed ${mb} MB` : "Nothing left to free right now", variant: "success" }))
            .catch(() => showToast({ text: "Couldn't free memory", variant: "critical" }))
    },
    { icon: "archive", name: "Open the message archive", plugin: "MessageArchive", run: page("lunar_archive") },
    { icon: "chart", name: "See your stats", plugin: "YourStats", run: page("lunar_stats") },
    { icon: "target", name: "Toggle focus mode", plugin: "FocusMode", run: toggleFocusMode },
    { icon: "bell", name: "Open the notification log", run: openNotificationLogModal },
    { icon: "puzzle", name: "Open plugins", run: page("vencord_plugins") },
    { icon: "palette", name: "Change theme", plugin: "LunarThemes", run: page("lunar_themes") },
    { icon: "code", name: "Import CSS", run: page("vencord_themes") },
    { icon: "code", name: "Edit QuickCSS", run: () => VencordNative.quickCss.openEditor() },
    { icon: "link", name: "Copy a link to this channel", run: () => copyWithToast(`https://discord.com${location.pathname}`) },
    { icon: "undo", name: "Turn all cursor effects off or on", plugin: "LunarPersonal", run: () => { const s = Settings.plugins.LunarPersonal as any; s.noCursor = !s.noCursor; } },
    { icon: "star", name: "Next favorite theme", plugin: "LunarThemes", run: nextFavorite },
    ...([["normal", "Normal"], ["performance", "Performance"], ["lite", "Lite"]] as const).map(([id, name]): Command => ({ icon: "gauge", name: `Performance: ${name}`, plugin: "LunarPersonal", run: () => { (Settings.plugins.LunarPersonal as any).speed = id; } })),
    ...STUDIO.map((a): Command => ({ icon: a.icon, name: `Open ${a.name}`, plugin: "LunarPersonal", run: page(a.key) })),
    { icon: "refresh", name: "Restart Discord", run: relaunch }
];
/** The ones whose plugin is on */
export const commands = () => COMMANDS.filter(c => !c.plugin || isPluginEnabled(c.plugin));

function nextFavorite() {
    const s = Settings.plugins.LunarThemes as any, stars: string[] = s.stars ?? [];
    if (!stars.length) return showToast({ text: "Star some themes first, on the Themes page", variant: "critical" });
    choose(s, byId(stars[(stars.indexOf(s.theme) + 1) % stars.length]));
}
