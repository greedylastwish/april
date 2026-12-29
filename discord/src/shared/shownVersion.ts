/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/**
 * april counts from 1.0.0. Underneath, the number goes on from the ones before it: every april.exe only takes an update
 * with a higher number than its own, so 1.0.0 is 13.0.0 to them. This is the one people see.
 */
export const shownVersion = (v: string) => v.replace(/^(\d+)(?=\.)/, n => +n > 12 ? `${+n - 12}` : n);
