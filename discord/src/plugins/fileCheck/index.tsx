/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { ConfirmModal, openModal } from "@webpack/common";

import { worthALook } from "./inspect";
import type { Checked } from "./native";

const Native = VencordNative.pluginHelpers.FileCheck as PluginNative<typeof import("./native")>;
const settings = definePluginSettings({
    scan: { type: OptionType.BOOLEAN, description: "Have Windows Defender look at it too", default: true },
    notes: { type: OptionType.BOOLEAN, description: "Tell me about things that are only good to know, after the download has started", default: true }
});

/** Files you said yes to stay allowed while Discord is open */
const fine = new Set<string>(), busy = new Set<string>();
const nameOf = (link: string) => { try { return decodeURIComponent(new URL(link).pathname.split("/").pop() ?? ""); } catch { return ""; } };
const keyOf = (link: string) => link.split("?")[0];
/** The link of a file in a message, if a click on this would get it */
function fileAt(target: Element | null) {
    const link = target?.closest?.<HTMLAnchorElement>("a[href]")?.href;
    if (!link || !/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/(?:ephemeral-)?attachments\//.test(link)) return;
    return worthALook(nameOf(link)) ? link : undefined;
}

const size = (n: number) => n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`;
function List({ got }: { got: Checked; }) {
    return (
        <div className="april-check">
            {got.findings.map(f => <div key={f.what} data-level={f.level}><LunarIcon name={f.level === "bad" ? "warn" : "eye"} size={20} /><p><b>{f.what}</b><span>{f.why}</span></p></div>)}
            <small>{size(got.size)}{got.signer ? `, signed by ${got.signer}` : got.program ? ", not signed by anyone" : ""}. {{ clean: "Windows Defender found nothing.", found: "", unknown: "Windows Defender didn't look at it." }[got.defender]}</small>
        </div>
    );
}
async function get(link: string) {
    const name = nameOf(link), key = keyOf(link);
    if (busy.has(key)) return;
    const go = () => { fine.add(key); return Native.save(link).catch(() => VencordNative.native.openExternal(link)); };
    if (fine.has(key)) return void go();
    busy.add(key);
    // Most checks are over before this would show
    const slow = setTimeout(() => showNotification({ title: "Checking the file", body: name, noPersist: true }), 1500);
    try {
        const got = await Native.check(link, name, settings.store.scan), bad = got.findings.some(f => f.level === "bad");
        if (bad) return void openModal(props => <ConfirmModal {...props} title={`Don't open ${name.length > 46 ? `${name.slice(0, 43)}...` : name}`} subtitle="april found this in it:" confirmText="Don't download" cancelText="Download anyway" variant="primary" onConfirm={() => { }} onCancel={() => void go()}><List got={got} /></ConfirmModal>);
        void go();
        if (settings.store.notes && got.findings.length) showNotification({ title: `Good to know about ${name}`, body: got.findings.map(f => `${f.what}. ${f.why}`).join("\n") });
    } catch (e) {
        // Being offline or an odd answer isn't the file's fault
        new Logger("FileCheck").warn("Couldn't check a file", e);
        void go();
        showNotification({ title: "This file wasn't checked", body: `${name} is downloading, but april couldn't look at it first.`, noPersist: true });
    } finally {
        clearTimeout(slow);
        busy.delete(key);
    }
}
function onClick(e: MouseEvent) {
    if (e.button > 1 || e.ctrlKey && e.button === 0) return;
    const link = fileAt(e.target as Element | null);
    if (!link) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    void get(link);
}

export default definePlugin({
    name: "FileCheck",
    description: "Looks inside files before you download them and tells you what's wrong with them. Takes the place of Discord's own warning, which only goes by the name",
    tags: ["Privacy", "Utility"],
    searchTerms: ["Download Check", "virus", "malware", "potentially dangerous download", "exe", "scan", "defender", "security"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    settings,
    patches: [{
        // Discord's own question, which it asks for every program and every website it doesn't know
        find: "bitbucket.org",
        replacement: { match: /function \i\(\i\){(?=.{0,30}pathname:\i)/, replace: "$&return null;" }
    }],

    start() {
        document.addEventListener("click", onClick, true);
        document.addEventListener("auxclick", onClick, true);
    },
    stop() {
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("auxclick", onClick, true);
    }
});
