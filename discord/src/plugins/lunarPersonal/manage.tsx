/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled, pluginRequiresRestart, plugins, startPlugin, stopPlugin } from "@api/PluginManager";
import { Settings, useSettings } from "@api/Settings";
import { LunarIcon } from "@components/lunar/icons";
import { Picker } from "@components/lunar/picker";
import { FormSwitch } from "@components/FormSwitch";
import { GROUPS, only } from "@plugins/lunarThemes/groups";
import { looks } from "@plugins/lunarThemes/own";
import { changeEverywhere, changeHere, dropPlace, fullLook, givePlace, here, lookFor, places, pool, setGroups, spots, wearFull } from "@plugins/lunarThemes/places";
import { byId } from "@plugins/lunarThemes/themes";
import { canRedo, canUndo, clearHistory, goTo, history, onHistory, redo, undo, withUndo } from "@plugins/lunarThemes/undo";
import { promptToRestart } from "@utils/promptToRestart";
import { GuildStore, showToast, useEffect, useReducer, useState } from "@webpack/common";

import { mix, MIXABLE, POOLS } from "./mix";

const store = () => Settings.plugins.LunarThemes as any;
const Group = ({ title, about, children }: { title: string; about?: string; children?: any; }) => <section className="lunar-group" aria-label={title}><header><h3>{title}</h3>{about && <p>{about}</p>}</header>{children}</section>;
const GroupChips = ({ ids = Object.keys(GROUPS), on, set, label }: { ids?: string[]; on: string[]; set(v: string[]): void; label: string; }) => (
    <div className="lunar-chips" role="group" aria-label={label} style={{ margin: 0 }}>{ids.map(g => <button key={g} className="lunar-chip" aria-pressed={on.includes(g)} onClick={() => set(on.includes(g) ? on.filter(x => x !== g) : [...on, g])}><LunarIcon name={GROUPS[g][1]} size={14} />{GROUPS[g][0]}</button>)}</div>
);
const useHistory = () => { const [, again] = useReducer((n: number) => n + 1, 0); useEffect(() => onHistory(again), []); };

/** Says so when what you change only counts for the place you're in */
export function PlaceBar() {
    useSettings(["plugins.LunarThemes.here", "plugins.LunarThemes.places"] as any);
    const at = here(), name = places()[at]?.name, could = !at && Object.keys(places()).length ? spots().find(([k]) => places()[k] && lookFor() !== k) : undefined;
    if (!name) return could ? <div className="lunar-tip" role="status">You're changing the usual look. {could[1]} has its own. <button className="lunar-chip" onClick={changeHere}>Change that one</button></div> : null;
    return <div className="lunar-tip" role="status"><span>What you change now only counts for <b>{name}</b>.</span><button className="lunar-chip" onClick={changeEverywhere}>Change the usual look instead</button></div>;
}

function PlacesPage() {
    useSettings(["plugins.LunarThemes.places", "plugins.LunarThemes.here", "plugins.LunarThemes.looks"] as any);
    const all = places(), list = Object.entries(all), [open, setOpen] = useState(""), mine = looks();
    return (
        <>
            <PlaceBar />
            <Group title="Give a place its own look" about="It starts as a copy of what you see now. While you're there, everything you change stays there. You can also right-click a server, channel or chat.">
                <div className="lunar-chips" style={{ margin: 0 }}>{spots().filter(([k]) => !all[k]).map(([k, name, kind]) => <button key={k} className="lunar-chip" onClick={() => givePlace(k, name)}>{kind}: {name}</button>)}</div>
                {!spots().filter(([k]) => !all[k]).length && <p className="lunar-quiet">Where you are has its own look already. Go to another server or chat to add that one.</p>}
            </Group>
            <Group title="Places with their own look" about="A channel comes before its server. Everywhere else has your usual look.">
                {!list.length && <p className="lunar-quiet">None yet.</p>}
                {list.map(([key, p]) => {
                    const theme = byId((p.values.LunarThemes?.theme ?? store().theme) as string), icon = key.startsWith("g:") ? (GuildStore.getGuild(key.slice(2)) as any)?.getIconURL?.(64) : undefined;
                    return (
                        <div key={key} className="fatal-place">
                            <div>
                                {icon ? <img src={icon} alt="" /> : <i style={{ background: `linear-gradient(135deg, ${theme.accent[0]}, ${theme.accent[1]})` }} />}
                                <span><b>{p.name}</b><small>{p.groups.includes("theme") ? theme.name : `Its own ${p.groups.map(g => GROUPS[g][0].toLowerCase()).slice(0, 3).join(", ")}`}{here() === key ? " · on now" : ""}</small></span>
                                <button className="lunar-mini" aria-expanded={open === key} onClick={() => setOpen(open === key ? "" : key)}>Choose</button>
                                <button className="lunar-mini" onClick={() => dropPlace(key)}>Remove</button>
                            </div>
                            {open === key && <>
                                <b className="lunar-label">What is different there</b>
                                <GroupChips label="What is different there" on={p.groups} set={v => setGroups(key, v)} />
                                {!!mine.length && <label className="lunar-field"><span>Put one of my looks on it<small>Replaces what it has</small></span><Picker label="A saved look" placeholder="Choose a look" options={mine.map(l => ({ label: l.name, value: l.id }))} value={undefined as any} set={id => givePlace(key, p.name, p.groups, { ...fullLook(), ...mine.find(l => l.id === id)!.values })} /></label>}
                            </>}
                        </div>
                    );
                })}
            </Group>
        </>
    );
}

const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`, value: h }));
function TimePage() {
    const s = useSettings(["plugins.LunarThemes.*"]).plugins.LunarThemes as any, auto = s.auto ?? "off", both = auto === "time" || auto === "system";
    const choices = [{ label: "No change", value: "" }, ...looks().map(l => ({ label: l.name, value: `look:${l.id}`, hint: "Your look" })), ...[...new Set([s.theme, ...(s.stars ?? []), ...(s.recent ?? [])])].map((id: string) => byId(id)).map(t => ({ label: t.name, value: `theme:${t.id}`, hint: s.stars?.includes(t.id) ? "Favorite" : "Lately used", dot: t.accent[0] }))];
    const field = (key: string, title: string) => <label className="lunar-field"><span>{title}<small>One of your looks, favorites or lately used themes</small></span><Picker label={title} options={choices} value={s[key] ?? ""} set={v => { s[key] = v; }} /></label>;
    return (
        <Group title="Change by itself" about="Anything you change by hand stays until the next switch.">
            <div className="lunar-chips" style={{ margin: 0 }}>{([["Off", "off"], ["Day and night, by the clock", "time"], ["Day and night, with Windows", "system"], ["New at every start", "start"], ["New every hour", "hour"], ["New every day", "day"]] as const).map(([l, v]) => <button key={v} className="lunar-chip" aria-pressed={auto === v} onClick={() => { s.auto = v; }}>{l}</button>)}</div>
            {both && <>{field("dayLook", "By day")}{field("nightLook", "By night")}</>}
            {auto === "time" && <><label className="lunar-field"><span>Day starts at</span><Picker label="Day starts at" options={hours} value={s.dayFrom ?? 7} set={v => { s.dayFrom = v; }} /></label><label className="lunar-field"><span>Night starts at</span><Picker label="Night starts at" options={hours} value={s.nightFrom ?? 19} set={v => { s.nightFrom = v; }} /></label></>}
            {["start", "hour", "day"].includes(auto) && <>
                <div className="lunar-chips" style={{ margin: 0 }}>{[["My favorite themes", "stars"], ["My saved looks", "looks"]].map(([l, v]) => <button key={v} className="lunar-chip" aria-pressed={(s.pool ?? "stars") === v} onClick={() => { s.pool = v; }}>{l}</button>)}</div>
                <p className="lunar-quiet">{pool().length > 1 ? `Goes through ${pool().length} of them in order.` : s.pool === "looks" ? "Save at least two looks under Themes, My themes." : "Star at least two themes under Themes."}</p>
            </>}
        </Group>
    );
}

const ago = (at: number) => { const m = Math.round((Date.now() - at) / 60_000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(at).toLocaleDateString(); };
function HistoryPage() {
    useHistory();
    const { steps, now } = history(), name = places()[here()]?.name;
    return (
        <Group title={name ? `What you changed in ${name}` : "What you changed"} about="The last 60 changes to your look, kept after a restart. Ctrl+Alt+Z undoes and Ctrl+Alt+Y redoes, anywhere in Discord.">
            <div className="lunar-tools">
                <button className="lunar-button" disabled={!canUndo()} onClick={undo}>Undo</button>
                <button className="lunar-button" disabled={!canRedo()} onClick={redo}>Redo</button>
                <button className="lunar-button" disabled={!steps.length} onClick={clearHistory}>Clear the list</button>
            </div>
            {!steps.length && <p className="lunar-quiet">Nothing yet. Change a color, a font or a theme and it shows up here.</p>}
            {!!steps.length && <ol className="fatal-steps">
                {steps.map((s, i) => [s, i + 1] as const).reverse().map(([s, n]) => <li key={`${s.at}-${n}`}><button aria-current={n === now || undefined} data-off={n > now || undefined} disabled={n === now} onClick={() => goTo(n)}><i /><b>{s.label}</b><small>{n === now ? "You're here" : ago(s.at)}</small></button></li>)}
                <li><button aria-current={!now || undefined} disabled={!now} onClick={() => goTo(0)}><i /><b>Before all of these</b><small>{now ? "" : "You're here"}</small></button></li>
            </ol>}
        </Group>
    );
}

function MixPage() {
    const [on, setOn] = useState(["theme", "fonts", "shape", "icons"]), [from, setFrom] = useState("all");
    const s = useSettings(["plugins.LunarThemes.locks"] as any).plugins.LunarThemes as any, locked: string[] = s.locks ?? [];
    return (
        <>
            <Group title="Mix me a look" about="Picks something new for each piece you choose. Press it as often as you like and undo any of them.">
                <GroupChips label="What to mix" ids={MIXABLE} on={on} set={setOn} />
                {on.includes("theme") && <div className="lunar-chips" style={{ margin: 0 }}>{POOLS.map(([l, v]) => <button key={v} className="lunar-chip" aria-pressed={from === v} onClick={() => setFrom(v)}>{l}</button>)}</div>}
                <div className="lunar-tools"><button className="lunar-button lunar-button-main" disabled={!on.filter(g => !locked.includes(g)).length} onClick={() => mix(on, from)}>Mix</button><button className="lunar-button" disabled={!canUndo()} onClick={undo}>Go back one</button></div>
            </Group>
            <Group title="Locks" about="Locked pieces stay the way they are when you put on a look, use a friend's code or mix. What you change by hand always works.">
                <GroupChips label="Locked pieces" on={locked} set={v => { s.locks = v; }} />
            </Group>
        </>
    );
}

interface Piece { id: string; name: string; groups: string[]; values: any; }
interface Setup { id: string; name: string; at: number; look: any; on: string[]; }
const freshId = () => Date.now().toString(36);
/** Everything a person can switch. april's own insides stay on */
const switchable = () => Object.values(plugins).filter(p => !p.required && !p.hidden && !p.name.endsWith("API") && !Object.values(plugins).some(o => o.required && o.dependencies?.includes(p.name)));
export function useSetup(s: Setup) {
    let restart = false;
    withUndo(`Setup changed to ${s.name}`, () => wearFull(s.look));
    for (const p of switchable()) {
        const want = s.on.includes(p.name);
        if (want === isPluginEnabled(p.name)) continue;
        Settings.plugins[p.name].enabled = want;
        if (pluginRequiresRestart(p)) restart = true;
        else if (want !== !!p.started) want ? startPlugin(p) : stopPlugin(p);
    }
    if (restart) promptToRestart("relaunch");
    else showToast({ text: `${s.name} is on`, variant: "success" });
}
function SetupsPage() {
    const s = useSettings(["plugins.LunarThemes.pieces", "plugins.LunarThemes.setups"] as any).plugins.LunarThemes as any;
    const [name, setName] = useState(""), [groups, setNow] = useState(["fonts"]), pieces: Piece[] = s.pieces ?? [], setups: Setup[] = s.setups ?? [];
    const keep = (key: "pieces" | "setups", list: any[]) => { s[key] = JSON.parse(JSON.stringify(list)); };
    const line = (id: string, title: string, about: string, use: () => void, gone: () => void, again?: () => void) => <div key={id} className="fatal-place"><div><span><b>{title}</b><small>{about}</small></span><button className="lunar-mini" onClick={use}>Use</button>{again && <button className="lunar-mini" onClick={again}>Save over it</button>}<button className="lunar-mini" onClick={gone}>Delete</button></div></div>;
    const setupNow = () => ({ at: Date.now(), look: fullLook(), on: switchable().filter(p => isPluginEnabled(p.name)).map(p => p.name) });
    return (
        <>
            <Group title="Setups" about="Your whole look and which plugins are on, together. For example one for gaming and one for work.">
                <div className="lunar-wall-link"><input className="lunar-input" aria-label="Name of the setup" placeholder="Name it" maxLength={40} value={name} onChange={e => setName(e.currentTarget.value)} /><button className="lunar-button lunar-button-main" disabled={!name.trim()} onClick={() => { keep("setups", [{ id: freshId(), name: name.trim(), ...setupNow() }, ...setups]); setName(""); }}>Save how it is now</button></div>
                {setups.map(x => line(x.id, x.name, `${byId(x.look?.LunarThemes?.theme).name} · ${x.on.length} plugins · ${new Date(x.at).toLocaleDateString()}`, () => useSetup(x), () => keep("setups", setups.filter(y => y.id !== x.id)), () => keep("setups", setups.map(y => y.id === x.id ? { ...y, ...setupNow() } : y))))}
            </Group>
            <Group title="Saved pieces" about="Only part of a look, such as your fonts or your pointer, to put on top of any other look.">
                <GroupChips label="What to save" on={groups} set={setNow} />
                <div><button className="lunar-button" disabled={!groups.length} onClick={() => { const base = groups.map(g => GROUPS[g][0]).slice(0, 2).join(" and "); keep("pieces", [{ id: freshId(), name: `${base} ${pieces.length + 1}`, groups, values: only(fullLook(), groups) }, ...pieces]); }}>Save these pieces</button></div>
                {pieces.map(x => line(x.id, x.name, x.groups.map(g => GROUPS[g]?.[0]).join(", "), () => withUndo(`${x.name} put on`, () => wearFull(x.values)), () => keep("pieces", pieces.filter(y => y.id !== x.id))))}
            </Group>
        </>
    );
}
export const MANAGE: Record<string, () => any> = { Places: PlacesPage, "By time": TimePage, History: HistoryPage, Mix: MixPage, Setups: SetupsPage };

/** Undo and redo from anywhere. Ctrl+Z alone belongs to the message box */
export function historyKeys(e: KeyboardEvent) {
    if (!e.ctrlKey || !e.altKey || e.repeat || e.getModifierState("AltGraph")) return;
    if (e.code === "KeyZ" && canUndo()) undo();
    else if (e.code === "KeyY" && canRedo()) redo();
    else return;
    e.preventDefault();
    e.stopPropagation();
}
