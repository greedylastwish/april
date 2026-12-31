/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled, plugins } from "@api/PluginManager";
import { useSettings } from "@api/Settings";
import { ABOUT } from "@components/settings/tabs/plugins/about";
import { switchPlugin } from "@components/settings/tabs/plugins/PluginCard";
import { openPluginModal } from "@components/settings/tabs/plugins/PluginModal";
import { visible } from "@components/settings/tabs/plugins/values";
import { Switch } from "@components/Switch";
import { readableName } from "@utils/pluginName";
import { promptToRestart } from "@utils/promptToRestart";

import { LunarIcon } from "./icons";

/** Features that belong to a page: one line each, with a switch, and a button for the rest of their settings */
export function Features({ list, title = "Features", about }: { list: string[]; title?: string; about?: string; }) {
    useSettings(list.map(n => `plugins.${n}.*`) as any);
    const here = list.filter(n => plugins[n]);
    if (!here.length) return null;
    return (
        <section className="lunar-group" aria-label={title}>
            <header><h3>{title}</h3>{about && <p>{about}</p>}</header>
            <div className="lunar-features">{here.map(n => {
                const on = isPluginEnabled(n), waits = on !== !!plugins[n].started, name = readableName(n);
                return (
                    <div key={n} data-on={on || undefined}>
                        <LunarIcon name={ABOUT[n]?.icon ?? "sparkle"} size={20} />
                        <div><b>{name}</b><small>{ABOUT[n]?.what ?? plugins[n].description}{waits && <em>{on ? "On after a restart" : "Off after a restart"}</em>}</small></div>
                        {!!visible(n).length && <button className="lunar-mini" aria-label={`Options for ${name}`} onClick={() => openPluginModal(plugins[n], () => promptToRestart("relaunch"), "")}>Options</button>}
                        <Switch checked={on} onChange={() => switchPlugin(plugins[n], () => promptToRestart("relaunch"))} />
                    </div>
                );
            })}</div>
        </section>
    );
}
