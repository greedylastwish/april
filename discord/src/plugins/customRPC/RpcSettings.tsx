/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./settings.css";

import { isPluginEnabled } from "@api/PluginManager";
import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import { Card } from "@components/Card";
import { Divider } from "@components/Divider";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { PlusIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { resolveError } from "@components/settings/tabs/plugins/components/Common";
import { debounce } from "@shared/debounce";
import { classNameFactory } from "@utils/css";
import { confirmAction } from "@utils/discord";
import { ActivityType } from "@vencord/discord-types/enums";
import { copyToClipboard } from "@utils/clipboard";
import { Select, showToast, TextInput, useState } from "@webpack/common";

import CustomRPCPlugin, { ActivityConfig, ActivityPreview, RpcProfile, selectedProfile, selectProfile, setRpc, settings, TimestampMode } from ".";

const cl = classNameFactory("vc-customRPC-settings-");

type SettingsKey = keyof ActivityConfig;

interface TextOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    transform?: (value: string) => T;
    isValid?: (value: T) => true | string;
}

interface SelectOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    options: { label: string; value: T; default?: boolean; }[];
}

const makeValidator = (maxLength: number, isRequired = false) => (value: string) => {
    if (isRequired && !value) return "This field is required.";
    if (value.length > maxLength) return `Must be not longer than ${maxLength} characters.`;
    return true;
};

const maxLength128 = makeValidator(128);

function isAppIdValid(value: string) {
    if (value && !/^\d{16,21}$/.test(value)) {
        return "Must be a valid Discord ID.";
    }
    return true;
}

const updateRPC = debounce(() => {
    if (isPluginEnabled(CustomRPCPlugin.name)) {
        setRpc();
    }
});

function editProfile(changes: Partial<RpcProfile>) {
    const selected = selectedProfile()!;
    settings.store.profiles = settings.plain.profiles!.map(profile =>
        profile.id === selected.id ? { ...profile, ...changes } : profile
    );
    updateRPC();
}

function isStreamLinkValid(value: string) {
    if (!/https?:\/\/(www\.)?(twitch\.tv|youtube\.com)\/\w+/.test(value)) return "Streaming link must be a valid URL.";
    if (value && value.length > 512) return "Streaming link must be not longer than 512 characters.";
    return true;
}

function parseNumber(value: string) {
    return value ? parseInt(value, 10) : 0;
}

function isNumberValid(value: number) {
    if (isNaN(value)) return "Must be a number.";
    if (value < 0) return "Must be a positive number.";
    return true;
}

function isUrlValid(value: string) {
    if (value && !/^https?:\/\/.+/.test(value)) return "Must be a valid URL.";
    return true;
}

function isImageKeyValid(value: string) {
    if (/https?:\/\/(cdn|media)\.discordapp\.(com|net)\//.test(value)) return "Don't use a Discord link. Use an Imgur image link instead.";
    if (/https?:\/\/(?!i\.)?imgur\.com\//.test(value)) return "Imgur link must be a direct link to the image (e.g. https://i.imgur.com/...). Right click the image and click 'Copy image address'";
    if (/https?:\/\/(?!media\.)?tenor\.com\//.test(value)) return "Tenor link must be a direct link to the image (e.g. https://media.tenor.com/...). Right click the GIF and click 'Copy image address'";
    return true;
}

function PairSetting<T>(props: { data: [TextOption<T>, TextOption<T>]; }) {
    const [left, right] = props.data;

    return (
        <div className={cl("pair")}>
            <SingleSetting {...left} />
            <SingleSetting {...right} />
        </div>
    );
}

function SingleSetting<T>({ settingsKey, label, disabled, isValid, transform }: TextOption<T>) {
    const [state, setState] = useState(selectedProfile()![settingsKey] ?? "");
    const [error, setError] = useState<string | null>(null);

    function handleChange(newValue: any) {
        if (transform) newValue = transform(newValue);

        const valid = isValid?.(newValue) ?? true;

        setState(newValue);
        setError(resolveError(valid));

        if (valid === true) {
            editProfile({ [settingsKey]: newValue });
        }
    }

    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <TextInput
                type="text"
                placeholder={"Enter a value"}
                value={state}
                onChange={handleChange}
                disabled={disabled}
            />
            {error && <Paragraph className={cl("error")}>{error}</Paragraph>}
        </div>
    );
}

function SelectSetting<T>({ settingsKey, label, options, disabled }: SelectOption<T>) {
    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <Select
                placeholder={"Select an option"}
                options={options}
                maxVisibleItems={5}
                closeOnSelect={true}
                select={v => {
                    editProfile({ [settingsKey]: v });
                }}
                isSelected={v => v === selectedProfile()![settingsKey]}
                serialize={v => String(v)}
                isDisabled={disabled}
            />
        </div>
    );
}

const IDEAS: [string, Partial<RpcProfile>][] = [
    ["Playing", { type: ActivityType.PLAYING, appName: "Something good", details: "Main menu", timestampMode: TimestampMode.NOW }], ["Listening", { type: ActivityType.LISTENING, appName: "My playlist", details: "Song title", state: "Artist" }],
    ["Watching", { type: ActivityType.WATCHING, appName: "Anime", details: "Episode 1", timestampMode: TimestampMode.NOW }], ["Working", { type: ActivityType.PLAYING, appName: "Work", details: "Busy until later", state: "It's {time} here" }],
    ["Studying", { type: ActivityType.PLAYING, appName: "Studying", details: "Do not disturb", timestampMode: TimestampMode.NOW }], ["Asleep", { type: ActivityType.PLAYING, appName: "Asleep", details: "Back in the morning" }], ["My clock", { type: ActivityType.WATCHING, appName: "the clock", details: "{day}, {date}", state: "{time}" }]
];
const TEXTS = ["label", "appID", "appName", "details", "detailsURL", "state", "stateURL", "streamLink", "imageBig", "imageBigURL", "imageBigTooltip", "imageSmall", "imageSmallURL", "imageSmallTooltip", "buttonOneText", "buttonOneURL", "buttonTwoText", "buttonTwoURL"], NUMBERS = ["type", "timestampMode", "startTime", "endTime", "partySize", "partyMaxSize"];
/** Only the fields a profile has, and only as the kind of thing they are. Links have to be web links */
function readCode(text: string): Partial<RpcProfile> | undefined {
    try {
        const got = JSON.parse(decodeURIComponent(escape(atob(text.trim().replace(/^(?:APRIL|FATAL)RPC:/, ""))))), out: any = {};
        if (!/^(?:APRIL|FATAL)RPC:/.test(text.trim()) || !got || typeof got !== "object") return;
        for (const k of TEXTS) if (typeof got[k] === "string" && got[k].length < 513 && (!/URL$|Link$/.test(k) || isUrlValid(got[k]) === true)) out[k] = got[k];
        for (const k of NUMBERS) if (typeof got[k] === "number" && Number.isFinite(got[k])) out[k] = got[k];
        if (out.appID && isAppIdValid(out.appID) !== true) delete out.appID;
        return out.appName ? { label: "From a code", ...out } : undefined;
    } catch { /* Not a code */ }
}
/** A date and time box instead of a long number */
function When({ settingsKey, label, disabled }: { settingsKey: "startTime" | "endTime"; label: string; disabled: boolean; }) {
    const at = selectedProfile()![settingsKey], d = at ? new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";
    return <div className={cl("single", { disabled })}><Heading>{label}</Heading><input className="lunar-input" type="datetime-local" aria-label={label} disabled={disabled} value={d} onChange={e => editProfile({ [settingsKey]: e.currentTarget.value ? new Date(e.currentTarget.value).getTime() : 0 })} /></div>;
}

export function RPCSettings() {
    const { profiles = [] } = settings.use(["profiles", "selectedProfileId"]);
    const profile = selectedProfile();

    function addProfile() {
        const id = crypto.randomUUID();
        const newProfile = { id, label: "New profile" };
        settings.store.profiles = [...(settings.plain.profiles ?? []), newProfile];
        selectProfile(id);
    }

    function deleteProfile(target: RpcProfile) {
        confirmAction({
            title: "Delete profile",
            subtitle: `Delete "${target.label}"?`,
            confirmText: "Delete",
            onConfirm() {
                settings.store.profiles = settings.plain.profiles!.filter(p => p.id !== target.id);
                selectProfile(selectedProfile()?.id);
            }
        });
    }

    const [code, setCode] = useState("");
    const add = (p: Partial<RpcProfile>) => { const id = crypto.randomUUID(); settings.store.profiles = [...(settings.plain.profiles ?? []), { label: "New profile", ...p, id }]; selectProfile(id); };
    return (
        <div className={cl("root")}>
            <Heading>Start from an idea</Heading>
            <div className="lunar-chips" style={{ margin: 0 }}>{IDEAS.map(([label, p]) => <button key={label} className="lunar-chip" onClick={() => add({ label, ...p })}>{label}</button>)}</div>
            <Heading>Profile</Heading>
            <Select
                placeholder="Select a profile"
                options={[
                    ...profiles.map(p => ({ label: p.label || "Unnamed profile", value: p.id })),
                    { label: "Add profile", value: "add" }
                ]}
                renderOptionLabel={({ label, value }) => value === "add"
                    ? <Flex alignItems="center" gap=".5em"><PlusIcon width={16} height={16} />{label}</Flex>
                    : label
                }
                select={id => {
                    if (id === "add") {
                        addProfile();
                    } else {
                        selectProfile(id);
                    }
                }}
                isSelected={id => id === profile?.id}
                serialize={id => id}
                closeOnSelect
            />
            <div className="lunar-wall-link"><input className="lunar-input" aria-label="Profile code" placeholder="Paste a profile code" value={code} onChange={e => setCode(e.currentTarget.value)} /><button className="lunar-button" disabled={!code.trim()} onClick={() => { const p = readCode(code); if (!p) return showToast({ text: "That isn't a Custom RPC code", variant: "critical" }); add(p); setCode(""); }}>Add</button></div>
            {profile && (
                <Card key={profile.id} className={cl("root")} defaultPadding>
                    <Heading>Profile name</Heading>
                    <TextInput value={profile.label} onChange={label => editProfile({ label })} />

                    <ErrorBoundary noop><ActivityPreview profile={profile} /></ErrorBoundary>
                    <ActivityEditor profile={profile} />

                    <Paragraph>Words in braces fill themselves in: {"{time} {date} {day} {servers} {friends} {name}"}.</Paragraph>
                    <div className="lunar-chips" style={{ margin: 0 }}>
                        <button className="lunar-chip" onClick={() => { const { id, ...rest } = profile; add({ ...rest, label: `${profile.label} copy` }); }}>Duplicate</button>
                        <button className="lunar-chip" onClick={() => { const { id, ...rest } = profile; copyToClipboard(`APRILRPC:${btoa(unescape(encodeURIComponent(JSON.stringify(rest))))}`); showToast({ text: "Copied. Anyone with april can add it", variant: "success" }); }}>Copy as a code</button>
                    </div>
                    <Button variant="dangerSecondary" onClick={() => deleteProfile(profile)}>
                        Delete profile
                    </Button>
                </Card>
            )}
        </div>
    );
}

function ActivityEditor({ profile: s }: { profile: RpcProfile; }) {
    return (
        <div className={cl("root")}>
            <SelectSetting
                settingsKey="type"
                label="Kind"
                options={[
                    {
                        label: "Playing",
                        value: ActivityType.PLAYING,
                        default: true
                    },
                    {
                        label: "Streaming",
                        value: ActivityType.STREAMING
                    },
                    {
                        label: "Listening",
                        value: ActivityType.LISTENING
                    },
                    {
                        label: "Watching",
                        value: ActivityType.WATCHING
                    },
                    {
                        label: "Competing",
                        value: ActivityType.COMPETING
                    }
                ]}
            />

            <PairSetting data={[
                { settingsKey: "appID", label: "Application ID (optional)", isValid: isAppIdValid },
                { settingsKey: "appName", label: "Name", isValid: makeValidator(128, true) },
            ]} />

            <PairSetting data={[
                { settingsKey: "details", label: "First line", isValid: maxLength128 },
                { settingsKey: "detailsURL", label: "First line opens", isValid: isUrlValid },
            ]} />

            <PairSetting data={[
                { settingsKey: "state", label: "Second line", isValid: maxLength128 },
                { settingsKey: "stateURL", label: "Second line opens", isValid: isUrlValid },
            ]} />

            <SingleSetting
                settingsKey="streamLink"
                label="Stream Link (Twitch or YouTube, only if activity type is Streaming)"
                disabled={s.type !== ActivityType.STREAMING}
                isValid={isStreamLinkValid}
            />

            <PairSetting data={[
                {
                    settingsKey: "partySize",
                    label: "Party Size",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
                {
                    settingsKey: "partyMaxSize",
                    label: "Maximum Party Size",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
            ]} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "imageBig", label: "Large Image URL/Key", isValid: isImageKeyValid },
                { settingsKey: "imageBigTooltip", label: "Large Image Text", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageBigURL" label="Large Image clickable URL" isValid={isUrlValid} />

            <PairSetting data={[
                { settingsKey: "imageSmall", label: "Small Image URL/Key", isValid: isImageKeyValid },
                { settingsKey: "imageSmallTooltip", label: "Small Image Text", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageSmallURL" label="Small Image clickable URL" isValid={isUrlValid} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "buttonOneText", label: "Button1 Text", isValid: makeValidator(31) },
                { settingsKey: "buttonOneURL", label: "Button1 URL", isValid: isUrlValid },
            ]} />
            <PairSetting data={[
                { settingsKey: "buttonTwoText", label: "Button2 Text", isValid: makeValidator(31) },
                { settingsKey: "buttonTwoURL", label: "Button2 URL", isValid: isUrlValid },
            ]} />

            <Divider />

            <SelectSetting
                settingsKey="timestampMode"
                label="Timer"
                options={[
                    {
                        label: "None",
                        value: TimestampMode.NONE,
                        default: true
                    },
                    {
                        label: "Since now",
                        value: TimestampMode.NOW
                    },
                    {
                        label: "Your local time",
                        value: TimestampMode.TIME
                    },
                    {
                        label: "Custom",
                        value: TimestampMode.CUSTOM
                    }
                ]}
            />

            {s.timestampMode === TimestampMode.CUSTOM && <div className={cl("pair")}><When settingsKey="startTime" label="Counts up from" disabled={false} /><When settingsKey="endTime" label="Counts down to" disabled={false} /></div>}
        </div>
    );
}
