/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** Sites whose only purpose is to write down the address of whoever opens a link */
const LOGGERS = new Set(`grabify.link grabify.org iplogger.org iplogger.com iplogger.ru iplogger.co iplogger.info 2no.co yip.su iplis.ru ipgrabber.ru iplogger.cn 02ip.ru ezstat.ru ps3cfw.com blasze.tk blasze.com whatstheirip.com
bmwforum.co leancoding.co spottyfly.com stopify.co freegiftcards.co joinmy.site curiouscat.club catsnthings.fun catsnthing.com fortnight.space fortnitechat.site youshouldclick.us crabrave.pw lovebird.guru trulove.guru dateing.club otherhalf.life shrekis.life
headshot.monster gaming-at-my.best progaming.monster yourmy.monster screenshare.host imageshare.best screenshot.best gamingfun.me mypic.icu datasig.io hondachat.com bvog.com myprivate.pics noodshare.pics cheapcinema.club shhh.lol partpicker.shop sportshub.bar locations.quest`.split(/\s+/));

/** Names people copy, and the addresses that really belong to them */
const REAL: Record<string, string[]> = {
    discord: ["discord.com", "discord.gg", "discord.gift", "discord.media", "discord.new", "discord.co", "discord.dev", "discord.store", "discordapp.com", "discordapp.net", "discordapp.io", "discordcdn.com", "discordstatus.com", "discordmerch.com", "discordsays.com", "discord-activities.com", "discordactivities.com"],
    steamcommunity: ["steamcommunity.com"], steampowered: ["steampowered.com"], roblox: ["roblox.com", "rbxcdn.com"], epicgames: ["epicgames.com"], paypal: ["paypal.com", "paypal.me"], spotify: ["spotify.com"], minecraft: ["minecraft.net"], twitch: ["twitch.tv"]
};
const BAIT = /nitro|gift|free|promo|airdrop|claim|give-?away|reward|verif|login|boost/;
const siteOf = (host: string) => { const p = host.split("."); return p.slice(/^(co|com|net|org|gov|ac)$/.test(p.at(-2) ?? "") && p.at(-1)!.length === 2 ? -3 : -2).join("."); };
/** How many letters have to change to get from one word to the other. Two swapped ones count as one */
function apart(a: string, b: string) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? j ? 0 : i : j));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
}
/** Turns xn--dscord-q2e back into the letters people see */
function letters(part: string) {
    if (!part.startsWith("xn--")) return part;
    const cut = part.lastIndexOf("-"), out = cut > 3 ? [...part.slice(4, cut)] : [], rest = part.slice(cut > 3 ? cut + 1 : 4);
    let n = 128, i = 0, bias = 72, at = 0;
    while (at < rest.length) {
        const was = i;
        for (let w = 1, k = 36; ; k += 36) {
            const c = rest.charCodeAt(at++), digit = c < 58 ? c - 22 : c - 97, t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
            if (Number.isNaN(digit)) return part;
            i += digit * w;
            if (digit < t) break;
            w *= 36 - t;
        }
        const size = out.length + 1;
        let delta = was ? (i - was) >> 1 : Math.floor(i / 700), k = 0;
        for (delta += Math.floor(delta / size); delta > 455; k += 36) delta = Math.floor(delta / 35);
        bias = k + Math.floor(36 * delta / (delta + 38));
        n += Math.floor(i / size);
        i %= size;
        out.splice(i++, 0, String.fromCodePoint(n));
    }
    return out.join("");
}
/** 1 for l, 0 for o and so on */
const plainly = (s: string) => s.replace(/0/g, "o").replace(/[1|]/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w").replace(/cl/g, "d");

/** Why a link is dangerous, in words, or nothing. It only says so about things it's sure of, so silence doesn't mean a link is safe */
export function dangerOf(link: string): string | undefined {
    let url: URL;
    try { url = new URL(link); } catch { return; }
    if (!/^https?:$/.test(url.protocol)) return;
    const host = url.hostname.toLowerCase().replace(/^www\./, ""), site = siteOf(host);
    if (LOGGERS.has(host) || LOGGERS.has(site)) return "This is a known IP grabber. Opening it tells whoever sent it your IP address and roughly where you are.";
    if (url.username) return `This link is written to look like it goes to ${decodeURIComponent(url.username).slice(0, 40)}, but it goes to ${host}.`;
    // Whole words in another alphabet are fine. One foreign letter between normal ones is a trick
    if (host.split(".").map(letters).some(p => /[a-z]/.test(p) && /[\u0370-\u03FF\u0400-\u052F]/.test(p))) return "The address mixes in letters from another alphabet that look like normal ones. That's a common way to copy a real site.";
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && !/^(127\.|10\.|192\.168\.)/.test(host)) return "This goes to a bare IP address instead of a named site. Real sites don't do that.";
    const name = site.split(".")[0];
    for (const [brand, real] of Object.entries(REAL)) {
        if (real.includes(site)) return;
        const label = brand[0].toUpperCase() + brand.slice(1), why = `This looks like ${label}, but ${site} isn't one of its sites. Pages like this steal accounts, so don't log in or scan a code there.`;
        // One letter off, or letters that look alike. Short names are too close to ordinary words, and discords.com is a real site
        for (const word of name.split("-")) {
            const seen = plainly(word);
            if (word !== brand && (seen === brand || brand.length > 6 && word !== `${brand}s` && Math.min(apart(word, brand), apart(seen, brand)) === 1)) return why;
        }
        // The right name in the wrong place, together with what scams promise
        if (host.replace(/-/g, "").includes(brand) && BAIT.test(host.replaceAll(brand, ""))) return why;
    }
}
const RUNS = /\.(exe|scr|com|bat|cmd|ps1|vbs|vbe|js|jse|jar|msi|msix|lnk|hta|pif|reg|wsf|cpl|appref-ms)$/i, DOUBLE = /\.(png|jpe?g|gif|webp|mp4|mp3|pdf|txt|docx?)\.\w{2,4}$/i;
export function dangerOfFile(name: string): string | undefined {
    if (!RUNS.test(name)) return;
    return DOUBLE.test(name) ? "This pretends to be a picture or document, but it's a program. Don't open it." : "This file can run programs on your PC. Most stolen accounts start with one, so only open it if you're sure who made it.";
}
