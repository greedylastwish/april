/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

export async function makeDeeplTranslateRequest(_: IpcMainInvokeEvent, pro: boolean, apiKey: string, payload: string) {
    const url = pro
        ? "https://api.deepl.com/v2/translate"
        : "https://api-free.deepl.com/v2/translate";

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `DeepL-Auth-Key ${apiKey}`
            },
            body: payload
        });

        const data = await res.text();
        return { status: res.status, data };
    } catch (e) {
        return { status: -1, data: String(e) };
    }
}

export async function makeKagiTranslateRequest(_: IpcMainInvokeEvent, token: string, text: string, sourceLang: string, targetLang: string) {
    const url = "https://translate.kagi.com/api/translate";

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Cookie": `kagi_session=${token}`
            },
            body: JSON.stringify({
                text,
                from: sourceLang,
                to: targetLang,
                model: "standard"
            }),
        });

        const data = await res.json();
        return { status: res.status, data };
    } catch (e) {
        return { status: -1, data: String(e) };
    }
}

/** Google's own page for browsers. It's asked from here, since Discord doesn't let its pages talk to it */
export async function makeGoogleTranslateRequest(_: IpcMainInvokeEvent, text: string, sourceLang: string, targetLang: string) {
    if (!/^[\w-]{2,12}$/.test(sourceLang) || !/^[\w-]{2,12}$/.test(targetLang)) return { status: -1, data: "Unknown language" };
    try {
        const res = await fetch("https://translate.googleapis.com/translate_a/single?" + new URLSearchParams([["client", "gtx"], ["dt", "t"], ["dt", "at"], ["dj", "1"], ["sl", sourceLang], ["tl", targetLang]]), {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ q: text })
        });
        return { status: res.status, data: res.ok ? await res.json() : await res.text() };
    } catch (e) {
        return { status: -1, data: String(e) };
    }
}

/** Google's other translator, the one its browser extension uses */
export async function askOtherGoogle(_: IpcMainInvokeEvent, text: string, sourceLang: string, targetLang: string) {
    if (!/^[\w-]{2,12}$/.test(sourceLang) || !/^[\w-]{2,12}$/.test(targetLang)) return { status: -1, data: "Unknown language" };
    try {
        const res = await fetch("https://translate-pa.googleapis.com/v1/translate?" + new URLSearchParams({ "params.client": "gtx", dataTypes: "TRANSLATION", key: "AIzaSyDLEeFI5OtFBwYBIoK_jj5m32rZK5CkCXA", "query.sourceLanguage": sourceLang, "query.targetLanguage": targetLang, "query.text": text }));
        return { status: res.status, data: res.ok ? await res.json() : null };
    } catch (e) {
        return { status: -1, data: null };
    }
}
