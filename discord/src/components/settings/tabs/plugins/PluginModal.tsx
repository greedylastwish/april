/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./PluginModal.css";

import { isPluginEnabled, plugins, startPlugin } from "@api/PluginManager";
import { Settings, useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { LunarIcon } from "@components/lunar/icons";
import { openSheet } from "@components/lunar/window";
import { debounce } from "@shared/debounce";
import { copyToClipboard } from "@utils/clipboard";
import { OptionType, Plugin } from "@utils/types";
import { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, showToast, useEffect, useRef, useState } from "@webpack/common";

import { ABOUT, AREA_ICON, HINTS, PLACES, UPDATED } from "./about";
import { findings } from "./clashes";
import { Preview } from "./previews";
import { OptionComponentMap } from "./components";
import { PluginSwitch } from "./PluginCard";
import { titleOf } from "./names";
import { canShare, changedOf, codeOf, counts, isChanged, pinnable, pins, putBack, setVersions, togglePin, useCode, versions, visible } from "./values";

import { readableName } from ".";

interface PluginModalProps extends RenderModalProps {
    plugin: Plugin;
    onRestartNeeded(key: string): void;
    /** A setting to show right away */
    find?: string;
    /** In april's own window, which brings its own frame */
    inside?: boolean;
}

/** "Whether to log deleted messages" is easier to read as "Log deleted messages" */
const clearer = (text = "") => { const t = text.replace(/^(?:Whether (?:or not )?(?:to )?(?:the )?|Enable |Option to )/i, "").replace(/\.$/, ""); return t && t[0].toUpperCase() + t.slice(1); };
const PARTS = ["How it works", "Look", "Advanced"];

export default function PluginModal({ plugin, onRestartNeeded, onClose, transitionState, find, inside }: PluginModalProps) {
    const { name, settings } = plugin, about = ABOUT[name];
    const all = useSettings([`plugins.${name}.*`, "plugins.QuickSettings.*"]).plugins, mine = all[name];
    const [tab, setTab] = useState(find !== undefined || !about ? "Settings" : "About"), [code, setCode] = useState(""), [version, setVersion] = useState(""), [, again] = useState(0);
    const body = useRef<HTMLDivElement>(null);
    const options = visible(name), changed = changedOf(name), kept = pins();

    useEffect(() => {
        if (!find) return;
        const row = body.current?.querySelector(`[data-key="${CSS.escape(find)}"]`);
        const fold = row?.closest("details");
        if (fold) fold.open = true;
        row?.scrollIntoView({ block: "center" });
        row?.classList.add("lunar-found");
    }, []);

    function pin(id: string, title: string) {
        const on = togglePin(id), quick = plugins.QuickSettings;
        if (on && quick && !quick.started) { Settings.plugins.QuickSettings.enabled = true; startPlugin(quick); }
        showToast({ text: on ? `${title} is in Quick settings, under Tools` : `${title} isn't in Quick settings anymore`, variant: "success" });
    }
    const row = ([key, setting]: [string, any]) => {
        const Component = OptionComponentMap[setting.type] as any, title = titleOf(name, key, setting), id = `${name}.${key}`;
        return (
            <div key={key} className="fp-row" data-key={key} data-changed={isChanged(name, key) || undefined}>
                <ErrorBoundary noop>
                    <Component
                        id={key} setting={{ ...setting, displayName: title, description: clearer(setting.description) }} pluginSettings={mine} definedSettings={settings} closePluginSettings={onClose}
                        onChange={debounce((value: any) => {
                            if (setting.type === OptionType.CUSTOM) return;
                            mine[key] = value;
                            if (setting.restartNeeded) onRestartNeeded(key);
                        })}
                    />
                </ErrorBoundary>
                {pinnable(setting) && <button className="fp-pin" aria-pressed={kept.includes(id)} aria-label={`Pin ${title}`} title={kept.includes(id) ? "Pinned. Press to take it off your quick settings" : "Pin it to your quick settings"} onClick={() => pin(id, title)}><LunarIcon name="bookmark" size={16} /></button>}
                {(HINTS[id] || setting.restartNeeded || isChanged(name, key)) && (
                    <div className="fp-under">
                        {HINTS[id] && <span>{HINTS[id]}</span>}
                        {setting.restartNeeded && <span className="fp-tag">Needs a restart</span>}
                        {isChanged(name, key) && <button onClick={() => { putBack(name, [key]); if (setting.restartNeeded) onRestartNeeded(key); }}><LunarIcon name="undo" size={14} />Put back</button>}
                    </div>
                )}
            </div>
        );
    };
    // Some you open mostly for how things look
    const parts = (name === "MessageLogger" ? [PARTS[1], PARTS[0], PARTS[2]] : PARTS).map(p => [p, options.filter(([k]) => (PLACES[`${name}.${k}`] ?? PARTS[0]) === p && counts(name, k))] as const).filter(([, l]) => l.length);
    const waiting = options.filter(([k]) => !counts(name, k)).length;

    const head = (
                <div className="fp-head">
                    <span className="fp-icon"><LunarIcon name={about?.icon ?? "puzzle"} size={24} /></span>
                    <div><h3>{readableName(name)}</h3><small>{about?.what ?? plugin.description}</small></div>
                    <button className="fp-star" aria-label={mine.isFavorite ? "Remove from favorites" : "Add to favorites"} aria-pressed={!!mine.isFavorite} onClick={() => { mine.isFavorite = !mine.isFavorite; }}><LunarIcon name="star" size={18} /></button>
                    <PluginSwitch plugin={plugin} onRestartNeeded={(_, key) => onRestartNeeded(key)} />
                </div>
    ), content = (
            <div ref={body} className="fp-body vc-settings-modal-content">
                <div className="lunar-tabs" role="tablist" aria-label={readableName(name)}>
                    {["About", "Settings"].map(t => <button key={t} role="tab" aria-selected={t === tab} onClick={() => setTab(t)}>{t}{t === "Settings" && !!options.length && <small> {options.length}</small>}</button>)}
                </div>
                {tab === "About" ? (
                    <div className="fp-about">
                        {(plugin as any).problem && <p className="fp-problem" role="alert"><b>It ran into a problem and isn't running.</b> Everything else still works. Restart Discord to try again.</p>}
                        {isPluginEnabled(name) && findings().filter(f => f.about.includes(name)).map(f => <div key={f.id} className="fp-clash"><LunarIcon name="warn" size={18} /><span>{f.text}</span>{f.fix && <button className="lunar-chip" onClick={() => { f.go!(); again(n => n + 1); }}>{f.fix}</button>}</div>)}
                        <Preview name={name} />
                        {!!about?.does.length && <section><h4>What it does</h4><ul>{about.does.map(d => <li key={d}><LunarIcon name="check" size={16} />{d}</li>)}</ul></section>}
                        {about && <section><h4>Where it is</h4><p><LunarIcon name={AREA_ICON[about.area]} size={18} />{about.where}</p></section>}
                        {UPDATED[name] && <section><h4>New in this version</h4><ul>{UPDATED[name].map(d => <li key={d}><LunarIcon name="sparkle" size={16} />{d}</li>)}</ul></section>}
                        {!!about?.with?.length && <section><h4>Goes well with</h4><div className="lunar-chips">{about.with.filter(n => plugins[n]).map(n => <button key={n} className="lunar-chip" onClick={() => { onClose(); openPluginModal(plugins[n], undefined); }}>{readableName(n)}</button>)}</div></section>}
                        {!!plugin.settingsAboutComponent && <section><ErrorBoundary noop><plugin.settingsAboutComponent /></ErrorBoundary></section>}
                        <small className="lunar-credit">Made by {plugin.authors.map(a => a.name).join(", ")}</small>
                    </div>
                ) : (
                    <div className="fp-settings">
                        {!options.length && <p className="lunar-empty">Nothing to set here. Switch it on and it works.</p>}
                        {parts.map(([part, list]) => part === "Advanced"
                            ? <details key={part} className="fp-part"><summary><h4>{part}</h4><LunarIcon name="chevron" size={18} /></summary>{list.map(row)}</details>
                            : <section key={part} className="fp-part">{parts.length > 1 && <h4>{part}</h4>}{list.map(row)}</section>)}
                        {!!waiting && <small className="fp-more">{waiting === 1 ? "One more shows up" : `${waiting} more show up`} when what they belong to is on.</small>}
                        {canShare(name) && (
                            <details className="fp-part"><summary><h4>Saved versions{versions(name).length ? ` ${versions(name).length}` : ""}</h4><LunarIcon name="chevron" size={18} /></summary>
                                <p className="lunar-quiet">Keep more than one way this plugin is set up, and switch between them.</p>
                                <div className="lunar-chips">{versions(name).map((v, i) => <span key={v.name + i} className="fp-version"><button className="lunar-chip" onClick={() => { const n = useCode(name, v.code); showToast({ text: typeof n === "number" ? n ? `${v.name} is on` : "It's set up like that already" : n, variant: "success" }); }}>{v.name}</button><button className="lunar-x" aria-label={`Delete ${v.name}`} onClick={() => setVersions(name, versions(name).filter((_, k) => k !== i))}><LunarIcon name="close" size={14} /></button></span>)}</div>
                                <div className="fp-paste"><input className="lunar-input" aria-label="Name of this version" placeholder="Name it" maxLength={24} value={version} onChange={e => setVersion(e.currentTarget.value)} /><button className="lunar-button" disabled={!version.trim()} onClick={() => { setVersions(name, [...versions(name).filter(v => v.name !== version.trim()), { name: version.trim(), code: codeOf(name) }]); setVersion(""); }}>Save</button></div>
                            </details>
                        )}
                        {!!options.length && (
                            <div className="fp-foot">
                                {!!changed.length && <button className="lunar-button" onClick={() => { putBack(name); if (changed.some(k => (settings!.def[k] as any).restartNeeded)) onRestartNeeded("settings"); }}>Put all {changed.length} back to normal</button>}
                                {canShare(name) && <button className="lunar-button" onClick={() => { copyToClipboard(codeOf(name)); showToast({ text: "Copied. Lists of people, places and words stay with you", variant: "success" }); }}>Copy these settings</button>}
                                {canShare(name) && <div className="fp-paste"><input className="lunar-input" aria-label="Settings code" placeholder="Paste a code" value={code} onChange={e => setCode(e.currentTarget.value)} /><button className="lunar-button" disabled={!code.trim()} onClick={() => { const r = useCode(name, code); if (typeof r === "string") return showToast({ text: r, variant: "critical" }); setCode(""); showToast({ text: r ? `${r} ${r === 1 ? "setting" : "settings"} changed` : "You already have it like that", variant: "success" }); }}>Use it</button></div>}
                            </div>
                        )}
                    </div>
                )}
            </div>
    );
    return inside ? <><header className="fatal-sheet-head">{head}</header><div className="fatal-sheet-body">{content}</div></> : <Modal transitionState={transitionState} onClose={onClose} size="lg" title={head}>{content}</Modal>;
}

export function openPluginModal(plugin: Plugin, onRestartNeeded?: (pluginName: string, key: string) => void, find?: string) {
    const restart = (key: string) => onRestartNeeded?.(plugin.name, key);
    if (openSheet(readableName(plugin.name), shut => <PluginModal inside plugin={plugin} find={find} onClose={shut} transitionState={1 as any} onRestartNeeded={restart} />)) return;
    openModal(modalProps => <PluginModal {...modalProps} plugin={plugin} find={find} onRestartNeeded={key => onRestartNeeded?.(plugin.name, key)} />);
}
