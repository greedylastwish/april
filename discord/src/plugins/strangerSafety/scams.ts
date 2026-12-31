/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * The tricks that go around on Discord, each by what it always has to say. One word is never enough, so "free" or "nitro" in a
 * normal chat stays quiet.
 */
const LINK = /https?:\/\/(?!(?:[\w-]+\.)*(?:discord\.com|discord\.gg|discordapp\.(?:com|net)|youtube\.com|youtu\.be|tenor\.com|giphy\.com|spotify\.com|github\.com|steampowered\.com|steamcommunity\.com|roblox\.com)(?:[/?#]|$))\S+/i;
const TRICKS: [all: RegExp[], why: string][] = [
    [[/accident(?:al)?ly\s+(?:reported|flagged|banned)/i, /\b(?:you|your|ur|account|steam|discord)\b/i], "\"I accidentally reported you\" is a known trick. A fake helper then asks for your login. Discord and Steam never settle reports in chat."],
    [[/\b(?:discord|steam|roblox|trust\s*(?:&|and)\s*safety)\s+(?:staff|support|employee|admin|moderator|team)\b/i, /\b(?:your|ur)\s+account\b/i, /\b(?:verif|disabl|terminat|suspend|delet|ban|appeal|contact|dm)\w*/i], "Real staff never write about your account like this. Official messages from Discord carry a checkmark next to the name."],
    [[/\b(?:send|give|tell|forward|share)\b[^.?!\n]{0,40}\b(?:verification|login|2fa|6[- ]?digit|sms|backup|auth\w*)\s*codes?\b/i], "Someone who asks for a login code wants to log in as you. Never pass one on, whoever is asking."],
    [[/\bscan\b[^.?!\n]{0,30}\bqr\b/i, /\b(?:nitro|gift|verif\w*|free|robux|claim|reward|discord)\b/i], "Scanning a QR code from someone else with the Discord app logs them in as you."],
    [[/\b(?:free|gift\w*|3\s*months?|1\s*year|claim\w*)\b[^.?!\n]{0,40}\b(?:discord\s+)?nitro\b|\bnitro\b[^.?!\n]{0,30}\b(?:for\s+free|giveaway|airdrop)\b/i, LINK], "Real Nitro gifts are discord.gift links that Discord shows as a card. This goes somewhere else."],
    [[/\b(?:steam|robux|gift\s*card)\b[^\n]{0,60}(?:\$\s?\d{2,}|\d{2,}\s?\$|\bfree\b|\bgift\b)/i, LINK], "Gift links like this lead to a copied login page."],
    [[/\b(?:try|test|play|beta\W?test|check\s+out)\b[^.?!\n]{0,24}\b(?:my|our|a)\s+(?:new\s+|own\s+|little\s+|first\s+|indie\s+)*game\b/i, /https?:\/\/|\bpassword\b|\bpass\b|\.(?:zip|rar|exe)\b/i], "\"Can you test my game?\" is how most accounts get stolen, also from friends who were hacked themselves. Ask them in a call first."],
    [[/\b(?:casino|crypto|usdt|btc|bitcoin|withdraw\w*)\b/i, /\b(?:promo|bonus|code|reward|giveaway|free|\$\s?\d{3,})/i, /\b(?:mr\s?beast|elon|musk|kai\s?cenat|speed|drake|official|activate|register|sign\s?up)\b/i], "Casinos and crypto gifts with a famous name behind them are fake. The money on the page doesn't exist."],
    [[/\bvote\s+(?:for\s+)?(?:my|our|me|us)\b/i, /\b(?:team|friend|tournament|cs\s?2|csgo|steam|league)\b/i, LINK], "Voting pages like this ask you to log in with Steam, and keep that login."],
    [[/\bis\s+(?:this|that)\s+(?:really\s+)?(?:you|u)\b|\b(?:you|u|ur|your)\s+(?:in|on)\s+(?:this|that)\s+(?:video|pic\w*|photo|vid)\b/i, LINK], "\"Is this you?\" with a link is made so you open it without thinking."]
];
export const scamIn = (text: string) => TRICKS.find(([all]) => all.every(r => r.test(text)))?.[1];

const like = (name: string) => name.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[\u0430\u0251]/g, "a").replace(/\u0435/g, "e").replace(/\u043e/g, "o").replace(/\u0440/g, "p").replace(/\u0441/g, "c").replace(/\u0445/g, "x").replace(/[0]/g, "o").replace(/[1|l!]/g, "i").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/[^\p{L}\p{N}]/gu, "");
interface Person { id: string; username: string; globalName?: string | null; }
const alike = new Map<string, string>();
/** Worked out once for each name, as it's a lot of small steps and there can be hundreds of friends */
function plain(name: string) {
    let l = alike.get(name);
    if (l === undefined) {
        if (alike.size > 4000) alike.clear();
        alike.set(name, l = like(name));
    }
    return l;
}
/** A friend whose name this person nearly has. Short names are left out, since many people really share those */
export function copyOf(them: Person, friends: Person[]): Person | undefined {
    const theirs = [them.username, them.globalName].filter(Boolean).map(n => plain(n!)).filter(n => n.length > 4);
    return friends.find(f => f.id !== them.id && [f.username, f.globalName].filter(Boolean).some(n => { const l = plain(n!); return l.length > 4 && theirs.includes(l); }));
}
