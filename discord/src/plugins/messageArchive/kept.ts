/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { PluginNative } from "@utils/types";
import { FluxDispatcher, MessageStore } from "@webpack/common";

import type { ArchiveEntry } from "./native";

const Native = VencordNative.pluginHelpers.MessageArchive as PluginNative<typeof import("./native")>;

/*
 * Deleted messages of the chats you've looked at last. The rest stay in the file until their chat opens.
 */
export type Saved = ArchiveEntry & { images: string[]; };
const MOST = 12;
export const chats = new Map<string, Map<string, Saved>>();
const loading = new Map<string, Promise<void>>();
/** Every chat that has something to put back */
let known = new Set<string>();
let listed = false, listing: Promise<void> | undefined;
/** For the page: whether saving works, in the words of what went wrong */
export const health = { since: 0, trouble: "" };

export const start = () => listing = Native.channels().then(list => { known = new Set([...known, ...list]); }).finally(() => { listed = true; });
export function stop() {
    chats.clear();
    loading.clear();
    known.clear();
}
export const has = (channelId: string) => known.has(channelId);
export const isReady = (channelId: string) => listed && (!known.has(channelId) || chats.has(channelId));

/** Reads one chat's messages. Nothing happens for a chat without any */
export function ready(channelId: string): Promise<void> {
    if (!listed) return listing ? listing.then(() => ready(channelId)) : Promise.resolve();
    if (isReady(channelId)) {
        // Used just now, so it's the last to go
        const got = chats.get(channelId);
        if (got) {
            chats.delete(channelId);
            chats.set(channelId, got);
        }
        return Promise.resolve();
    }
    let job = loading.get(channelId);
    if (!job) loading.set(channelId, job = Native.deleted(channelId).then(list => {
        // Cleared while it was being read
        if (!loading.has(channelId)) return;
        chats.set(channelId, new Map(list.map(e => [e.id, e])));
        if (chats.size > MOST) chats.delete(chats.keys().next().value!);
    }).finally(() => loading.delete(channelId)));
    return job;
}

export function index(e: Saved) {
    known.add(e.channelId);
    const add = () => void chats.get(e.channelId)?.set(e.id, e);
    add();
    loading.get(e.channelId)?.then(add, () => { });
}

/** Takes messages out of the archive, and out of the chats they were put back in. Without one, that's all of them */
export async function forget(one?: ArchiveEntry) {
    await Native.remove(one?.id ?? null, one?.time);
    if (one && one.kind !== "deleted") return;
    const gone = one ? [[one.channelId, one.id]] : [...chats].flatMap(([channelId, list]) => [...list.keys()].map(id => [channelId, id]));
    if (one) chats.get(one.channelId)?.delete(one.id);
    else stop();
    for (const [channelId, id] of gone)
        if ((MessageStore.getMessage(channelId, id) as any)?.deleted) FluxDispatcher.dispatch({ type: "MESSAGE_DELETE", channelId, id, mlDeleted: true } as any);
}
