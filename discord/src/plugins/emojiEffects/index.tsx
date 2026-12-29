/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import { LunarIcon } from "@components/lunar/icons";
import { Motif } from "@components/lunar/motif";
import { Picker } from "@components/lunar/picker";
import { motifUrl } from "@utils/lunarMotifs";
import { onStage } from "@utils/lunarStage";
import { accents, hasFlag } from "@utils/lunarRoot";
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, useState } from "@webpack/common";

/** Only place, size and turn change, which the graphics card does alone */
export const MOVES: Record<string, [name: string, frames: string, time: number]> = {
    pop: ["Pop", "40% { scale: 1.45; } 70% { scale: 0.9; }", 0.5], shake: ["Shake", "20% { translate: -4px 0; rotate: -8deg; } 40% { translate: 4px 0; rotate: 8deg; } 60% { translate: -3px 0; } 80% { translate: 3px 0; }", 0.5],
    spin: ["Spin", "to { rotate: 1turn; }", 0.9], flip: ["Flip", "50% { scale: -1 1; }", 0.8], jump: ["Jump", "35% { translate: 0 -10px; } 60% { translate: 0 0; scale: 1.15 0.85; } 80% { translate: 0 -3px; }", 0.7],
    jelly: ["Jelly", "25% { scale: 1.3 0.75; } 45% { scale: 0.8 1.25; } 65% { scale: 1.12 0.9; } 85% { scale: 0.96 1.04; }", 0.8], swing: ["Swing", "25% { rotate: 18deg; } 50% { rotate: -14deg; } 75% { rotate: 8deg; }", 1], float: ["Float", "50% { translate: 0 -5px; }", 2.4], beat: ["Beat", "15% { scale: 1.25; } 30% { scale: 1; } 45% { scale: 1.2; }", 1.1]
};
const SHAPES = ["petal", "rose", "star", "spark", "flame", "heart", "bat", "butterfly", "ghost", "flake", "bolt", "katana", "crown", "gem", "note", "feather", "maple", "cat", "bubble", "gift"];
interface Trigger { word: string; shape: string; }

function Triggers() {
    const { triggers } = settings.use(["triggers"]), [word, setWord] = useState("");
    const put = (list: Trigger[]) => { settings.store.triggers = list; };
    return (
        <div className="lunar-stack">
            <b className="lunar-label">When someone writes one of these, shapes fly up</b>
            <div className="lunar-wall-link"><input className="lunar-input" aria-label="A word or a few" placeholder="Such as gg or happy birthday" maxLength={40} value={word} onChange={e => setWord(e.currentTarget.value)} /><button className="lunar-button" disabled={!word.trim() || triggers.length >= 20} onClick={() => { put([...triggers, { word: word.trim(), shape: "spark" }]); setWord(""); }}>Add</button><button className="lunar-button" onClick={() => burst(triggers[0]?.shape ?? "spark")}>Try it</button></div>
            {triggers.map((t, i) => <div key={i} className="lunar-line"><div>{t.word}</div><Motif name={t.shape} size={20} /><div style={{ width: 150 }}><Picker label={`Shape for ${t.word}`} options={SHAPES.map(s => ({ label: s[0].toUpperCase() + s.slice(1), value: s }))} value={t.shape} set={shape => put(triggers.map((x, k) => k === i ? { ...x, shape } : x))} /></div><button className="lunar-x" aria-label={`Remove ${t.word}`} onClick={() => put(triggers.filter((_, k) => k !== i))}><LunarIcon name="close" size={16} /></button></div>)}
        </div>
    );
}
const settings = definePluginSettings({
    move: { type: OptionType.SELECT, description: "What emoji in messages do", options: [{ label: "Nothing", value: "none" }, ...Object.entries(MOVES).map(([value, [label]]) => ({ label, value, default: value === "pop" }))], onChange: () => draw() },
    when: { type: OptionType.SELECT, description: "When they do it", options: [{ label: "When I point at them", value: "hover", default: true }, { label: "When I point at the message", value: "message" }, { label: "Once, when they show up", value: "once" }, { label: "All the time", value: "always" }], onChange: () => draw() },
    speed: { type: OptionType.SLIDER, description: "How fast, in percent", markers: [40, 70, 100, 150, 200], default: 100, stickToMarkers: false, onChange: () => draw() },
    big: { type: OptionType.BOOLEAN, description: "Also in the reactions under messages", default: true, onChange: () => draw() },
    rain: { type: OptionType.BOOLEAN, description: "A message of only emoji sends them flying up the chat", default: false },
    editor: { type: OptionType.COMPONENT, component: Triggers },
    triggers: { type: OptionType.CUSTOM, default: [] as Trigger[] }
});
let style: HTMLStyleElement | undefined;
const MSG = 'li[id^="chat-messages-"]', IN = '[id^="message-content-"] img[class*="emoji"]';
export function emojiCss({ move, when, speed, big }: { move: string; when: string; speed: number; big: boolean; }) {
    const m = MOVES[move];
    if (!m) return "";
    const time = (m[2] * 100 / speed).toFixed(2), run = `animation: fatal-emoji ${time}s ease-in-out ${when === "once" ? "1" : "infinite"} !important;`;
    const at = when === "message" ? [`${MSG}:hover ${IN}`, ...big ? [`${MSG} [class*="reaction_"]:hover img`] : []] : [`${MSG} ${IN}${when === "hover" ? ":hover" : ""}`, ...big ? [`${MSG} [class*="reaction_"]${when === "hover" ? ":hover" : ""} img`] : []];
    return `@keyframes fatal-emoji { ${m[1]} } @media (prefers-reduced-motion: no-preference) { html:not([data-lunar~="calm"]) :is(${at.join(", ")}) { ${run} } }`;
}
function draw() { if (style) style.textContent = emojiCss(settings.store as any); }

let flying = 0;
/** A handful of shapes or pictures that rise and are gone. Never more than a few at once, and none in calm mode */
export function burst(shape: string, picture?: string) {
    if (flying > 40 || document.hidden || hasFlag("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = (document.querySelector('[class*="chatContent_"]') ?? document.body).getBoundingClientRect(), colors = accents(), group = document.createElement("div"), ends: Promise<any>[] = [];
    const moves: (() => Promise<any>)[] = [];
    for (let i = 0; i < 14; i++) {
        const el = document.createElement("i"), size = 18 + Math.random() * 22, x = box.left + box.width * (0.12 + Math.random() * 0.76), rise = box.height * (0.4 + Math.random() * 0.45), sway = (Math.random() - 0.5) * 120;
        el.style.cssText = `position:fixed;z-index:1000;pointer-events:none;left:${x}px;top:${box.bottom - 60}px;width:${size}px;height:${size}px;background:${picture ? `url("${picture}")` : motifUrl(shape, colors[i % 2])} center / contain no-repeat`;
        group.append(el);
        flying++;
        moves.push(() => el.animate([{ transform: "translate(0, 20px) scale(0.3)", opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${sway}px, ${-rise}px) rotate(${sway * 1.5}deg) scale(1)`, opacity: 0 }], { duration: 1500 + Math.random() * 900, delay: i * 45, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)", fill: "both" }).finished.catch(() => { }));
    }
    onStage(group);
    for (const go of moves) ends.push(go());
    Promise.all(ends).then(() => { group.remove(); flying -= 14; });
}
const ONLY = /^(?:<a?:\w{2,32}:\d{15,21}>\s*|[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}\s]){1,12}$/u;

export default definePlugin({
    name: "EmojiEffects",
    description: "Makes emoji in messages move, and lets words of your choice set off a burst of shapes",
    tags: ["Chat", "Fun"],
    authors: [{ name: "april", id: 0n }],
    settings,
    flux: {
        MESSAGE_CREATE({ message, optimistic, channelId }: any) {
            if (optimistic || !message?.content || (channelId ?? message.channel_id) !== SelectedChannelStore.getChannelId() || !document.hasFocus()) return;
            const text = message.content.trim(), low = text.toLowerCase(), hit = settings.store.triggers.find(t => t.word && new RegExp(`(?<![\\p{L}\\p{N}])${t.word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(low));
            if (hit) return burst(hit.shape);
            if (!settings.store.rain || !ONLY.test(text)) return;
            const own = /<(a?):\w+:(\d+)>/.exec(text);
            if (own) burst("", `https://cdn.discordapp.com/emojis/${own[2]}.webp?size=48`);
            else burst("", `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text x="12" y="19" font-size="19" text-anchor="middle">${[...new Intl.Segmenter().segment(text)][0].segment}</text></svg>`)}`);
        }
    },
    start() {
        managedStyleRootNode.append(style = document.createElement("style"));
        draw();
    },
    stop() {
        style?.remove();
        style = undefined;
    }
});
