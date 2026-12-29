/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * There are thousands of these, and most of the time you only wear one. So the list (more.data.ts) stays in a file next to
 * april, and is only read while the Themes page is open. Closing april lets go of it again.
 */

let open: Map<string, string> | undefined;
/** The few that were asked for while the list is closed */
const asked = new Map<string, string>();
const closers = new Set<() => void>();

export const isLater = (id: string) => /^(wh|zc|pn|mb|mx|mp|kc|sb|yd|gs|ac|pi)[a-z\d]+$/.test(id);
/** These are videos */
export const isMoving = (id: string) => /^m[bpx]\d+$/.test(id);
export const allRows = () => open ??= new Map(VencordNative.themeRows().split("\n").filter(Boolean).map(row => [row.slice(0, row.indexOf("|")), row]));
export const isOpen = () => !!open;

/** One theme's row, looked up in the text itself while the list isn't open */
export function rowOf(id: string) {
    if (!isLater(id)) return;
    if (open) return open.get(id);
    let row = asked.get(id);
    if (row === undefined) {
        if (asked.size > 60) asked.clear();
        asked.set(id, row = VencordNative.themeRows(id));
    }
    return row || undefined;
}
export const onClose = (f: () => void) => void closers.add(f);
export function closeRows() {
    open = undefined;
    closers.forEach(f => f());
}
