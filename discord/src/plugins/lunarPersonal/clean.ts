/*
 * Fatal, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** A font's name without anything that could end the CSS it's put in */
export const clean = (name: string) => String(name ?? "").replace(/[^\p{L}\p{N} _-]/gu, "").trim();
