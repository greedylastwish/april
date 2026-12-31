/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled, plugins } from "@api/PluginManager";
import { useSettings } from "@api/Settings";
import { ABOUT } from "@components/settings/tabs/plugins/about";
import { switchPlugin } from "@components/settings/tabs/plugins/PluginCard";
import { Switch } from "@components/Switch";
import { DockPanel, listTools, TOOL_GROUPS, TOOLS } from "@utils/lunarDock";
import { readableName } from "@utils/pluginName";
import { promptToRestart } from "@utils/promptToRestart";

import { TOOL_OF } from "./areas";
import { addEntries } from "./finder";
import { LunarIcon } from "./icons";
import { openFatal } from "./window";

// The ones that are off can be found as well. The ones that are on bring themselves
addEntries(() => Object.entries(TOOL_OF).filter(([id, n]) => plugins[n] && !listTools().some(p => p.id === id)).map(([id, n]) => [readableName(n), TOOLS[id] ?? plugins[n].description, "Tools", { page: "tools", text: readableName(n) }, "tool open"]));

/** Every tool april has. One that's off says so and can be switched on right there */
export function Tools() {
    useSettings(Object.values(TOOL_OF).map(n => `plugins.${n}.enabled`) as any);
    const list = listTools(), restart = () => promptToRestart("relaunch");
    const press = (p: DockPanel) => p.Component ? openFatal(`tool:${p.id}`) : p.open?.();
    const known = TOOL_GROUPS.flatMap(g => g[1]), others = list.filter(p => !known.includes(p.id));
    const tile = (id: string) => {
        const panel = list.find(p => p.id === id), plugin = plugins[TOOL_OF[id]];
        if (!panel && !plugin) return null;
        const on = !!panel, name = panel?.name ?? readableName(plugin.name), icon = panel?.icon ?? ABOUT[plugin.name]?.icon ?? "puzzle", waits = !on && isPluginEnabled(plugin.name);
        return (
            <div key={id} className="fatal-tool" data-on={on || undefined}>
                <button disabled={!on} onClick={() => press(panel!)}><LunarIcon name={icon} size={20} /><span><b>{name}</b><small>{waits ? "On after a restart" : TOOLS[id] ?? ABOUT[plugin?.name]?.what}</small></span></button>
                {plugin && <Switch checked={isPluginEnabled(plugin.name)} onChange={() => switchPlugin(plugin, restart)} />}
            </div>
        );
    };
    return (
        <div className="fatal-tools">
            {TOOL_GROUPS.map(([name, ids]) => { const here = ids.map(tile).filter(Boolean); return !!here.length && <section key={name}><h2>{name}</h2><div>{here}</div></section>; })}
            {!!others.length && <section><h2>More</h2><div>{others.map(p => tile(p.id))}</div></section>}
        </div>
    );
}

