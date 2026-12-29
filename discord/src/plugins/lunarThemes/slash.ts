/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { onStage } from "@utils/lunarStage";
import { SWORD } from "@utils/fatalArt";

/*
 * The blossom on the home button. Point at it and it hops up, twirls twice while it lets go of a few petals, and settles back
 * down. It's drawn on a small canvas that only exists while it plays, so it costs nothing the rest of the time.
 */

const HOME = '[data-list-item-id="guildsnav___home"]';
const ART = 150, SIZE = 210, LENGTH = 1500, { PI } = Math;
const PINKS = ["#ffe6f4", "#ffc3e4", "#ffa3d4", "#e3c6ff"];

/** Time, height, turn, width, height of it, and how it gets there */
type Key = [t: number, y: number, turn: number, wide: number, tall: number, ease: (k: number) => number];
const out = (k: number) => 1 - (1 - k) ** 3, soft = (k: number) => k * k * (3 - 2 * k), fall = (k: number) => k * k;
const KEYS: Key[] = [
    [0, 0, 0, 1, 1, soft],
    [110, 3, -12, 1.14, 0.84, soft],     // ducks
    [400, -15, 300, 1.18, 1.18, out],    // up, already turning
    [620, -11, 610, 1.16, 1.16, soft],   // hangs there
    [800, 2, 714, 1.16, 0.82, fall],     // lands
    [930, -4, 723, 0.95, 1.08, out],
    [1060, 0.6, 718, 1.05, 0.95, soft],
    [1200, 0, 720, 1, 1, soft]
];
function pose(t: number) {
    const i = KEYS.findIndex(k => k[0] >= t);
    if (i < 1) return KEYS[i < 0 ? KEYS.length - 1 : 0].slice(1, 5) as number[];
    const a = KEYS[i - 1], b = KEYS[i], k = b[5]((t - a[0]) / (b[0] - a[0]));
    return [1, 2, 3, 4].map(n => (a[n] as number) + ((b[n] as number) - (a[n] as number)) * k);
}

interface Bit { born: number; life: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; color: string; star: boolean; }
let art: HTMLImageElement | undefined, busy = false, wanted = () => true;
function ready() {
    if (art) return;
    art = new Image();
    art.src = SWORD;
}

export function paint(c: CanvasRenderingContext2D, t: number, unit: number, bits: Bit[]) {
    const mid = SIZE / 2;
    c.save();
    c.clearRect(0, 0, SIZE, SIZE);
    c.translate(mid, mid);

    // A soft light behind it while it's in the air
    const lit = Math.max(0, Math.sin(Math.min(1, t / 900) * PI));
    const halo = c.createRadialGradient(0, 0, 4, 0, 0, 50);
    halo.addColorStop(0, `rgba(255,190,232,${lit * 0.55})`);
    halo.addColorStop(0.5, `rgba(190,160,255,${lit * 0.26})`);
    halo.addColorStop(1, "rgba(150,150,255,0)");
    c.fillStyle = halo;
    c.fillRect(-mid, -mid, SIZE, SIZE);

    // Where it lands, a ring runs out
    if (t > 790 && t < 1190) {
        const k = out((t - 790) / 400);
        c.strokeStyle = `rgba(255,190,232,${(1 - k) * 0.9})`;
        c.lineWidth = 2.6 * (1 - k) + 0.3;
        c.beginPath(); c.arc(0, 0, 22 + k * 34, 0, PI * 2); c.stroke();
    }

    const bit = (b: Bit) => {
        const age = t - b.born;
        if (age < 0 || age > b.life) return;
        const k = age / b.life, slow = (1 - Math.exp(-0.0042 * age)) / 0.0042, x = b.x + b.vx * slow + Math.sin(age / 130 + b.turn) * 2.4 * k, y = b.y + b.vy * slow + 0.00004 * age * age;
        c.save();
        c.translate(x, y); c.rotate(b.turn + b.spin * age);
        c.globalAlpha = Math.min(1, age / 60) * (1 - k) ** 0.7;
        c.fillStyle = b.color;
        c.beginPath();
        if (b.star) for (let i = 0; i < 8; i++) { const w = i * PI / 4, d = b.size * (i % 2 ? 0.28 : 1) * Math.sin(k * PI); c[i ? "lineTo" : "moveTo"](Math.cos(w) * d, Math.sin(w) * d); }
        else {
            // A petal with its little notch, seen from the side now and then
            c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(age / 170 + b.turn)));
            const s = b.size;
            c.moveTo(-s, 0); c.bezierCurveTo(-s * 0.4, -s * 0.85, s * 0.6, -s * 0.8, s, -s * 0.24); c.lineTo(s * 0.76, 0); c.lineTo(s, s * 0.24); c.bezierCurveTo(s * 0.6, s * 0.8, -s * 0.4, s * 0.85, -s, 0);
        }
        c.fill();
        c.restore();
    };
    bits.forEach((b, i) => { if (i % 3 === 0) bit(b); });

    const draw = (at: number, alpha: number) => {
        const [y, turn, wide, tall] = pose(at);
        c.save();
        c.translate(0, y); c.scale(wide * unit, tall * unit); c.rotate(turn * PI / 180);
        c.globalAlpha = alpha;
        if (art) c.drawImage(art, -ART / 2, -ART / 2);
        c.restore();
    };
    draw(t, 1);
    bits.forEach((b, i) => { if (i % 3) bit(b); });
    c.restore();
}

export function sparks(random = Math.random) {
    const bits: Bit[] = [], add = (born: number, angle: number, speed: number, from: number, star = false) => bits.push({
        born, life: star ? 420 + random() * 260 : 620 + random() * 420, x: Math.cos(angle) * from, y: Math.sin(angle) * from - 8, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        turn: random() * PI * 2, spin: (random() - 0.5) * 0.012, size: star ? 3 + random() * 2.5 : 3.6 + random() * 2.8, color: star ? "#fff6fc" : PINKS[Math.floor(random() * PINKS.length)], star
    });
    // Let go one after the other while it turns, then a few more where it lands
    for (let i = 0; i < 14; i++) add(190 + i * 28, i / 14 * PI * 4, 0.12 + random() * 0.14, 14);
    for (let i = 0; i < 9; i++) add(800, -PI * (0.05 + 0.9 * i / 8), 0.14 + random() * 0.14, 12);
    for (let i = 0; i < 7; i++) add(260 + random() * 620, random() * PI * 2, 0.02, 22 + random() * 22, true);
    return bits;
}

function play(home: HTMLElement) {
    const icon = home.querySelector<HTMLElement>('[class*="childWrapper_"]') ?? home, box = icon.getBoundingClientRect();
    if (!box.width || !art?.complete) return;
    busy = true;
    const sharp = Math.min(2, devicePixelRatio || 1), canvas = Object.assign(document.createElement("canvas"), { width: SIZE * sharp, height: SIZE * sharp, className: "lunar-slash" });
    canvas.style.cssText = `left:${box.left + box.width / 2 - SIZE / 2}px;top:${box.top + box.height / 2 - SIZE / 2}px;width:${SIZE}px;height:${SIZE}px`;
    onStage(canvas);
    home.dataset.lunarSlash = "";
    const c = canvas.getContext("2d")!, bits = sparks(), start = performance.now(), unit = (box.width - 2) / ART;
    const frame = (now: number) => {
        const t = now - start;
        if (t >= LENGTH || !home.isConnected) {
            canvas.remove();
            delete home.dataset.lunarSlash;
            return void (busy = false);
        }
        c.setTransform(sharp, 0, 0, sharp, 0, 0);
        paint(c, t, unit, bits);
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function over(e: PointerEvent) {
    if (busy) return;
    const home = (e.target as Element).closest?.<HTMLElement>(HOME);
    // Moving about inside it doesn't start it again
    if (!home || home.contains(e.relatedTarget as Node) || !wanted()) return;
    play(home);
}

export function startSlash(when: () => boolean) {
    wanted = when;
    ready();
    document.addEventListener("pointerover", over, { passive: true });
}
export function stopSlash() { document.removeEventListener("pointerover", over); }
