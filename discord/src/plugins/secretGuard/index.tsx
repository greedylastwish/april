/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ConfirmModal, openModal, UserStore } from "@webpack/common";

import { secretsIn } from "./secrets";

const settings = definePluginSettings({
    mine: { type: OptionType.BOOLEAN, description: "Also ask before I send my own email address or phone number", default: true }
});

/** Asks once. Nothing you type is kept or sent anywhere by this */
async function mayGo(text: string) {
    const me = UserStore.getCurrentUser() as any, found = secretsIn(text, settings.store.mine ? [me?.email, me?.phone] : []);
    if (!found.length) return true;
    return new Promise<boolean>(done => openModal(props => (
        <ConfirmModal
            {...props}
            title="Send this?"
            subtitle={`Your message has ${found.map(f => f[0]).join(" and ")} in it. ${found[0][1]}`}
            confirmText="Don't send"
            cancelText="Send it anyway"
            variant="primary"
            onConfirm={() => done(false)}
            onCancel={() => done(true)}
            onCloseCallback={() => done(false)}
        />
    )));
}

export default definePlugin({
    name: "SecretGuard",
    description: "Stops you from sending a login token, password key or card number by accident",
    tags: ["Privacy", "Chat"],
    searchTerms: ["token", "password", "leak", "api key", "webhook", "credit card", "security"],
    authors: [{ name: "april", id: 0n }],
    settings,

    async onBeforeMessageSend(_, msg) { if (!await mayGo(msg.content)) return { cancel: true }; },
    async onBeforeMessageEdit(_channel, _id, msg) { if (!await mayGo(msg.content)) return { cancel: true }; }
});
