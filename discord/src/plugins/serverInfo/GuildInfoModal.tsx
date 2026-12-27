/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { classNameFactory } from "@utils/css";
import { getGuildAcronym, openImageModal } from "@utils/discord";
import { classes } from "@utils/misc";
import { useAwaiter } from "@utils/react";
import { LunarIcon } from "@components/lunar/icons";
import { copyToClipboard } from "@utils/clipboard";
import { Guild, RenderModalProps, User } from "@vencord/discord-types";
import { findCssClassesLazy } from "@webpack";
import { EmojiStore, FluxDispatcher, GuildChannelStore, GuildMemberStore, GuildRoleStore, IconUtils, Modal, openModal, Parser, RelationshipStore, SnowflakeUtils, StickersStore, TabBar, Timestamp, useEffect, useRef, UserUtils, useState, useStateFromStores } from "@webpack/common";

import { UserRow } from "./UserRow";

const IconClasses = findCssClassesLazy("icon", "acronym", "childWrapper");

const cl = classNameFactory("vc-gp-");

export function openGuildInfoModal(guild: Guild) {
    openModal(props => <GuildInfoModal guild={guild} modalProps={props} />);
}

const enum Tabs {
    ServerInfo,
    Friends,
    BlockedUsers,
    IgnoredUsers
}

interface GuildProps {
    guild: Guild;
}

interface RelationshipProps extends GuildProps {
    setCount(count: number): void;
}

const fetched = {
    friends: false,
    blocked: false,
    ignored: false
};

function renderTimestamp(timestamp: number) {
    return (
        <Timestamp timestamp={new Date(timestamp)} />
    );
}

function GuildInfoModal({ guild, modalProps }: GuildProps & { modalProps: RenderModalProps; }) {
    const [friendCount, setFriendCount] = useState<number>();
    const [blockedCount, setBlockedCount] = useState<number>();
    const [ignoredCount, setIgnoredCount] = useState<number>();

    useEffect(() => {
        fetched.friends = false;
        fetched.blocked = false;
        fetched.ignored = false;
    }, []);

    const [currentTab, setCurrentTab] = useState(Tabs.ServerInfo);
    const scrollerRef = useRef<HTMLDivElement>(null);

    const bannerUrl = guild.banner && IconUtils.getGuildBannerURL(guild, true)!.replace(/\?size=\d+$/, "?size=1024");

    const iconUrl = guild.icon && IconUtils.getGuildIconURL({
        id: guild.id,
        icon: guild.icon,
        canAnimate: true,
        size: 512
    });

    return (
        <Modal
            {...modalProps}
            size="lg"
            title={
                <div className={cl("header")}>
                    {iconUrl
                        ? <img
                            className={cl("icon")}
                            src={iconUrl}
                            alt=""
                            onClick={() => openImageModal({
                                url: iconUrl,
                                height: 512,
                                width: 512,
                            })}
                        />
                        : <div aria-hidden className={classes(IconClasses.childWrapper, IconClasses.acronym)}>{getGuildAcronym(guild)}</div>
                    }

                    <div className={cl("name-and-description")}>
                        <Heading className={cl("name")}>{guild.name}</Heading>
                        {guild.description && <Paragraph>{guild.description}</Paragraph>}
                    </div>
                </div>
            }
            scrollerRef={scrollerRef}
            input={
                <TabBar
                    type="top"
                    look="brand"
                    className={cl("tab-bar")}
                    selectedItem={currentTab}
                    onItemSelect={tab => {
                        setCurrentTab(tab);
                        scrollerRef.current?.scrollTo({ top: 0 });
                    }}
                >
                    <TabBar.Item
                        className={cl("tab", { selected: currentTab === Tabs.ServerInfo })}
                        id={Tabs.ServerInfo}
                    >
                        Server Info
                    </TabBar.Item>
                    <TabBar.Item
                        className={cl("tab", { selected: currentTab === Tabs.Friends })}
                        id={Tabs.Friends}
                    >
                        Friends{friendCount !== undefined ? ` (${friendCount})` : ""}
                    </TabBar.Item>
                    <TabBar.Item
                        className={cl("tab", { selected: currentTab === Tabs.BlockedUsers })}
                        id={Tabs.BlockedUsers}
                    >
                        Blocked Users{blockedCount !== undefined ? ` (${blockedCount})` : ""}
                    </TabBar.Item>
                    <TabBar.Item
                        className={cl("tab", { selected: currentTab === Tabs.IgnoredUsers })}
                        id={Tabs.IgnoredUsers}
                    >
                        Ignored Users{ignoredCount !== undefined ? ` (${ignoredCount})` : ""}
                    </TabBar.Item>
                </TabBar>
            }
        >
            {bannerUrl && currentTab === Tabs.ServerInfo && (
                <img
                    className={cl("banner")}
                    src={bannerUrl}
                    alt=""
                    onClick={() => openImageModal({
                        url: bannerUrl,
                        width: 1024
                    })}
                />
            )}

            <div className={cl("tab-content")}>
                {currentTab === Tabs.ServerInfo && <ServerInfoTab guild={guild} />}
                {currentTab === Tabs.Friends && <FriendsTab guild={guild} setCount={setFriendCount} />}
                {currentTab === Tabs.BlockedUsers && <BlockedUsersTab guild={guild} setCount={setBlockedCount} />}
                {currentTab === Tabs.IgnoredUsers && <IgnoredUserTab guild={guild} setCount={setIgnoredCount} />}
            </div>
        </Modal>
    );
}


function Owner(guildId: string, owner: User) {
    const ownerAvatarUrl = owner.getAvatarURL(guildId, undefined, true);

    return (
        <div className={cl("owner")}>
            <img
                className={cl("owner-avatar")}
                src={ownerAvatarUrl}
                alt=""
                onClick={() => openImageModal({
                    url: ownerAvatarUrl,
                    height: 512,
                    width: 512
                })}
            />
            {Parser.parse(`<@${owner.id}>`)}
        </div>
    );
}

function ServerInfoTab({ guild }: GuildProps) {
    const [owner] = useAwaiter(() => UserUtils.getUser(guild.ownerId), {
        deps: [guild.ownerId],
        fallbackValue: null
    });

    const channels = GuildChannelStore.getChannels(guild.id) as any, all = [...channels?.SELECTABLE ?? [], ...channels?.VOCAL ?? []].map((c: any) => c.channel);
    const kind = (...types: number[]) => all.filter(c => types.includes(c?.type)).length;
    const roles = GuildRoleStore.getSortedRoles(guild.id).length - 1;
    const emoji = Object.values((EmojiStore as any).getGuilds?.()?.[guild.id]?.emojis ?? {}).length, stickers = StickersStore.getStickersByGuildId(guild.id)?.length ?? 0;
    const has = [...guild.features ?? []].map(f => FEATURES[f]).filter(Boolean);
    const level = guild.verificationLevel;
    const row = (name: string, value: any, about?: string) => value !== undefined && value !== "" && <div className={cl("row")} key={name}><span>{name}{about && <small>{about}</small>}</span><b>{value}</b></div>;
    const part = (icon: string, name: string, children: any) => <section className={cl("part")} key={name}><h4><LunarIcon name={icon} size={18} />{name}</h4>{children}</section>;

    return (
        <div className={cl("parts")}>
            {part("info", "About", <>
                {row("Owner", owner ? Owner(guild.id, owner) : "Loading…")}
                {row("Made on", renderTimestamp(SnowflakeUtils.extractTimestamp(guild.id)))}
                {row("You joined", guild.joinedAt ? renderTimestamp(guild.joinedAt.getTime()) : "You're only visiting")}
                {row("Language", guild.preferredLocale || "Not set")}
                {!!guild.vanityURLCode && row("Invite", <button className="lunar-mini" onClick={() => copyToClipboard(`https://discord.gg/${guild.vanityURLCode}`)}>discord.gg/{guild.vanityURLCode}, copy</button>)}
                {row("Server ID", <button className="lunar-mini" onClick={() => copyToClipboard(guild.id)}>Copy</button>)}
            </>)}
            {part("chart", "What's in it", <>
                {row("Text channels", kind(0, 5) || "None you can see")}
                {!!kind(2, 13) && row("Voice channels", kind(2, 13))}
                {!!kind(15, 16) && row("Forums", kind(15, 16))}
                {row("Roles", roles)}
                {!!emoji && row("Emoji", emoji)}
                {!!stickers && row("Stickers", stickers)}
            </>)}
            {part("shield", "Safety", <>
                {row("Verification", ["None", "Low", "Medium", "High", "Highest"][level] || "Unknown", ["Anyone can write", "Needs an email address", "On Discord for 5 minutes", "In the server for 10 minutes", "Needs a phone number"][level])}
                {row("Two-factor for moderators", guild.mfaLevel ? "Needed" : "Not needed")}
            </>)}
            {part("sparkle", "Boosts", <>
                {row("Boosts", guild.premiumSubscriberCount ?? 0)}
                {row("Level", guild.premiumTier ?? 0)}
            </>)}
            {!!has.length && <details className={cl("part")}><summary><h4><LunarIcon name="puzzle" size={18} />What it can do</h4><LunarIcon name="chevron" size={18} /></summary><ul>{has.map(f => <li key={f}>{f}</li>)}</ul></details>}
        </div>
    );
}
/** Discord's names for what a server has, in plain words */
const FEATURES: Record<string, string> = {
    ANIMATED_BANNER: "Moving banner", ANIMATED_ICON: "Moving icon", BANNER: "Banner", COMMUNITY: "Community server", DISCOVERABLE: "Listed in Discover", INVITE_SPLASH: "Picture behind invites", NEWS: "Announcement channels", PARTNERED: "Discord partner", VERIFIED: "Verified",
    PREVIEW_ENABLED: "Can be looked at before joining", ROLE_ICONS: "Role icons", VANITY_URL: "Its own invite link", VIP_REGIONS: "Better voice quality", WELCOME_SCREEN_ENABLED: "Welcome screen", MEMBER_VERIFICATION_GATE_ENABLED: "Rules to accept first", MONETIZATION_ENABLED: "Paid roles", GUILD_TAGS: "Server tag", SOUNDBOARD: "Soundboard", INVITES_DISABLED: "Invites are paused right now"
};

function FriendsTab({ guild, setCount }: RelationshipProps) {
    return UserList("friends", guild, RelationshipStore.getFriendIDs(), setCount);
}

function BlockedUsersTab({ guild, setCount }: RelationshipProps) {
    const blockedIds = RelationshipStore.getBlockedIDs();
    return UserList("blocked", guild, blockedIds, setCount);
}

function IgnoredUserTab({ guild, setCount }: RelationshipProps) {
    const ignoredIds = RelationshipStore.getIgnoredIDs();
    return UserList("ignored", guild, ignoredIds, setCount);
}

function UserList(type: "friends" | "blocked" | "ignored", guild: Guild, ids: string[], setCount: (count: number) => void) {
    const missing = [] as string[];
    const members = [] as string[];

    for (const id of ids) {
        if (GuildMemberStore.isMember(guild.id, id))
            members.push(id);
        else
            missing.push(id);
    }

    // Used for side effects (rerender on member request success)
    useStateFromStores(
        [GuildMemberStore],
        () => GuildMemberStore.getMemberIds(guild.id).length,
        [guild.id]
    );

    useEffect(() => {
        if (!fetched[type] && missing.length) {
            fetched[type] = true;
            FluxDispatcher.dispatch({
                type: "GUILD_MEMBERS_REQUEST",
                guildIds: [guild.id],
                userIds: missing
            });
        }
    }, []);

    useEffect(() => setCount(members.length), [members.length]);

    return members.map(id => <UserRow key={id} id={id} guildId={guild.id} />);
}
