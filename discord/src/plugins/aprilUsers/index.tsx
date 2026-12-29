/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { BadgePosition, ProfileBadge } from "@api/Badges";
import { showNotice } from "@api/Notices";
import { definePluginSettings } from "@api/Settings";
import { SWORD } from "@utils/fatalArt";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { Constants, RestAPI, showToast, Tooltip, useEffect, useReducer, UserProfileStore, UserStore } from "@webpack/common";

/*
 * Who else uses april. There is no list and no server: someone who wants to be seen has "april" written in invisible
 * letters at the end of their own About Me, and april looks for that in profiles you have opened anyway. It never opens
 * profiles by itself and writes nothing down.
 */
const MARK = [..."april"].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join("");
/** Discord's limit for an About Me */
const MOST = 190;

const watching = new Set<() => void>(), seen = new Set<string>();
const tell = () => watching.forEach(f => f());
let busy = false;

const settings = definePluginSettings({
    share: { type: OptionType.BOOLEAN, description: "Let other april users see that you use it. This adds a few invisible letters to the end of your About Me", default: false, onChange: (on: boolean) => { if (!busy) void write(on); } },
    chat: { type: OptionType.BOOLEAN, description: "Show the blossom next to names in chats", default: true, onChange: tell },
    members: { type: OptionType.BOOLEAN, description: "Show it in the member list", default: true, onChange: tell },
    asked: { type: OptionType.BOOLEAN, description: "Whether april has asked you about this", default: false, hidden: true }
});

const me = () => UserStore.getCurrentUser()?.id;
function uses(id?: string) {
    if (!id) return false;
    if (id === me()) return settings.store.share;
    const bio = UserProfileStore?.getUserProfile(id)?.bio;
    // A profile that has left Discord's memory still counts until you restart
    if (bio !== undefined) bio.includes(MARK) ? seen.add(id) : seen.delete(id);
    return seen.has(id);
}

/** Puts the letters into your About Me, or takes them out. Nothing else in it changes */
async function write(on: boolean) {
    const id = me();
    if (!id) return;
    busy = true;
    try {
        // Always asked for again: the copy in memory may be older than what you wrote on your phone, and that would undo it
        const { body } = await RestAPI.get({ url: Constants.Endpoints.USER_PROFILE(id), query: { with_mutual_guilds: false, with_mutual_friends_count: false } });
        const bio: unknown = body?.user_profile?.bio ?? body?.user?.bio;
        if (typeof bio !== "string") throw "Your profile didn't load. Try again in a moment";
        if (bio.includes(MARK) !== on) {
            const next = on ? bio + MARK : bio.replaceAll(MARK, "");
            if (next.length > MOST) throw `Your About Me is too full. Make it ${next.length - MOST} characters shorter first`;
            await RestAPI.patch({ url: "/users/@me/profile", body: { bio: next } });
            // Discord's own copy would still have the old one until the next restart
            const now = UserProfileStore.getUserProfile(id);
            if (now) now.bio = next;
        }
        showToast({ text: on ? "Other april users can see your blossom now" : "Your blossom is gone from your profile", variant: "success" });
    } catch (e) {
        settings.store.share = !on;
        showToast({ text: typeof e === "string" ? e : "Discord didn't take that change. Try again later", variant: "critical" });
        if (typeof e !== "string") new Logger("AprilUsers").error("Couldn't change the About Me", e);
    } finally {
        busy = false;
        tell();
    }
}

function Blossom({ id, size }: { id: string; size: number; }) {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { watching.add(again); return () => void watching.delete(again); }, []);
    return uses(id) ? <Tooltip text={id === me() ? "april user (you)" : "april user"}>{p => <span {...p} className="fatal-april-user" style={{ "--s": `${size}px` } as any}><img src={SWORD} alt="april user" draggable={false} /></span>}</Tooltip> : null;
}

const badge: ProfileBadge = {
    id: "april-user",
    position: BadgePosition.START,
    getBadges: ({ userId }) => uses(userId) ? [{ id: "april-user", key: "april-user", description: "april user", component: () => <Blossom id={userId} size={22} /> }] : []
};

let timer: ReturnType<typeof setTimeout> | undefined;
function ask() {
    clearTimeout(timer);
    if (settings.store.asked) return;
    // Not in the first moments, when there's enough going on
    timer = setTimeout(() => {
        settings.store.asked = true;
        showNotice({ message: "Show other april users that you use april too? It adds a few invisible letters to your About Me. You can change this any time under Plugins, April Users.", buttonText: "Show my blossom", callback: ({ dismiss }: any) => { settings.store.share = true; dismiss(); } } as any);
    }, 25_000);
}
export default definePlugin({
    name: "AprilUsers",
    description: "A blossom on the profiles and names of people who use april too",
    tags: ["Appearance", "Friends"],
    authors: [{ name: "april", id: 0n }],
    dependencies: ["BadgeAPI", "MessageDecorationsAPI", "MemberListDecoratorsAPI"],
    enabledByDefault: true,
    settings,

    userProfileBadge: badge,
    renderMessageDecoration: ({ message }) => settings.store.chat && message?.author ? <Blossom id={message.author.id} size={17} /> : null,
    renderMemberListDecorator: ({ user }) => settings.store.members && user ? <Blossom id={user.id} size={16} /> : null,

    flux: {
        USER_PROFILE_FETCH_SUCCESS({ userProfile }: any) {
            const id = userProfile?.user?.id, had = seen.has(id);
            // Discord files the profile first
            if (id) setTimeout(() => { if (uses(id) !== had) tell(); });
        },
        CONNECTION_OPEN: ask
    },
    start() { if (me()) ask(); },
    stop() { clearTimeout(timer); seen.clear(); }
});
