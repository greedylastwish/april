/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled, plugins } from "@api/PluginManager";
import { PlainSettings, Settings } from "@api/Settings";
import { missed } from "../../../../webpack/patchWebpack";

import { usual } from "./values";

export interface Finding { id: string; about: string[]; text: string; fix?: string; go?(): void; }
const get = (plugin: string, key: string) => (PlainSettings.plugins[plugin] as any)?.[key] ?? usual(plugins[plugin]?.settings?.def?.[key] ?? {});
const set = (plugin: string, key: string, v: any) => () => { (Settings.plugins[plugin] as any)[key] = v; };
const part = (id: string) => (PlainSettings.plugins.LunarPersonal as any)?.parts?.[id], extra = (id: string) => !!(PlainSettings.plugins.LunarPersonal as any)?.extras?.[id];
const noPart = (id: string) => () => { const s = Settings.plugins.LunarPersonal as any, { [id]: _, ...rest } = (PlainSettings.plugins.LunarPersonal as any).parts ?? {}; s.parts = rest; };
const noExtra = (id: string) => () => { const s = Settings.plugins.LunarPersonal as any; s.extras = { ...(PlainSettings.plugins.LunarPersonal as any).extras, [id]: false }; };

/** Things that really get in each other's way, checked against what's on right now. Each says what happens and offers one fix */
type Rule = [plugins: string[], when: () => boolean, text: string, fix?: string, go?: () => void];
const RULES: Rule[] = [
    [["ShowMeYourName", "EditUsers"], () => Object.values((get("EditUsers", "users") ?? {}) as Record<string, any>).some(u => u?.username), "Both decide what a name says. People you renamed show your name for them, and Show Me Your Name adds to it."],
    [["RoleColorEverywhere", "EditUsers"], () => Object.values((get("EditUsers", "users") ?? {}) as Record<string, any>).some(u => u?.usernameColor), "A name color you gave someone wins over their role color in most places, but not all."],
    [["TypingTweaks"], () => extra("typing"), "You hid the typing line, so Typing Tweaks has nothing to show.", "Show the typing line", noExtra("typing")],
    [["MemberCount"], () => part("members") === "none" && get("MemberCount", "memberList") !== false, "The member list is hidden, and that's where Member Count shows its numbers.", "Show the member list", noPart("members")],
    [["PlatformIndicators"], () => part("members") === "none" && !get("PlatformIndicators", "messages"), "The member list is hidden, so its device icons can't be seen.", "Show the member list", noPart("members")],
    [["Labels", "MessageFrames"], () => get("Labels", "look") !== "none" && ["mine", "pinged", "replies", "bots"].some(k => (get("MessageFrames", k) ?? "none") !== "none"), "A message with both a label and a frame shows only one of their backgrounds.", "Labels only add their name", set("Labels", "look", "none")],
    [["NotificationVolume", "OnePingPerDM"], () => get("NotificationVolume", "notificationVolume") === 0, "Discord's sounds are at zero, so One Ping Per DM can't be heard."],
    [["KeywordAlerts", "AutoDNDWhilePlaying"], () => true, "While you play, Do Not Disturb keeps Discord's own notices quiet. Alerts for your words may stay quiet too."],
    [["NoBlockedMessages", "MessageArchive"], () => true, "Messages from people you blocked aren't shown, so they may be missing from the Archive too."],
    [["ShowHiddenChannels", "HideChannels"], () => true, "Hidden channels you took out of your list stay out, even though Show Hidden Channels brings the others in."],
    [["EmojiEffects"], () => (PlainSettings.plugins.LunarPersonal as any)?.calm === true, "Calm mode is on, so emoji hold still.", "Turn calm mode off", () => { (Settings.plugins.LunarPersonal as any).calm = false; }],
    [["EmojiEffects"], () => get("EmojiEffects", "when") === "always" && get("EmojiEffects", "move") !== "none", "Every emoji on screen moves all the time. On a slow PC, pointing at them is lighter.", "Only when I point at them", set("EmojiEffects", "when", "hover")],
    [["BetterFolders"], () => get("BetterFolders", "hoverOpen") > 0 && !!get("BetterFolders", "closeOthers"), "Folders open when you point at them and close the others, so passing over the list can make it jump.", "Only open by clicking", set("BetterFolders", "hoverOpen", 0)],
    [["CustomRPC"], () => !!(PlainSettings.plugins.CustomRPC as any)?.enabled && get("CustomRPC", "rotate") > 0 && ((PlainSettings.plugins.CustomRPC as any)?.profiles?.length ?? 0) < 2, "Going through your profiles needs at least two of them."]
];
function sameKeys(): Finding[] {
    const list = (isPluginEnabled("CustomShortcuts") ? get("CustomShortcuts", "list") ?? [] : []) as { keys: string; when?: string; }[], out: Finding[] = [];
    const taken = [...isPluginEnabled("QuickJump") ? Array.from({ length: 9 }, (_, i) => [`Ctrl+Alt+${i + 1}`, "QuickJump", "Quick Jump"]) : [], ["Ctrl+Alt+Z", "", "april's undo"], ["Ctrl+Alt+Y", "", "april's redo"], ...isPluginEnabled("QuickReply") ? [["Ctrl+ArrowUp", "QuickReply", "Quick Reply"], ["Ctrl+ArrowDown", "QuickReply", "Quick Reply"]] : []];
    for (const [keys, plugin, name] of taken) if (list.some(s => s.keys === keys)) out.push({ id: `keys${keys}`, about: ["CustomShortcuts", plugin].filter(Boolean), text: `${keys} is one of your shortcuts, and ${name} uses it too. Only one of them will run.` });
    return out;
}
export function findings(): Finding[] {
    const out: Finding[] = RULES.filter(([names, when]) => names.every(n => plugins[n] && isPluginEnabled(n)) && when()).map(([about, , text, fix, go]) => ({ id: text, about, text, fix, go }));
    for (const p of Object.values(plugins)) if ((p as any).problem && isPluginEnabled(p.name)) out.unshift({ id: `bad${p.name}`, about: [p.name], text: "It ran into a problem when it started, so it isn't running. Restarting Discord may help." });
    for (const name of missed) if (plugins[name] && !plugins[name].hidden && !plugins[name].required && isPluginEnabled(name) && !(plugins[name] as any).problem) out.push({ id: `old${name}`, about: [name], text: "This version of Discord changed something it needs, so part of it may not work until april is updated." });
    return out.concat(sameKeys());
}
