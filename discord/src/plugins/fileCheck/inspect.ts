/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Looks inside a file for things that are wrong with it. It never says "virus" because a file is a program, or because it's
 * new: every line below is about something that's really there, and says what. `bad` is for tricks an honest file has no use
 * for. `note` is only good to know.
 */
export interface Finding { level: "bad" | "note"; what: string; why: string; }

const PROGRAM = /\.(exe|scr|com|bat|cmd|ps1|psm1|vbs|vbe|js|jse|jar|msi|msix|lnk|hta|pif|reg|wsf|cpl|appref-ms|dll|iso|img|vhdx?)$/i, SCRIPT = /\.(bat|cmd|ps1|psm1|vbs|vbe|js|jse|hta|wsf|reg|lnk|url)$/i;
const HARMLESS_LOOK = /\.(png|jpe?g|gif|webp|bmp|mp4|mov|webm|mp3|ogg|wav|pdf|txt|docx?|xlsx?|pptx?)$/i, PACKED = /\.(zip|jar|rar|7z)$/i;
export const isProgram = (name: string) => PROGRAM.test(name);
/** Pictures, sound, video and plain text can't do anything by themselves, whatever is in them */
export const worthALook = (name: string) => !/\.(png|jpe?g|gif|webp|avif|bmp|mp4|mov|webm|mkv|mp3|ogg|opus|flac|wav|m4a|txt|md|log|csv|json|srt)$/i.test(name) || /[\u202A-\u202E\u2066-\u2069]/.test(name);

const starts = (d: Uint8Array, ...bytes: number[]) => bytes.every((b, i) => d[i] === b);
const isMZ = (d: Uint8Array) => starts(d, 0x4d, 0x5a) && d.length > 0x40 && (() => { const at = d[0x3c] | d[0x3d] << 8 | d[0x3e] << 16; return d[at] === 0x50 && d[at + 1] === 0x45; })();
/** Letters of the file, with the empty bytes of Windows' own text left out, so both kinds of text are found */
function lettersOf(d: Uint8Array, most = 48e6) {
    const parts: string[] = [], end = Math.min(d.length, most), step = 65536, kept = new Uint8Array(step);
    for (let from = 0; from < end; from += step) {
        let n = 0;
        for (let i = from; i < Math.min(end, from + step); i++) if (d[i]) kept[n++] = d[i];
        let s = "";
        for (let i = 0; i < n; i += 8192) s += String.fromCharCode(...kept.subarray(i, Math.min(n, i + 8192)));
        parts.push(s);
    }
    return parts.join("");
}
interface Inside { name: string; locked: boolean; }
/** The list at the end of a zip. Nothing is unpacked */
function listZip(d: Uint8Array): Inside[] | undefined {
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
    let end = -1;
    for (let i = d.length - 22; i >= Math.max(0, d.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) return;
    const out: Inside[] = [];
    let at = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0 && out.length < 5000; n--) {
        if (at + 46 > d.length || v.getUint32(at, true) !== 0x02014b50) break;
        const long = v.getUint16(at + 28, true);
        out.push({ name: new TextDecoder().decode(d.subarray(at + 46, at + 46 + long)), locked: !!(v.getUint16(at + 8, true) & 1) });
        at += 46 + long + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return out;
}
const some = (l: string[]) => l.slice(0, 3).map(n => n.split("/").pop()).join(", ") + (l.length > 3 ? ` and ${l.length - 3} more` : "");

export function byName(name: string): Finding[] {
    const out: Finding[] = [];
    if (/[\u202A-\u202E\u2066-\u2069]/.test(name)) out.push({ level: "bad", what: "Its name is written backwards", why: `A hidden sign turns part of the name around, so the ending you see isn't the real one. It really ends in ${name.split(".").pop()!.replace(/[^\w]/g, "").slice(0, 8)}.` });
    if (PROGRAM.test(name) && HARMLESS_LOOK.test(name.replace(/\s*\.\w+$/, ""))) out.push({ level: "bad", what: "It pretends to be something else", why: "Its name looks like a picture or document, but the last ending makes it a program." });
    return out;
}
export function inspect(name: string, d: Uint8Array, whole = true): Finding[] {
    const out = byName(name), bad = (what: string, why: string) => void out.push({ level: "bad", what, why }), note = (what: string, why: string) => void out.push({ level: "note", what, why });
    const program = isMZ(d), says = PROGRAM.test(name);
    if (program && !says) bad("A program in disguise", `Inside it's a Windows program, though it's called .${name.split(".").pop()}.`);

    if (starts(d, 0x50, 0x4b)) {
        const files = whole ? listZip(d) : undefined, names = files?.map(f => f.name) ?? [], office = names.some(n => n === "[Content_Types].xml"), jar = /\.jar$/i.test(name);
        if (office) {
            if (names.some(n => /vbaProject\.bin$/i.test(n))) (/\.(docm|xlsm|pptm|xlam|dotm)$/i.test(name) ? note : bad)("It has macros", "Macros are small programs inside a document. Leave them switched off when Office asks, unless you know who wrote them.");
        } else if (files && !jar) {
            const tricks = names.filter(n => byName(n.split("/").pop()!).length), runs = names.filter(n => PROGRAM.test(n) && !/\.(dll|js|reg)$/i.test(n));
            if (tricks.length) bad("A disguised program is inside", `${some(tricks)}. The name looks harmless, but it's a program.`);
            else if (runs.length) note("There are programs inside", some(runs));
            if (files.some(f => f.locked)) note("It's locked with a password", "Nobody can look inside before you open it, Windows Defender included. That's also a common way to get something past a scan.");
        }
    } else if (starts(d, 0x52, 0x61, 0x72, 0x21) || starts(d, 0x37, 0x7a, 0xbc, 0xaf)) note("april can't list what's inside", "It can only do that for ZIP files. Windows Defender looks into this one if it isn't locked.");

    if (starts(d, 0x25, 0x50, 0x44, 0x46)) {
        const t = lettersOf(d, 12e6);
        if (/\/Launch\b/.test(t) && /\/(OpenAction|AA)\b/.test(t)) bad("It starts another program", "This PDF asks to run something as soon as it's opened. Documents have no reason to.");
        else if (/\/(JavaScript|JS)\b/.test(t) && /\/(OpenAction|AA)\b/.test(t)) note("It runs a script when opened", "Forms sometimes do that. Browsers show PDFs without letting them do any harm.");
    }

    const script = SCRIPT.test(name) && !program;
    if (program || script || /\.jar$/i.test(name)) {
        const t = lettersOf(d), sends = /discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d{15,}/i.test(t) ? "a Discord webhook" : /api\.telegram\.org\/bot\d+/i.test(t) ? "a Telegram bot" : "";
        const wants: string[] = [];
        if (/discord(?:ptb|canary)?\\+Local Storage\\+leveldb/i.test(t) || /leveldb/i.test(t) && /dQw4w9WgXcQ:/.test(t)) wants.push("Discord login");
        if (/User Data\\+(?:Default|Local State)/i.test(t) && /Login Data|\\Cookies/i.test(t)) wants.push("saved passwords and cookies in your browser");
        if (/Exodus\\+exodus\.wallet|wallet\.dat|Ethereum\\+keystore/i.test(t)) wants.push("crypto wallets");
        if (wants.length && sends) bad("It steals from you", `It goes through ${wants.join(", ")}, and sends something to ${sends}.`);
        else if (wants.length && script) bad("It reads your logins", `It goes through ${wants.join(", ")}.`);
        else if (wants.length) note("It knows where logins are kept", `It mentions ${wants.join(", ")}. Browsers and backup tools do too.`);
        else if (sends) (script ? bad : note)(`It sends messages to ${sends}`, script ? "Someone gets told something by this script. That's how stolen data usually leaves." : "Some normal programs report errors that way. It's also how stolen data often leaves.");
        if (/Add-MpPreference[^\n]{0,80}-Exclusion|DisableRealtimeMonitoring\s+(?:\$?true|1)|sc(?:\.exe)?\s+(?:stop|delete)\s+WinDefend/i.test(t)) bad("It switches off your protection", "It tells Windows Defender to look away.");
        if (script) {
            const gets = /DownloadString|DownloadFile|DownloadData|Invoke-WebRequest|\biwr\b|\birm\b|certutil[^\n]{0,40}-urlcache|bitsadmin|curl(?:\.exe)?\s|MSXML2\.XMLHTTP|WinHttpRequest/i.test(t), goes = /Invoke-Expression|\biex\b|Start-Process|\bstart\s+["%\w]|WScript\.Shell|\.Run\s*\(|ShellExecute|mshta/i.test(t);
            if (gets && goes) bad("It downloads something else and runs it", "What really runs isn't in this file, so nobody can check it here.");
            if (/-e(?:nc|ncodedcommand|c)?\s+["']?[A-Za-z0-9+/=]{60,}/i.test(t) || /FromBase64String\s*\(\s*["'][A-Za-z0-9+/=]{200,}/i.test(t)) bad("It hides what it does", "The real commands are scrambled, so you can't read them.");
            if (/schtasks[^\n]{0,60}\/create|CurrentVersion\\+Run\b/i.test(t)) note("It starts with Windows", "It adds itself to what runs when your PC turns on.");
        }
    }
    return out;
}
