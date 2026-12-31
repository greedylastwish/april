/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { plugins } from "@api/PluginManager";
import { definePluginSettings, useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { LunarIcon } from "@components/lunar/icons";
import { readableName } from "@components/settings/tabs/plugins";
import { OptionComponentMap } from "@components/settings/tabs/plugins/components";
import { titleOf } from "@components/settings/tabs/plugins/names";
import { pinnable, togglePin } from "@components/settings/tabs/plugins/values";
import { FormSwitch } from "@components/FormSwitch";
import { Range } from "@components/lunar/colors";
import { bubbleOf, USUAL } from "@plugins/lunarPersonal/bubbles";
import { byId } from "@plugins/lunarThemes/themes";
import { withUndo } from "@plugins/lunarThemes/undo";
import { addPanel, removePanel } from "@utils/lunarDock";
import { openFatal } from "@components/lunar/window";
import { finds } from "@utils/lunarSearch";
import definePlugin, { OptionType } from "@utils/types";
import { useState } from "@webpack/common";


type Row = [id: string, name: string, plugin: string, key: string, on?: any, off?: any];
const ROWS: Row[] = [
    ["calm", "Lite mode", "LunarPersonal", "speed", "lite", "normal"], ["clock", "Clock in the title bar", "LunarPersonal", "clock"], ["quiet", "Quieter message box", "LunarPersonal", "quiet"],
    ["floating", "Floating things", "LunarThemes", "drift", "few", "none"], ["fonts", "Theme fonts", "LunarThemes", "fonts"],
    ["effects", "Blur and shadows", "LunarBoost", "reduceEffects", false, true], ["icons", "Gradient icons", "LunarLook", "icons"], ["entrance", "New messages slide in", "LunarLook", "entrance"]
];
const settings = definePluginSettings({ shown: { type: OptionType.CUSTOM, default: ["calm", "floating", "effects", "clock"] as string[] }, /** Settings of any plugin, as Plugin.setting */ pins: { type: OptionType.CUSTOM, default: [] as string[] } });

const pinName = (id: string) => { const [p, k] = id.split("."); return `${readableName(p)} ${titleOf(p, k)}`; };
/** One setting of a plugin, the same one as on its own page */
function Pinned({ id }: { id: string; }) {
    const [plugin, key] = id.split("."), p = plugins[plugin], setting = p?.settings?.def[key] as any, mine = useSettings([`plugins.${plugin}.*` as any]).plugins[plugin] as any;
    if (!setting || !pinnable(setting)) return null;
    const Component = OptionComponentMap[setting.type] as any;
    return (
        <div className="fp-pinned">
            <ErrorBoundary noop><Component id={key} setting={{ ...setting, displayName: titleOf(plugin, key, setting), description: readableName(plugin) }} pluginSettings={mine} definedSettings={p.settings} closePluginSettings={() => { }} onChange={(v: any) => { mine[key] = v; }} /></ErrorBoundary>
            <button className="lunar-x" aria-label="Unpin" onClick={() => togglePin(id)}><LunarIcon name="close" size={14} /></button>
        </div>
    );
}

function Panel() {
    const { plugins: all } = useSettings(["plugins.LunarPersonal.*", "plugins.LunarThemes.*", "plugins.LunarBoost.*", "plugins.LunarLook.*"]) as any;
    const { shown, pins } = settings.use(["shown", "pins"]), [query, setQuery] = useState(""), q = query.trim();
    const want = (name: string) => !q || finds(name, q);
    const theme = byId(all.LunarThemes.theme), { layout } = all.LunarThemes, bubbles = bubbleOf(all.LunarPersonal, layout && layout !== "theme" ? layout : theme.layout);
    return (
        <div className="lunar-stack">
            <input className="lunar-input" type="search" aria-label="Find a quick setting" placeholder="Find a setting" value={query} onChange={e => setQuery(e.currentTarget.value)} />
            {!!pins?.length && pins.some(id => want(pinName(id))) && <><b>Pinned</b>{pins.filter(id => want(pinName(id))).map(id => <Pinned key={id} id={id} />)}</>}
            {!q && <b>Look</b>}
            {want("Theme Change") && <div className="lunar-line"><span>{theme.name}</span><button className="lunar-chip" onClick={() => openFatal("lunar_themes")}>Change</button></div>}
            {want("See-through panels") && <Range title="See-through panels" value={all.LunarThemes.clear ?? 82} min={0} max={100} show={v => `${v}%`} set={v => { all.LunarThemes.clear = v; }} />}
            {bubbles !== "none" && want("See-through message bubbles") && <Range title="See-through message bubbles" value={100 - (all.LunarPersonal.bubbleFill >= 0 ? all.LunarPersonal.bubbleFill : USUAL[bubbles].bubbleFill)} min={0} max={100} show={v => `${v}%`} set={v => { all.LunarPersonal.bubbleFill = 100 - v; }} />}
            {want("Dim the background") && <Range title="Dim the background" value={all.LunarThemes.dim ?? 0} min={0} max={90} show={v => `${v}%`} set={v => { all.LunarThemes.dim = v; }} />}
            {want("Message text size") && <Range title="Message text size" value={all.LunarPersonal.textSize ?? 100} min={80} max={160} step={5} show={v => `${v}%`} set={v => { all.LunarPersonal.textSize = v; }} />}
            {ROWS.some(([id, name]) => (q ? want(name) : shown.includes(id))) && <b>Switches</b>}
            {ROWS.filter(([id, name]) => q ? want(name) : shown.includes(id)).map(([id, name, plugin, key, on = true, off = false]) => <FormSwitch key={id} title={name} value={all[plugin]?.[key] === undefined ? on === true || on === "few" : all[plugin][key] !== off} hideBorder onChange={v => { withUndo(`${name} is ${v ? "on" : "off"}`, () => { all[plugin][key] = v ? on : off; }); }} />)}
            {q && <button className="lunar-chip" onClick={() => openFatal("vencord_plugins")}>Look through every plugin</button>}
            <details>
                <summary>Choose what's here</summary>
                <small>To add a plugin's setting, open the plugin and press Pin beneath it.</small>
                <div className="lunar-chips" style={{ margin: "10px 0 0" }}>{ROWS.map(([id, name]) => <button key={id} className="lunar-chip" aria-pressed={shown.includes(id)} onClick={() => { settings.store.shown = shown.includes(id) ? shown.filter(s => s !== id) : [...shown, id]; }}>{name}</button>)}</div>
            </details>
        </div>
    );
}

export default definePlugin({
    name: "QuickSettings",
    description: "The settings you change most, in the dock: dimming, text size, calm mode and more. You choose which",
    tags: ["Shortcuts", "Utility"],
    authors: [{ name: "april", id: 0n }],
    settings,
    start: () => addPanel({ id: "quicksettings", icon: "sliders", name: "Quick settings", Component: Panel }),
    stop: () => removePanel("quicksettings")
});
