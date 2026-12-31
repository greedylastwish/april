/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { cut } from "@utils/fatalSpotify";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { ApplicationAssetUtils, FluxDispatcher, useEffect, useReducer } from "@webpack/common";

import type { Channel, Playing } from "./native";

const Native = VencordNative.pluginHelpers.YouTubeActivity as PluginNative<typeof import("./native")>;
const again = () => { last = ""; void look(); };
const settings = definePluginSettings({
    now: { type: OptionType.COMPONENT, displayName: "Right now", component: () => <Card /> },
    channel: { type: OptionType.BOOLEAN, displayName: "Channel name", description: "Who made the video", default: true, onChange: again },
    followers: { type: OptionType.BOOLEAN, displayName: "Subscribers", description: "How many subscribers the channel has, next to its name", default: true, onChange: again },
    face: { type: OptionType.BOOLEAN, displayName: "Channel picture", description: "Small, in the corner of the thumbnail", default: true, onChange: again },
    time: { type: OptionType.BOOLEAN, displayName: "How far you are", description: "The bar with the time under the video", default: true, onChange: again },
    button: { type: OptionType.BOOLEAN, displayName: "Watch on YouTube button", description: "Only other people see it", default: true, onChange: again },
    under: { type: OptionType.SELECT, displayName: "Under your name", description: "What the member list says", options: [{ label: "Watching YouTube", value: 0 }, { label: "The video's title", value: 2, default: true }, { label: "The channel", value: 1 }], onChange: again },
    skip: { type: OptionType.STRING, displayName: "Never show videos with", description: "Words from titles or channel names, with commas between them", default: "", onChange: again }
});

/** Discord only takes pictures from other sites through an application. This is the one Vencord's own activities use */
const APP = "1108588077900898414";
const pictures = new Map<string, Promise<string | undefined>>();
const picture = (url: string) => {
    if (pictures.size > 80) pictures.clear();
    if (!pictures.has(url)) pictures.set(url, ApplicationAssetUtils.fetchAssetIds(APP, [url]).then((r: any) => r?.[0], () => { pictures.delete(url); return undefined; }));
    return pictures.get(url)!;
};

let on = false, busy = false, last = "", began = 0, up = false, timer: ReturnType<typeof setInterval> | undefined, front: string | undefined, asked = 0, seen: Playing | undefined, by: Channel | undefined, trouble = "";
const watching = new Set<() => void>(), tell = () => watching.forEach(f => f());
const send = (activity: any) => { up = !!activity; FluxDispatcher.dispatch({ type: "LOCAL_ACTIVITY_UPDATE", socketId: "AprilYouTube", activity }); };
function clear() { last = ""; if (up) send(null); }

async function show() {
    const s = settings.store, v = seen;
    if (!v?.playing) return clear();
    const name = by?.name || v.by.replace(/ - Topic$/, ""), words = s.skip.toLowerCase().split(",").map(w => w.trim()).filter(Boolean);
    if (words.some(w => `${v.title} ${name}`.toLowerCase().includes(w))) return clear();
    const start = Math.round(Date.now() - v.at * 1000), key = [v.title, v.id, name, by?.followers, s.channel, s.followers, s.face, s.time, s.button, s.under].join("\n");
    // Nothing new, and no jump in the video: Discord only takes a few changes
    if (key === last && Math.abs(start - began) < 4000) return;
    const [thumb, face] = await Promise.all([v.id ? picture(`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`) : undefined, s.face && by?.face ? picture(by.face) : undefined]);
    if (!on || seen !== v) return;
    last = key; began = start;
    const who = s.channel ? [name, s.followers && by?.followers && `${by.followers} subscribers`].filter(Boolean).join(" \u00b7 ") : "";
    send({
        application_id: APP, name: v.music ? "YouTube Music" : "YouTube", type: v.music ? 2 : 3, flags: 1, status_display_type: s.under === 1 && !who ? 2 : s.under,
        details: cut(v.title).padEnd(2, "\u2800"), state: who ? cut(who).padEnd(2, "\u2800") : undefined,
        timestamps: s.time ? v.length > 1 ? { start, end: start + Math.round(v.length * 1000) } : { start } : undefined,
        assets: thumb ? { large_image: thumb, large_text: v.live ? "Live" : undefined, ...face && { small_image: face, small_text: cut(name) } } : undefined,
        ...s.button && v.id && { buttons: [v.music ? "Listen on YouTube Music" : "Watch on YouTube"], metadata: { button_urls: [`https://${v.music ? "music" : "www"}.youtube.com/watch?v=${v.id}`] } }
    });
}
/** The titles of open windows every few seconds. Only when they changed, or now and then while a video runs, Windows is asked */
async function look() {
    if (busy || !on) return;
    busy = true;
    try {
        const title = await Native.inFront(), changed = title !== front;
        front = title;
        if (!title && !seen) return;
        if (!changed && last && Date.now() - asked < 90_000) return;
        // A title that's there but not playing yet is asked for again soon
        if (!changed && Date.now() - asked < 12_000) return;
        asked = Date.now();
        const before = seen, got = await Native.playing(before?.title ?? "", !!title && (changed || !before?.id)) ?? undefined;
        if (!on) return;
        if (got && before && got.title === before.title) got.id ??= before.id;
        if (got?.id !== before?.id || got?.title !== before?.title) by = got?.id ? await Native.about(got.id, settings.store.followers || settings.store.face).catch(() => null) ?? undefined : undefined;
        seen = got;
        trouble = "";
        await show();
    } catch (e) {
        trouble = "Windows didn't say what's playing. april tries again in a moment.";
        new Logger("YouTubeActivity").warn("Couldn't ask what's playing", e);
    } finally {
        busy = false;
        tell();
    }
}

function Card() {
    const [, draw] = useReducer((n: number) => n + 1, 0), s = settings.use();
    useEffect(() => { watching.add(draw); return () => void watching.delete(draw); }, []);
    const v = seen ?? { title: "The title of the video", by: "The channel", id: "", playing: true }, name = by?.name || v.by, who = [name, s.followers && (seen ? by?.followers : "1.2M") && `${seen ? by!.followers : "1.2M"} subscribers`].filter(Boolean).join(" \u00b7 ");
    return (
        <div className="april-yt">
            <div><i style={v.id ? { backgroundImage: `url("https://i.ytimg.com/vi/${v.id}/hqdefault.jpg")` } : undefined}>{!v.id && <LunarIcon name="play" size={26} />}{s.face && <u style={by?.face ? { backgroundImage: `url("${by.face}")` } : undefined} />}</i><p><small>Watching YouTube</small><b>{v.title}</b>{s.channel && <span>{who}</span>}{s.time && <em><u /></em>}</p></div>
            <small>{trouble || (!IS_DISCORD_DESKTOP ? "This only works in the Discord app on Windows." : !seen ? "Play a video in your browser. It shows up here within a few seconds." : !seen.playing ? "Paused, so nobody sees it." : !seen.id ? "Bring the video's tab to the front once, so april finds its thumbnail." : "This is what others see.")}</small>
        </div>
    );
}

export default definePlugin({
    name: "YouTubeActivity",
    description: "Shows the YouTube video you're watching in your browser as your activity, with its thumbnail, channel and subscribers",
    tags: ["Activity", "Media"],
    searchTerms: ["YouTube", "rpc", "rich presence", "watching", "video", "thumbnail", "youtube music", "subscribers"],
    authors: [{ name: "april", id: 0n }],
    settings,
    start() { on = true; timer = setInterval(look, 15_000); void look(); },
    stop() { on = false; clearInterval(timer); clear(); seen = by = front = undefined; asked = 0; }
});
