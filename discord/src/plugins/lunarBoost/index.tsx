/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isResting, isWatching, onRest } from "@utils/lunarRest";
import { readableName } from "@utils/pluginName";
import "./style.css";

import { definePluginSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Paragraph } from "@components/Paragraph";
import { dropCss, setCss } from "@utils/lunarCss";
import { hasFlag, isPlain, setFlag, whenPlain } from "@utils/lunarRoot";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { findLazy } from "@webpack";
import { SelectedChannelStore, SettingsRouter, showToast, useEffect, useState } from "@webpack/common";

const Native = VencordNative.pluginHelpers.LunarBoost as PluginNative<typeof import("./native")>;
const logger = new Logger("LunarBoost", "#818cf8");

// The class behind MessageStore, which keeps the messages of every channel you've opened
const ChannelMessages = findLazy(m => m?.getOrCreate && m.commit && m.forEach && m.clear);

/** Clears caches and collects garbage. Returns how many MB that saved */
export async function freeNow() {
    const before = (await Native.getUsage()).mb;
    try { forgetChats(1); } catch { /* This Discord keeps them somewhere else */ }
    VencordNative.memory.clearCache();
    await Native.freeMemory();
    await new Promise(r => setTimeout(r, 1500));
    return Math.max(0, before - (await Native.getUsage()).mb);
}

interface Hint {
    title: string;
    text: string;
    active(): boolean;
    fix(): void;
    /** What the button says. Without one, it turns something off that needs a restart */
    button?: string;
}

const HINTS: Hint[] = [
    { title: "Hardware acceleration is off", text: "Your processor draws everything, which makes any animation choppy. Turn it on in Discord's Advanced settings.", active: () => !graphicsOn, button: "Open that setting", fix: () => { SettingsRouter.openUserSettings("advanced_panel"); } },
    { title: "Window transparency is on", text: "Stops Windows pausing Discord when another window covers it.", active: () => Settings.transparent, fix: () => { Settings.transparent = false; } }
];

/** What Discord's own page holds, from the browser's own count. The rest is Discord's code and what's being drawn */
function inside() {
    const kinds: [string, string][] = [["images", "Pictures"], ["fonts", "Fonts"], ["cssStyleSheets", "Styles"], ["scripts", "Code files"]], use = VencordNative.memory.usage() as any;
    const heap = (performance as any).memory?.usedJSHeapSize ?? 0;
    return [["Discord and april's data", heap / 1048576] as const, ...kinds.map(([k, name]) => [name, (use?.[k]?.size ?? 0) / 1048576] as const)].filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]);
}

function Usage() {
    const [usage, setUsage] = useState<Awaited<ReturnType<typeof Native.getUsage>>>();
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState("");
    const [fixed, setFixed] = useState<string[]>([]);

    useEffect(() => {
        const refresh = () => Native.getUsage().then(setUsage);
        refresh();
        const id = setInterval(refresh, 2000);
        return () => clearInterval(id);
    }, []);

    const parts = usage ? inside() : [];
    const hints = HINTS.filter(h => !fixed.includes(h.title) && h.active());

    return (
        <div className="lunar-boost">
            <div className="lunar-boost-top">
                <div className="lunar-boost-number">{usage?.mb ?? "–"}<small>MB</small></div>
                <div className="lunar-boost-number">{usage?.cpu ?? "–"}<small>% CPU</small></div>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={async () => {
                        setBusy(true);
                        try {
                            const saved = await freeNow();
                            setNote(saved ? `Freed ${saved} MB` : "Nothing left to free right now");
                        } catch (e) {
                            logger.error("Could not free memory", e);
                            setNote("That didn't work");
                        }
                        setBusy(false);
                    }}
                >
                    {busy ? "Freeing…" : "Free memory now"}
                </Button>
            </div>
            {note && <Paragraph>{note}</Paragraph>}
            {!!usage && usage.kept > usage.mb + 50 && <Paragraph>This is what's really in your PC's memory. Windows has set aside up to {usage.kept} MB for Discord, and other programs can use what's left of that.</Paragraph>}
            <Paragraph>This window adds to it while it's open, up to about 200 MB with a lot of previews.</Paragraph>
            {usage?.parts.map(p => (
                <div key={p.name} className="lunar-boost-part">
                    <span>{readableName(p.name)}</span>
                    <div><i style={{ width: `${100 * p.mb / usage.mb}%` }} /></div>
                    <span>{p.mb} MB</span>
                </div>
            ))}
            <div className="lunar-boost-in">
                <strong>Inside Discord's interface</strong>
                {parts.map(([name, mb]) => <span key={name}>{name} <b>{Math.round(mb)} MB</b></span>)}
            </div>
            {hints.map(h => (
                <div key={h.title} className="lunar-boost-hint">
                    <div><strong>{h.title}</strong><p>{h.text}</p></div>
                    <Button
                        size="small"
                        variant="secondary"
                        onClick={() => {
                            h.fix();
                            if (h.button) return;
                            setFixed(f => [...f, h.title]);
                            setNote("Restart Discord to finish turning that off");
                        }}
                    >
                        {h.button ?? "Turn off"}
                    </Button>
                </div>
            ))}
        </div>
    );
}

let graphicsOn = true;

const settings = definePluginSettings({
    usage: {
        type: OptionType.COMPONENT,
        component: Usage
    },
    lowMemory: {
        type: OptionType.BOOLEAN,
        description: "Low memory mode: loads smaller copies of images in chat",
        default: true,
        restartNeeded: true
    },
    freeMemory: {
        type: OptionType.BOOLEAN,
        description: "Clean up memory in quiet moments: after starting, and whenever Discord uses a lot. Lighter during a call, and never while you watch a stream",
        default: true
    },
    pauseAnimations: {
        type: OptionType.BOOLEAN,
        description: "Pause interface animations while you're using another window",
        default: true,
        onChange: () => updateClasses()
    },
    reduceEffects: {
        type: OptionType.BOOLEAN,
        description: "Turn off blur and shadows, which helps weaker graphics cards",
        default: false,
        onChange: () => updateClasses()
    },
    forgetChats: {
        type: OptionType.BOOLEAN,
        description: "Let go of chats you haven't opened for a while. Discord keeps every one until you restart. Going back to an old one loads it again, and chats with deleted or edited messages are kept",
        default: true
    }
});

let style: HTMLStyleElement | undefined, flat: HTMLStyleElement | undefined;
/**
 * No blur and no shadows. Some shadows aren't decoration but a line that tells you something, and those stay: the ring around
 * whoever is talking, which Discord writes on the element itself, what's picked, and where the keyboard is.
 * Every part of this may only look at the element itself. One that looks at what's around it ("[class*=x] *") has the browser go
 * over the whole page at nearly every change, in every mode, even while this is off
 */
const FLAT = '[data-lunar~="flat"] * { backdrop-filter: none !important; text-shadow: none !important; } [data-lunar~="flat"] :not([style*="--status-speaking"], [style*="--brand-500"], [aria-pressed="true"], [aria-checked="true"], [aria-selected="true"], :focus-visible) { box-shadow: none !important; }';

let paused: Animation[] = [], stopRest: (() => void) | undefined;
let awayTimer: ReturnType<typeof setInterval> | undefined;

const ours = (a: Animation) => /^(lunar|fatal|april|lp-)/.test((a as CSSAnimation).animationName ?? "") || !!((a.effect as KeyframeEffect | null)?.target as Element | null)?.closest?.(':is([class*="lunar-"], [class*="fatal-"]):not(html, body)');
/** Stops whatever is moving right now. Typing dots, new messages and so on keep starting while you're in a game */
function freeze() {
    // While you watch a stream Discord's own keep going, as you're looking at them. Only april's hold still
    const mine = isWatching();
    if (mine) paused = paused.filter(a => { if (ours(a)) return true; if (a.playState === "paused") a.play(); return false; });
    for (const a of document.getAnimations()) {
        if (mine && !ours(a)) continue;
        // Short ones finish by themselves, and something may be waiting for them to
        if (a.playState !== "running" || a.effect?.getComputedTiming().iterations !== Infinity) continue;
        a.pause();
        paused.push(a);
    }
}

const pace = () => (Settings.plugins.LunarPersonal as any)?.speed ?? "normal";
let thrifty = false, lastPace = "", switching: ReturnType<typeof setTimeout> | undefined;
/** What the mode before had drawn stays in memory for a long time otherwise, so going to a lighter one seemed to take more */
function onPace() {
    const now = pace(), lighter = lastPace && now !== lastPace && now !== "normal";
    lastPace = now;
    updateClasses();
    clearTimeout(switching);
    if (lighter) switching = setTimeout(() => { if (isWatching()) return; tidied = performance.now(); Native.freeMemory().catch(() => { }); }, 1500);
}
function updateClasses() {
    // Pausing the animations directly avoids restyling the whole page every time you switch windows
    const pause = settings.store.pauseAnimations && isResting();
    if (pause && !awayTimer) {
        freeze();
        awayTimer = setInterval(freeze, 4000);
    } else if (!pause) {
        clearInterval(awayTimer);
        awayTimer = undefined;
        paused.forEach(a => a.playState === "paused" && a.play());
        paused = [];
    }
    const lite = (Settings.plugins.LunarPersonal as any)?.speed === "lite" && !isPlain(), was = hasFlag("soft");
    const bare = settings.store.reduceEffects && !isPlain() || !graphicsOn || lite;
    if (bare && !flat) { flat = document.createElement("style"); flat.textContent = FLAT; document.head.append(flat); }
    else if (!bare) { flat?.remove(); flat = undefined; }
    setFlag("flat", bare);
    setFlag("soft", !graphicsOn || lite);
    // The background and what floats over it have to be drawn again to start or stop
    if (was !== hasFlag("soft") || thrifty !== hasFlag("thrifty")) { thrifty = hasFlag("thrifty"); window.dispatchEvent(new Event("lunar-soft")); }
}

/** The chats you opened, newest first */
let opened: string[] = [];
/** Messages by themselves are small, and a chat that has to load again is a wait you notice. So this is a good number of them */
const KEEP = 20;
/**
 * Discord keeps the messages of every chat you open, with what was in them, until it's restarted. This lets go of the ones you
 * opened longest ago. Never the ones on screen, one you're in a call in, or one with something that can't be loaded again
 */
function forgetChats(most = KEEP) {
    const keep = new Set([...opened.slice(0, most), SelectedChannelStore.getChannelId(), SelectedChannelStore.getVoiceChannelId()]);
    for (const li of document.querySelectorAll('li[id^="chat-messages-"]')) keep.add(li.id.split("-")[2]);
    const old: string[] = [];
    ChannelMessages.forEach((messages: any) => {
        const id = messages?.channelId;
        if (!id || keep.has(id) || messages.loadingMore) return;
        if (messages._array?.some((m: any) => m.deleted || m.editHistory?.length || m.state !== "SENT") === false) old.push(id);
    });
    for (const id of old) ChannelMessages.clear(id);
}

/**
 * Starting up and a long evening both leave a pile of memory behind that Discord only clears much later, mostly pictures it has
 * unpacked. Only the deep way gets those back: with 40 pictures seen, the shallow one left 398 of 412 MB and this one 91.
 * It also has pictures and icons drawn anew, which you'd feel while going through Discord. So it only happens while you're in
 * another window, or haven't touched Discord for minutes
 */
const BUSY: Record<string, number> = { normal: 1000, performance: 800, lite: 0 }, QUIET = 180_000, GAP = 600_000;
let forgetPlain: (() => void) | undefined;
let canForget = true, touched = 0, tidied = 0, wait = GAP, tidyTimer: ReturnType<typeof setInterval> | undefined, startedAt = 0;
const onTouch = () => { touched = performance.now(); };
const TOUCHES = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
async function tidy() {
    const now = performance.now();
    // Not while you're doing something, so it never lands on a click
    if (canForget && settings.store.forgetChats && now - touched > 20_000) try { forgetChats(); } catch (e) { canForget = false; logger.error("Could not let go of old chats", e); }
    if (!settings.store.freeMemory || isWatching()) return;
    const quiet = () => performance.now() - touched > (document.hasFocus() ? QUIET : 20_000), call = !!SelectedChannelStore.getVoiceChannelId();
    // Once after starting, however much it uses by then. Lite does it every time
    const fresh = !tidied;
    if (!quiet() || now - startedAt < 60_000 || tidied && now - tidied < wait) return;
    const before = await Native.getUsage();
    if (!fresh && before.mb < (BUSY[pace()] ?? 1000)) return;
    // You may have come back in the meantime
    if (!quiet()) return;
    tidied = performance.now();
    // In a call only the quick way, as that one takes a fraction of a second less
    if (call) await Native.tidy().catch(() => { });
    else {
        await Native.freeMemory().catch(() => { });
    }
    await new Promise(r => setTimeout(r, 4000));
    const after = await Native.getUsage();
    // What's left is in use, so asking again right away is only work. Each time little comes of it, the next one waits longer
    wait = before.mb - after.mb > 80 ? GAP : Math.min(wait * 2, 1_200_000);
}

export default definePlugin({
    name: "LunarBoost",
    hidden: true,
    required: true,
    description: "Keeps Discord light on memory, and pauses animations while you're in another window",
    tags: ["Utility"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    settings,

    flux: {
        CHANNEL_SELECT({ channelId }: any) {
            if (channelId) opened = [channelId, ...opened.filter(c => c !== channelId)].slice(0, 30);
        }
    },

    start() {
        style = document.createElement("style");
        // Left out completely while that setting is off, as it goes for every element there is
        setCss(style, '[data-lunar~="thrifty"] :is(.lunar-decor i, .fatal-logo:not(:hover) *) { animation-play-state: paused !important; } [data-lunar~="thrifty"] .lunar-sky i:nth-child(even) { display: none; }');
        document.head.append(style);

        stopRest = onRest(updateClasses);
        lastPace = pace();
        window.addEventListener("lunar-speed", onPace);
        forgetPlain = whenPlain(updateClasses);
        updateClasses();
        // Wide awake in the background, always. Notifications depend on it
        Native.setThrottling(false).catch(() => { });

        startedAt = performance.now();
        for (const t of TOUCHES) window.addEventListener(t, onTouch, { capture: true, passive: true });
        tidyTimer = setInterval(() => void tidy().catch(() => { }), 20_000);
        Native.graphics().then(g => {
            graphicsOn = g.on;
            updateClasses();
            if (!g.on) setTimeout(() => showToast({ text: "Hardware acceleration is off, so Discord slows down your games. Turn it on in Discord's settings under Advanced", variant: "critical" }), 9000);
        }).catch(() => { });
    },

    stop() {
        clearInterval(tidyTimer);
        for (const t of TOUCHES) window.removeEventListener(t, onTouch, true);
        clearInterval(awayTimer);
        awayTimer = undefined;
        stopRest?.();
        window.removeEventListener("lunar-speed", onPace);
        clearTimeout(switching);
        forgetPlain?.();
        paused.forEach(a => a.play());
        paused = [];
        setFlag("flat", false);
        setFlag("soft", false);
        if (style) dropCss(style);
        style?.remove();
        flat?.remove();
        flat = undefined;
    }
});
