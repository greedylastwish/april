/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { BadgePosition, ProfileBadge } from "@api/Badges";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Picker } from "@components/lunar/picker";
import { SWORD } from "@utils/fatalArt";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, Constants, RelationshipStore, RestAPI, showToast, Tooltip, useEffect, useReducer, UserProfileStore, UserStore, useState } from "@webpack/common";

/*
 * Who else uses april. There is no list and no server: someone who wants to be seen has "april" written in invisible
 * letters at the end of their own About Me. april reads that in every profile you open, and looks up your friends, your DMs
 * and whoever writes in the chat you have open: one every few seconds, the ones on screen first, and only so many an hour.
 * Only who has a blossom is kept on this PC, and when a friend was last looked up. Nothing about strangers without one.
 */
const TAGS = [..."april"].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join("");
/** The same in other invisible signs, for when Discord doesn't keep the first kind */
const SIGNS = "\u2063\u2062\u2064\u2061\u2063\u2064\u2062\u2063", LOOKS = "\uFE01\uFE05\uFE02\uFE07\uFE03\uFE06";
const MARKS = [TAGS, SIGNS, LOOKS], isMarked = (bio: unknown) => typeof bio === "string" && MARKS.some(m => bio.includes(m));
const unmarked = (bio: string) => MARKS.reduce((b, m) => b.replaceAll(m, ""), bio);
/** Ways to put it in, tried one after the other until Discord keeps one: at the end, and tucked in after the first letter */
const inside = (bio: string, m: string) => { const [first, ...rest] = [...bio]; return first ? first + m + rest.join("") : m; };
const WAYS: ((bio: string) => string)[] = [b => b + TAGS, b => inside(b, TAGS), b => inside(b, SIGNS), b => inside(b, LOOKS)];
/** Discord's limit for an About Me */
const MOST = 190;

const watching = new Set<() => void>(), seen = new Set<string>();
const tell = () => watching.forEach(f => f());
let busy = false;

// ---------- Looking up friends ----------
const KEY = "AprilUsers3", GAP = 3500, MINUTE = 60_000, HOUR = 60 * MINUTE;
/** How many an hour at most, and how many of those can be people you don't know. Discord notices anyone who asks for more */
const MOST_AN_HOUR = 150, STRANGERS_AN_HOUR = 60;
/** When each was looked up, and who has a blossom */
let looked: Record<string, number> = {}, waiting: string[] = [], asking: ReturnType<typeof setTimeout> | undefined, running = false;
let asked: { at: number; stranger: boolean; }[] = [], keeping: ReturnType<typeof setTimeout> | undefined;
/** Whether Discord has your own mark. Your own blossom only shows once it does, so seeing it means others can too */
let saved = false;
const keep = () => {
    clearTimeout(keeping);
    keeping = setTimeout(() => {
        const known = circle();
        void DataStore.set(KEY, { looked: Object.fromEntries(Object.entries(looked).filter(([id]) => seen.has(id) || known.has(id))), seen: [...seen], saved }).catch(() => { });
    }, 1500);
};
const marked = (id: string, yes: boolean) => {
    looked[id] = Date.now();
    if (yes !== seen.has(id)) { yes ? seen.add(id) : seen.delete(id); tell(); }
    keep();
};
/** Friends, and whoever you have a DM with */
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
/** Whose name is on screen right now, and how many times */
const onScreen = new Map<string, number>();
/** A "no" is only trusted for a while, since someone can switch theirs on at any moment. Someone you're looking at is asked again sooner */
const due = (id: string) => Date.now() - (looked[id] ?? 0) > (seen.has(id) ? 12 * HOUR : !circle().has(id) ? 2 * HOUR : onScreen.has(id) ? 10 * MINUTE : 3 * HOUR);
const spent = (strangers: boolean) => {
    asked = asked.filter(a => Date.now() - a.at < HOUR);
    return strangers ? asked.filter(a => a.stranger).length >= STRANGERS_AN_HOUR : asked.length >= MOST_AN_HOUR;
};
const may = (id: string) => settings.store.friends && id !== me() && (circle().has(id) || settings.store.everyone && !UserStore.getUser(id)?.bot);
/** Someone on screen goes to the front, if it has been a while */
function want(id: string) {
    if (!running || waiting[0] === id || !may(id) || !due(id)) return;
    waiting = [id, ...waiting.filter(x => x !== id)].slice(0, MOST_AN_HOUR);
    next();
}
/** Whoever is still on screen is asked about again when it's time, without opening the chat anew */
let round: ReturnType<typeof setInterval> | undefined;
function next(wait = GAP) {
    if (asking || !running || !waiting.length || spent(false)) return;
    asking = setTimeout(async () => {
        let pause = GAP;
        // People you know first, then strangers who are still on screen
        const known = circle();
        waiting = waiting.filter(id => known.has(id) || onScreen.has(id));
        const at = waiting.findIndex(id => known.has(id) || !spent(true)), id = at < 0 ? undefined : waiting.splice(at, 1)[0];
        if (id && settings.store.friends) {
            asked.push({ at: Date.now(), stranger: !known.has(id) });
            try {
                const bio = await about(id);
                if (typeof bio === "string") marked(id, isMarked(bio));
                else looked[id] = Date.now();
            } catch (e: any) {
                // Discord asks for a break: take a long one, and that person's turn comes again. Anyone else who can't be read is left for later
                if (e?.status === 429) { pause = Math.max(MINUTE, (e.body?.retry_after ?? 60) * 2000); waiting.push(id); }
                else looked[id] = Date.now();
            }
        }
        asking = undefined;
        tellCount();
        if (id) next(pause);
    }, wait);
}
const counting = new Set<() => void>(), tellCount = () => counting.forEach(f => f());
function lookAll(again = false) {
    waiting = [...new Set([...waiting, ...[...circle()].filter(id => again || due(id))])].slice(0, MOST_AN_HOUR);
    tellCount();
    next(again ? 300 : GAP);
}
/** Always asked for afresh, so it can't be an older copy */
async function about(id: string): Promise<unknown> {
    const { body } = await RestAPI.get({ url: Constants.Endpoints.USER_PROFILE(id), query: { with_mutual_guilds: false, with_mutual_friends_count: false } });
    return body?.user_profile?.bio ?? body?.user?.bio;
}
/** Looks one person up now, and says what came of it */
async function check(id: string) {
    const name = UserStore.getUser(id)?.username ?? "They";
    try {
        const bio = await about(id);
        if (typeof bio !== "string") return `Discord sent ${name}'s profile without an About Me, so there's no telling.`;
        marked(id, isMarked(bio));
        const hidden = [...bio].filter(c => /[\u2060-\u2064\u200B-\u200D\uFE00-\uFE0E]/u.test(c) || c.codePointAt(0)! >= 0xE0000).length;
        return isMarked(bio) ? `${name} has a blossom. It shows on their profile and next to their name now.`
            : `${name}'s profile loaded, but there's no mark in it${hidden ? `, only ${hidden} other invisible signs` : ""}. On their side: update april, then People, Names and badges, Options for April Users, and switch on Let others see that I use april. It has to say that Discord has it saved.`;
    } catch (e: any) {
        return e?.status === 429 ? "Discord asks for a break. Try again in a minute." : `Discord didn't give ${name}'s profile${e?.status ? ` (${e.status})` : ""}.`;
    }
}
function LookNow() {
    const [, again] = useReducer((n: number) => n + 1, 0), [who, setWho] = useState(""), [said, setSaid] = useState(""), others = [...seen].filter(id => id !== me());
    useEffect(() => { counting.add(again); watching.add(again); return () => { counting.delete(again); watching.delete(again); }; }, []);
    const people = [...circle()].map(id => ({ value: id, label: UserStore.getUser(id)?.username ?? "" })).filter(p => p.label).sort((a, b) => a.label.localeCompare(b.label));
    return (
        <div className="fatal-april-look">
            {settings.store.share && <p><span><b>Yours:</b> {own || "not checked since Discord started"}</span><button className="lunar-button" disabled={busy} onClick={() => write(true)}>Check mine</button></p>}
            <p><span>{others.length ? `${others.length} ${others.length === 1 ? "person has" : "people have"} a blossom: ${others.slice(0, 6).map(id => UserStore.getUser(id)?.username).filter(Boolean).join(", ")}` : "Nobody found yet"}</span><button className="lunar-button" disabled={!!waiting.length} onClick={() => lookAll(true)}>{waiting.length ? `Looking, ${waiting.length} to go` : "Look for them now"}</button></p>
            <div className="fatal-april-one"><span>Check one friend</span><div><Picker label="Which friend" placeholder="Pick someone" options={people} value={who} set={async id => { setWho(id); setSaid("Asking Discord"); setSaid(await check(id)); }} /></div></div>
            {said && <p role="status"><span>{said}</span></p>}
        </div>
    );
}

const settings = definePluginSettings({
    share: { type: OptionType.BOOLEAN, description: "Let other april users see that you use it. This adds a few invisible letters to the end of your About Me", default: false, onChange: (on: boolean) => { if (!busy) void write(on); } },
    friends: { type: OptionType.BOOLEAN, description: "Look people up by itself, one every few seconds: your friends and DMs. Without this, someone's blossom shows once you've opened their profile", default: true, onChange: (on: boolean) => { if (on) lookAll(); else waiting = []; } },
    everyone: { type: OptionType.BOOLEAN, description: "Also look up people you aren't friends with, when they write in a chat you have open. At most 60 an hour, so Discord doesn't mind", default: true, onChange: (on: boolean) => { if (on) for (const id of onScreen.keys()) want(id); } },
    look: { type: OptionType.COMPONENT, component: LookNow },
    chat: { type: OptionType.BOOLEAN, description: "Show the blossom next to names in chats", default: true, onChange: tell },
    tag: { type: OptionType.BOOLEAN, description: "Write april next to the blossom in chats", default: true, onChange: tell },
    members: { type: OptionType.BOOLEAN, description: "Show it in the member list", default: true, onChange: tell },
    asked2: { type: OptionType.BOOLEAN, description: "Whether april has asked you about this", default: false, hidden: true },
    asked: { type: OptionType.BOOLEAN, description: "Whether april has asked you about this", default: false, hidden: true }
});

const me = () => UserStore.getCurrentUser()?.id;
function uses(id?: string) {
    if (!id) return false;
    if (id === me()) return settings.store.share && saved;
    const bio = UserProfileStore?.getUserProfile(id)?.bio;
    // A profile you have open says it best. Otherwise it's what was found last time
    if (isMarked(bio) && !seen.has(id)) { seen.add(id); looked[id] = Date.now(); keep(); }
    return seen.has(id);
}

/** What Discord itself says about your own mark, in words */
let own = "", tries = 0;
/** Puts the mark into your About Me, or takes it out, and reads it back from Discord to be sure. Nothing else in it changes */
async function write(on: boolean, quiet = false) {
    const id = me();
    if (!id || busy) return;
    busy = true;
    own = "Asking Discord";
    tellCount();
    try {
        const before = await about(id);
        if (typeof before !== "string") throw "Your profile didn't load. Try again in a moment";
        let there = isMarked(before);
        if (there !== on) {
            const bare = unmarked(before);
            if (!on) await RestAPI.patch({ url: "/users/@me/profile", body: { bio: bare } });
            else {
                let room = false;
                for (const way of WAYS) {
                    const next = way(bare);
                    if (next.length > MOST) continue;
                    room = true;
                    await RestAPI.patch({ url: "/users/@me/profile", body: { bio: next } });
                    await new Promise(done => setTimeout(done, 1200));
                    if (there = isMarked(await about(id))) break;
                }
                if (!room) throw `Your About Me is too full. Make it about ${bare.length + 10 - MOST} characters shorter first`;
                if (!there) {
                    // It took all of them out again, so nothing of ours should stay behind either
                    await RestAPI.patch({ url: "/users/@me/profile", body: { bio: bare } }).catch(() => { });
                    throw bare ? "Discord didn't keep the invisible letters in your About Me" : "Discord doesn't keep them in an empty About Me. Write something there first, even one word";
                }
            }
        }
        saved = on;
        keep();
        tries = 0;
        own = on ? "Others can see your blossom. Discord has it saved" : "";
        if (!quiet) showToast({ text: on ? "Saved. Other april users can see your blossom" : "Your blossom is gone from your profile", variant: "success" });
    } catch (e: any) {
        own = typeof e === "string" ? e : `Discord said no${e?.status ? ` (${e.status}${e.body?.message ? `, ${e.body.message}` : ""})` : ""}. Try again later`;
        if (!quiet || typeof e === "string") showToast({ text: own, variant: "critical" });
        saved = saved && typeof e !== "string";
        // Discord being busy at a start isn't the end of it: it's tried again a little later
        if (on && quiet && typeof e !== "string" && tries++ < 6) { clearTimeout(timer); timer = setTimeout(() => void write(true, true), tries * 2 * MINUTE); }
        // Left as it was when it's only Discord being busy at a start
        if (!quiet || typeof e === "string") settings.store.share = !on;
        if (typeof e !== "string") new Logger("AprilUsers").error("Couldn't change the About Me", e);
    } finally {
        busy = false;
        tell();
        tellCount();
    }
}

/** Next to a name in chat it's a small tag, like the one bots have, so it can be read. In tight places it's only the flower */
function Blossom({ id, size, side = "top", ask = true, tag }: { id: string; size: number; side?: "top" | "right" | "left"; ask?: boolean; tag?: boolean; }) {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => {
        watching.add(again);
        if (!ask && !circle().has(id)) return () => void watching.delete(again);
        onScreen.set(id, (onScreen.get(id) ?? 0) + 1);
        want(id);
        return () => { watching.delete(again); const left = onScreen.get(id)! - 1; left > 0 ? onScreen.set(id, left) : onScreen.delete(id); };
    }, [id]);
    if (!uses(id)) return null;
    return <Tooltip position={side} text="Uses april too">{p => <span {...p} className="april-user" data-tag={tag || undefined} style={{ "--s": `${size}px` } as any}><img src={SWORD} alt="" draggable={false} />{tag && <b>april</b>}</span>}</Tooltip>;
}

const badge: ProfileBadge = {
    id: "april-user",
    position: BadgePosition.START,
    getBadges: ({ userId }) => uses(userId) ? [{ id: "april-user", key: "april-user", description: "april user", component: () => <Blossom id={userId} size={22} /> }] : []
};

let timer: ReturnType<typeof setTimeout> | undefined, card: HTMLElement | undefined;
/** Asked once, on a card in the corner. Anyone who already lets others see it gets theirs checked instead */
function ask() {
    clearTimeout(timer);
    if (settings.store.share) return void (timer = setTimeout(() => void write(true, true), 15_000));
    if (settings.store.asked2) return;
    timer = setTimeout(() => {
        card?.remove();
        card = document.createElement("div");
        card.className = "fatal-april-ask";
        card.setAttribute("role", "dialog");
        card.setAttribute("aria-label", "april users");
        const flower = Object.assign(new Image(), { src: SWORD, alt: "" }), words = document.createElement("div"), row = document.createElement("div"), title = document.createElement("b"), more = document.createElement("p");
        title.textContent = "Let other april users see you?";
        more.textContent = "They'd see this blossom on your profile and next to your name. It adds a few invisible letters to your About Me, and you can take it back any time under People, Names and badges.";
        const button = (text: string, on: boolean) => { const b = document.createElement("button"); b.textContent = text; b.dataset.main = `${on}`; b.onclick = () => { settings.store.asked2 = true; card?.remove(); if (on) settings.store.share = true; }; return b; };
        row.append(button("No thanks", false), button("Show my blossom", true));
        words.append(title, more, row);
        card.append(flower, words);
        document.body.append(card);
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
    renderMessageDecoration: ({ message }) => settings.store.chat && message?.author ? <Blossom id={message.author.id} size={13} tag={settings.store.tag} /> : null,
    renderMemberListDecorator: ({ user }) => settings.store.members && user ? <Blossom id={user.id} size={17} side="left" ask={false} /> : null,

    flux: {
        USER_PROFILE_FETCH_SUCCESS({ userProfile }: any) {
            const id = userProfile?.user?.id, bio = userProfile?.user_profile?.bio ?? userProfile?.user?.bio;
            // A profile for one server has a text of its own, so only a mark that's there counts, not one that's missing
            if (id && id !== me() && typeof bio === "string" && (isMarked(bio) || !userProfile.guild_member_profile)) marked(id, isMarked(bio));
        },
        CONNECTION_OPEN() { ask(); setTimeout(() => lookAll(), 20_000); }
    },
    async start() {
        running = true;
        clearInterval(round);
        round = setInterval(() => { if (!document.hidden) for (const id of [...onScreen.keys()].reverse()) want(id); }, 2 * MINUTE);
        const had = await DataStore.get(KEY).catch(() => undefined);
        if (had) { looked = { ...had.looked, ...looked }; saved ||= !!had.saved; had.seen?.forEach((id: string) => seen.add(id)); tell(); }
        if (me()) { ask(); lookAll(); }
    },
    stop() { running = false; clearInterval(round); clearTimeout(timer); clearTimeout(asking); card?.remove(); asking = undefined; waiting = []; }
});
