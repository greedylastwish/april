/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DATA_DIR } from "@main/utils/constants";
import { IpcMainInvokeEvent, nativeImage, net } from "electron";
import { FileHandle, mkdir, open, readdir, readFile, rename, stat, writeFile } from "fs/promises";
import { basename, extname, join } from "path";

const LIMIT = 200e6;
const PINTEREST = /(^|\.)pinterest\.[a-z.]{2,6}$|^pin\.it$/;

function check(link: string) {
    const url = new URL(link);
    // Only ordinary websites, never something on this PC or the home network
    if (url.protocol !== "https:" || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) || /\.(local|internal|lan|home)$/i.test(url.hostname))
        throw new Error("That isn't a link to a website");
    return url;
}
const AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const get = (url: string) => net.fetch(url, { credentials: "omit", headers: { "User-Agent": AGENT } });

/** Every place a link sends us on to is checked before going there, and it stops as soon as the file is too big */
const download = (url: string) => new Promise<{ type: string; data: Uint8Array; } | null>((done, fail) => {
    const req = net.request({ url, redirect: "manual", credentials: "omit" });
    const stop = (e: Error | null) => {
        e ? fail(e) : done(null);
        req.abort();
    };
    req.setHeader("User-Agent", AGENT);
    req.on("redirect", (_status, _method, to) => {
        try {
            check(to);
            req.followRedirect();
        } catch (e) {
            stop(e as Error);
        }
    });
    req.on("response", res => {
        const header = (name: string) => String([res.headers[name]].flat()[0] ?? ""), type = header("content-type").split(";")[0].trim();
        if (res.statusCode !== 200 || !/^(image\/(png|jpeg|gif|webp|avif)|video\/(mp4|webm))$/.test(type)) return stop(null);
        const chunks: Buffer[] = [], big = new Error("That file is over 200 MB");
        let size = 0;
        if (Number(header("content-length")) > LIMIT) return stop(big);
        res.on("data", chunk => {
            chunks.push(chunk);
            if ((size += chunk.length) > LIMIT) stop(big);
        });
        res.on("end", () => done({ type, data: new Uint8Array(Buffer.concat(chunks)) }));
        res.on("error", fail);
        res.on("aborted", () => fail(new Error("Cut off")));
    });
    req.on("error", fail);
    req.end();
});

async function media(url: string) {
    const got = await download(check(url).href);
    return got && { ...got, name: new URL(url).pathname.split("/").pop() || "picture" };
}

/** The same picture is kept in several sizes, largest first. Moving pins are listed as a still .jpg, with the real .gif next to it */
const sizesOf = (picture: string) => [
    ...["gif", "png", "jpg", "webp"].map(e => picture.replace(/pinimg\.com\/[^/]+\//, "pinimg.com/originals/").replace(/\.\w+$/, `.${e}`)),
    ...["1200x", "736x"].map(s => picture.replace(/pinimg\.com\/[^/]+\//, `pinimg.com/${s}/`))
];

/** Finds the picture or video a pin is about */
async function fromPin(link: string) {
    // The public details of a pin are quicker and steadier than its page
    const id = link.match(/\/pin\/(\d{6,22})/)?.[1];
    if (id) {
        const pin = await get(`https://widgets.pinterest.com/v3/pidgets/pins/info/?pin_ids=${id}`).then(r => r.json()).then(j => j?.data?.[0]).catch(() => null);
        const videos: string[] = Object.values<any>(pin?.videos?.video_list ?? {}).map(v => v?.url).filter(u => /^https:\/\/v\d*\.pinimg\.com\/.+\.mp4$/.test(u ?? ""));
        const seen = Object.values<any>(pin?.images ?? {}).map(p => p?.url).find(u => /^https:\/\/i\.pinimg\.com\//.test(u ?? ""));
        // What the pin's details name is often only 720 wide. There's usually a bigger one next to it
        const file720 = videos[0]?.match(/((?:[0-9a-f]{2}\/){3}[0-9a-f]{32})/)?.[1];
        const bigger = file720 ? ["mc", "iht"].map(k => `https://v1.pinimg.com/videos/${k}/720p/${file720}.mp4`) : [];
        for (const url of [...bigger, ...videos, ...seen ? sizesOf(seen) : []]) {
            const file = await media(url).catch(() => null);
            if (file) return file;
        }
    }
    const page = await get(link);
    check(page.url || link);
    const html: string = (await page.text() as string).replace(/\\u002F/gi, "/").replace(/\\\//g, "/");
    const found = [...new Set<string>(html.match(/https:\/\/v\d*\.pinimg\.com\/videos\/[^"'\s\\]+?\.mp4/g) ?? [])].filter(v => !/h265|av1/i.test(v));
    // Pinterest often keeps a bigger copy than the one on the page
    const path = html.match(/pinimg\.com\/videos\/[^"'\s\\]*?((?:[0-9a-f]{2}\/){3}[0-9a-f]{32})/)?.[1];
    const videos = path ? [`https://v1.pinimg.com/videos/mc/720p/${path}.mp4`, `https://v1.pinimg.com/videos/iht/720p/${path}.mp4`, ...found] : found;
    let picture = html.match(/<meta[^>]+og:image"[^>]+content="(https:\/\/i\.pinimg\.com\/[^"]+)"/)?.[1]
        ?? html.match(/<meta[^>]+content="(https:\/\/i\.pinimg\.com\/[^"]+)"[^>]+og:image"/)?.[1];
    if (!picture) {
        const info = await get(`https://www.pinterest.com/oembed.json?url=${encodeURIComponent(page.url || link)}`).then(r => r.json()).catch(() => null);
        if (/^https:\/\/i\.pinimg\.com\//.test(info?.thumbnail_url ?? "")) picture = info.thumbnail_url;
    }
    for (const url of [...videos, ...picture ? sizesOf(picture) : [], picture]) {
        const file = url && await media(url).catch(() => null);
        if (file) return file;
    }
    return null;
}

/** Gets a picture or video from a link you pasted. With a name, it also keeps a copy the launcher can show */
export async function fetchPicture(_: IpcMainInvokeEvent, link: string, name?: string) {
    try {
        const url = check(link.trim());
        const file = PINTEREST.test(url.hostname) ? await fromPin(url.href) : await media(url.href);
        if (file && name && /^[\w-]{1,60}$/.test(name)) {
            const ext = Object.keys(TYPES).find(e => TYPES[e] === file.type);
            const folder = join(FOLDER, "downloads");
            if (ext) await mkdir(folder, { recursive: true }).then(() => writeFile(join(folder, name + ext), file.data)).catch(() => { });
        }
        return file ?? { error: "There's no picture or video at that link. Try right-clicking the picture and choosing Copy image address" };
    } catch (e: any) {
        return { error: e?.message?.startsWith("That") ? e.message : "Couldn't open that link" };
    }
}

const FOLDER = join(DATA_DIR, "backgrounds");
const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm" };

/** A theme's background that isn't on this PC yet. It's fetched the first time you use it and kept after that */
export async function themePicture(_: IpcMainInvokeEvent, name: string, link: string) {
    if (!/^[a-z\d]{3,40}$/.test(name)) return null;
    const folder = join(FOLDER, "downloads");
    for (const [ext, type] of Object.entries(TYPES)) {
        const data = await readFile(join(folder, name + ext)).catch(() => null);
        if (data?.length) return { type, data: new Uint8Array(data) };
    }
    // Kept in the previews file under its own name, at full size
    if (link === "built-in") {
        const [data] = await readThumbs(_, [`${name}.full`]);
        return data ? { type: "image/webp", data } : null;
    }
    let got = await fetchPicture(_, link);
    // Zerochan keeps each picture as one or the other, and only the picture's number is known
    if ("error" in got && /zerochan\.net\/.+\.jpg$/.test(link)) got = await fetchPicture(_, link.replace(/jpg$/, "png"));
    if ("error" in got) return null;
    let { type, data } = got;
    // Some are 6000 pixels wide or more. No screen here needs that, and it would hold over 100 MB of memory while it's up
    if (type === "image/jpeg" || type === "image/png") {
        const picture = nativeImage.createFromBuffer(Buffer.from(data)), { width, height } = picture.getSize();
        if (width > 2880) [type, data] = ["image/jpeg", new Uint8Array(picture.resize({ width: 2560, height: Math.round(2560 * height / width), quality: "best" }).toJPEG(92))];
    }
    const ext = Object.keys(TYPES).find(e => TYPES[e] === type);
    if (ext) await mkdir(folder, { recursive: true }).then(() => writeFile(join(folder, name + ext), data)).catch(() => { });
    return { type, data };
}

/** Pictures in the backgrounds folder, and links from its links.txt with one "name link" on each line */
export async function listBackgrounds(_: IpcMainInvokeEvent): Promise<{ name: string; source: string; }[]> {
    const names = await readdir(FOLDER).catch(() => [] as string[]);
    const links = await readFile(join(FOLDER, "links.txt"), "utf-8").catch(() => "");
    return [
        // With two files of the same name, the sharpened jpg or mp4 wins over the older png or gif
        ...new Map<string, string>(names.filter(n => TYPES[extname(n).toLowerCase()])
            .sort((a, b) => Number(/\.(png|gif)$/i.test(b)) - Number(/\.(png|gif)$/i.test(a)))
            .map((n): [string, string] => [n.slice(0, -extname(n).length), n]))
    ].map(([name, source]) => ({ name, source })).concat([
        ...links.split(/\r?\n/).map(l => l.match(/^(\S+)\s+(https:\/\/\S+)/)).filter(m => m !== null).map(m => ({ name: m[1], source: m[2] }))
    ]);
}

export async function readBackground(_: IpcMainInvokeEvent, name: string) {
    const type = TYPES[extname(name).toLowerCase()];
    // Only files sitting directly in that folder
    if (!type || basename(name) !== name) return null;
    const path = join(FOLDER, name);
    if ((await stat(path)).size > LIMIT) return null;
    return { type, name, data: new Uint8Array(await readFile(path)) };
}

declare const __dirname: string;
/** The pictures the opening is made of, which come with april and sit next to its code */
export async function readOpening() {
    return Promise.all(["0", "1", "2", "3", "4", "blossom", "scene"].map(n => readFile(join(__dirname, `opening-${n}.webp`)))).catch(() => null);
}

/** Small previews of every theme's background, all in one file next to april's code: a length, a list of where each one is, then the pictures */
let previews: Promise<{ file: FileHandle; list: Record<string, [number, number]>; from: number; } | null> | undefined;
const openPreviews = () => previews ??= (async () => {
    const file = await open(join(__dirname, "thumbs.bin"));
    const size = (await file.read(Buffer.alloc(4), 0, 4, 0)).buffer.readUInt32LE();
    return { file, list: JSON.parse((await file.read(Buffer.alloc(size), 0, size, 4)).buffer.toString()), from: 4 + size };
})().catch(() => null);
export const listThumbs = async () => Object.keys((await openPreviews())?.list ?? {}).filter(n => !n.endsWith(".full"));
/** Only the ones on screen are read, so it costs the same with a hundred themes or five thousand */
export async function readThumbs(_: IpcMainInvokeEvent, names: string[]) {
    const all = await openPreviews();
    if (!all) return [];
    return Promise.all(names.slice(0, 200).map(async name => {
        if (!Object.hasOwn(all.list, name)) return null;
        const [at, length] = all.list[name];
        return new Uint8Array((await all.file.read(Buffer.alloc(length), 0, length, all.from + at)).buffer);
    }));
}

/** A small copy of a theme's picture, for the ones that don't come with it. It's fetched once and kept */
export async function smallPicture(_: IpcMainInvokeEvent, name: string, link: string) {
    if (!/^(wh|zc|mb|kc|sb|yd|gs|ac|pi)[a-z\d]{1,12}$/.test(name) || !/^https:\/\/(s1\.zerochan\.net|th\.wallhaven\.cc|motionbgs\.com\/i\/c|konachan\.net\/(?:sample|jpeg|image)|safebooru\.org\/samples|images\d?\.alphacoders\.com|i\.pinimg\.com\/736x|files\.yande\.re\/(?:sample|jpeg|image)|shared\.fastly\.steamstatic\.com\/store_item_assets\/steam\/apps)\//.test(link)) return null;
    const folder = join(DATA_DIR, "previews"), path = join(folder, `${name}.jpg`);
    const had = await readFile(path).catch(() => null);
    // Some were kept at full size once, by the launcher. Those are made small now
    if (had?.length && had.length <= 90_000) return new Uint8Array(had);
    const got = had?.length ? { data: had } : await media(link).catch(() => null);
    if (!got) return null;
    const picture = nativeImage.createFromBuffer(Buffer.from(got.data)), { width, height } = picture.getSize();
    if (!width) return had?.length ? new Uint8Array(had) : null;
    if (had?.length && width <= 440) return new Uint8Array(had);
    const small = width > 440 ? picture.resize({ width: 440, height: Math.round(440 * height / width), quality: "best" }) : picture, data = small.toJPEG(84);
    await mkdir(folder, { recursive: true }).then(() => writeFile(path, data)).catch(() => { });
    return new Uint8Array(data);
}

/** Puts backgrounds nobody uses any more in a folder called removed. Nothing is deleted, so you can always take one back */
export async function putAway(_: IpcMainInvokeEvent, names: string[]) {
    const wanted = new Set(names.filter(n => /^[a-z]{3,30}$/.test(n)));
    let moved = 0;
    for (const sub of ["", "downloads"]) {
        const away = join(FOLDER, "removed", sub);
        for (const file of await readdir(join(FOLDER, sub)).catch(() => [] as string[])) {
            const ext = extname(file);
            if (!TYPES[ext.toLowerCase()] || !wanted.has(file.slice(0, -ext.length))) continue;
            await mkdir(away, { recursive: true });
            await rename(join(FOLDER, sub, file), join(away, file)).then(() => moved++).catch(() => { });
        }
    }
    return moved;
}
