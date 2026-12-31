/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app } from "electron";

import { RendererSettings } from "./settings";

export function setUpLowPower() {
    const boost = RendererSettings.store.plugins?.LunarBoost;
    const enabled = boost?.enabled !== false, speed = (RendererSettings.store.plugins?.LunarPersonal as any)?.speed, lite = enabled && speed === "lite";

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
    if (enabled && boost?.lowMemory !== false && !commandLine.hasSwitch("force-gpu-mem-available-mb")) commandLine.appendSwitch("force-gpu-mem-available-mb", lite ? "96" : speed === "performance" ? "128" : "192");

    // The engine puts everything new in an area of its own, up to three times 32 MB, and only empties it when it's full. Eight is
    // enough for Discord, and measured with a page as busy as it, that took a fifth less memory for next to no work. "Optimize for
    // size", which Lite had before, took more memory at its peaks and five times the work
    if (enabled) {
        const flags = commandLine.getSwitchValue("js-flags");
        if (!flags.includes("semi-space")) commandLine.appendSwitch("js-flags", `${flags} --max-semi-space-size=8`.trim());
    }
}
