/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DATA_DIR } from "@main/utils/constants";
import { createHash } from "crypto";
import { mkdir, rename, rm, writeFile } from "fs/promises";
import { join, resolve } from "path";
import { inflateRawSync } from "zlib";

// The only place updates come from. Nothing the page says can change it
const HOME = "https://github.com/greedylastwish/april/releases/latest/download/";
const PLAIN = /^\d+\.\d+\.\d+$/, MOST = 200 << 20;
/** What the files next to this one can take. An update that wants more needs the launcher, see engine in launcher/bundle.go */
const ENGINE = 1;
const DIST = join(DATA_DIR, "dist");

interface Release { version: string; discord: string; file: string; sha256: string; needs?: number; notes?: unknown; }
async function look(): Promise<Release> {
    const r = await fetch(HOME + "update.json", { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
    return await r.json();
}

/** The newest april on GitHub. Nothing about you goes with the question */
export async function newest(): Promise<{ version: string; notes: string[]; } | null> {
    try {
        const { discord, notes } = await look();
        return PLAIN.test(discord) ? { version: discord, notes: Array.isArray(notes) ? notes.map(String).slice(0, 12) : [] } : null;
    } catch {
        return null;
    }
}

/** The files of april's Discord half out of the update. Only what's right inside dist, so nothing can land anywhere else */
export function unpack(zip: Buffer) {
    const files = new Map<string, Buffer>();
    let end = zip.length - 22;
    while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
    if (end < 0) throw new Error("not a zip");
    let at = zip.readUInt32LE(end + 16);
    for (let n = zip.readUInt16LE(end + 10); n > 0; n--) {
        if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error("damaged zip");
        const how = zip.readUInt16LE(at + 10), packed = zip.readUInt32LE(at + 20), size = zip.readUInt32LE(at + 24), long = zip.readUInt16LE(at + 28), start = zip.readUInt32LE(at + 42);
        const name = /^dist\/([\w-]+(?:\.[\w-]+)+)$/.exec(zip.toString("utf8", at + 46, at + 46 + long))?.[1];
        at += 46 + long + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
        if (!name) continue;
        if (size > MOST) throw new Error("too big");
        const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28), data = zip.subarray(from, from + packed);
        const file = how === 0 ? data : how === 8 ? inflateRawSync(data, { maxOutputLength: size || 1 }) : undefined;
        if (file?.length !== size) throw new Error("damaged zip");
        files.set(name, file);
    }
    return files;
}

/** Puts all of them in place, or none: whatever was there comes back if one can't be replaced */
export async function swap(files: Map<string, Buffer>, dir: string) {
    const done: string[] = [];
    try {
        for (const [name, data] of files) await writeFile(join(dir, name + ".new"), data);
        for (const name of files.keys()) {
            const path = join(dir, name);
            await rm(path + ".old", { force: true });
            await rename(path, path + ".old").catch(e => { if (e.code !== "ENOENT") throw e; });
            done.push(name);
            await rename(path + ".new", path);
        }
    } catch (e) {
        for (const name of done) await rename(join(dir, name + ".old"), join(dir, name)).catch(() => { });
        throw e;
    } finally {
        for (const name of files.keys()) for (const end of [".new", ".old"]) await rm(join(dir, name + end), { force: true }).catch(() => { });
    }
}

let progress = 0, busy: Promise<string> | undefined;
/** How much of the update is here, 0 to 100 */
export function upgradeProgress() { return progress; }

async function get(file: string) {
    const stop = new AbortController();
    let alarm = setTimeout(() => stop.abort(), 45_000);
    try {
        const r = await fetch(HOME + file, { signal: stop.signal });
        if (!r.ok || !r.body) throw new Error(`GitHub answered ${r.status}`);
        const all = Number(r.headers.get("content-length")) || 0, parts: Uint8Array[] = [];
        let have = 0;
        for await (const part of r.body as any as AsyncIterable<Uint8Array>) {
            // Slow is fine, nothing at all for that long isn't
            clearTimeout(alarm);
            alarm = setTimeout(() => stop.abort(), 45_000);
            parts.push(part);
            have += part.length;
            if (have > MOST) throw new Error("far too big");
            if (all) progress = Math.min(99, Math.floor(100 * have / all));
        }
        return Buffer.concat(parts);
    } finally {
        clearTimeout(alarm);
    }
}

async function run(): Promise<string> {
    // A copy someone runs from its source code is updated there
    if (resolve(__dirname) !== resolve(DIST)) return "launcher";
    try {
        const u = await look(), file = String(u.file).split(/[\\/]/).pop()!;
        if (!PLAIN.test(u.version) || !PLAIN.test(u.discord) || !/^[\w.-]+\.zip$/.test(file) || !/^[\da-f]{64}$/i.test(u.sha256)) return "failed";
        if ((u.needs ?? 0) > ENGINE) return "launcher";
        const zip = await get(file);
        if (createHash("sha256").update(zip).digest("hex") !== u.sha256.toLowerCase()) return "damaged";
        const files = unpack(zip), first = files.get("renderer.js")?.subarray(0, 200).toString("latin1") ?? "";
        if (!["patcher.js", "preload.js", "renderer.css", "themes.txt"].every(n => files.get(n)?.length) || /(?:Fatal|Lunar) (\d+\.\d+\.\d+)/.exec(first)?.[1] !== u.discord) return "damaged";
        await swap(files, DIST);
        // The launcher finds it here, and has the same april from then on. Without it, it only downloads the update again
        const kept = join(DATA_DIR, "update", `fatal-${u.version}.zip`);
        await mkdir(join(DATA_DIR, "update"), { recursive: true }).then(() => writeFile(kept + ".tmp", zip)).then(() => rename(kept + ".tmp", kept)).catch(() => { });
        progress = 100;
        return "done";
    } catch (e) {
        console.error("[april] Could not upgrade", e);
        return "failed";
    }
}
/** Downloads the newest april, checks that it's the real one and puts it in. It starts working once Discord restarts */
export function upgrade() {
    progress = 0;
    return busy ??= run().finally(() => { busy = undefined; });
}
