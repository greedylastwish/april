/*
 * april for Desktop, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** The newest april on GitHub. Asked once when Home opens, and nothing about you goes with it */
export async function newest(): Promise<{ version: string; notes: string[]; } | null> {
    try {
        const r = await fetch("https://github.com/greedylastwish/april/releases/latest/download/update.json", { signal: AbortSignal.timeout(8000) });
        const { discord, notes } = await r.json();
        return /^\d+\.\d+\.\d+$/.test(discord) ? { version: discord, notes: Array.isArray(notes) ? notes.map(String).slice(0, 12) : [] } : null;
    } catch {
        return null;
    }
}
