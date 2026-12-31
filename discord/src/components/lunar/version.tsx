/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { shownVersion } from "@shared/shownVersion";
import { useEffect, useState } from "@webpack/common";

import { LunarIcon } from "./icons";

const newer = (a: string, b: string) => { const [x, y] = [a, b].map(v => v.split(".").map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
let asked: Promise<any> | undefined;
/** Whether this is the newest april, and what the newer one brings */
export function Version() {
    const [found, setFound] = useState<{ version: string; notes: string[]; } | null>();
    const ask = () => { setFound(undefined); (asked ??= Promise.resolve((VencordNative.pluginHelpers.LunarTheme as any).newest?.() ?? null)).then(setFound, () => setFound(null)); };
    useEffect(ask, []);
    const ready = !!found && newer(found.version, VERSION);
    return (
        <div className="lunar-update" data-ready={ready || undefined}>
            <LunarIcon name={ready ? "sparkle" : "check"} />
            <div role="status"><b>{ready ? `april ${shownVersion(found.version)} is ready` : `april ${shownVersion(VERSION)}`}</b><small>{ready ? "Open april.exe and press Update. Your settings stay" : found === undefined ? "Looking for updates" : found ? "You have the newest one" : "Couldn't reach GitHub to look for updates"}</small></div>
            {!ready && found !== undefined && <button className="lunar-mini" onClick={() => { asked = undefined; ask(); }}>Check again</button>}
            {ready && !!found.notes.length && <details><summary>What's new</summary><ul>{found.notes.map(n => <li key={n}>{n}</li>)}</ul></details>}
        </div>
    );
}

