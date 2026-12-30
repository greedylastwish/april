/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

const AGENT = "april for Discord (https://github.com/greedylastwish/april)";
interface Found { syncedLyrics?: string; plainLyrics?: string; instrumental?: boolean; duration: number; }

async function ask(path: string, query: Record<string, string>): Promise<any> {
    const res = await fetch(`https://lrclib.net/api/${path}?${new URLSearchParams(query)}`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(12_000) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`LRCLIB answered ${res.status}`);
    return res.json();
}

/** Lyrics from LRCLIB, a free library people add to. It gets the song, artist, album and length, and nothing about you */
export async function getLyrics(_: IpcMainInvokeEvent, name: string, artist: string, album: string, seconds: number) {
    const pick = (f: Found | null) => f && { synced: f.syncedLyrics ?? "", plain: f.plainLyrics ?? "", instrumental: !!f.instrumental };
    try {
        const exact: Found | null = await ask("get", { track_name: name, artist_name: artist, album_name: album, duration: String(seconds) });
        if (exact && (exact.syncedLyrics || exact.instrumental)) return pick(exact);
        // Often there under another album, or without "- Remastered" and the like behind the name
        const list: Found[] = await ask("search", { track_name: name.replace(/\s*(?:-\s.*|\((?:feat|with|from|remaster)[^)]*\))$/i, ""), artist_name: artist }) ?? [];
        const near = list.filter(f => Math.abs(f.duration - seconds) <= 3);
        return pick(near.find(f => f.syncedLyrics) ?? exact ?? near[0] ?? null);
    } catch (e) {
        return { error: String((e as Error).message ?? e) };
    }
}

/** An album cover, so its colors can be worked out. Only ever from Spotify's own picture server */
export async function getCover(_: IpcMainInvokeEvent, id: string) {
    if (!/^[\da-f]{20,64}$/i.test(id)) return null;
    try {
        const res = await fetch(`https://i.scdn.co/image/${id}`, { signal: AbortSignal.timeout(12_000) });
        return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
    } catch { return null; }
}
