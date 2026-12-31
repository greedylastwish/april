/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export type Kind = "decoration" | "effect" | "nameplate";
export interface Effect { src: string; loop?: boolean; width?: number; height?: number; duration?: number; start?: number; loopDelay?: number; position?: { x?: number; y?: number; }; zIndex?: number; }
export interface Cosmetic { key: string; kind: Kind; name: string; group: string; asset: string; still?: string; effects?: Effect[]; sku?: string; price?: string; /** Not sold: someone here wears it, and the shop doesn't have it */ reward?: boolean; }

const KINDS: Record<number, Kind> = { 0: "decoration", 1: "effect", 2: "nameplate" }, CDN = "https://cdn.discordapp.com";
export const decorationUrl = (asset: string, moving = true) => `${CDN}/avatar-decoration-presets/${encodeURIComponent(asset)}.png?size=160&passthrough=${moving}`;
export const nameplateUrl = (asset: string, file: string) => `${CDN}/assets/collectibles/${asset.split("/").map(encodeURIComponent).join("/").replace(/\/?$/, "/")}${file}`;
const get = (o: any, ...names: string[]) => { for (const n of names) if (o?.[n] != null) return o[n]; };
export function priceOf(prices: any): string | undefined {
    for (const p of Object.values(prices ?? {}) as any[]) {
        const one = (get(p, "country_prices", "countryPrices")?.prices ?? []).find((x: any) => x?.currency && !/orb/i.test(x.currency) && x.amount > 0);
        if (one) try { return new Intl.NumberFormat(undefined, { style: "currency", currency: String(one.currency).toUpperCase() }).format(one.amount / 10 ** (one.exponent ?? 2)); } catch { /* Then no price */ }
    }
}
/** One item, in the way Discord's server or its app writes it */
export function toCosmetic(item: any, name = "", group = "", price?: string): Cosmetic | undefined {
    const kind = KINDS[item?.type], asset = kind === "effect" ? get(item, "thumbnailPreviewSrc", "thumbnail_preview_src", "reducedMotionSrc", "reduced_motion_src") ?? "" : item?.asset, sku = get(item, "sku_id", "skuId") ?? item?.id;
    if (!kind || typeof asset !== "string" || !asset && !item.effects?.length) return;
    return { key: `${kind}:${kind === "effect" ? sku : asset}`, kind, name: name || get(item, "title", "label") || "Without a name", group, asset, sku, price, still: kind === "effect" ? get(item, "staticFrameSrc", "static_frame_src", "reducedMotionSrc", "reduced_motion_src") : undefined, effects: kind === "effect" ? item.effects : undefined };
}
/** Everything in the shop. Sets are left out, since what's in them is there one by one too */
export function fromShop(body: any): Cosmetic[] {
    const out = new Map<string, Cosmetic>();
    for (const c of get(body, "categories") ?? (Array.isArray(body) ? body : []))
        for (const p of c?.products ?? []) {
            const products = p.items?.length === 1 ? [p] : get(p, "bundled_products", "bundledProducts") ?? [p];
            for (const one of products) for (const item of one.items ?? []) { const got = toCosmetic(item, one.name ?? p.name, c.name ?? "", one === p ? priceOf(p.prices) : undefined); if (got && (!out.has(got.key) || got.price)) out.set(got.key, got); }
        }
    return [...out.values()];
}
/** What the people Discord has loaded are wearing that the shop doesn't sell. Who wears it isn't noted, only that it exists */
export function wornOnly(users: any[], shop: Cosmetic[]): Cosmetic[] {
    const known = new Set(shop.map(c => c.key)), out = new Map<string, Cosmetic>();
    for (const u of users) {
        const d = get(u, "avatarDecorationData", "avatar_decoration_data"), n = u?.collectibles?.nameplate;
        for (const [type, x] of [[0, d], [2, n]] as const) { const got = x && toCosmetic({ ...x, type, sku_id: get(x, "sku_id", "skuId") }, "", "Not in the shop"); if (got && !known.has(got.key)) out.set(got.key, { ...got, reward: true }); }
    }
    return [...out.values()];
}
