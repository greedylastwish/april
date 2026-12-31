/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, IpcMainInvokeEvent, webContents } from "electron";

/** Whether the graphics card does the drawing. Without it every animation lands on the processor */
export function graphics() {
    const { gpu_compositing, rasterization, video_decode } = app.getGPUFeatureStatus() as any;
    return { on: String(gpu_compositing).startsWith("enabled"), compositing: gpu_compositing, rasterization, video: video_decode };
}

export function setThrottling(e: IpcMainInvokeEvent, allowed: boolean) {
    e.sender.setBackgroundThrottling(allowed === true);
}

const NAMES: Record<string, string> = { Browser: "Main process", Tab: "Discord's interface", GPU: "Graphics", Utility: "Helpers" };

const HELPERS: [RegExp, string][] = [[/audio/i, "Sound"], [/network/i, "Network"], [/video/i, "Video"]];
export function getUsage({ sender }: IpcMainInvokeEvent) {
    const pages = new Map(webContents.getAllWebContents().map(w => [w.getOSProcessId(), w.id === sender.id ? "app" : "other"]));
    pages.set(sender.getOSProcessId(), "app");
    const parts: Record<string, number> = {};
    let cpu = 0, kept = 0;
    for (const m of app.getAppMetrics()) {
        // Sound, video and network have a process each, and Discord's overlay in games is a second page
        const name = m.type === "Utility" ? HELPERS.find(([has]) => has.test(m.serviceName ?? m.name ?? ""))?.[1] ?? "Helpers" : m.type === "Tab" && pages.get(m.pid) !== "app" && pages.has(m.pid) ? "Overlay and other windows" : NAMES[m.type] ?? "Other";
        // "Private" also counts what was asked for and never touched, or is long out of memory, which is a lot for the graphics part.
        // The working set is what's really in memory, but shared files are in it once for every process. The smaller one is closest
        const own = m.memory.privateBytes ?? m.memory.workingSetSize;
        parts[name] = (parts[name] ?? 0) + Math.min(own, m.memory.workingSetSize) / 1024;
        kept += own / 1024;
        cpu += m.cpu.percentCPUUsage;
    }
    return {
        mb: Math.round(Object.values(parts).reduce((a, b) => a + b, 0)),
        kept: Math.round(kept),
        cpu: Math.round(cpu * 10) / 10,
        parts: Object.entries(parts).map(([name, mb]) => ({ name, mb: Math.round(mb) })).sort((a, b) => b.mb - a.mb)
    };
}

/** Only what nobody needs anymore. Pictures and prepared code stay, so what you do next isn't slower for it */
export async function tidy({ sender }: IpcMainInvokeEvent) {
    const { debugger: dbg } = sender;
    if (dbg.isAttached()) return;
    try {
        dbg.attach("1.3");
        await dbg.sendCommand("HeapProfiler.collectGarbage");
    } finally {
        if (dbg.isAttached()) dbg.detach();
    }
}

/** Collects unused memory now, instead of whenever Chromium gets around to it */
export async function freeMemory({ sender }: IpcMainInvokeEvent) {
    const { debugger: dbg } = sender;
    const alreadyAttached = dbg.isAttached();
    try {
        if (!alreadyAttached) dbg.attach("1.3");
        await dbg.sendCommand("HeapProfiler.collectGarbage");
        await dbg.sendCommand("Memory.simulatePressureNotification", { level: "critical" }).catch(() => { });
    } finally {
        if (!alreadyAttached && dbg.isAttached()) dbg.detach();
    }
}
