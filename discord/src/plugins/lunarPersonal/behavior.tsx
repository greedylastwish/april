/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { Settings, useSettings } from "@api/Settings";
import { FormSwitch } from "@components/FormSwitch";
import { Range } from "@components/lunar/colors";
import { BuiltIn } from "@components/lunar/extras";
import { LunarIcon } from "@components/lunar/icons";
import { Picker } from "@components/lunar/picker";
import { Version } from "@components/lunar/version";
import { WindowsMaterialSettings } from "@components/settings/tabs/vencord/WindowsMaterialSettings";
import NoTrack from "@plugins/_core/noTrack";
import { plugins } from "@api/PluginManager";
import { nextStartSafe } from "@utils/fatalSafe";
import { relaunch } from "@utils/native";
import { promptToRestart } from "@utils/promptToRestart";

const Group = ({ title, about, children }: { title: string; about?: string; children?: any; }) => <section className="lunar-group" aria-label={title}><header><h3>{title}</h3>{about && <p>{about}</p>}</header>{children}</section>;

/** Name, what it's for and what it really changes */
const SPEEDS: [id: string, name: string, about: string, does: string[]][] = [
    ["normal", "Normal", "Everything as you set it", ["All animations play", "Blur and shadows stay on", "Small backgrounds are sharpened"]],
    ["performance", "Performance", "Looks nearly the same, costs less", ["Your background, cursor, typing and the chat's outline keep moving", "Outlines on the lists, garlands and icons hold still", "Half as many floating things, and no sharpening"]],
    ["lite", "Lite", "For slow PCs and while gaming", ["Nothing of april's moves, moving backgrounds included", "No blur, no shadows, no floating things", "The lowest use of memory and graphics, with smaller pictures in chat. Restart Discord once after switching for all of it"]]
];
export function SpeedPage() {
    const all = useSettings(["plugins.LunarPersonal.speed", "plugins.LunarPersonal.calm", "plugins.LunarThemes.enhance", "plugins.LunarBoost.*"] as any).plugins as any, me = all.LunarPersonal, themes = all.LunarThemes;
    const now = SPEEDS.some(s => s[0] === me.speed) ? me.speed : "normal", Usage = (plugins.LunarBoost.settings!.def as any).usage.component;
    return (
        <>
            <Group title="Mode" about="This doesn't touch your other settings. Go back to Normal and everything is how you left it.">
                <div className="lunar-modes" role="radiogroup" aria-label="Mode">{SPEEDS.map(([id, name, about, does]) => (
                    <button key={id} role="radio" aria-checked={now === id} onClick={() => { me.speed = id; }}><b>{name}</b><small>{about}</small><ul>{does.map(d => <li key={d}>{d}</li>)}</ul></button>
                ))}</div>
            </Group>
            {now !== "lite" && <Group title="Single switches">
                <FormSwitch title="Stop april's animations" description="Colors, pictures and blur stay the way they are" value={!!me.calm} hideBorder onChange={v => { me.calm = v; }} />
                {now === "normal" && <FormSwitch title="Sharpen small pictures and videos" description="For your background. Uses your graphics card" value={themes.enhance ?? true} hideBorder onChange={v => { themes.enhance = v; }} />}
            </Group>}
            <Group title="Memory"><Usage /><BuiltIn name="LunarBoost" only={["lowMemory", "freeMemory", "pauseAnimations", "reduceEffects"]} /></Group>
            <details className="lunar-fold"><summary><LunarIcon name="sliders" size={20} /><span>Advanced<small>For tracking down lag, and trade-offs most people don't need</small></span><LunarIcon name="chevron" size={18} /></summary><div className="lunar-fold-in"><BuiltIn name="LunarBoost" only={["trimMessages", "measure"]} /></div></details>
        </>
    );
}

export function Tracking() {
    const { disableAnalytics } = NoTrack.settings.use(["disableAnalytics"]);
    return (
        <Group title="What Discord can send">
            <FormSwitch title="Block Discord's tracking" description="Stops analytics and crash reports being sent. Needs a restart" value={disableAnalytics} hideBorder onChange={v => { NoTrack.settings.store.disableAnalytics = v; promptToRestart("relaunch"); }} />
        </Group>
    );
}

/** Where april's own pop-ups show, for how long, and how many it remembers */
export function NoticesPage() {
    const s = useSettings(["notifications.*"]).notifications, native = s.useNative === "always";
    return (
        <Group title="april's pop-ups" about="Only the ones april sends, such as reminders and alerts. Discord's own notifications are in Discord's settings.">
            <label className="lunar-field"><span>Show them<small>Inside Discord, or as a Windows notification</small></span><Picker label="Show them" options={[{ label: "In Discord, or from Windows when it's in the background", value: "not-focused" }, { label: "Always from Windows", value: "always" }, { label: "Always in Discord", value: "never" }]} value={s.useNative} set={v => { s.useNative = v; }} /></label>
            {s.useNative !== "never" && Notification?.permission === "denied" && <div className="lunar-tip" role="alert">Windows doesn't let Discord show notifications right now, so choose Always in Discord.</div>}
            {!native && <label className="lunar-field"><span>Corner</span><Picker label="Corner" options={[{ label: "Bottom right", value: "bottom-right" }, { label: "Top right", value: "top-right" }]} value={s.position} set={v => { s.position = v; }} /></label>}
            {!native && <Range title="How long they stay" value={s.timeout} min={0} max={20_000} step={500} show={v => v ? `${v / 1000} seconds` : "Until you close them"} set={v => { s.timeout = v; }} />}
            <Range title="How many the log keeps" value={s.logLimit} min={0} max={200} step={10} show={v => v === 200 ? "All of them" : v ? `${v}` : "None"} set={v => { s.logLimit = v; }} />
            <div><button className="lunar-button" onClick={openNotificationLogModal}>Open the log</button></div>
        </Group>
    );
}

const WINDOW = [
    ["transparent", "See-through window", "Your desktop shows behind Discord. Uses more graphics power, and needs a restart", true],
    ["nativeTitleBar", "Windows title bar", "Adds the normal title bar above Discord's own. Needs a restart", true],
    ["disableMinSize", "Any window size", "Lets you make the window smaller than Discord allows. Needs a restart", true],
    ["winCtrlQ", "Ctrl+Q closes Discord", "Another way to quit, besides Alt+F4. Needs a restart", true],
    ["useQuickCss", "Use my QuickCSS", "Applies the CSS you write in the QuickCSS editor", false]
] as const;
export function AppPage() {
    const settings = useSettings(["useQuickCss", "transparent", "nativeTitleBar", "disableMinSize", "winCtrlQ"] as any) as any;
    return (
        <>
            <Version />
            <Group title="Window">
                {WINDOW.map(([key, title, about, restart]) => <FormSwitch key={key} title={title} description={about} value={settings[key]} hideBorder onChange={v => { settings[key] = v; if (restart) promptToRestart("relaunch"); }} />)}
                <WindowsMaterialSettings />
            </Group>
            <Group title="If something goes wrong" about="Safe start restarts Discord once with every plugin and all styling off. Nothing is lost, and the next restart brings it all back.">
                <div className="lunar-tools"><button className="lunar-button" onClick={relaunch}>Restart Discord</button><button className="lunar-button" onClick={() => { nextStartSafe(); relaunch(); }}>Safe start</button></div>
                <BuiltIn name="LunarTheme" only={["report"]} />
            </Group>
        </>
    );
}
