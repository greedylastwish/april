/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DATA_DIR } from "@main/utils/constants";
import { finds } from "@utils/lunarSearch";
import { IpcMainInvokeEvent, net, shell } from "electron";
import { createReadStream } from "fs";
import { appendFile, mkdir, open, readdir, readFile, rename, rm, stat, writeFile } from "fs/promises";
import { basename, extname, join } from "path";

export interface ArchiveEntry {
    id: string;
    kind: "deleted" | "edited";
    time: number;
    channelId: string;
    guildId?: string;
    where: string;
    author: string;
    authorId: string;
    avatar?: string;
    text: string;
    before?: string;
    files?: string[];
    /** What Discord needs to draw the message again: its type, attachments, embeds and what it replied to */
    raw?: Record<string, any>;
    /** You cleared it from the chat. It stays in the archive */
    hidden?: boolean;
}

const DIR = join(DATA_DIR, "archive");
const IMAGES = join(DIR, "images");
const FILE = join(DIR, "messages.jsonl");
const HOSTS = new Set(["cdn.discordapp.com", "media.discordapp.net"]);
const EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);

/** Where each entry is in the file. The messages themselves stay on disk until a chat or a search needs them */
interface Spot { at: number; size: number; id: string; kind: ArchiveEntry["kind"]; channelId: string; time: number; hidden: boolean; }
let spots: Spot[] = [];
let length = 0;
let loading: Promise<void> | undefined;
let queue: Promise<unknown> = Promise.resolve();

/** Runs everything that touches the file one after another */
function serial<T>(job: () => Promise<T>): Promise<T> {
    const result = queue.then(job, job);
    queue = result.catch(() => { });
    return result;
}

/** Every entry in the file, a piece at a time. A damaged line is skipped */
async function* walk(): AsyncGenerator<{ entry: ArchiveEntry; at: number; line: Buffer; }> {
    let rest: Buffer = Buffer.alloc(0), at = 0;
    const read = (line: Buffer) => {
        try {
            const entry = line.length > 1 && JSON.parse(line.toString("utf-8"));
            return entry && typeof entry === "object" ? entry as ArchiveEntry : undefined;
        } catch { /* Cut off by a crash */ }
    };
    for await (const chunk of createReadStream(FILE, { highWaterMark: 1 << 20 })) {
        rest = rest.length ? Buffer.concat([rest, chunk as Buffer]) : chunk as Buffer;
        let from = 0;
        for (let end; (end = rest.indexOf(10, from)) >= 0; from = end + 1) {
            const line = rest.subarray(from, end + 1), entry = read(line);
            if (entry) yield { entry, at: at + from, line };
        }
        at += from;
        rest = rest.subarray(from);
    }
    const entry = read(rest);
    if (entry) yield { entry, at, line: rest };
}
const spotOf = (e: ArchiveEntry, at: number, size: number): Spot => ({ at, size, id: e.id, kind: e.kind, channelId: e.channelId, time: e.time, hidden: !!e.hidden });

// If the file was in use for a moment, the next message tries again instead of nothing being kept until a restart
const load = () => loading ??= serial(readAll).catch(e => { loading = undefined; throw e; });
async function readAll() {
    await mkdir(IMAGES, { recursive: true });
    const file = await open(FILE, "a+");
    try {
        length = (await file.stat()).size;
        // A line that was cut off would swallow the next one
        if (length && (await file.read(Buffer.alloc(1), 0, 1, length - 1)).buffer[0] !== 10) length += (await file.write("\n")).bytesWritten;
    } finally {
        await file.close();
    }
    spots = [];
    for await (const { entry, at, line } of walk()) spots.push(spotOf(entry, at, line.length));
}

async function readSpots(list: Spot[]): Promise<ArchiveEntry[]> {
    if (!list.length) return [];
    const file = await open(FILE, "r");
    try {
        const out: ArchiveEntry[] = [];
        // Neighbours are read in one go. A chat can have hundreds, and asking the disk for each took longer than all the rest
        for (let i = 0; i < list.length;) {
            const from = list[i].at;
            let j = i, end = from;
            while (j < list.length && list[j].at >= end && list[j].at - end < 65_536 && list[j].at + list[j].size - from < 4 << 20) { end = list[j].at + list[j].size; j++; }
            if (j === i) { end = from + list[i].size; j++; }
            const piece = (await file.read(Buffer.alloc(end - from), 0, end - from, from)).buffer;
            for (; i < j; i++) out.push(JSON.parse(piece.toString("utf-8", list[i].at - from, list[i].at - from + list[i].size)));
        }
        return out;
    } finally {
        await file.close();
    }
}

/** Writes the file again without the entries that `change` gives nothing back for */
async function rewrite(change: (e: ArchiveEntry) => ArchiveEntry | undefined) {
    const file = await open(FILE + ".tmp", "w"), next: Spot[] = [];
    let at = 0, waiting: Buffer[] = [], size = 0;
    const flush = async () => {
        if (waiting.length) await file.writeFile(Buffer.concat(waiting));
        waiting = [];
        size = 0;
    };
    try {
        for await (const { entry, line } of walk()) {
            const e = change(entry);
            if (!e) continue;
            const out = e === entry && line.at(-1) === 10 ? Buffer.from(line) : Buffer.from(JSON.stringify(e) + "\n");
            next.push(spotOf(e, at, out.length));
            waiting.push(out);
            at += out.length;
            if ((size += out.length) > 1 << 20) await flush();
        }
        await flush();
    } finally {
        await file.close();
    }
    await rename(FILE + ".tmp", FILE);
    spots = next;
    length = at;
}

/** Every saved picture by its message. The folder can hold thousands, so it's read once and kept up to date after that */
let pictures: Map<string, string[]> | undefined;
const nameIn = (map: Map<string, string[]>, f: string) => { const id = f.split("-")[0], had = map.get(id); had ? had.includes(f) || had.push(f) : map.set(id, [f]); };
async function pictureMap() {
    if (pictures) return pictures;
    const map = new Map<string, string[]>();
    for (const f of await readdir(IMAGES).catch(() => [] as string[])) nameIn(map, f);
    return pictures = map;
}
const imageList = async () => [...(await pictureMap()).values()].flat();
async function withImages(list: ArchiveEntry[]) {
    const map = list.some(e => e.kind === "deleted") ? await pictureMap() : new Map<string, string[]>();
    return list.map(e => ({ ...e, images: e.kind === "deleted" ? [...map.get(e.id) ?? []] : [] }));
}

/** Everything is kept for good. Only you can remove things, from the archive page */
export async function add(_: IpcMainInvokeEvent, entry: ArchiveEntry) {
    await load();
    return serial(async () => {
        const line = Buffer.from(JSON.stringify(entry) + "\n");
        await appendFile(FILE, line);
        spots.push(spotOf(entry, length, line.length));
        length += line.length;
    });
}

export async function search(_: IpcMainInvokeEvent, query: string, kind: string, limit: number) {
    await load();
    const q = query.trim(), typed = q.toLowerCase();
    return serial(async () => {
        if (!q) {
            const found = kind ? spots.filter(s => s.kind === kind) : spots;
            return { total: found.length, entries: await withImages((await readSpots(found.slice(-limit))).reverse()) };
        }
        let total = 0;
        const last: ArchiveEntry[] = [];
        for await (const { entry: e } of walk()) {
            if (kind && e.kind !== kind || ![e.text, e.before, e.author, e.where].some(s => s && (s.toLowerCase().includes(typed) || finds(s, q)))) continue;
            total++;
            last.push(e);
            if (last.length > limit) last.shift();
        }
        return { total, entries: await withImages(last.reverse()) };
    });
}

const shown = (s: Spot) => s.kind === "deleted" && !s.hidden;
/** The chats that have deleted messages to put back */
export async function channels() {
    await load();
    return [...new Set(spots.filter(shown).map(s => s.channelId))];
}
/** One chat's deleted messages, with the pictures saved for them */
export async function deleted(_: IpcMainInvokeEvent, channelId: string) {
    await load();
    return serial(async () => withImages(await readSpots(spots.filter(s => s.channelId === channelId && shown(s)))));
}

export async function hide(_: IpcMainInvokeEvent, id: string) {
    await load();
    return serial(async () => {
        if (spots.some(s => s.id === id && !s.hidden)) await rewrite(e => e.id === id && !e.hidden ? { ...e, hidden: true } : e);
    });
}

export async function stats() {
    await load();
    const today = new Date().setHours(0, 0, 0, 0);
    return {
        deleted: spots.filter(e => e.kind === "deleted").length,
        edited: spots.filter(e => e.kind === "edited").length,
        today: spots.filter(e => e.time >= today).length,
        images: (await imageList()).length
    };
}

export async function remove(_: IpcMainInvokeEvent, id: string | null, time?: number) {
    await load();
    return serial(async () => {
        if (id === null) {
            await rm(IMAGES, { recursive: true, force: true });
            await mkdir(IMAGES, { recursive: true });
            pictures = undefined;
            return rewrite(() => undefined);
        }
        await rewrite(e => e.id !== id || e.time !== time ? e : undefined);
        if (!spots.some(e => e.id === id))
            {
            for (const f of (await pictureMap()).get(id) ?? []) await rm(join(IMAGES, f), { force: true });
            pictures?.delete(id);
        }
    });
}

export async function saveImage(_: IpcMainInvokeEvent, url: string, id: string, index: number, maxMb: number) {
    const { protocol, hostname, pathname } = new URL(url);
    const ext = extname(pathname).toLowerCase();
    if (protocol !== "https:" || !HOSTS.has(hostname) || !EXTENSIONS.has(ext) || !/^\d+$/.test(id)) return;

    await load();
    const path = join(IMAGES, `${id}-${Number(index)}${ext}`);
    if (await stat(path).catch(() => null)) return basename(path);

    // "force-cache" returns the copy Discord already loaded, if there is one
    const res = await net.fetch(url, { cache: "force-cache" });
    const max = maxMb * 1024 * 1024;
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > max) return void res.body?.cancel().catch(() => { });

    const data = Buffer.from(await res.arrayBuffer());
    if (data.length > max) return;
    await writeFile(path, data);
    if (pictures) nameIn(pictures, basename(path));
    return basename(path);
}

export async function readImage(_: IpcMainInvokeEvent, name: string) {
    const file = basename(name);
    if (!EXTENSIONS.has(extname(file).toLowerCase())) return null;
    return readFile(join(IMAGES, file)).catch(() => null);
}

/** Tidies up pictures that were saved early but never deleted by anyone. Pictures from deleted messages are never touched */
export async function prune(_: IpcMainInvokeEvent, totalMb: number) {
    await load();
    const archived = new Set(spots.filter(e => e.kind === "deleted").map(e => e.id));
    const files = await Promise.all((await readdir(IMAGES)).map(async name => {
        const { size, mtimeMs } = await stat(join(IMAGES, name));
        return { name, size, mtimeMs, keep: archived.has(name.split("-")[0]) };
    }));
    let total = files.reduce((sum, f) => sum + (f.keep ? 0 : f.size), 0);
    files.sort((a, b) => Number(a.keep) - Number(b.keep) || a.mtimeMs - b.mtimeMs);
    for (const f of files) {
        if (f.keep || total <= totalMb * 1024 * 1024) break;
        await rm(join(IMAGES, f.name), { force: true });
        total -= f.size;
    }
    pictures = undefined;
}

export async function openFolder() {
    await load();
    await shell.openPath(DIR);
}
