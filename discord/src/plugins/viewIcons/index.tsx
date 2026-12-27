/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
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

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { ImageIcon } from "@components/Icons";
import { Devs } from "@utils/constants";
import { openImageModal } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import type { Channel, Guild, User } from "@vencord/discord-types";
import { GuildMemberStore, IconUtils, Menu, UserProfileStore, UserStore } from "@webpack/common";
import type { MouseEvent } from "react";


interface UserContextProps {
    channel: Channel;
    guildId?: string;
    user: User;
}

interface AvatarEditContextProps {
    avatarEditContextProps: {
        user: User;
        guildId?: string;
    };
}

interface GuildContextProps {
    guild?: Guild;
}

interface GroupDMContextProps {
    channel: Channel;
}

const settings = definePluginSettings({
    format: {
        type: OptionType.SELECT,
        description: "Choose the image format to use for non-animated images. Animated images will always use .webp",
        options: [
            {
                label: "webp",
                value: "webp",
                default: true
            },
            {
                label: "png",
                value: "png",
            },
            {
                label: "jpg",
                value: "jpg",
            }
        ]
    },
    imgSize: {
        type: OptionType.SELECT,
        displayName: "Image Size",
        description: "The image size to use",
        options: ["128", "256", "512", "1024", "2048", "4096"].map(n => ({ label: n, value: n, default: n === "1024" }))
    }
});

const openAvatar = (url: string, event?: MouseEvent) => openImage({ url, width: 512, height: 512, event });
const openBanner = (url: string, event?: MouseEvent) => openImage({ url, width: 1024, event });

/** Your own pictures, and ones you just picked that aren't saved yet. Clicking those is how Discord lets you change them */
function isMine(url: unknown) {
    if (typeof url !== "string") return true;
    const me = UserStore.getCurrentUser()?.id;
    return /^(?:blob|data):/.test(url) || !!me && url.includes(`/${me}/`);
}
/** Whether this is the profile you're editing in Discord's settings */
const isEditing = (event?: MouseEvent) => !!(event?.currentTarget as Element | undefined)?.closest?.('[data-lunar-settings], [class*="profileCustomization"], [class*="customizationSection"], [class*="bannerUploader"]');

interface OpenImageProps {
    url: string;
    width: number;
    height?: number;
    event?: MouseEvent;
}

function openImage({ url, width, height, event }: OpenImageProps) {
    event?.stopPropagation();
    const u = new URL(url, window.location.href);

    const format = url.startsWith("/")
        ? "png"
        : u.searchParams.get("animated") === "true"
            ? "webp"
            : settings.store.format;

    u.searchParams.set("size", settings.store.imgSize);
    u.pathname = u.pathname.replace(/\.(png|jpe?g|webp)$/, `.${format}`);
    url = u.toString();

    u.searchParams.set("size", "4096");
    const original = u.toString();

    openImageModal({
        url,
        original,
        width,
        height
    });
}

const UserContext: NavContextMenuPatchCallback = (children, { user, guildId }: UserContextProps) => {
    if (!user) return;
    const memberAvatar = GuildMemberStore.getMember(guildId!, user.id)?.avatar || null;

    const avatarDecoration = user.avatarDecorationData ?? user.avatarDecoration;
    const banner = (UserProfileStore.getUserProfile(user.id) as any)?.banner;

    children.splice(-1, 0, (
        <Menu.MenuGroup>
            {banner && (
                <Menu.MenuItem
                    id="view-user-banner"
                    label="View Banner"
                    action={() => openBanner(`https://cdn.discordapp.com/banners/${user.id}/${banner}.${banner.startsWith("a_") ? "gif" : "png"}?size=1024`)}
                    icon={ImageIcon}
                    leadingAccessory={{ type: "icon", icon: ImageIcon }}
                />
            )}
            <Menu.MenuItem
                id="view-avatar"
                label="View Avatar"
                action={() => openAvatar(IconUtils.getUserAvatarURL(user, true))}
                icon={ImageIcon}
                leadingAccessory={{ type: "icon", icon: ImageIcon }}
            />
            {memberAvatar && (
                <Menu.MenuItem
                    id="view-server-avatar"
                    label="View Server Avatar"
                    action={() => openAvatar(IconUtils.getGuildMemberAvatarURLSimple({
                        userId: user.id,
                        avatar: memberAvatar,
                        guildId: guildId!,
                        canAnimate: true
                    }))}
                    icon={ImageIcon}
                    leadingAccessory={{ type: "icon", icon: ImageIcon }}
                />
            )}
            {avatarDecoration && (
                <Menu.MenuItem
                    id="view-avatar-decoration"
                    label="View Avatar Decoration"
                    action={() => openAvatar(IconUtils.getAvatarDecorationURL({
                        avatarDecoration,
                        size: 1024,
                        canAnimate: true
                    })!)}
                    icon={ImageIcon}
                    leadingAccessory={{ type: "icon", icon: ImageIcon }}
                />
            )}
        </Menu.MenuGroup>
    ));
};

const AvatarEditContext: NavContextMenuPatchCallback = (children, { avatarEditContextProps }: AvatarEditContextProps) => {
    if (!avatarEditContextProps) return;
    const { user, guildId } = avatarEditContextProps;

    const memberAvatar = GuildMemberStore.getMember(guildId!, user.id)?.avatar || null;

    const avatarDecoration = user.avatarDecorationData ?? user.avatarDecoration;

    children.push(
        <Menu.MenuGroup>
            <Menu.MenuItem
                id="view-avatar"
                label="View Avatar"
                action={() => openAvatar(IconUtils.getUserAvatarURL(user, true))}
            />
            {memberAvatar && (
                <Menu.MenuItem
                    id="view-server-avatar"
                    label="View Server Avatar"
                    action={() => openAvatar(IconUtils.getGuildMemberAvatarURLSimple({
                        userId: user.id,
                        avatar: memberAvatar,
                        guildId: guildId!,
                        canAnimate: true
                    }))}
                />
            )}
            {avatarDecoration && (
                <Menu.MenuItem
                    id="view-avatar-decoration"
                    label="View Avatar Decoration"
                    action={() => openAvatar(IconUtils.getAvatarDecorationURL({
                        avatarDecoration,
                        size: 1024,
                        canAnimate: true
                    })!)}
                />
            )}
        </Menu.MenuGroup>
    );
};

const GuildContext: NavContextMenuPatchCallback = (children, { guild }: GuildContextProps) => {
    if (!guild) return;

    const { id, icon, banner } = guild;
    if (!banner && !icon) return;

    children.splice(-1, 0, (
        <Menu.MenuGroup>
            {icon ? (
                <Menu.MenuItem
                    id="view-icon"
                    label="View Icon"
                    action={() =>
                        openAvatar(IconUtils.getGuildIconURL({
                            id,
                            icon,
                            canAnimate: true
                        })!)
                    }
                    icon={ImageIcon}
                    leadingAccessory={{ type: "icon", icon: ImageIcon }}
                />
            ) : null}
            {banner ? (
                <Menu.MenuItem
                    id="view-banner"
                    label="View Banner"
                    action={() =>
                        openBanner(IconUtils.getGuildBannerURL(guild, true)!)
                    }
                    icon={ImageIcon}
                    leadingAccessory={{ type: "icon", icon: ImageIcon }}
                />
            ) : null}
        </Menu.MenuGroup>
    ));
};

const GroupDMContext: NavContextMenuPatchCallback = (children, { channel }: GroupDMContextProps) => {
    if (!channel) return;

    children.splice(-1, 0, (
        <Menu.MenuGroup>
            <Menu.MenuItem
                id="view-group-channel-icon"
                label="View Icon"
                action={() =>
                    openAvatar(IconUtils.getChannelIconURL(channel)!)
                }
                icon={ImageIcon}
                leadingAccessory={{ type: "icon", icon: ImageIcon }}
            />
        </Menu.MenuGroup>
    ));
};

export default definePlugin({
    name: "ViewIcons",
    authors: [Devs.Ven, Devs.TheKodeToad, Devs.Nuckyz, Devs.nyx],
    description: "Makes avatars and banners in user profiles clickable, adds View Icon/Banner/Avatar Decoration entries in the user, server and group channel context menu.",
    tags: ["Media", "Servers", "Appearance"],
    searchTerms: ["ImageUtilities"],
    dependencies: ["DynamicImageModalAPI"],

    settings,

    openAvatar,
    openBanner,

    /** Someone else's banner opens full size. Yours is left to Discord, so the button to change it works */
    clickBanner(url: string, event: MouseEvent) {
        if (!isMine(url) && !isEditing(event)) openBanner(url, event);
    },
    bannerPointer: (url: unknown) => url != null && !isMine(url) ? "pointer" : void 0,
    /** The same for profile pictures */
    clickAvatar: (usual: any, url: string) => isMine(url) ? usual : usual && openAvatar.bind(undefined, url),

    contextMenus: {
        "user-context": UserContext,
        "avatar-edit-context": AvatarEditContext,
        "guild-context": GuildContext,
        "gdm-context": GroupDMContext
    },

    patches: [
        // Avatar component used in User DMs "User Profile" popup in the right and User Profile Modal pfp
        {
            find: "return{avatarProps:{",
            replacement: {
                match: /(?<=onClick:.{0,30}?)null!=(\i)(?=.{0,200}children:.{0,50}...(\i),imageClassName:)/,
                replace: "null!=($1=$self.clickAvatar($1,$2.src))",
            }
        },
        // Avatar editor context used in the Profile Editor. This passes user & guildId to the context
        {
            find: '"avatar-edit-context"',
            replacement: {
                match: /renderPopout:\i=>.{0,50}?items:\i(?=,onMenuClose:)/,
                replace: "$&,avatarEditContextProps:arguments[0]"
            }
        },
        // Banners
        {
            find: '"--custom-cutout-radius":',
            replacement: {
                match: /style:{(?=\.\.\.\i,backgroundImage:null!=(\i).{0,20}?\?`url\(\$\{\1\}\)`)/,
                replace: (_, bannerSrc) => `onClick:vcEvent=>${bannerSrc}!=null&&$self.clickBanner(${bannerSrc},vcEvent),style:{cursor:$self.bannerPointer(${bannerSrc}),`
            }
        },
        // Group DMs top small & large icon
        {
            find: '["aria-hidden"],"aria-label":',
            replacement: {
                match: /null==\i\.icon\?.+?src:(\(0,\i\.\i\).+?\))(?=[,}])/,
                // We have to check that icon is not an unread GDM in the server bar
                replace: (m, iconUrl) => `${m},onClick:vcEvent=>arguments[0]?.size!=="SIZE_40"&&$self.openAvatar(${iconUrl},vcEvent)`
            }
        },
        // User DMs top small icon
        {
            find: ".channel.getRecipientId(),",
            replacement: {
                match: /(?=,src:(\i.getAvatarURL\(.+?[)]))/,
                replace: (_, avatarUrl) => `,onClick:vcEvent=>$self.openAvatar(${avatarUrl},vcEvent)`
            }
        },
        // User Dms top large icon
        {
            find: ".EMPTY_GROUP_DM)",
            replacement: {
                match: /(?<=SIZE_80,)(?=src:(.+?\))[,}])/,
                replace: (_, avatarUrl) => `onClick:vcEvent=>$self.openAvatar(${avatarUrl},vcEvent),`
            }
        }
    ]
});
