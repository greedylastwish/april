/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LunarIcon } from "@components/lunar/icons";
import { useState } from "@webpack/common";

/*
 * What a plugin changes, drawn small. One line each: what it is, then its words. [these] are only there with the plugin,
 * {these} only without it. m a message by someone, c a channel, p a person, b the message box, n a notification,
 * u a menu, s a slider, g something in the server list, t a title bar or panel, x plain text
 */
const P: Record<string, string> = {
    MessageArchive: "x:After a restart|m:Kaori|[this one was deleted yesterday]|m:Ryota|see you at eight [edited, was seven]",
    MessageLogger: "m:Kaori|[wait never mind, deleted]|m:Ryota|see you at eight [before: seven]", Labels: "m:Ryota [Friend]|here's the plan|x:[Important]",
    MessageLinkEmbeds: "m:Ryota|discord.com/channels/…|x:[Kaori: the party starts at nine]",
    MoreQuickReactions: "m:Kaori|look at this|u:[1st],[2nd],[3rd],4th,5th", WhoReacted: "m:Kaori|we did it|x:12 reactions [Ryota, Tsubaki, Kousei]", HideMedia: "m:Ryota|{a big picture}[picture hidden, press to show]",
    RevealAllSpoilers: "m:Kaori|the ending is {hidden}[that he stays]", NoBlockedMessages: "m:Kaori|hey|x:{1 blocked message}|m:Ryota|hi", JumpToTop: "t:# general [Jump to the top]", ViewRaw: "m:Kaori|so good|x:[**so** good]", Translate: "m:Kaori|buenas noches|x:[good night, from Spanish]", TimeFormat: "m:Kaori {at 9:41 PM}[at 21:41:07]|hello",
    CharacterCounter: "b:a long message [1842 of 2000]", SendTimestamps: "b:meet at [`9 PM`]|m:you|meet at [9:00 PM, in everyone's own time]", SilentMessageToggle: "b:good night [sent without a sound]", SilentTyping: "x:What others see|x:{you're typing…}[nothing]", 
    YouTubeActivity: "p:Kousei|x:Watching YouTube|x:[Piano for beginners]|x:[Practice Room, 1.2M subscribers]", OwnProfile: "p:you {opens your settings}[opens your profile]", CosmeticPreview: "p:you [with a decoration]|x:[Not sold, only as a gift reward]",
    FileCheck: "m:Ryota|cat.png.exe|x:[It pretends to be a picture]|x:[Don't download]", SecretGuard: "b:my login is MTIz… [Send this? It has a login token in it]", StrangerSafety: "m:ka0ri|can you test my game?|x:[This isn't your friend Kaori]",
    ClearURLs: "m:you|shop.com/item{?utm_source=ad&fbclid=8s7}", NoReplyMention: "b:Replying to Kaori {@ON}[@OFF]", ReadAllNotificationsButton: "g:[Read all]|g:Night Market|g:Blade Club", 
    OnePingPerDM: "x:Five messages from Kaori|x:{ding ding ding ding ding}[ding]", NotificationVolume: "s:[Discord's sounds]|35", RelationshipNotifier: "n:[Tsubaki removed you as a friend]|[Noticed just now]", QuickJump: "t:[Jump to a chat]|c:[1  Kaori]|c:[2  #general]", 
    ShowHiddenChannels: "c:# general|c:[# staff, locked]", ServerInfo: "u:Server settings,[Server info]|x:[Made in 2017, 42 roles, level 3]", ServerListIndicators: "g:[12 online]|g:[34 servers]",
    MemberCount: "t:Members [1.2K online of 14K]", PermissionsViewer: "x:[Moderators]|x:[Allowed: kick, ban]|x:[Denied: manage server]", ShowMeYourName: "m:Moonlight [(mira_01)]|hey", PlatformIndicators: "p:Ryota [on a phone]|p:Kaori [on a computer]", RoleColorEverywhere: "m:Ryota|thanks {@Kaori}[@Kaori, in her role's color]",
    AlwaysExpandRoles: "x:Artist, Regular {+12}[Helper, Winner, Night owl]", BetterRoleContext: "u:Copy role ID,[Copy its color],[View its icon]", MentionAvatars: "m:Ryota|thanks [picture] @Kaori", MutualGroupDMs: "p:Kaori|x:[Group chats you share: Movie night]", ShowConnections: "p:Kaori|x:[Her linked accounts]", ShowTimeoutDuration: "m:Tsubaki [in timeout, 4:12 left]|sorry", 
    TypingIndicator: "c:# general [typing…]|c:# art", TypingTweaks: "x:{Several people are typing…}[Kaori, Ryota and 2 others are typing…]", DisableCallIdle: "x:Alone in a call for 5 minutes|x:{You were disconnected}[Still connected]", SpotifyPlayer: "t:[Song name, by the artist]|x:[1:24 of 3:40]|p:you", SpotifyLyricsActivity: "p:you|x:Listening to Spotify|x:[the line being sung]|x:Song — Artist", SpotifyLyricsStatus: "p:you {away for lunch}[the line being sung]", SpotifyBrowser: "t:[Search, Queue, Friends, Kept]|c:[Kaori is hearing this: play it too]", SpotifyDiary: "x:[This week: 11.4 h]|x:[Your top song, 23×]", SpotifyNotices: "n:[A new song]|[by the artist, on the album]", SpotifyColors: "t:{your theme's colors}[the cover's colors]",
    KeepMusicPlaying: "x:Talking for a minute|x:{Spotify paused}[Spotify keeps playing]", VolumeBooster: "s:Ryota's volume|{100}[190]|u:[Quick volume 150%],[Voices in my call]",
    UserVoiceShow: "p:Ryota [in Lounge]|p:Kaori", AprilUsers: "p:Kaori [april user]", CustomShortcuts: "x:[Ctrl Alt M]|x:[Marks everything as read]", QuickSettings: "t:[Quick settings]|s:[See-through panels]|70",
    FocusMode: "x:{Servers, channels, members, }chat", YourStats: "x:[128 messages today]|x:[A streak of 9 days]", LunarPet: "b:Message #general [a small pet sits here]", AmbientSounds: "s:[Rain]|60|s:[Fire]|25", Countdowns: "x:[New Year: 5 days]", 
    BlurNSFW: "m:Ryota|{a picture}[a blurred picture, clear when you point at it]", ImageZoom: "x:{the picture}[the picture under a lens, 5×]|t:[1920 × 1080, turn, mirror, whole screen]", FixImagesQuality: "x:{A small copy of the picture}[The picture as it was sent]", ViewIcons: "u:Copy server ID,[View icon],[View banner]", ReverseImageSearch: "u:Copy image,[Search with Google],[Search with Yandex]", DirectFileDownload: "m:Ryota|notes.pdf|x:{Opens in your browser}[Saved to Downloads]", ExpressionManager: "u:Copy emoji link,[Add to my server]",
    IgnoreActivities: "x:Playing {Notepad}[nothing, it's on your list]", CustomRPC: "p:you|x:[Watching the clock]|x:[It's 9:41 PM]", GameActivityToggle: "t:Your account box [Activity on or off]", AutoDNDWhilePlaying: "x:A game is running|p:you {online}[do not disturb]", OpenInApp: "m:Ryota|open.spotify.com/…|x:{Opens in the browser}[Opens in Spotify]", AlwaysTrust: "x:{Are you sure you want to open this link?}[The link opens]"
};
export const hasPreview = (name: string) => !!P[name];

const Bits = ({ text, on }: { text: string; on: boolean; }) => <>{text.split(/(\[[^\]]*\]|\{[^}]*\})/).map((t, i) => t[0] === "[" ? on ? <mark key={i}>{t.slice(1, -1)}</mark> : null : t[0] === "{" ? on ? null : <s key={i}>{t.slice(1, -1)}</s> : t)}</>;
const left = (text: string, on: boolean) => text.replace(on ? /\{[^}]*\}/g : /\[[^\]]*\]/g, "").replace(/[[\]{}]/g, "").trim();

export function Preview({ name }: { name: string; }) {
    const [on, setOn] = useState(true), parts = P[name]?.split(/\|(?=[a-z]:)/) ?? [];
    if (!parts.length) return null;
    return (
        <section className="fp-preview" aria-label="What it looks like">
            <div className="fp-preview-top"><h4>What it looks like</h4><div className="lunar-chips" style={{ margin: 0 }}>{[true, false].map(v => <button key={`${v}`} className="lunar-chip" aria-pressed={on === v} onClick={() => setOn(v)}>{v ? "With it" : "Without it"}</button>)}</div></div>
            <div className="fp-stage">
                {parts.map((part, i) => {
                    const kind = part[0], [a = "", b = ""] = part.slice(2).split("|");
                    // A line with nothing left in it isn't there
                    if (kind !== "w" && !left(a, on) && !left(b, on) || kind === "m" && b && !left(b, on)) return null;
                    const A = <Bits text={a} on={on} />, B = <Bits text={b} on={on} />;
                    if ("mfe".includes(kind)) return <div key={i} className="fp-msg" data-frame={kind === "f" && on || undefined}><i>{a[0].toUpperCase()}</i><div><b>{A}</b><p>{B}{kind === "e" && <u data-on={on || undefined}><LunarIcon name="moon" size={18} /></u>}</p></div></div>;
                    if (kind === "p") return <div key={i} className="fp-msg"><i>{left(a, on)[0]?.toUpperCase()}</i><div><b>{A}</b></div></div>;
                    if (kind === "u") return <div key={i} className="fp-menu">{a.split(",").concat(b ? [b] : []).map(x => <span key={x} hidden={!left(x, on)}><Bits text={x} on={on} /></span>)}</div>;
                    if (kind === "s") return <div key={i} className="fp-slide">{A}<span><i style={{ width: `${Math.min(100, +left(b, on) / (name === "VolumeBooster" ? 2 : 1))}%` }} /></span><small>{left(b, on)}%</small></div>;
                    if (kind === "n") return <div key={i} className="fp-note"><b>{A}</b><small>{B}</small></div>;
                    return kind === "w" ? null : <div key={i} className={`fp-${{ c: "row", b: "box", g: "row", t: "bar", x: "text" }[kind]}`}>{A}</div>;
                })}
            </div>
        </section>
    );
}
