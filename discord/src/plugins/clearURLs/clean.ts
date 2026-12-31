/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

const CLEAR_URLS_JSON_URL = "https://raw.githubusercontent.com/ClearURLs/Rules/master/data.min.json";

interface Provider {
    urlPattern: string;
    completeProvider: boolean;
    rules?: string[];
    rawRules?: string[];
    referralMarketing?: string[];
    exceptions?: string[];
    redirections?: string[];
    forceRedirection?: boolean;
}

interface ClearUrlsData {
    providers: Record<string, Provider>;
}

interface RuleSet {
    name: string;
    urlPattern: RegExp;
    rules?: RegExp[];
    rawRules?: RegExp[];
    exceptions?: RegExp[];
}

let rules: RuleSet[] = [];
/** Always trackers, wherever they are. These work before the long list has loaded, and if it can't */
const PARAMS = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|twclid|ttclid|yclid|igshid|igsh|mc_eid|mc_cid|_hsenc|_hsmi|vero_id|oly_enc_id|oly_anon_id|s_cid|mkt_tok|ref_src|ref_url|si|feature|share_id|is_from_webapp|sender_device|_ga|_gl)$/i;
/** "si" and "feature" mean something elsewhere, so they only go on the sites that track with them */
const ONLY_ON = /(^|\.)(youtube\.com|youtu\.be|spotify\.com|music\.youtube\.com)$/;

export async function loadRules() {
    const { providers } = await fetch(CLEAR_URLS_JSON_URL).then(r => r.json()) as ClearUrlsData, re = (l?: string[]) => l?.map(x => new RegExp(x, "i"));
    rules = Object.entries(providers).map(([name, p]) => ({ name, urlPattern: new RegExp(p.urlPattern, "i"), rules: re(p.rules)?.map(r => new RegExp(`^(?:${r.source})$`, "i")), rawRules: re(p.rawRules), exceptions: re(p.exceptions) }));
}
export const dropRules = () => { rules = []; };

/** Takes the tracking out of one link. What it leads to stays the same */
export function cleanLink(link: string) {
    let url: URL;
    try { url = new URL(link); } catch { return link; }
    if (!url.search && !rules.some(r => r.rawRules)) return link;
    // Signed links stop working if anything in them changes
    if (/(^|\.)(discordapp\.(com|net)|discord\.com)$/.test(url.hostname)) return link;
    const before = url.href;
    for (const param of [...url.searchParams.keys()]) if (PARAMS.test(param) && (!/^(si|feature)$/i.test(param) || ONLY_ON.test(url.hostname))) url.searchParams.delete(param);
    for (const { urlPattern, exceptions, rawRules, rules: params } of rules) {
        if (!urlPattern.test(url.href) || exceptions?.some(e => e.test(url.href))) continue;
        for (const param of [...url.searchParams.keys()]) if (params?.some(r => r.test(param))) url.searchParams.delete(param);
        if (rawRules) try { url = new URL(rawRules.reduce((h, r) => h.replace(r, ""), url.href)); } catch { /* Left as it was */ }
    }
    return url.href === before ? link : url.href;
}
export const LINKS = /https?:\/\/[^\s<]+[^<.,:;"'>)|\]\s]/g;
export const cleanText = (text: string) => text.includes("://") ? text.replace(LINKS, cleanLink) : text;
