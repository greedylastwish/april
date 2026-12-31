/*
 * april, a fork of Vencord
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { LunarIcon } from "@components/lunar/icons";
import { addPanel, removePanel } from "@utils/lunarDock";
import definePlugin from "@utils/types";
import { IconUtils, RestAPI, useEffect, useMemo, useState, UserProfileStore, UserStore } from "@webpack/common";

import { Cosmetic, decorationUrl, fromShop, Kind, nameplateUrl, toCosmetic, wornOnly } from "./catalog";

let shop: Cosmetic[] | undefined;
const TABS: [string, Kind | "reward"][] = [["Not in the shop", "reward"], ["Decorations", "decoration"], ["Effects", "effect"], ["Nameplates", "nameplate"]];
const hex = (n?: number | null) => typeof n === "number" ? `#${n.toString(16).padStart(6, "0")}` : undefined;

function Effects({ c }: { c: Cosmetic; }) {
    // The first layer opens it, the looping one stays. Showing every layer that loops is what it looks like most of the time
    const layers = c.effects?.filter(e => e.loop) ?? [], shown = layers.length ? layers : c.effects?.slice(-1) ?? [];
    return shown.length ? <>{shown.map(e => <img key={e.src} className="fcp-effect" src={e.src} alt="" style={{ top: e.position?.y ?? 0 }} />)}</> : <img className="fcp-effect" src={c.asset} alt="" />;
}
/** You, wearing it. Only drawn here: nothing about your account changes */
function OnYou({ worn }: { worn: Partial<Record<Kind, Cosmetic>>; }) {
    const me = UserStore.getCurrentUser() as any, mine = me && UserProfileStore.getUserProfile?.(me.id) as any, name = me?.globalName ?? me?.username ?? "You", face = me ? IconUtils.getUserAvatarURL(me, true, 128) : "", [one, two] = mine?.themeColors ?? [], { decoration, effect, nameplate } = worn;
    const Face = ({ size }: { size: number; }) => <span className="fcp-face" style={{ width: size, height: size }}><img src={face} alt="" />{decoration && <img className="fcp-deco" src={decorationUrl(decoration.asset)} alt="" />}</span>;
    return (
        <div className="fcp-you">
            <div className="fcp-card" style={one != null ? { background: `linear-gradient(${hex(one)}, ${hex(two ?? one)})` } : undefined}>
                <div className="fcp-banner" style={{ background: mine?.banner && me ? `url("https://cdn.discordapp.com/banners/${me.id}/${mine.banner}.png?size=480") center / cover` : hex(mine?.accentColor) }} />
                <Face size={80} /><b>{name}</b><small>{me?.username}</small><p>{mine?.bio ? String(mine.bio).slice(0, 90) : "Your profile"}</p>
                {effect && <Effects key={effect.key} c={effect} />}
            </div>
            <div className="fcp-rows">
                <h4>In the member list</h4><div className="fcp-row">{nameplate && <video key={nameplate.key} src={nameplateUrl(nameplate.asset, "asset.webm")} poster={nameplateUrl(nameplate.asset, "static.png")} autoPlay loop muted playsInline />}<Face size={32} /><span>{name}</span></div>
                <h4>In a chat</h4><div className="fcp-chat"><Face size={40} /><p><b>{name}</b><span>How does this look?</span></p></div>
            </div>
        </div>
    );
}
const Thumb = ({ c }: { c: Cosmetic; }) => c.kind === "nameplate" ? <img loading="lazy" src={nameplateUrl(c.asset, "static.png")} alt="" /> : <img loading="lazy" src={c.kind === "decoration" ? decorationUrl(c.asset, false) : c.still || c.asset} alt="" />;

function Panel() {
    const [list, setList] = useState(shop), [no, setNo] = useState(""), [tab, setTab] = useState<Kind | "reward">("reward"), [find, setFind] = useState(""), [worn, setWorn] = useState<Partial<Record<Kind, Cosmetic>>>({}), [names, setNames] = useState<Record<string, string>>({}), [extra, setExtra] = useState<Cosmetic[]>([]);
    const load = () => { setNo(""); RestAPI.get({ url: "/collectibles-categories/v2", query: { include_bundles: true, variants_return_style: 2 } as any, oldFormErrors: true }).then(({ body }: any) => setList(shop = fromShop(body)), () => setNo("Discord didn't hand out its shop right now.")); };
    useEffect(() => { if (!shop) load(); }, []);
    const rewards = useMemo(() => wornOnly(Object.values(UserStore.getUsers?.() ?? {}), list ?? []), [list]), look = find.trim().toLowerCase();
    const here = [...tab === "reward" ? [...extra, ...rewards] : (list ?? []).filter(c => c.kind === tab)].filter(c => !look || `${names[c.sku!] ?? c.name} ${c.group}`.toLowerCase().includes(look)).slice(0, 120);
    const number = /\b\d{17,20}\b/.exec(find)?.[0];
    const product = (sku: string) => RestAPI.get({ url: `/collectibles-products/${sku}`, oldFormErrors: true }).then(({ body }: any) => body);
    const wear = (c: Cosmetic) => {
        setWorn(w => ({ ...w, [c.kind]: w[c.kind]?.key === c.key ? undefined : c }));
        // The shop doesn't list it, so its name is asked for on its own
        if (c.reward && c.sku && !names[c.sku]) product(c.sku).then(b => b?.name && setNames(n => ({ ...n, [c.sku!]: b.name })), () => { });
    };
    const byNumber = () => product(number!).then(b => { const got = (b?.items ?? []).map((i: any) => toCosmetic(i, b.name, "")).filter(Boolean) as Cosmetic[]; if (!got.length) throw 0; setExtra(e => [...got, ...e.filter(x => !got.some(g => g.key === x.key))]); setTab("reward"); setFind(""); got.forEach(c => setWorn(w => ({ ...w, [c.kind]: c }))); }).catch(() => setNo("Discord doesn't know that number, or it isn't a cosmetic."));
    const on = Object.values(worn).filter(Boolean) as Cosmetic[];
    return (
        <div className="lunar-stack fcp">
            <section className="lunar-group"><OnYou worn={worn} />
                <div className="fcp-worn">{on.length ? on.map(c => <button key={c.key} className="lunar-chip" title="Take it off" onClick={() => wear(c)}><LunarIcon name="close" size={14} />{names[c.sku!] ?? c.name}{c.price ? `, ${c.price}` : c.reward ? ", not sold" : ""}</button>) : <small>Press anything below to try it on. Only you see it, and nothing is bought or changed.</small>}</div>
            </section>
            <section className="lunar-group">
                <div className="fcp-top"><div className="lunar-tabs" role="tablist">{TABS.map(([n, id]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{n}</button>)}</div><input className="lunar-input" aria-label="Search" placeholder="Search, or paste an item's number" value={find} onChange={e => setFind(e.currentTarget.value)} />{number && <button className="lunar-button" onClick={byNumber}>Look it up</button>}</div>
                {tab === "reward" && <p className="fcp-note">Event and gift rewards are never in the shop. These are the ones people you've come across since Discord started are wearing, so open the member list of a big server to find more. Discord only shows profile effects in the shop, or by their number.</p>}
                {no && <p className="fcp-note">{no} <button className="lunar-mini" onClick={load}>Try again</button></p>}
                {!list && !no ? <p className="lunar-empty">One moment…</p> : <div className="fcp-grid" data-kind={tab}>{here.map(c => <button key={c.key} data-kind={c.kind} aria-pressed={worn[c.kind]?.key === c.key} onClick={() => wear(c)}><Thumb c={c} /><b>{names[c.sku!] ?? c.name}</b><small>{c.price ?? (c.reward ? { decoration: "Decoration", nameplate: "Nameplate", effect: "Effect" }[c.kind] : c.group)}</small></button>)}</div>}
                {list && !here.length && <p className="lunar-empty">{look ? "Nothing by that name." : "Nothing here yet."}</p>}
            </section>
        </div>
    );
}

export default definePlugin({
    name: "CosmeticPreview",
    description: "Try decorations, profile effects and nameplates on your own profile first, also gift and event rewards that aren't in the shop",
    tags: ["Appearance", "Fun"],
    searchTerms: ["nitro", "gift", "event", "shop", "avatar decoration", "profile effect", "nameplate", "cosmetics", "try on"],
    authors: [{ name: "april", id: 0n }],
    enabledByDefault: true,
    start: () => addPanel({ id: "cosmetics", icon: "sparkle", name: "Try on cosmetics", Component: Panel }),
    stop: () => { removePanel("cosmetics"); shop = undefined; }
});
