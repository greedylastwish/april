/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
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

import { classNameFactory } from "@utils/css";
import { onlyOnce } from "@utils/onlyOnce";
import { PluginNative } from "@utils/types";
import { showToast } from "@webpack/common";

import { DeeplLanguages, deeplLanguageToGoogleLanguage, GoogleLanguages, KagiLanguages } from "./languages";
import { resetLanguageDefaults, settings } from "./settings";

export const cl = classNameFactory("vc-trans-");

const Native = VencordNative.pluginHelpers.Translate as PluginNative<typeof import("./native")>;

interface GoogleData {
    translation: string;
    sourceLanguage: string;
}

interface DeeplData {
    translations: {
        detected_source_language: string;
        text: string;
    }[];
}

interface KagiData {
    translation: string;
    detected_language: {
        label: string;
    };
}

export interface TranslationValue {
    sourceLanguage: string;
    /** Its short name, when the translator says so */
    code?: string;
    text: string;
    /** Other ways to say it. Only for a few words, which can mean several things without the rest of a sentence */
    others?: string[];
}

export const getLanguages = () => {
    if (IS_WEB) {
        return GoogleLanguages;
    }
    switch (settings.store.service) {
        case "google":
            return GoogleLanguages;
        case "kagi":
            return KagiLanguages;
        default:
            return DeeplLanguages;
    }
};

/** Things a translator would break: code, links, mentions, emoji and times. They're swapped for numbers and put back after */
const KEEP = /```[^]*?```|`[^`\n]+`|https?:\/\/\S+|<(?:@[!&]?|#|a?:\w+:|t:|\/[^:>]+:|id:)[^>]*>|:\w+:|@everyone|@here/g;
export function shelter(text: string) {
    const kept: string[] = [], bare = text.replace(KEEP, x => ` [[${kept.push(x) - 1}]] `);
    return {
        bare, kept,
        /** Some languages come back with other brackets or spaces around the number */
        back: (t: string) => t.replace(/\s?[[\uFF3B\u3010]\s?[[\uFF3B\u3010]\s?(\d+)\s?[\]\uFF3D\u3011]\s?[\]\uFF3D\u3011]\s?/g, (all, n) => kept[+n] === undefined ? all : ` ${kept[+n]} `).replace(/ {2,}/g, " ").trim()
    };
}
/** Whether there's anything to translate once links, emoji and mentions are gone */
export const hasWords = (text: string) => /\p{L}{2}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text.replace(KEEP, " "));

const known = new Map<string, TranslationValue>();
export async function translate(kind: "received" | "sent", text: string, quiet = false): Promise<TranslationValue> {
    const { service } = settings.store, from = settings.store[`${kind}Input`], to = settings.store[`${kind}Output`], key = [service, from, to, text].join("|");
    const had = known.get(key);
    if (had) return had;
    const one = IS_WEB || service === "google" ? googleTranslate : service === "kagi" ? kagiTranslate : deeplTranslate;

    try {
        const { bare, back } = shelter(text), got = await one(bare, from, to);
        if (!got.text) throw "The translator sent nothing back. Try again in a moment";
        const done = { ...got, text: back(got.text) };
        done.others = pickOthers(done.text, got.others?.map(back) ?? []);
        if (known.size > 300) known.delete(known.keys().next().value!);
        known.set(key, done);
        return done;
    } catch (e) {
        const userMessage = typeof e === "string" ? e : "Couldn't translate that. Check your internet, or pick another translator in the settings";
        if (!quiet) showToast({ text: userMessage, variant: "critical" });
        throw e instanceof Error ? e : new Error(userMessage);
    }
}

const plain = (t: string) => t.toLowerCase().replace(/[.!?\u2026"']+$/g, "").trim();
function pickOthers(text: string, all: string[]) {
    const had = new Set([plain(text)]);
    return all.map(t => t.trim()).filter(t => t && !had.has(plain(t)) && had.add(plain(t))).slice(0, 3);
}
/** Two of Google's doors, one after the other. The first is quick but sometimes closed */
async function googleTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    if (!IS_WEB) {
        const { status, data } = await Native.makeGoogleTranslateRequest(text, sourceLang || "auto", targetLang);
        const words = status === 200 ? data?.sentences?.map((x: any) => x.trans ?? "").join("") : "";
        if (words) {
            const others: string[] = data.alternative_translations?.length === 1 ? data.alternative_translations[0].alternative?.map((x: any) => x.word_postproc).filter(Boolean) ?? [] : [];
            // Its two translators don't always agree on something this short, so the other one is asked as well
            if (text.trim().split(/\s+/).length <= 6) await Native.askOtherGoogle(text, data.src ?? "auto", targetLang).then((o: any) => { if (o?.data?.translation) others.unshift(o.data.translation); }).catch(() => { });
            return { sourceLanguage: GoogleLanguages[data.src] ?? data.src, code: data.src, text: words, others };
        }
        if (status === 429) throw "Google asks for a break. Try again in a few minutes";
    }
    return googlePage(text, sourceLang, targetLang);
}
async function googlePage(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    const url = "https://translate-pa.googleapis.com/v1/translate?" + new URLSearchParams({
        "params.client": "gtx",
        "dataTypes": "TRANSLATION",
        "key": "AIzaSyDLEeFI5OtFBwYBIoK_jj5m32rZK5CkCXA", // some google API key
        "query.sourceLanguage": sourceLang,
        "query.targetLanguage": targetLang,
        "query.text": text,
    });

    const res = await fetch(url);
    if (!res.ok)
        throw new Error(
            `Failed to translate (${sourceLang} -> ${targetLang})`
            + `\n${res.status} ${res.statusText}`
        );

    const { sourceLanguage, translation }: GoogleData = await res.json();

    return {
        sourceLanguage: GoogleLanguages[sourceLanguage] ?? sourceLanguage,
        code: sourceLanguage,
        text: translation
    };
}

function fallbackToGoogle(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    return googleTranslate(
        text,
        deeplLanguageToGoogleLanguage(sourceLang),
        deeplLanguageToGoogleLanguage(targetLang)
    );
}

const showDeeplApiQuotaToast = onlyOnce(
    () => showToast({ text: "Deepl API quota exceeded. Falling back to Google Translate", variant: "critical" })
);

async function deeplTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    if (!settings.store.deeplApiKey) {
        showToast({ text: "DeepL API key is not set. Resetting to Google", variant: "critical" });

        settings.store.service = "google";
        resetLanguageDefaults();

        return fallbackToGoogle(text, sourceLang, targetLang);
    }

    // CORS jumpscare
    const { status, data } = await Native.makeDeeplTranslateRequest(
        settings.store.service === "deepl-pro",
        settings.store.deeplApiKey,
        JSON.stringify({
            text: [text],
            target_lang: targetLang,
            source_lang: sourceLang.split("-")[0]
        })
    );

    switch (status) {
        case 200:
            break;
        case -1:
            throw "Failed to connect to DeepL API: " + data;
        case 403:
            throw "Invalid DeepL API key or version";
        case 456:
            showDeeplApiQuotaToast();
            return fallbackToGoogle(text, sourceLang, targetLang);
        default:
            throw new Error(`Failed to translate (${sourceLang} -> ${targetLang})\n${status} ${data}`);
    }

    const { translations }: DeeplData = JSON.parse(data);
    const src = translations[0].detected_source_language;

    return {
        sourceLanguage: DeeplLanguages[src] ?? src,
        code: src,
        text: translations[0].text
    };
}

async function kagiTranslate(text: string, sourceLang: string, targetLang: string): Promise<TranslationValue> {
    const { status, data } = await Native.makeKagiTranslateRequest(
        settings.store.kagiSession, text, sourceLang, targetLang
    );

    switch (status) {
        case 200:
            break;
        case 401:
            throw "Invalid or expired Kagi session token";
        default:
            throw new Error(`Failed to translate (${sourceLang} -> ${targetLang})\n${status} ${data}`);
    }

    const { detected_language, translation }: KagiData = data;

    return {
        sourceLanguage: detected_language.label,
        text: translation
    };
}
