/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/** The ones whose own names say little */
const KNOWN_AS: Record<string, string> = { MessageLogger: "Deleted Messages", MessageArchive: "Deleted Message History", ExpressionManager: "Emoji and Sticker Cloner", ServerListIndicators: "Online Friend Count", ClearURLs: "Link Protection", YouTubeActivity: "YouTube Activity", CosmeticPreview: "Try On Cosmetics", FileCheck: "Download Check", SecretGuard: "Leak Guard", StrangerSafety: "Scam and Stranger Warnings" };
/** A plugin's name the way people read it. Inside the code the older ones still start with what april was called before */
export const readableName = (name: string) => KNOWN_AS[name] ?? name.replace(/^(?:Lunar|Fatal)(?=[A-Z])/, "april").replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z](?!s(?![a-z]))[a-z])/g, "$1 $2");
