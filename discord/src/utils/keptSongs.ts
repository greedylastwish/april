/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { useEffect, useReducer } from "@webpack/common";

import type { Song } from "./fatalSpotify";

/** Songs you gave a heart. They stay on this computer, because Spotify doesn't let Discord change your library */
export type Kept = Pick<Song, "id" | "name" | "artist" | "cover">;
const KEY = "FatalKeptSongs", heard = new Set<() => void>();
let kept: Kept[] = [], asked: Promise<void> | undefined;
export const loadKept = () => asked ??= DataStore.get<Kept[]>(KEY).then(l => { kept = l ?? []; heard.forEach(f => f()); }, () => { });
export const isKept = (id?: string) => kept.some(k => k.id === id);
export function keep({ id, name, artist, cover }: Kept) {
    kept = isKept(id) ? kept.filter(k => k.id !== id) : [{ id, name, artist, cover }, ...kept].slice(0, 500);
    void DataStore.set(KEY, kept);
    heard.forEach(f => f());
}
export function useKept() {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => { void loadKept(); heard.add(again); return () => void heard.delete(again); }, []);
    return kept;
}
