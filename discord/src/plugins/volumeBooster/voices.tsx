/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { Range } from "@components/lunar/colors";
import { FluxDispatcher, MediaEngineStore, Menu, SelectedChannelStore, useReducer, UserStore, useStateFromStores, VoiceStateStore } from "@webpack/common";

/** Discord keeps volumes as strength, and its slider shows how loud that sounds. These go between the two, the way Discord does */
export const toSound = (v: number) => v <= 0 ? 0 : v > 100 ? Math.round((20 * Math.log10(v / 100) / 6 + 1) * 100) : Math.max(0, Math.round((20 * Math.log10(v / 100) + 50) * 2));
export const toStrength = (p: number) => p <= 0 ? 0 : p > 100 ? 100 * 10 ** ((p / 100 - 1) * 6 / 20) : 100 * 10 ** ((p / 100 * 50 - 50) / 20);

const now = (id: string) => toSound(MediaEngineStore.getLocalVolume(id));
const put = (userId: string, percent: number) => FluxDispatcher.dispatch({ type: "AUDIO_SET_LOCAL_VOLUME", context: "default", userId, volume: toStrength(percent) } as any);
const STEPS = [25, 50, 75, 100, 150, 200, 300, 400];
let most = () => 200;
export const setMost = (f: () => number) => void (most = f);

export const userMenu: NavContextMenuPatchCallback = (children, { user }: any) => {
    if (!user || user.id === UserStore.getCurrentUser()?.id || !SelectedChannelStore.getVoiceChannelId()) return;
    const at = now(user.id);
    children.push(<Menu.MenuItem id="fatal-volume" key="fatal-volume" label={`Quick volume: ${at}%`}>{STEPS.filter(s => s <= most()).map(s => <Menu.MenuRadioItem key={s} group="fatal-volume" id={`fatal-volume-${s}`} label={`${s}%`} checked={Math.abs(at - s) < 3} action={() => put(user.id, s)} />)}</Menu.MenuItem>);
};

export function Voices() {
    const [, again] = useReducer((n: number) => n + 1, 0), me = UserStore.getCurrentUser()?.id;
    const ids = useStateFromStores([VoiceStateStore, SelectedChannelStore], () => { const c = SelectedChannelStore.getVoiceChannelId(); return c ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(c) ?? {}).filter(id => id !== me) : undefined; }, [], (a, b) => `${a}` === `${b}`);
    if (!ids) return <p className="lunar-empty">Join a call and everyone in it shows up here.</p>;
    if (!ids.length) return <p className="lunar-empty">You're alone in this call.</p>;
    const all = (f: (id: string) => number) => { ids.forEach(id => put(id, f(id))); again(); };
    return (
        <div className="lunar-stack">
            <div className="lunar-chips" style={{ margin: 0 }}><button className="lunar-chip" onClick={() => all(() => 100)}>Everyone to 100%</button><button className="lunar-chip" onClick={() => all(id => Math.max(0, now(id) - 10))}>All a bit quieter</button><button className="lunar-chip" onClick={() => all(id => Math.min(most(), now(id) + 10))}>All a bit louder</button></div>
            {ids.map(id => { const u = UserStore.getUser(id) as any; return <Range key={id} title={u?.globalName ?? u?.username ?? "Someone"} value={Math.min(most(), now(id))} min={0} max={most()} step={5} show={v => v ? `${v}%` : "Silent"} set={v => { put(id, v); again(); }} />; })}
        </div>
    );
}
