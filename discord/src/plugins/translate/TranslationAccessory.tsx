/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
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

import { Message } from "@vencord/discord-types";
import { Parser, useEffect, UserStore, useState } from "@webpack/common";

import { settings } from "./settings";
import { TranslateIcon } from "./TranslateIcon";
import { cl, hasWords, translate, TranslationValue } from "./utils";

type State = TranslationValue | "busy" | undefined;
const setters = new Map<string, Set<(v: State) => void>>();
/** What someone already closed stays closed while Discord is open */
const closed = new Set<string>();
const give = (id: string, v: State) => setters.get(id)?.forEach(f => f(v));

/** Translates one message and shows it there. The place says it's busy meanwhile */
export async function translateMessage(id: string, text: string) {
    closed.delete(id);
    give(id, "busy");
    try {
        give(id, await translate("received", text));
    } catch {
        give(id, undefined);
    }
}

// Two at a time, so opening a busy chat doesn't send Google fifty questions at once
const queue: (() => Promise<void>)[] = [];
let going = 0;
function run() {
    while (going < 2 && queue.length) {
        going++;
        queue.shift()!().finally(() => { going--; run(); });
    }
}
const short = (code = "") => code.toLowerCase().split("-")[0], same = (a: string, b: string) => a.replace(/\W/gu, "").toLowerCase() === b.replace(/\W/gu, "").toLowerCase();
/** Nothing is shown for a message that's in your language already */
function byItself(id: string, text: string) {
    let gone = false;
    queue.push(async () => {
        if (gone) return;
        const got = await translate("received", text, true).catch(() => undefined);
        if (got && !gone && short(got.code) !== short(settings.store.receivedOutput) && !same(got.text, text)) give(id, got);
    });
    run();
    return () => { gone = true; };
}

export function TranslationAccessory({ message }: { message: Message; }) {
    const [shown, setShown] = useState<State>(), { received, show, receivedOutput } = settings.use(["received", "show", "receivedOutput"]);
    const linked = !!(message as any).vencordEmbeddedBy, text = message.content;

    useEffect(() => {
        if (linked) return;
        const all = setters.get(message.id) ?? new Set();
        setters.set(message.id, all.add(setShown));
        return () => { all.delete(setShown); if (!all.size) setters.delete(message.id); };
    }, []);
    useEffect(() => {
        setShown(undefined);
        if (linked || received !== "auto" || closed.has(message.id) || message.author?.id === UserStore.getCurrentUser()?.id || !hasWords(text)) return;
        return byItself(message.id, text);
    }, [received, receivedOutput, text]);

    if (!shown) return null;
    if (shown === "busy") return <span className={cl("accessory")} role="status">Translating</span>;
    return (
        <div className={cl("accessory")} data-instead={show === "instead" || undefined}>
            <div>{Parser.parse(shown.text)}</div>
            {!!shown.others?.length && <small className={cl("others")}>Or: {shown.others.join(", ")}</small>}
            <small><TranslateIcon width={14} height={14} />From {shown.sourceLanguage}<button className={cl("dismiss")} onClick={() => { closed.add(message.id); setShown(undefined); }}>{show === "instead" ? "Show original" : "Hide"}</button></small>
        </div>
    );
}
