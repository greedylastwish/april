/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const KEY = "FatalSafeStart";
// Discord takes this away from the page a moment later, so it's held on to
const box = typeof window === "undefined" ? undefined : window.localStorage;
/** One start with every plugin and all styling off, to see whether a problem comes from april. The next start is normal again */
export const SAFE = box?.getItem(KEY) === "1";
if (SAFE) box?.removeItem(KEY);
export const nextStartSafe = () => box?.setItem(KEY, "1");
