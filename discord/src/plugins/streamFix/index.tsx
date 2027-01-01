/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import { isWatching } from "@utils/lunarRest";
import definePlugin, { OptionType } from "@utils/types";
import { findByCodeLazy } from "@webpack";
import { ApplicationStreamingStore, MediaEngineStore, Menu, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

import { fresh, Health, isGreen, judge } from "./health";

const logger = new Logger("StreamFix");
const watch = findByCodeLazy('type:"STREAM_WATCH"') as (stream: Stream, how: { forceMultiple?: boolean; noFocus?: boolean; }) => void;
const stop = findByCodeLazy('type:"STREAM_STOP"') as (key: string, feedback?: boolean) => void;
interface Stream { streamType: string; guildId?: string | null; channelId: string; ownerId: string; }

const settings = definePluginSettings({
    auto: {
        type: OptionType.BOOLEAN,
        description: "Reconnect a stream by itself when it gets stuck, stutters or turns green",
        default: true,
        onChange: () => plan()
    },
    processor: {
        type: OptionType.BOOLEAN,
        description: "Let the processor unpack streams instead of the graphics card. Try this if it keeps happening. Uses more CPU, and starts with the next stream you open",
        default: false
    },
    separate: {
        type: OptionType.BOOLEAN,
        description: "Hand streams to the screen separately, like Discord does without april. Another one to try, but streams can flicker when you switch windows",
        default: false,
        restartNeeded: true
    }
});

const mine = () => UserStore.getCurrentUser()?.id;
const watched = (): Stream[] => ((ApplicationStreamingStore as any).getAllActiveStreams?.() ?? []).filter((s: Stream) => s.ownerId !== mine());
const keyOf = (s: Stream) => [s.streamType, s.streamType === "guild" && s.guildId, s.channelId, s.ownerId].filter(Boolean).join(":");

const health = new Map<string, Health>();
/** When each one was reconnected. A connection that's simply bad isn't helped by doing it over and over */
const tries = new Map<string, number[]>();
let busy = false;
/** The same as pressing Stop watching and Watch again */
async function reconnect(stream: Stream) {
    if (busy) return;
    busy = true;
    try {
        const key = keyOf(stream), voice = SelectedChannelStore.getVoiceChannelId(), others = watched().length > 1;
        stop(key, false);
        for (let i = 0; i < 20 && watched().some(s => keyOf(s) === key); i++) await new Promise(r => setTimeout(r, 150));
        await new Promise(r => setTimeout(r, 700));
        health.delete(key);
        // You left the call in the meantime
        if (SelectedChannelStore.getVoiceChannelId() !== voice) return;
        watch({ streamType: stream.streamType, guildId: stream.guildId, channelId: stream.channelId, ownerId: stream.ownerId }, { forceMultiple: others });
    } finally {
        busy = false;
    }
}

/** What's on screen, 32 by 18 dots big. Only with one stream, as it can't be told which picture belongs to which */
async function seesGreen(): Promise<boolean | undefined> {
    let best: HTMLVideoElement | HTMLCanvasElement | undefined, size = 200 * 110;
    for (const e of document.querySelectorAll<HTMLVideoElement | HTMLCanvasElement>('video:not([src]), [class*="callContainer"] canvas')) {
        if (e.closest('[id^="chat-messages-"], .lunar-wall')) continue;
        const { width, height } = e.getBoundingClientRect(), live = e instanceof HTMLVideoElement ? e.readyState >= 2 && e.videoWidth : e.width;
        if (live && width * height > size) { best = e; size = width * height; }
    }
    if (!best) return;
    let small: ImageBitmap | undefined;
    try {
        small = await createImageBitmap(best, { resizeWidth: 32, resizeHeight: 18, resizeQuality: "pixelated" });
        const pen = new OffscreenCanvas(32, 18).getContext("2d", { willReadFrequently: true })!;
        pen.drawImage(small, 0, 0);
        return isGreen(pen.getImageData(0, 0, 32, 18).data);
    } catch {
        return;
    } finally {
        small?.close();
    }
}

const SAYS: Record<string, string> = { stuck: "got stuck", broken: "broke up", stutter: "was stuttering", green: "turned green" };
async function look() {
    const streams = watched();
    for (const key of health.keys()) if (!streams.some(s => keyOf(s) === key)) health.delete(key);
    if (busy || !streams.length) return;
    const connections: any[] = [];
    (MediaEngineStore as any).getMediaEngine().eachConnection((c: any) => connections.push(c), "stream");
    const inbound: Record<string, any[]> = {};
    for (const s of await Promise.all(connections.map(c => c.getStats().catch(() => null)))) for (const [user, list] of Object.entries(s?.rtp?.inbound ?? {})) (inbound[user] ??= []).push(...list as any[]);
    // Nobody sees it while the window is away, and some of it isn't drawn then
    const green = streams.length === 1 && !document.hidden ? await seesGreen() : undefined;
    for (const stream of streams) {
        const video = inbound[stream.ownerId]?.filter(s => s.type === "video") ?? [];
        if (!video.length) continue;
        const sum = (k: string) => video.reduce((n, s) => n + (s[k] ?? 0), 0), key = keyOf(stream);
        let h = health.get(key);
        if (!h) health.set(key, h = fresh());
        const wrong = judge(h, { received: sum("framesReceived"), decoded: sum("framesDecoded"), errors: sum("framesDecodeErrors") }, green);
        if (!wrong) continue;
        const now = Date.now(), before = (tries.get(key) ?? []).filter(t => now - t < 600_000);
        if (before.length >= 3 || now - (before.at(-1) ?? 0) < 45_000) continue;
        tries.set(key, [...before, now]);
        logger.info(`A stream ${SAYS[wrong]}, reconnecting it`);
        showToast({ text: `The stream ${SAYS[wrong]}, so april reconnected it`, variant: "neutral" } as any);
        return void await reconnect(stream);
    }
}

let timer: ReturnType<typeof setInterval> | undefined, looking = false, failed = 0;
function plan() {
    clearInterval(timer);
    timer = undefined;
    if (!running || !settings.store.auto) return health.clear();
    timer = setInterval(() => {
        if (looking || !isWatching() && !health.size) return;
        looking = true;
        // Three failures in a row mean this Discord works differently, and then it's left alone
        look().then(() => { failed = 0; }, e => { if (++failed === 3) { logger.error("Can't see how streams are doing", e); clearInterval(timer); } }).finally(() => { looking = false; });
    }, 3000);
}
let running = false;

const menu: NavContextMenuPatchCallback = (children, props: { stream?: Stream; }) => {
    const { stream } = props;
    if (!stream || stream.ownerId === mine() || !watched().some(s => keyOf(s) === keyOf(stream))) return;
    children.push(<Menu.MenuGroup><Menu.MenuItem id="april-stream-fix" label="Reconnect this stream" action={() => void reconnect(stream).catch(e => logger.error("Could not reconnect", e))} /></Menu.MenuGroup>);
};

export default definePlugin({
    name: "StreamFix",
    description: "Reconnects streams you watch when they get stuck, stutter or turn green",
    tags: ["Voice", "Utility"],
    searchTerms: ["screenshare", "go live", "green", "stutter", "freeze", "glitch", "rewatch"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    settings,
    contextMenus: { "stream-context": menu },

    patches: [
        {
            find: '["reset-on-errors"]',
            replacement: [
                {
                    // Discord only changes to the processor after errors that come right after each other. Three in all do it now
                    match: /this\.experimentFlags\.has\(\i\.\i\.SOFTWARE_FALLBACK_ON_ERRORS\)(?=&&\((\i)\.params\["fallback-after-errors"\])/,
                    replace: "true"
                },
                {
                    // Only for watching. What unpacks your own stream for others isn't touched
                    match: /(?<=\.params\["hardware-h264"\]=)this\.useElectronVideo(?=\?)/,
                    replace: "!$self.settings.store.processor&&$&"
                }
            ]
        }
    ],

    start() { running = true; failed = 0; plan(); },
    stop() { running = false; plan(); }
});
