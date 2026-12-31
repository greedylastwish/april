/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { hasOwnPlace, STUDIO } from "@components/lunar/areas";
import { Version } from "@components/lunar/version";
import { addEntries, Entry } from "@components/lunar/finder";
import { LunarIcon } from "@components/lunar/icons";
import { openPage, usePlace } from "@components/lunar/places";
import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { Settings, useSettings } from "@api/Settings";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { byId } from "@plugins/lunarThemes/themes";
import { pictureUrl, usePictures } from "@plugins/lunarThemes/wall";
import { nextStartSafe, SAFE } from "@utils/fatalSafe";
import { relaunch } from "@utils/native";


const HOME = { page: "vencord_main" }, APP = { page: "april_app", section: "App" }, SPEED = { page: "april_speed", section: "Speed" };
const look = () => Settings.plugins.LunarThemes as any;
addEntries(() => [
    ["Block Discord's tracking", "Stops analytics and crash reports being sent", "Privacy", { page: "april_privacy", section: "Privacy", text: "Block Discord's tracking" }, "analytics telemetry"],
    ...([["See-through window", "Your desktop shows behind Discord"], ["Windows title bar", "Adds the normal title bar above Discord's own"], ["Any window size", "Smaller than Discord allows"], ["Ctrl+Q closes Discord", "Another way to quit"], ["Use my QuickCSS", "Applies the CSS you write"]] as const).map(([name, about]): Entry => [name, about, "Settings, Window and updates", { ...APP, text: name }, "window app"]),
    ["Performance mode", "Normal, Performance or Lite", "Performance", { ...SPEED, text: "Mode" }, "fps lag memory animation lite calm mode gaming ram"],
    ["Stop april's animations", "Nothing of april's moves", "Performance", { ...SPEED, text: "Stop april's animations" }, "calm mode animation"],
    ["Free memory", "Shows what Discord uses, and frees what it can", "Performance", { ...SPEED, text: "Memory" }, "ram usage clean cpu"],
    ["Sharpen small pictures and videos", "For your background. Uses your graphics card", "Performance", { ...SPEED, text: "Sharpen small pictures and videos" }, "gpu quality enhance fps"],
    ["april's pop-ups", "Where they show up, and for how long", "Notifications, april's pop-ups", { page: "april_notify", section: "Notices" }, "notification toast position log"],
    ["Notification log", "Notifications you missed", "Home", HOME, "history"],
    ["Safe start", "One restart with every plugin and all styling off", "Settings, Window and updates", { ...APP, text: "Safe start" }, "safe mode crash broken problem fix disable everything"],
    ["Restart Discord", "Applies changes that need it", "Settings, Window and updates", { ...APP, text: "Restart Discord" }, "relaunch reload"]
]);

function HomeTab() {
    useSettings(["plugins.LunarThemes.*"] as any);
    usePlace("vencord_main", () => { });
    usePictures();
    const theme = byId(look().theme), [name, from] = theme.name.split(" — "), picture = pictureUrl(theme.id, { ...look(), backdrop: "own" });
    const on = Object.values(plugins).filter(p => !p.hidden && !hasOwnPlace(p.name) && !p.required && !p.name.endsWith("API") && isPluginEnabled(p.name)).length;

    return (
        <SettingsTab>
            <div className="lunar-now" style={{ "--ta": theme.accent[0], background: theme.surface[0] } as any}>
                {picture && !look().plain && <img src={picture} alt="" draggable={false} />}
                <div><small>{look().plain ? "Discord's own look is on" : "Your theme"}</small><h2>{look().plain ? "Plain Discord" : name}</h2><p>{look().plain ? `${name} and your other settings are kept for later.` : from ?? theme.blurb}</p><span><button className="lunar-button lunar-button-main" onClick={() => look().plain ? look().plain = false : openPage("lunar_themes")}>{look().plain ? "Use april's look" : "Change theme"}</button>{!look().plain && <button className="lunar-button" onClick={() => { look().plain = true; }}>Discord's own look</button>}<button className="lunar-button" onClick={() => openPage("april_looks")}>Ready-made looks</button></span></div>
            </div>
            <div className="lunar-quick">
                <button onClick={() => openPage("vencord_plugins")}><LunarIcon name="puzzle" /><span>{on} {on === 1 ? "plugin" : "plugins"} on<small>Switch features on or off</small></span></button>
                <button onClick={openNotificationLogModal}><LunarIcon name="bell" /><span>Notification log<small>What you missed</small></span></button>
                <button onClick={relaunch}><LunarIcon name="power" /><span>Restart Discord<small>Applies changes that need it</small></span></button>
                <button onClick={() => { nextStartSafe(); relaunch(); }}><LunarIcon name="shield" /><span>Safe start<small>One restart with plugins and looks off</small></span></button>
            </div>

            {SAFE && <div className="lunar-tip" role="status"><span>This is a safe start. Your plugins and look are off until the next restart, and all of it is kept. If the problem is gone now, one of them caused it.</span><button className="lunar-chip" onClick={relaunch}>Restart normally</button></div>}
            <Version />
            <h2 className="lunar-shelf">Find your way</h2>
            <div className="lunar-places">{STUDIO.map(a => <button key={a.key} onClick={() => openPage(a.key)}><LunarIcon name={a.icon} size={20} /><span><b>{a.name}</b><small>{a.about}</small></span></button>)}</div>
        </SettingsTab>
    );
}

export default wrapTab(HomeTab, "Home");
