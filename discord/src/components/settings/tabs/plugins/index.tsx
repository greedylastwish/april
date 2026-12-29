/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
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

import { everyWord, finds, plain } from "@utils/lunarSearch";
import "./styles.css";

import { useMore } from "@components/lunar/more";
import { Fold, usePlace } from "@components/lunar/places";
import { isPluginEnabled } from "@api/PluginManager";
import { useSettings } from "@api/Settings";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { ChangeList } from "@utils/ChangeList";
import { Picker } from "@components/lunar/picker";
import { classNameFactory } from "@utils/css";
import { Logger } from "@utils/Logger";
import { promptToRestart } from "@utils/promptToRestart";
import { useCleanupEffect } from "@utils/react";
import { Plugin } from "@utils/types";
import { showIn } from "@utils/lunarScroll";
import { LunarIcon } from "@components/lunar/icons";
import { Tooltip, useMemo, useRef, useState } from "@webpack/common";
import { JSX } from "react";

import Plugins from "~plugins";

import { findings } from "./clashes";
import { ABOUT, Area, AREA_ICON, AREAS, COLLECTIONS, UPDATED } from "./about";
import { FRESH_PLUGINS } from "./fresh.data";
import { PluginCard, switchPlugin } from "./PluginCard";
import { openPluginModal } from "./PluginModal";
import { titleOf } from "./names";
import { changedOf, visible } from "./values";
import { UIElementsButton } from "./UIElements";

export const cl = classNameFactory("vc-plugins-");
export const logger = new Logger("PluginSettings", "#a6d189");

/** BetterFolders is easier to read as Better Folders */
/** Two whose own names say little */
const KNOWN_AS: Record<string, string> = { MessageLogger: "Deleted Messages", MessageArchive: "Message History" };
export const readableName = (name: string) => KNOWN_AS[name] ?? name.replace(/^Lunar(?=[A-Z])/, "april").replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z](?!s(?![a-z]))[a-z])/g, "$1 $2");

function RestartCard() {
    return (
        <div className="lunar-restart">
            <b>Restart to finish applying your changes</b>
            <button className="lunar-button" onClick={() => location.reload()}>Restart now</button>
        </div>
    );
}

/** What the last release that brought plugins added. The release script fills it in */
export const NEW_PLUGINS = new Set(FRESH_PLUGINS.split(" "));

type Show = "All" | "On" | "Off" | "Favorites" | "Changed" | "New" | "Updated";
const SHOWS: Show[] = ["All", "On", "Off", "Favorites", "Changed", "New", "Updated"];

function PluginSettings() {
    const settings = useSettings();
    const changeRef = useRef<ChangeList<string>>(null);
    const changes = changeRef.current ??= new ChangeList<string>();

    useCleanupEffect(() => {
        if (changes.hasChanges)
            promptToRestart("reload", {
                children: <>
                    <Heading className={Margins.bottom8}>The following plugins require a restart:</Heading>
                    <Paragraph>{Array.from(changes, k => k.split(".")[0]).join(", ")}</Paragraph>
                </>
            });
    }, []);

    const depMap = useMemo(() => {
        const o = {} as Record<string, string[]>;
        for (const plugin in Plugins) {
            const deps = Plugins[plugin].dependencies;
            if (deps) {
                for (const dep of deps) {
                    o[dep] ??= [];
                    o[dep].push(plugin);
                }
            }
        }
        return o;
    }, []);

    const sortedPlugins = useMemo(() =>
        Object.values(Plugins).sort((a, b) => a.name.localeCompare(b.name)),
        []
    )
        .toSorted((a, b) => Number(settings.plugins[b.name]?.isFavorite ?? false) - Number(settings.plugins[a.name]?.isFavorite ?? false));

    const [query, setQuery] = useState(""), [show, setShow] = useState<Show>("All"), [area, setArea] = useState<Area | "">("");
    const top = useRef<HTMLDivElement>(null);
    const search = query.trim();

    const says = (text: string) => { const t = plain(text); return everyWord(search, w => t.includes(w)); };
    const fits = (plugin: Plugin) => {
        const { name } = plugin, about = ABOUT[name];
        if (show === "On" && !isPluginEnabled(name) || show === "Off" && isPluginEnabled(name) || show === "Favorites" && !settings.plugins[name]?.isFavorite
            || show === "New" && !NEW_PLUGINS.has(name) || show === "Updated" && !UPDATED[name] || show === "Changed" && !changedOf(name).length) return false;
        if (area && about?.area !== area) return false;
        return !search || finds(name, search.replaceAll(" ", "")) || name.match(/[A-Z]/g)?.join("").toLowerCase() === search.toLowerCase()
            || says(`${readableName(name)} ${plugin.description} ${about ? `${about.what} ${about.does.join(" ")} ${about.where} ${about.area}` : ""} ${plugin.tags?.join(" ") ?? ""}`) || plugin.searchTerms?.some(t => finds(t, search));
    };
    /** Single settings of every plugin, found by name or by what they do */
    const inside = useMemo(() => search.length < 3 ? [] : sortedPlugins.filter(p => !p.hidden && ABOUT[p.name]).flatMap(p => visible(p.name)
        .map(([key, o]) => ({ p, key, title: titleOf(p.name, key, o), about: o.description ?? "" }))
        .filter(x => says(`${x.title} ${x.about}`))).slice(0, 8), [search]);

    const plugins = [] as Plugin[];
    const requiredPlugins = [] as JSX.Element[];
    const restart = (name: string, key: string) => changes.handleChange(`${name}.${key}`);
    for (const p of sortedPlugins) {
        if (p.hidden || !p.settings && p.name.endsWith("API"))
            continue;

        if (!fits(p)) continue;

        const isRequired = p.required || p.isDependency || depMap[p.name]?.some(d => settings.plugins[d].enabled);

        if (isRequired) {
            const tooltipText = p.required || !depMap[p.name]
                ? "april needs this one to work."
                : makeDependencyList(depMap[p.name]?.filter(d => settings.plugins[d].enabled));

            requiredPlugins.push(
                <Tooltip text={tooltipText} key={p.name}>
                    {({ onMouseLeave, onMouseEnter }) => (
                        <PluginCard
                            onMouseLeave={onMouseLeave}
                            onMouseEnter={onMouseEnter}
                            onRestartNeeded={(name, key) => changes.handleChange(`${name}.${key}`)}
                            disabled={true}
                            plugin={p}
                            key={p.name}
                        />
                    )}
                </Tooltip>
            );
        } else {
            plugins.push(p);
        }
    }

    usePlace("vencord_plugins", p => { if (p.find) { setQuery(p.find); setShow("All"); setArea(""); } });
    // Without a search they're sorted into the parts of Discord they belong to
    const parts = useMemo(() => plugins.length ? [...AREAS.map(a => [a, plugins.filter(p => ABOUT[p.name]?.area === a)] as const), ["More", plugins.filter(p => !ABOUT[p.name])] as const].filter(([, l]) => l.length) : [], [plugins.map(p => p.name).join()]);
    const [shown, more] = useMore(plugins.length, 18, `${search}${show}${area}`);
    let left = shown;
    const [, again] = useState(0), found = findings();
    const count = (a: Area) => sortedPlugins.filter(p => !p.hidden && ABOUT[p.name]?.area === a).length;
    const goTo = (a: Area | "") => { setArea(a); showIn(top.current, "start"); };

    return (
        <SettingsTab>
            {changes.hasChanges && <RestartCard />}
            <div ref={top} className="fp-page">
                    <div className="fp-bar">
                        <input className="lunar-input" type="search" placeholder="Search plugins and their settings" aria-label="Search plugins" value={query} onChange={e => setQuery(e.currentTarget.value)} autoFocus />
                        <Picker label="Category" options={[{ label: "Every category", value: "" }, ...AREAS.map(a => ({ label: a, value: a as string, count: count(a) }))]} value={area as string} set={v => goTo(v as Area | "")} />
                        <Picker label="Show" options={SHOWS.map(x => ({ label: x === "All" ? "On and off" : x === "On" ? "Only on" : x === "Off" ? "Only off" : x === "Changed" ? "Changed by you" : x, value: x }))} value={show} set={v => setShow(v)} />
                    </div>
                    {!search && !area && show === "All" && !!found.length && <Fold title={found.length === 1 ? "One thing to look at" : `${found.length} things to look at`} about="Plugins that get in each other's way, or have nothing to show" icon="warn">
                        {found.map(f => <div key={f.id} className="fp-clash"><span><b>{f.about.map(readableName).join(" and ")}</b>{f.text}</span>{f.fix && <button className="lunar-chip" onClick={() => { f.go!(); again(n => n + 1); }}>{f.fix}</button>}<button className="lunar-chip" onClick={() => openPluginModal(Plugins[f.about[0]], restart)}>Open</button></div>)}
                    </Fold>}
                    {!search && !area && show === "All" && <Fold title="Sets" about="Plugins that go well together, switched on in one press" icon="wand">
                        <div className="fp-sets">{COLLECTIONS.map(([name, icon, about, list]) => {
                            const here = list.map(n => Plugins[n]).filter(Boolean), off = here.filter(p => !isPluginEnabled(p.name));
                            return (
                                <div key={name}>
                                    <span className="fp-icon"><LunarIcon name={icon} size={20} /></span><div><b>{name}</b><small>{about}</small><small>{here.map(p => readableName(p.name)).join(", ")}</small></div>
                                    <button className="lunar-button" disabled={!off.length} onClick={() => off.forEach(p => switchPlugin(p, restart))}>{off.length ? `Turn on ${off.length}` : "All on"}</button>
                                </div>
                            );
                        })}</div>
                    </Fold>}

                    {!!inside.length && <section className="fp-inside"><h2>Settings</h2>{inside.map(x => <button key={x.p.name + x.key} onClick={() => openPluginModal(x.p, restart, x.key)}><b>{x.title}</b><small>{x.about}</small><span>{readableName(x.p.name)}</span></button>)}</section>}

                    {parts.map(([name, list]) => {
                        const some = list.slice(0, Math.max(0, left));
                        left -= list.length;
                        return !!some.length && <section key={name}><h2 className="fp-area">{AREA_ICON[name as Area] && <LunarIcon name={AREA_ICON[name as Area]} size={19} />}{name}</h2><div className="fp-grid">{some.map(p => <PluginCard key={p.name} plugin={p} onRestartNeeded={restart} />)}</div></section>;
                    })}
                    {!plugins.length && !inside.length && !requiredPlugins.length && <p className="lunar-empty">{search ? `Nothing for “${search}”. Try one word, such as emoji, calls or links.` : "Nothing here yet."}</p>}
                    {more}
                    {!search && !area && show === "All" && <UIElementsButton />}
                    {!!requiredPlugins.length && !area && <Fold title="Always on" about={`${requiredPlugins.length} plugins april or another plugin needs`} icon="gear" open={!!search && !plugins.length}><div className="fp-grid">{requiredPlugins}</div></Fold>}
            </div>
        </SettingsTab >
    );
}

function makeDependencyList(deps: string[]) {
    return (
        <>
            <Paragraph>This plugin is required by:</Paragraph>
            {deps.map((dep: string) => <Paragraph key={dep} className={cl("dep-text")}>{dep}</Paragraph>)}
        </>
    );
}

export default wrapTab(PluginSettings, "Plugins");
