/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NoticeColors, showNotice } from "@api/Notices";
import { hasAnyVisibleSettings, isPluginEnabled, pluginRequiresRestart, startDependenciesRecursive, startPlugin, stopPlugin } from "@api/PluginManager";
import { Settings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { Switch } from "@components/Switch";
import { Plugin } from "@utils/types";
import { React, showToast, useState } from "@webpack/common";

import { ABOUT, UPDATED } from "./about";
import { openPluginModal } from "./PluginModal";
import { changedOf, visible } from "./values";

import { logger, NEW_PLUGINS, readableName } from ".";

interface PluginCardProps extends React.HTMLProps<HTMLDivElement> {
    plugin: Plugin;
    disabled?: boolean;
    onRestartNeeded(name: string, key: string): void;
}

/** Switches a plugin on or off, and whatever it needs along with it */
export function switchPlugin(plugin: Plugin, onRestartNeeded: (name: string, key: string) => void) {
    const settings = Settings.plugins[plugin.name], isEnabled = () => isPluginEnabled(plugin.name);
    toggleEnabled();

    function toggleEnabled() {
        const wasEnabled = isEnabled();

        // If we're enabling a plugin, make sure all deps are enabled recursively.
        if (!wasEnabled) {
            const { restartNeeded, failures } = startDependenciesRecursive(plugin);

            if (failures.length) {
                logger.error(`Failed to start dependencies for ${plugin.name}: ${failures.join(", ")}`);
                showNotice({
                    message: "Failed to start dependencies: " + failures.join(", "),
                    color: NoticeColors.DANGER
                });

                return;
            }

            if (restartNeeded) {
                // If any dependencies have patches, don't start the plugin yet.
                settings.enabled = true;
                onRestartNeeded(plugin.name, "enabled");
                return;
            }
        }

        // if the plugin requires a restart, don't use stopPlugin/startPlugin. Wait for restart to apply changes.
        if (pluginRequiresRestart(plugin)) {
            settings.enabled = !wasEnabled;
            onRestartNeeded(plugin.name, "enabled");
            return;
        }

        // If the plugin is enabled, but hasn't been started, then we can just toggle it off.
        if (wasEnabled && !plugin.started) {
            settings.enabled = !wasEnabled;
            return;
        }

        const result = wasEnabled ? stopPlugin(plugin) : startPlugin(plugin);

        if (!result) {
            settings.enabled = false;

            const msg = `Error while ${wasEnabled ? "stopping" : "starting"} plugin ${plugin.name}`;
            showToast({ text: msg, variant: "critical", position: "bottom" });

            return;
        }

        settings.enabled = !wasEnabled;
    }
}

export function PluginSwitch({ plugin, disabled, onRestartNeeded }: Omit<PluginCardProps, "onMouseEnter">) {
    return <Switch checked={isPluginEnabled(plugin.name)} disabled={disabled} onChange={() => switchPlugin(plugin, onRestartNeeded)} />;
}

/** What it is, what it does and the switch. Everything else is one press away */
export function PluginCard({ plugin, disabled = false, onRestartNeeded, onMouseEnter, onMouseLeave }: PluginCardProps) {
    const { name } = plugin, about = ABOUT[name], store = Settings.plugins[name] as any, on = isPluginEnabled(name), changed = changedOf(name).length, all = visible(name).length;
    const [more, setMore] = useState(false);
    const open = () => openPluginModal(plugin, onRestartNeeded);
    return (
        <article className="fp-card" data-on={on || undefined} data-off={disabled || undefined} onMouseEnter={onMouseEnter as any} onMouseLeave={onMouseLeave as any}>
            <header>
                <button className="fp-open" onClick={open} aria-label={`About ${readableName(name)}`}>
                    <span className="fp-icon"><LunarIcon name={about?.icon ?? "puzzle"} size={22} /></span>
                    <b>{readableName(name)}</b>
                </button>
                <PluginSwitch plugin={plugin} disabled={disabled} onRestartNeeded={onRestartNeeded} />
            </header>
            <p>{about?.what ?? plugin.description}</p>
            {more && !!about && <ul>{about.does.map(d => <li key={d}>{d}</li>)}<li className="fp-where">{about.where}</li></ul>}
            <footer>
                {(plugin as any).problem && <span className="fp-tag fp-bad">Had a problem</span>}
                {NEW_PLUGINS.has(name) ? <span className="fp-tag">New</span> : UPDATED[name] && <span className="fp-tag">Updated</span>}
                {!!changed && <span className="fp-tag" title="Settings you changed">{changed} changed</span>}
                <i />
                {!!about?.does.length && <button aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Less" : "More"}</button>}
                <button className="fp-star" aria-label={`${store.isFavorite ? "Remove from" : "Add to"} favorites: ${readableName(name)}`} aria-pressed={!!store.isFavorite} onClick={() => { store.isFavorite = !store.isFavorite; }}><LunarIcon name="star" size={16} /></button>
                {all
                    ? <button className="fp-gear" onClick={() => openPluginModal(plugin, onRestartNeeded, "")} aria-label={`Settings of ${readableName(name)}`}><LunarIcon name="gear" size={16} />Settings</button>
                    : <button onClick={() => openPluginModal(plugin, onRestartNeeded)} aria-label={`About ${readableName(name)}`} title="About"><LunarIcon name="info" size={17} /></button>}
            </footer>
        </article>
    );
}
