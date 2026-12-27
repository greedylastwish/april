/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LunarIcon } from "@components/lunar/icons";
import { settings } from "@plugins/imageZoom";
import { ELEMENT_ID } from "@plugins/imageZoom/constants";
import { copyToClipboard } from "@utils/clipboard";
import { showToast, useEffect, useState } from "@webpack/common";

/** How the picture is turned. The lens works on the upright picture, so it rests while this isn't straight */
export const turned = { by: 0, flip: false };
export const isStraight = () => !turned.by && !turned.flip;
const picture = () => document.getElementById(ELEMENT_ID)?.querySelector<HTMLImageElement | HTMLVideoElement>("img, video");

/** A small bar under the picture you opened: its size and kind, turning, and the whole screen */
export function Bar({ src }: { src: string; }) {
    const [, again] = useState(0), [size, setSize] = useState("");
    const { bar } = settings.use(["bar"]);
    const show = () => {
        const el = picture();
        if (!el) return;
        const side = turned.by % 180 !== 0 && el.offsetHeight ? Math.min(1, innerHeight * 0.8 / el.offsetWidth, innerWidth * 0.8 / el.offsetHeight) : 1;
        el.style.transition = "transform 0.18s ease-out";
        el.style.transform = isStraight() ? "" : `rotate(${turned.by}deg) scale(${side}) scaleX(${turned.flip ? -1 : 1})`;
        again(n => n + 1);
    };
    const turn = (by: number) => { turned.by = (turned.by + by + 360) % 360; show(); };
    const flip = () => { turned.flip = !turned.flip; show(); };
    const full = () => document.fullscreenElement ? document.exitFullscreen() : picture()?.requestFullscreen().catch(() => { });
    useEffect(() => {
        let stop = false;
        const look = () => {
            const el = picture() as any, w = el?.naturalWidth || el?.videoWidth, h = el?.naturalHeight || el?.videoHeight;
            // Discord shows a smaller copy. The real size is in the link when it's known
            const q = (() => { try { return new URL(src).pathname; } catch { return ""; } })(), kind = /\.([a-z\d]{2,5})$/i.exec(q)?.[1]?.toUpperCase();
            if (w) setSize([`${w} × ${h}`, kind].filter(Boolean).join(" · "));
            else if (!stop) setTimeout(look, 250);
        };
        look();
        const key = (e: KeyboardEvent) => {
            if (!settings.store.bar || e.ctrlKey || e.altKey || e.metaKey || (e.target as HTMLElement)?.closest?.('input, textarea, [role="textbox"]')) return;
            const k = e.key.toLowerCase();
            if (k === "r") turn(e.shiftKey ? -90 : 90);
            else if (k === "h") flip();
            else if (k === "f") full();
            else if (/^[1-9]$/.test(k)) { settings.store.zoom = +k; again(n => n + 1); }
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        document.addEventListener("keydown", key, true);
        return () => { stop = true; turned.by = 0; turned.flip = false; document.removeEventListener("keydown", key, true); };
    }, [src]);
    if (!bar) return null;
    const button = (icon: string, name: string, go: () => void) => <button title={name} aria-label={name} onClick={e => { e.stopPropagation(); go(); }}><LunarIcon name={icon} size={18} /></button>;
    return (
        <div className="vc-imgzoom-bar" onMouseDown={e => e.stopPropagation()}>
            {size && <span>{size}</span>}
            {button("undo", "Turn left (Shift R)", () => turn(-90))}{button("refresh", "Turn right (R)", () => turn(90))}{button("panel", "Mirror (H)", flip)}{button("window", "Whole screen (F)", () => void full())}
            {button("copy", "Copy the link", () => { copyToClipboard(src); showToast({ text: "Link copied", variant: "success" }); })}
            <span title="Press 1 to 9 to change it">{Math.round(settings.store.zoom * 10) / 10}×</span>
        </div>
    );
}
