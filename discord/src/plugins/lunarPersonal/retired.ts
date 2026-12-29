/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Choices that aren't offered any more: weaker twins of one that stayed, or ones that never fit in. They still work for
 * whoever has one on, and show in the list until something else is picked. Sorted by the name above their list
 */
const RETIRED: Record<string, string> = {
    "Whole layout": "cinema island edge letter wide", "Space between panels": "hair huge frame", "Channel and DM list": "blocks mono", "Member list": "cards", Messages: "glass ruled corner", Profiles: "center",
    "What's open": "double plate", "Pointing at a row": "rule", "Day dividers": "thick dash", "Category names": "center fade", "Message box": "double cut", "Ping numbers": "tag", "Window buttons": "bars",
    "Right-click menus": "sharp cut mono ruled", Tooltips: "paper", Scrollbars: "block stripe ladder blade", "Status dots": "faint", "Emoji in messages": "grey spin", "Loading animation": "pulse",
    "Pictures on servers": "diamond shield cut slant", "New messages line": "dashed", Mentions: "fill", "Messages that ping you": "stripe", "Room between people": "dots", "Pictures in chat": "grey double film sharp", "Discord's own animations": "slow",
    "Picture frame": "broken ticks corners shards gears", "Click effect": "slash ticks dots shards cards antiques relics bolts", Pointer: "blade spire clockhand winder gearbit probe hud scrollwork outline rw-glowing-crystal rw-steampunk-cursors rw-gem-cursors rw-steampunk-3d",
    Outline: "chase counter pixels pendulum heartbeat scanner waterfall lift barber corners glitch morse confetti", Trail: "moon pixel confetti ghost dots triangles squares spooky ocean cards", "Typing animation": "terminal underline signal bounce spin flip echo blots spooky cozy",
    "Corner ornaments": "chains webs metal circuit clockwork geometric abstract", Sets: "Arcade|Glitch|Clockwork|Jelly|Ink|Stage|Blade",
    Appearing: "left right slash iris curtain blinds flash stretch door spin glitch flip", Pointing: "wobble left ring deep vivid turn tip", Pressing: "small dark twist"
};
const OUT = new Map(Object.entries(RETIRED).map(([label, ids]) => [label, new Set(ids.split(ids.includes("|") ? "|" : " "))]));
export const isRetired = (label: string, id: string) => !!OUT.get(label)?.has(id);
/** Everything that's still offered, and the one in use even if it isn't */
export const offered = <T>(label: string, list: Record<string, T>, now?: string) => Object.entries(list).filter(([id]) => id === now || !isRetired(label, id));
