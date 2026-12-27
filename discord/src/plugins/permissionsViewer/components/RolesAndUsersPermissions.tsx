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

import ErrorBoundary from "@components/ErrorBoundary";
import { Flex } from "@components/Flex";
import { CopyIdIcon, OwnerCrownIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { buildExtraRoleContextMenuItems } from "@plugins/betterRoleContext";
import { settings } from "@plugins/permissionsViewer";
import { cl, getGuildPermissionSpecMap, loadGetGuildPermissionSpecMap } from "@plugins/permissionsViewer/utils";
import { copyToClipboard } from "@utils/clipboard";
import { finds } from "@utils/lunarSearch";
import { getIntlMessage, getUniqueUsername } from "@utils/discord";
import { Guild, RenderModalProps, Role, RoleOrUserPermission, UnicodeEmoji, User } from "@vencord/discord-types";
import { PermissionOverwriteType } from "@vencord/discord-types/enums";
import { findByCodeLazy } from "@webpack";
import { ContextMenuApi, FluxDispatcher, GuildMemberStore, GuildRoleStore, i18n, Menu, Modal, openModalLazy, PermissionsBits, ScrollerThin, useEffect, useMemo, useRef, UserStore, useState, useStateFromStores } from "@webpack/common";

import { PermissionAllowedIcon, PermissionDeniedIcon } from "./icons";

type GetRoleIconData = (role: Role, size: number) => { customIconSrc?: string; unicodeEmoji?: UnicodeEmoji; };
const getRoleIconData: GetRoleIconData = findByCodeLazy("convertSurrogateToName", "customIconSrc", "unicodeEmoji");

function getRoleIconSrc(role: Role) {
    const icon = getRoleIconData(role, 20);
    if (!icon) return;

    const { customIconSrc, unicodeEmoji } = icon;
    return customIconSrc ?? unicodeEmoji?.url;
}

type State = "allowed" | "denied" | "default";
const STATES: Record<State, string> = { allowed: "Allowed", denied: "Denied", default: "Not set" };

function RolesAndUsersPermissionsComponent({ permissions, guild, modalProps, header }: { permissions: Array<RoleOrUserPermission>; guild: Guild; modalProps: RenderModalProps; header: string; }) {
    const guildPermissionSpecMap = useMemo(() => getGuildPermissionSpecMap(guild), [guild.id]);

    useStateFromStores(
        [GuildMemberStore],
        () => GuildMemberStore.getMemberIds(guild.id).length,
        [guild.id]
    );

    useEffect(() => {
        permissions.sort((a, b) => a.type - b.type);
    }, [permissions]);

    useEffect(() => {
        const usersToRequest = permissions
            .filter(p => p.type === PermissionOverwriteType.MEMBER && !GuildMemberStore.isMember(guild.id, p.id!))
            .map(({ id }) => id);

        FluxDispatcher.dispatch({
            type: "GUILD_MEMBERS_REQUEST",
            guildIds: [guild.id],
            userIds: usersToRequest
        });
    }, []);

    const [selectedItemIndex, selectItem] = useState(0);
    const selectedItem = permissions[selectedItemIndex];

    const roles = GuildRoleStore.getRolesSnapshot(guild.id);
    const [query, setQuery] = useState(""), [only, setOnly] = useState<"all" | State>("all");
    const rows = !selectedItem ? [] : Object.values(PermissionsBits).filter(bit => guildPermissionSpecMap[String(bit)]).map(bit => {
        const { permissions: all, overwriteAllow, overwriteDeny } = selectedItem, spec = guildPermissionSpecMap[String(bit)];
        // A role in a server has every permission or doesn't. In a channel, one can also be left to the roles
        const state: State = all != null ? (all & bit) === bit ? "allowed" : "denied"
            : overwriteAllow && (overwriteAllow & bit) === bit ? "allowed" : overwriteDeny && (overwriteDeny & bit) === bit ? "denied" : "default";
        const about = typeof spec.description === "function" ? i18n.intl.format(spec.description, {}) : spec.description;
        return { bit, state, title: spec.title as string, about: about as any };
    });

    return (
        <Modal
            {...modalProps}
            size="xl"
            title={`${header} Permissions`}
        >
            {!selectedItem && (
                <div className={cl("modal-no-perms")}>
                    <Paragraph size="lg">No permissions to display!</Paragraph>
                </div>
            )}

            {selectedItem && (
                <div className={cl("modal-container")}>
                    <ScrollerThin className={cl("modal-list")} orientation="auto">
                        {permissions.map((permission, index) => {
                            const user: User | undefined = UserStore.getUser(permission.id ?? "");
                            const role: Role | undefined = roles[permission.id ?? ""];
                            const roleIconSrc = role != null ? getRoleIconSrc(role) : undefined;

                            return (
                                <div
                                    key={index}
                                    className={cl("modal-list-item-btn")}
                                    onClick={() => selectItem(index)}
                                    role="button"
                                    tabIndex={0}
                                >
                                    <div
                                        className={cl("modal-list-item", { "modal-list-item-active": selectedItemIndex === index })}
                                        onContextMenu={e => {
                                            if (permission.type === PermissionOverwriteType.ROLE)
                                                ContextMenuApi.openContextMenu(e, () => (
                                                    <RoleContextMenu
                                                        guild={guild}
                                                        roleId={permission.id!}
                                                        onClose={modalProps.onClose}
                                                    />
                                                ));
                                            else if (permission.type === PermissionOverwriteType.MEMBER) {
                                                ContextMenuApi.openContextMenu(e, () => (
                                                    <UserContextMenu
                                                        userId={permission.id!}
                                                    />
                                                ));
                                            }
                                        }}
                                    >
                                        {(permission.type === PermissionOverwriteType.ROLE || permission.type === PermissionOverwriteType.OWNER) && (
                                            <span
                                                className={cl("modal-role-circle")}
                                                style={{ backgroundColor: role?.colorString ?? "var(--primary-300)" }}
                                            />
                                        )}
                                        {permission.type === PermissionOverwriteType.ROLE && roleIconSrc != null && (
                                            <img
                                                className={cl("modal-role-image")}
                                                src={roleIconSrc}
                                            />
                                        )}
                                        {permission.type === PermissionOverwriteType.MEMBER && user != null && (
                                            <img
                                                className={cl("modal-user-img")}
                                                src={user.getAvatarURL(void 0, void 0, false)}
                                            />
                                        )}
                                        <Paragraph size="md" className={cl("modal-list-item-text")}>
                                            {
                                                permission.type === PermissionOverwriteType.ROLE
                                                    ? role?.name ?? "Unknown Role"
                                                    : permission.type === PermissionOverwriteType.MEMBER
                                                        ? (user != null && getUniqueUsername(user)) ?? "Unknown User"
                                                        : (
                                                            <Flex gap="0.2em">
                                                                @owner
                                                                <OwnerCrownIcon height={18} width={18} aria-hidden="true" />
                                                            </Flex>
                                                        )
                                            }
                                        </Paragraph>
                                    </div>
                                </div>
                            );
                        })}
                    </ScrollerThin>
                    <div className={cl("modal-divider")} />
                    <ScrollerThin className={cl("modal-perms")} orientation="auto">
                        <div className={cl("tools")}>
                            <input className="lunar-input" type="search" aria-label="Find a permission" placeholder="Find a permission" value={query} onChange={e => setQuery(e.currentTarget.value)} />
                            <div className="lunar-chips">{(["all", "allowed", "denied", "default"] as const).filter(k => k === "all" || rows.some(r => r.state === k)).map(k => <button key={k} className="lunar-chip" aria-pressed={only === k} onClick={() => setOnly(k)}>{k === "all" ? "All" : STATES[k]} {k === "all" ? rows.length : rows.filter(r => r.state === k).length}</button>)}</div>
                        </div>
                        {rows.filter(r => (only === "all" || r.state === only) && (!query.trim() || finds(`${r.title} ${typeof r.about === "string" ? r.about : ""}`, query))).map(({ bit, state, title, about }) => (
                            <div key={String(bit)} className={cl("modal-perms-item")} data-state={state}>
                                <div className={cl("modal-perms-item-icon")}>
                                    {state === "allowed" ? <PermissionAllowedIcon /> : state === "denied" ? <PermissionDeniedIcon /> : <i />}
                                </div>
                                <div className={cl("what")}><Paragraph size="md">{title}</Paragraph>{about && <small>{about}</small>}</div>
                                <span>{STATES[state]}</span>
                            </div>
                        ))}
                    </ScrollerThin>
                </div>
            )}
        </Modal>
    );
}

function ViewAsRoleIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="currentColor" d="M20.7 12.7a1 1 0 0 0 0-1.4l-5-5a1 1 0 1 0-1.4 1.4l3.29 3.3H4a1 1 0 1 0 0 2h13.59l-3.3 3.3a1 1 0 0 0 1.42 1.4l5-5Z" />
        </svg>
    );
}

function RoleContextMenu({ guild, roleId, onClose }: { guild: Guild; roleId: string; onClose: () => void; }) {
    const popoutRef = useRef(null);
    const role = GuildRoleStore.getRole(guild.id, roleId);
    const { before, after } = buildExtraRoleContextMenuItems(role, guild, popoutRef);

    return (
        <Menu.Menu
            navId={cl("role-context-menu")}
            onClose={ContextMenuApi.closeContextMenu}
            aria-label="Role Options"
        >
            {before}

            <Menu.MenuItem
                id={cl("copy-role-id")}
                label={getIntlMessage("COPY_ID_ROLE")}
                icon={CopyIdIcon}
                leadingAccessory={{ type: "icon", icon: CopyIdIcon }}
                action={() => copyToClipboard(roleId)}
            />

            {after}

            {(settings.store as any).unsafeViewAsRole && (
                <Menu.MenuItem
                    id={cl("view-as-role")}
                    label={getIntlMessage("VIEW_AS_ROLE")}
                    icon={ViewAsRoleIcon}
                    leadingAccessory={{ type: "icon", icon: ViewAsRoleIcon }}
                    action={() => {
                        onClose();
                        FluxDispatcher.dispatch({
                            type: "IMPERSONATE_UPDATE",
                            guildId: guild.id,
                            data: {
                                type: "ROLES",
                                roles: {
                                    [roleId]: role
                                }
                            }
                        });
                    }}
                />
            )}
        </Menu.Menu>
    );
}

function UserContextMenu({ userId }: { userId: string; }) {
    return (
        <Menu.Menu
            navId={cl("user-context-menu")}
            onClose={ContextMenuApi.closeContextMenu}
            aria-label="User Options"
        >
            <Menu.MenuItem
                id={cl("copy-user-id")}
                label={getIntlMessage("COPY_ID_USER")}
                leadingAccessory={{ type: "icon", icon: CopyIdIcon }}
                action={() => {
                    copyToClipboard(userId);
                }}
            />
        </Menu.Menu>
    );
}

const RolesAndUsersPermissions = ErrorBoundary.wrap(RolesAndUsersPermissionsComponent);

export default function openRolesAndUsersPermissionsModal(permissions: Array<RoleOrUserPermission>, guild: Guild, header: string) {
    return openModalLazy(async () => {
        await loadGetGuildPermissionSpecMap();

        return modalProps => (
            <RolesAndUsersPermissions
                modalProps={modalProps}
                permissions={permissions}
                guild={guild}
                header={header}
            />
        );
    });
}
