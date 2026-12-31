/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app } from "electron";

import { RendererSettings } from "./settings";

export function setUpLowPower() {
    const boost = RendererSettings.store.plugins?.LunarBoost;
    const enabled = boost?.enabled !== false, lite = enabled && (RendererSettings.store.plugins?.LunarPersonal as any)?.speed === "lite";

    // Discord keeps itself awake in the background, and that has to stay so. april used to let Windows slow it down there, and
    // next to a game it could stop completely: no sounds, no notifications, and frozen for a while when you came back
    const off = enabled ? ["SpareRendererForSitePerProcess"] : [];

    const { commandLine } = app;
    const original = commandLine.appendSwitch;
    commandLine.appendSwitch = function (name: string, value?: string) {
        if (name === "disable-features")
            value = [...new Set([...(value ?? "").split(","), ...off])].filter(Boolean).join(",");
        return value === undefined
            ? original.call(this, name)
            : original.call(this, name, value);
    };

    if (off.length) commandLine.appendSwitch("disable-features", commandLine.getSwitchValue("disable-features"));

    // How much the page may keep on the graphics card. Chromium allows half a gigabyte or more, and fills it with parts of
    // the page you scrolled past. This is still about twenty times the window
    if (enabled && boost?.lowMemory !== false && !commandLine.hasSwitch("force-gpu-mem-available-mb")) commandLine.appendSwitch("force-gpu-mem-available-mb", lite ? "96" : "192");

    if (enabled && boost?.smallHeap === true || lite) {
        // Makes the JavaScript engine favour a small heap over raw speed
        const flags = commandLine.getSwitchValue("js-flags");
        commandLine.appendSwitch("js-flags", `${flags} --optimize-for-size --max-semi-space-size=4`.trim());
    }
}
