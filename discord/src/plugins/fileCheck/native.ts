/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { execFile } from "child_process";
import { randomBytes } from "crypto";
import { IpcMainInvokeEvent } from "electron";
import { existsSync } from "fs";
import { mkdtemp, readdir, rm, stat, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

import { byName, Finding, inspect, isProgram } from "./inspect";

const HOSTS = new Set(["cdn.discordapp.com", "media.discordapp.net"]), MOST = 200e6;
const parse = (link: string) => { const url = new URL(link); if (url.protocol !== "https:" || !HOSTS.has(url.hostname)) throw new Error("Only files on Discord"); return url; };
const run = (file: string, args: string[], ms: number) => new Promise<{ code: number; text: string; }>(done => execFile(file, args, { timeout: ms, windowsHide: true, maxBuffer: 4e6 }, (e: any, out, err) => done({ code: e ? typeof e.code === "number" ? e.code : -1 : 0, text: `${out}${err}` })));

/** The newest Defender on this PC. It's part of Windows, but another virus scanner can have switched it off */
async function defender() {
    const all = join(process.env.ProgramData ?? "C:\\ProgramData", "Microsoft\\Windows Defender\\Platform"), newest = (await readdir(all).catch(() => [] as string[])).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0];
    return [newest && join(all, newest, "MpCmdRun.exe"), join(process.env.ProgramFiles ?? "C:\\Program Files", "Windows Defender\\MpCmdRun.exe")].find(p => p && existsSync(p));
}

export interface Checked { findings: Finding[]; program: boolean; /** What Defender said */ defender: "clean" | "found" | "unknown"; signer?: string; size: number; }
/** Gets a file into a folder of its own, looks at it, and throws that copy away again. It's never opened or run */
export async function check(_: IpcMainInvokeEvent, link: string, name: string, scan: boolean): Promise<Checked> {
    const url = parse(link), res = await fetch(url), size = Number(res.headers.get("content-length") ?? 0), out: Checked = { findings: [], program: isProgram(name), defender: "unknown", size };
    if (!res.ok) throw new Error(`Discord answered ${res.status}`);
    if (size > MOST) {
        await res.body?.cancel();
        out.findings = [...byName(name), { level: "note", what: "Too big to look inside", why: "april only checks files up to 200 MB. Windows Defender still checks it when you open it." }];
        return out;
    }
    const data = new Uint8Array(await res.arrayBuffer());
    out.size = data.length;
    out.findings = inspect(name, data);
    if (process.platform !== "win32" || !scan) return out;

    const folder = await mkdtemp(join(tmpdir(), "april-check-")), ending = /\.\w{1,8}$/.exec(name)?.[0] ?? "", copy = join(folder, randomBytes(6).toString("hex") + ending);
    try {
        await writeFile(copy, data);
        const tool = await defender();
        if (tool) {
            const { code, text } = await run(tool, ["-Scan", "-ScanType", "3", "-File", copy, "-DisableRemediation"], 60_000), gone = !await stat(copy).catch(() => null);
            const names = [...new Set([...text.matchAll(/^\s*Threat\s+:\s*(\S.*?)\s*$/gm)].map(m => m[1]))];
            if (code === 2 && names.length || gone) {
                out.defender = "found";
                out.findings.unshift({ level: "bad", what: names.length ? `Windows Defender calls it ${names.join(", ")}` : "Windows Defender took it away", why: "That's the virus scanner built into Windows. It knows this file, or something very much like it." });
            } else if (code === 0) out.defender = "clean";
        }
        if (/\.(exe|msi|dll|scr|ps1|msix)$/i.test(name) && out.defender !== "found") {
            const quoted = copy.replace(/'/g, "''"), { text } = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `$s = Get-AuthenticodeSignature -LiteralPath '${quoted}'; "$($s.Status)|$($s.SignerCertificate.Subject)"`], 15_000), [status, subject = ""] = text.trim().split("|");
            if (status === "Valid") out.signer = /(?:^|, )(?:O|CN)="?([^",]+)/.exec(subject)?.[1];
            else if (status === "HashMismatch") out.findings.push({ level: "bad", what: "It was changed after it was signed", why: "Its maker's signature no longer fits, so someone else has altered it." });
        }
    } finally {
        await rm(folder, { recursive: true, force: true }).catch(() => { });
    }
    return out;
}
export function save(e: IpcMainInvokeEvent, link: string) {
    e.sender.downloadURL(parse(link).href);
}
