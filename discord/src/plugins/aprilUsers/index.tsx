/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { BadgePosition, ProfileBadge } from "@api/Badges";
import { showNotice } from "@api/Notices";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { APRIL_USER, SWORD } from "@utils/fatalArt";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Constants, RelationshipStore, RestAPI, showToast, Tooltip, useEffect, useReducer, UserProfileStore, UserStore } from "@webpack/common";

/*
 * Who else uses april. There is no list and no server: someone who wants to be seen has "april" written in invisible
 * letters at the end of their own About Me. april reads that in every profile you open, and looks up your friends and the
 * people you have DMs with by itself: one every few seconds, the ones on screen first. Only who has a blossom, and when
 * someone was last looked up, is kept on this PC so a restart doesn't mean asking again.
 */
const MARK = [..."april"].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join("");
/** Discord's limit for an About Me */
const MOST = 190;

const watching = new Set<() => void>(), seen = new Set<string>();
const tell = () => watching.forEach(f => f());
let busy = false;

// ---------- Looking up friends ----------
const KEY = "AprilUsers", GAP = 3500, HOUR = 3_600_000, MOST_AT_ONCE = 120;
/** When each was looked up, and since when they have a blossom */
let looked: Record<string, number> = {}, waiting: string[] = [], asking: ReturnType<typeof setTimeout> | undefined, done = 0, running = false;
let keeping: ReturnType<typeof setTimeout> | undefined;
const keep = () => { clearTimeout(keeping); keeping = setTimeout(() => void DataStore.set(KEY, { looked, seen: [...seen] }).catch(() => { }), 1500); };
const marked = (id: string, yes: boolean) => {
    looked[id] = Date.now();
    if (yes !== seen.has(id)) { yes ? seen.add(id) : seen.delete(id); tell(); }
    keep();
};
/** Friends, and whoever you have a DM with. Nobody else is looked up */
let mine = new Set<string>(), mineAt = 0;
function circle() {
    // Names on screen ask often, and this hardly changes
    if (Date.now() - mineAt < 30_000 && mine.size) return mine;
    const ids = new Set<string>(RelationshipStore?.getFriendIDs?.() ?? []);
    for (const c of ChannelStore?.getSortedPrivateChannels?.() ?? []) if (c.type === 1 && c.recipients?.[0]) ids.add(c.recipients[0]);
    ids.delete(me()!);
    mineAt = Date.now();
    return mine = ids;
}
const due = (id: string) => Date.now() - (looked[id] ?? 0) > (seen.has(id) ? 24 : 3) * HOUR;
/** Someone on screen goes to the front, if they're one of yours and it has been a while */
function want(id: string) {
    if (!running || !settings.store.friends || id === me() || waiting[0] === id || !due(id)) return;
    if (!waiting.includes(id) && !circle().has(id)) return;
    waiting = [id, ...waiting.filter(x => x !== id)];
    next();
}
function next(wait = GAP) {
    if (asking || !running || !waiting.length || done >= MOST_AT_ONCE) return;
    asking = setTimeout(async () => {
        const id = waiting.shift();
        let pause = GAP;
        if (id && settings.store.friends) {
            done++;
            try {
                const bio = await about(id);
                if (typeof bio === "string") marked(id, bio.includes(MARK));
            } catch (e: any) {
                // Discord asks for a break: take a long one. Someone whose profile can't be read is left for later
                if (e?.status === 429) pause = Math.max(60_000, (e.body?.retry_after ?? 60) * 2000);
                looked[id] = Date.now();
            }
        }
        asking = undefined;
        tellCount();
        next(pause);
    }, wait);
}
const counting = new Set<() => void>(), tellCount = () => counting.forEach(f => f());
function lookAll(again = false) {
    if (again) done = 0;
    waiting = [...new Set([...waiting, ...[...circle()].filter(id => again || due(id))])].slice(0, MOST_AT_ONCE);
    tellCount();
    next(again ? 300 : GAP);
}
/** Always asked for afresh, so it can't be an older copy */
async function about(id: string): Promise<unknown> {
    const { body } = await RestAPI.get({ url: Constants.Endpoints.USER_PROFILE(id), query: { with_mutual_guilds: false, with_mutual_friends_count: false } });
    return body?.user_profile?.bio ?? body?.user?.bio;
}
function LookNow() {
    const [, again] = useReducer((n: number) => n + 1, 0), others = [...seen].filter(id => id !== me());
    useEffect(() => { counting.add(again); watching.add(again); return () => { counting.delete(again); watching.delete(again); }; }, []);
    return (
        <div className="fatal-april-look">
            <button className="lunar-button" disabled={!!waiting.length} onClick={() => lookAll(true)}>{waiting.length ? `Looking, ${waiting.length} to go` : "Look for them now"}</button>
            <span>{others.length ? `${others.length} of the people you know ${others.length === 1 ? "has" : "have"} a blossom: ${others.slice(0, 6).map(id => UserStore.getUser(id)?.username).filter(Boolean).join(", ")}` : "Nobody you know has one yet. They need april, and Let others see switched on"}</span>
        </div>
    );
}

const settings = definePluginSettings({
    share: { type: OptionType.BOOLEAN, description: "Let other april users see that you use it. This adds a few invisible letters to the end of your About Me", default: false, onChange: (on: boolean) => { if (!busy) void write(on); } },
    friends: { type: OptionType.BOOLEAN, description: "Look up your friends and DMs by itself, one every few seconds. Without this, someone's blossom shows once you've opened their profile", default: true, onChange: (on: boolean) => { if (on) lookAll(); else waiting = []; } },
    look: { type: OptionType.COMPONENT, component: LookNow },
    chat: { type: OptionType.BOOLEAN, description: "Show the blossom next to names in chats", default: true, onChange: tell },
    members: { type: OptionType.BOOLEAN, description: "Show it in the member list", default: true, onChange: tell },
    asked: { type: OptionType.BOOLEAN, description: "Whether april has asked you about this", default: false, hidden: true }
});

const me = () => UserStore.getCurrentUser()?.id;
function uses(id?: string) {
    if (!id) return false;
    if (id === me()) return settings.store.share;
    const bio = UserProfileStore?.getUserProfile(id)?.bio;
    // A profile you have open says it best. Otherwise it's what was found last time
    if (typeof bio === "string" && bio.includes(MARK) && !seen.has(id)) { seen.add(id); looked[id] = Date.now(); keep(); }
    return seen.has(id);
}

/** Puts the letters into your About Me, or takes them out. Nothing else in it changes */
async function write(on: boolean) {
    const id = me();
    if (!id) return;
    busy = true;
    try {
        // Asked for afresh: the copy in memory may be older than what you wrote on your phone, and that would undo it
        const bio = await about(id);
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
    useEffect(() => { watching.add(again); want(id); return () => void watching.delete(again); }, [id]);
    return uses(id) ? <Tooltip text={<span className="fatal-april-tip"><img src={APRIL_USER} alt="april user" draggable={false} /></span>}>{p => <span {...p} className="fatal-april-user" style={{ "--s": `${size}px` } as any}><img src={SWORD} alt="april user" draggable={false} /></span>}</Tooltip> : null;
}

const badge: ProfileBadge = {
    id: "april-user",
    position: BadgePosition.START,
    getBadges: ({ userId }) => uses(userId) ? [{ id: "april-user", key: "april-user", description: "april user", component: () => <Blossom id={userId} size={24} /> }] : []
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
    renderMessageDecoration: ({ message }) => settings.store.chat && message?.author ? <Blossom id={message.author.id} size={21} /> : null,
    renderMemberListDecorator: ({ user }) => settings.store.members && user ? <Blossom id={user.id} size={19} /> : null,

    flux: {
        USER_PROFILE_FETCH_SUCCESS({ userProfile }: any) {
            const id = userProfile?.user?.id, bio = userProfile?.user_profile?.bio ?? userProfile?.user?.bio;
            // A profile for one server has a text of its own, so only a mark that's there counts, not one that's missing
            if (id && id !== me() && typeof bio === "string" && (bio.includes(MARK) || !userProfile.guild_member_profile)) marked(id, bio.includes(MARK));
        },
        CONNECTION_OPEN() { ask(); setTimeout(() => lookAll(), 20_000); }
    },
    async start() {
        running = true;
        const had = await DataStore.get(KEY).catch(() => undefined);
        if (had) { looked = { ...had.looked, ...looked }; had.seen?.forEach((id: string) => seen.add(id)); tell(); }
        if (me()) { ask(); lookAll(); }
    },
    stop() { running = false; clearTimeout(timer); clearTimeout(asking); asking = undefined; waiting = []; }
});
