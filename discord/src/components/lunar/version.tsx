/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { shownVersion } from "@shared/shownVersion";
import { findNewest, Found, inCall, isNewer, upgrade } from "@utils/lunarUpdate";
import { relaunch } from "@utils/native";
import { useEffect, useState } from "@webpack/common";

import { LunarIcon } from "./icons";

/** Whether this is the newest april, and what the newer one brings */
export function Version() {
    const [found, setFound] = useState<Found | null>(), [state, setState] = useState(""), [step, setStep] = useState<"" | "busy" | "ready">("");
    const ask = (again = false) => { setFound(undefined); findNewest(again).then(setFound); };
    useEffect(() => ask(), []);
    const ready = !!found && isNewer(found.version);
    async function go() {
        if (step === "ready") return relaunch();
        setStep("busy");
        const wrong = await upgrade(setState);
        if (!wrong && !inCall()) { setState("Restarting Discord"); return void setTimeout(relaunch, 700); }
        setState(wrong ?? "It's in. You're in a call, so restart Discord whenever you like");
        setStep(wrong ? "" : "ready");
    }
    return (
        <div className="lunar-update" data-ready={ready || undefined}>
            <LunarIcon name={ready ? "sparkle" : "check"} />
            <div role="status"><b>{ready ? `april ${shownVersion(found.version)} is ready` : `april ${shownVersion(VERSION)}`}</b><small>{state ? state : ready ? "Discord restarts when it's in. Your settings stay" : found === undefined ? "Looking for updates" : found ? "You have the newest one" : "Couldn't reach GitHub to look for updates"}</small></div>
            {!ready && found !== undefined && <button className="lunar-mini" onClick={() => ask(true)}>Check again</button>}
            {ready && <button className="lunar-mini" disabled={step === "busy"} onClick={go}>{step === "ready" ? "Restart now" : "Upgrade"}</button>}
            {ready && !!found.notes.length && <details><summary>What's new</summary><ul>{found.notes.map(n => <li key={n}>{n}</li>)}</ul></details>}
        </div>
    );
}

