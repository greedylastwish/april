/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./logo.css";

import { BRAND } from "@utils/fatal";
import { LETTERS, SWORD } from "@utils/fatalArt";

/** Where each petal goes, in widths of the logo: sideways, down, turn, how long it takes, when it starts, and its size and color */
const PETALS = [
    [-0.34, 0.52, -230, 5.6, 0, 0.062, "#ffc3e4"], [0.12, 0.6, 200, 6.4, -1.3, 0.05, "#ffa3d4"], [-0.62, 0.48, -320, 7.2, -2.9, 0.056, "#ffe0f1"],
    [0.2, 0.44, 260, 5.9, -4.1, 0.044, "#e3c6ff"], [-0.16, 0.66, 160, 6.8, -5.4, 0.058, "#ffb4dc"]
] as const;
/** What flies out when you point at it */
const BURST = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * Math.PI * 2 - 1.2; return [Math.cos(a) * 0.3, Math.sin(a) * 0.26 + 0.05, i % 2 ? 210 : -190]; });

/** The name, with a blossom that sways on the i and lets go of its petals. Only transform and opacity move, so it costs next to nothing */
export const FatalLogo = ({ height }: { height: number; }) => {
    const width = Math.round(height * 720 / 366);
    return (
        <span className="fatal-logo" role="img" aria-label={BRAND} style={{ width, height, "--lw": `${width}px` } as any}>
            <img src={LETTERS} alt="" width={width} height={height} draggable={false} />
            {PETALS.map(([x, y, turn, time, late, size, color], i) => <i key={i} style={{ "--x": x, "--y": y, "--t": `${turn}deg`, "--s": size, "--c": color, animationDuration: `${time}s`, animationDelay: `${late}s` } as any} />)}
            <b><img src={SWORD} alt="" draggable={false} /></b>
            {BURST.map(([x, y, turn], i) => <u key={i} style={{ "--x": x, "--y": y, "--t": `${turn}deg`, "--c": PETALS[i % 5][6] } as any} />)}
        </span>
    );
};
