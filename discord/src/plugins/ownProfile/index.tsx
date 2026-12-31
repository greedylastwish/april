/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType } from "@api/Commands";
import type { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { openUserProfile } from "@utils/discord";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";
import { Menu, showToast, UserStore } from "@webpack/common";

const mine = () => UserStore.getCurrentUser()?.id;
const open = () => openUserProfile(mine()!).catch(e => { new Logger("OwnProfile").error(e); showToast({ text: "Your profile didn't open", variant: "critical" }); });

/** Your picture in the small card above your account leads to the settings by itself. Here it opens your profile, like anyone else's */
function onClick(e: MouseEvent) {
    const at = e.target as Element | null, press = at?.closest?.('[role="button"], button'), me = mine();
    if (!press || !me || e.button || !/avatar/i.test(press.className?.toString() ?? "") || press.closest('[class*="panels_"], [class*="standardSidebarView"], [role="dialog"][aria-modal="true"], li, [class*="message"]')) return;
    if (!press.closest('[class*="user-profile-popout"], [class*="accountProfile"], [class*="userPopout"]') || !press.querySelector(`img[src*="/avatars/${me}/"], img[src*="/users/${me}/avatars/"], img[src*="/embed/avatars/"]`)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true } as any));
    void open();
}
const menu: NavContextMenuPatchCallback = (children, { user }) => { if (user?.id === mine()) children.unshift(<Menu.MenuItem id="april-own-profile" key="april-own-profile" label="View my full profile" action={open} />); };

export default definePlugin({
    name: "OwnProfile",
    description: "Opens your own profile in full, the way others see it, in place of the page where you edit it",
    tags: ["Friends", "Utility"],
    searchTerms: ["my profile", "view profile", "full profile", "preview profile"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["CommandsAPI"],
    enabledByDefault: true,
    contextMenus: { "user-context": menu, "account-context": menu },
    commands: [{ name: "myprofile", description: "Opens your own profile in full", inputType: ApplicationCommandInputType.BUILT_IN, execute: () => void open() }],
    start: () => document.addEventListener("click", onClick, true),
    stop: () => document.removeEventListener("click", onClick, true)
});
