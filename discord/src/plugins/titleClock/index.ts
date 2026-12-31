/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings, PlainSettings } from "@api/Settings";
import { isPlain, whenPlain } from "@utils/lunarRoot";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    seconds: { type: OptionType.BOOLEAN, description: "Seconds too", default: !!(PlainSettings.plugins.LunarPersonal as any)?.seconds, onChange: () => draw() }
});

let running = false, box: HTMLElement | undefined, timer: ReturnType<typeof setTimeout> | undefined, forget: (() => void) | undefined;
function draw() {
    clearTimeout(timer);
    if (!running) {
        box?.remove();
        box = undefined;
        return;
    }
    box ??= Object.assign(document.createElement("div"), { className: "lunar-title-clock" });
    if (!box.isConnected) document.body.append(box);
    const { seconds } = settings.store, now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: seconds ? "2-digit" : undefined });
    if (box.textContent !== now) box.textContent = now;
    // Wakes up right when the time changes, and not in between
    const every = seconds ? 1000 : 60_000;
    timer = setTimeout(draw, every - Date.now() % every + 5);
}

export default definePlugin({
    name: "TitleClock",
    description: "Shows the time in the title bar",
    tags: ["Utility", "Appearance"],
    authors: [{ name: "april", id: 0n }],
    // It was a switch in Personalize before. Whoever had it on keeps it
    enabledByDefault: !!(PlainSettings.plugins.LunarPersonal as any)?.clock,
    settings,
    start() { forget = whenPlain(on => { running = !on; draw(); }); running = !isPlain(); draw(); },
    stop() { forget?.(); running = false; draw(); }
});
