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

import { definePluginSettings } from "@api/Settings";
import { Picker } from "@components/lunar/picker";
import { OptionType } from "@utils/types";

import { getLanguages } from "./utils";

function Languages() {
    const s = settings.use(["service", "receivedOutput", "sentOutput"]), list = Object.entries(getLanguages()).filter(([id]) => id && id !== "auto").map(([value, label]) => ({ value, label }));
    const row = (key: "receivedOutput" | "sentOutput", title: string, about: string) => <label className="lunar-field"><span>{title}<small>{about}</small></span><Picker label={title} options={list} value={s[key]} set={v => { settings.store[key] = v; }} /></label>;
    return <div className="lunar-stack">{row("receivedOutput", "Translate messages to", "Whatever language they're written in")}{row("sentOutput", "Translate what I write to", "Used while the button in the message box is on")}</div>;
}

export const settings = definePluginSettings({
    languages: { type: OptionType.COMPONENT, component: Languages },
    received: {
        type: OptionType.SELECT,
        description: "When messages from others are translated",
        options: [
            { label: "When I press Translate", value: "ask", default: true },
            { label: "By themselves, in every chat I open", value: "auto" }
        ]
    },
    show: {
        type: OptionType.SELECT,
        description: "Where the translation goes",
        options: [
            { label: "Below the message", value: "below", default: true },
            { label: "In place of the message", value: "instead" }
        ]
    },
    receivedInput: {
        type: OptionType.STRING,
        description: "Language incoming messages are translated from",
        default: "auto",
        hidden: true
    },
    receivedOutput: {
        type: OptionType.STRING,
        description: "Language incoming messages are translated to",
        default: "en",
        hidden: true
    },
    sentInput: {
        type: OptionType.STRING,
        description: "Language your messages are translated from",
        default: "auto",
        hidden: true
    },
    sentOutput: {
        type: OptionType.STRING,
        description: "Language your messages are translated to",
        default: "en",
        hidden: true
    },
    service: {
        type: OptionType.SELECT,
        description: IS_WEB ? "Translation provider (not available on web)" : "Translation provider",
        hidden: IS_WEB,
        options: [
            { label: "Google Translate", value: "google", default: true },
            { label: "DeepL Free. Needs a key of your own", value: "deepl" },
            { label: "DeepL Pro. Needs a key of your own", value: "deepl-pro" },
            { label: "Kagi Translate. Needs a key of your own", value: "kagi" }
        ] as const,
        onChange: resetLanguageDefaults
    },
    deeplApiKey: {
        type: OptionType.STRING,
        displayName: "DeepL API Key",
        description: "Your DeepL API key (from deepl.com/your-account)",
        default: ""
    },
    kagiSession: {
        type: OptionType.STRING,
        description: "Your Kagi session token (from kagi.com/settings?p=user_details)",
        default: ""
    },
    autoTranslate: {
        type: OptionType.BOOLEAN,
        description: "Translate what I write before it's sent. Clicking the button in the message box switches this too",
        default: false
    },
    showAutoTranslateTooltip: {
        type: OptionType.BOOLEAN,
        description: "Show a tooltip on the chat bar button when a message is auto-translated",
        default: true
    }
}, {
    deeplApiKey: {
        hidden() { return this.store.service !== "deepl" && this.store.service !== "deepl-pro"; }
    },
    kagiSession: {
        hidden() { return this.store.service !== "kagi"; }
    }
}).withPrivateSettings<{
    dismissedAutoTranslateAlert?: boolean;
}>();

export function resetLanguageDefaults() {
    if (IS_WEB || settings.store.service === "google" || settings.store.service === "kagi") {
        settings.store.receivedInput = "auto";
        settings.store.receivedOutput = "en";
        settings.store.sentInput = "auto";
        settings.store.sentOutput = "en";
    } else {
        settings.store.receivedInput = "";
        settings.store.receivedOutput = "en-us";
        settings.store.sentInput = "";
        settings.store.sentOutput = "en-us";
    }
}
