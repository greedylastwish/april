/*
 * Fatal for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const MARKS = /[\u0300-\u036f]/g, SIGNS = /[^\p{L}\p{N}\p{M}\s]+/gu, ASCII = /[^a-z\d\s]+/g, PLAIN = /^[a-z\d ]*$/, ENGLISH = /^[\0-\x7f\u2010-\u2026]*$/;
const base = (text: string) => { const t = text.toLowerCase(); return ENGLISH.test(t) ? t : t.normalize("NFKD").replace(MARKS, "").replaceAll("×", "x"); };
const signs = (text: string, put: string) => text.replace(ENGLISH.test(text) ? ASCII : SIGNS, put);
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

/** What somebody typed or a name, without accents or signs: "Steins;Gate" is steinsgate, "JoJo's" is jojos */
export const bare = (text: string) => tidy(signs(base(text), ""));
/** A text the way it's looked through: once with its signs left out and once with spaces there, so both "steinsgate" and "steins gate" find it */
export function plain(text: string) {
    const t = base(text);
    return PLAIN.test(t) ? t : `${tidy(signs(t, ""))}\n${tidy(signs(t.replaceAll("&", " and "), " "))}`;
}
/** The words that were typed, without the ones that are only signs */
export const wordsOf = (query: string) => query.split(/\s+/).map(bare).filter(Boolean);
/** Whether each typed word is there. One with a sign inside, like "one-piece", may also be there as its parts */
export const everyWord = (query: string, has: (word: string) => unknown) => query.split(/\s+/).every(w => { const all = bare(w); if (!all || has(all)) return true; const parts = plain(w).split("\n").pop()!.split(" "); return parts.length > 1 && parts.every(has); });
/** 0 when the name has exactly the words typed, 1 when it has one that begins with them, 2 when the rest of the text does, 3 when they're only there separately */
export function rank(text: string, phrase: string, name: number) {
    let best = 3;
    for (const t of text.split("\n")) {
        const all = ` ${t} `, i = all.indexOf(` ${phrase} `), j = i >= 0 ? i : all.indexOf(` ${phrase}`);
        if (j >= 0) best = Math.min(best, j >= name ? 2 : i >= 0 ? 0 : 1);
    }
    return best;
}
/** Whether a text has what was typed, whichever signs either of them has. Only signs typed means exactly those */
export const finds = (text: string | undefined, query: string) => {
    if (!text) return false;
    const q = bare(query);
    if (!q) return text.includes(query.trim());
    const t = plain(text);
    return t.includes(q) || t.includes(plain(query).split("\n").pop()!);
};
