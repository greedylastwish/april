/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PlainSettings, Settings } from "@api/Settings";
import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";

/** Below this, everything is shown at its full size. Above it, more pixels than a screen can show only cost memory */
const MOST = 2560 * 1440, LIGHT = 1100 * 700;
const isLight = () => (Settings.plugins.LunarBoost as any)?.lowMemory !== false;

// It was on for everyone for a while, and that's what took most of the memory in chats with pictures: eight times as much for each
// one. This switches it off once. Whoever switches it on after that keeps it
const plain = PlainSettings.plugins as Record<string, any>, mark = plain.LunarBoost ??= { enabled: true };
if (!mark.picturesOnce) {
    mark.picturesOnce = true;
    if (plain.FixImagesQuality) plain.FixImagesQuality.enabled = false;
}

export default definePlugin({
    name: "FixImagesQuality",
    description: "Shows pictures and video covers in chat at their real quality",
    tags: ["Media", "Appearance"],
    authors: [Devs.Nuckyz, Devs.Ven],

    patches: [
        {
            find: ".handleImageLoad)",
            replacement: {
                match: /getSrc\(\i\)\{/,
                replace: "$&var _vcSrc=$self.getSrc(this?.props,arguments[1]);if(_vcSrc)return _vcSrc;"
            }
        }
    ],

    getSrc(props: { src: string; width: number; height: number; contentType: string; mosaicStyleAlt?: boolean; trigger?: string; }, freeze?: boolean) {
        // Discord's own small copies, unless you open one
        if (!props?.src || !props.trigger && (Settings.plugins.LunarPersonal as any)?.speed === "lite") return;

        try {
            const { contentType, height, src, width, mosaicStyleAlt, trigger } = props;

            // Embed images do not have a content type set.
            // It's difficult to differentiate between images and videos. but mosaicStyleAlt seems exclusive to images
            const isImage = contentType?.startsWith("image/") ?? (typeof mosaicStyleAlt === "boolean");
            if (src.startsWith("data:")) return;

            const url = new URL(src);
            // A video plays at its own quality already. Its cover is a picture Discord makes, and that one is small
            const isCover = /\.(mp4|mov|webm|m4v)$/i.test(url.pathname) && url.searchParams.has("format");
            if (!isImage && !isCover) return;
            if (!url.pathname.startsWith("/attachments/")) return;

            if (!isCover) url.searchParams.set("animated", String(!freeze));
            if (freeze && url.pathname.endsWith(".gif")) {
                // gifs don't support animated=false, so we have no choice but to use webp
                url.searchParams.set("format", "webp");
            }

            const isModal = !!trigger;
            if (isCover || !isModal) {
                // make sure the image is not too large
                const pixels = width * height;
const limit = isLight() ? LIGHT : MOST;

                if (pixels <= limit) {
                    if (isCover) for (const k of ["width", "height"]) url.searchParams.delete(k);
                    return url.toString();
                }

                const scale = Math.sqrt(pixels / limit);

                url.searchParams.set("width", Math.round(width / scale).toString());
                url.searchParams.set("height", Math.round(height / scale).toString());
                return url.toString();
            }

            url.hostname = "cdn.discordapp.com";
            return url.toString();
        } catch (e) {
            new Logger("FixImagesQuality").error("Failed to make image src", e);
            return;
        }
    }
});
