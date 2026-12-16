"use client";

import type { ChatHud, Game } from "@/game/engine";
import type { Lang } from "@/game/i18n";
import { trMsg } from "@/game/hudMsg";
import { BAG_CAP, ITEMS, ITEM_IDS, type ItemId } from "@/game/trade";
import { fishIds, fishSeason, GRILL, isFish, SPECIES } from "@/game/food";
import { WEAPON_IDS, type ArmId, type WeaponId } from "@/game/weapons";
import { OUTFIT_IDS, type OutfitId } from "@/game/outfit";
import { FORGE_MAX } from "@/game/forge";
import { useT } from "./useT";
import { useButtons } from "./useInput";

/** Talking to someone (T / d-pad up / Cakap), trading at a shop, a blade at the smith's, or the peti at home. The world holds still meanwhile. */
export function ChatPanel({ view, game, lang }: { view: ChatHud; game: Game | null; lang: Lang }) {
  const t = useT(lang);
  const buttons = useButtons(lang);
  const say = view.line.map((m) => trMsg(lang, m)).join(" ");
  const p = view.panel;
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  return (
    <div className={`pantun-choice chat-panel${view.face ? " face" : ""}${p ? " goods" : ""}`} role="dialog" aria-label={t("chat.aria")} onPointerDown={stop}>
      <p className="pantun-where">{trMsg(lang, view.who)}</p>
      {say && <blockquote className="chat-say">&ldquo;{say}&rdquo;</blockquote>}

      {!p && (
        <>
          <ol className="pantun-opts" style={{ "--rows": Math.ceil(view.opts.length / 2) } as React.CSSProperties}>
            {view.opts.map((o, i) => (
              <li key={o}>
                <button className={`pantun-opt${view.sel === i ? " on" : ""}`} onClick={() => game?.chatPick(i)}>
                  <kbd>{i + 1}</kbd>
                  <span>{t(`chat.opt.${o}`)}</span>
                  {o === "taunt" && <em className="dim small">{t("chat.tag.taunt")}</em>}
                </button>
              </li>
            ))}
          </ol>
          {buttons.device !== "touch" && <p className="pantun-help dim small">{buttons.name(t(buttons.device === "pad" ? "chat.help.pad" : "chat.help"))}</p>}
        </>
      )}

      {p?.kind === "trade" && (
        <div className="chat-trade">
          <p className="chat-purse">
            {t("chat.trade.purse", { n: p.pitis })}
            {p.greeted && <em className="gold"> · {t("chat.trade.off")}</em>}
          </p>
          {p.sells.length > 0 && (
            <>
              <h4>{t("chat.trade.sells")}</h4>
              <ul className="chat-rows">
                {p.sells.map((r) => (
                  <li key={r.id}>
                    <span>{t(`item.${r.id}`)}</span>
                    <b>{r.price}</b>
                    <button className="btn sm" disabled={!r.ok} onClick={() => game?.tradeBuy(r.id)}>
                      {t("chat.trade.buy")}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {p.buys.length > 0 && (
            <>
              <h4>{p.hawk ? t("chat.hawk.title") : t("chat.trade.buys")}</h4>
              <ul className="chat-rows">
                {p.buys.map((r) => (
                  <li key={r.id}>
                    <span>
                      {t(`item.${r.id}`)} <i className="dim small">{t("chat.trade.have", { n: r.n })}</i>
                    </span>
                    <b>{r.price}</b>
                    <button className="btn sm" disabled={r.n <= 0} onClick={() => game?.tradeSell(r.id)}>
                      {t("chat.trade.sell")}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button className="btn ghost" onClick={() => game?.chatBack()}>
            {t("chat.trade.back")} {buttons.device !== "touch" && <kbd>{buttons.device === "pad" ? buttons.button(1) : buttons.key("KeyX")}</kbd>}
          </button>
        </div>
      )}

      {p?.kind === "forge" && (
        <div className="chat-trade">
          <p className="chat-purse">
            {t("chat.trade.purse", { n: p.pitis })}
            {p.greeted && <em className="gold"> · {t("chat.trade.off")}</em>}
          </p>
          <h4>{t("chat.forge.title")}</h4>
          <ul className="chat-rows chat-forge">
            {p.rows.map((r) => (
              <li key={r.id}>
                <span>
                  {t(`arm.${r.id}`)} <i className="dim small">{r.tier ? t(`forge.${r.id}.${r.tier}.name`) : t("forge.plain")}</i>
                  {r.tier < FORGE_MAX && (
                    <small className="dim">
                      {t(`forge.${r.id}.${r.tier + 1}.name`)}: {t(`forge.${r.id}.${r.tier + 1}.desc`)}
                    </small>
                  )}
                </span>
                {r.price !== null ? (
                  <>
                    <b>{r.price}</b>
                    <button className="btn sm" disabled={!r.ok} onClick={() => game?.forgeArm(r.id)}>
                      {t("chat.forge.do")}
                    </button>
                  </>
                ) : (
                  <em className="dim small chat-done">{t("chat.forge.max")}</em>
                )}
              </li>
            ))}
          </ul>
          <button className="btn ghost" onClick={() => game?.chatBack()}>
            {t("chat.trade.back")} {buttons.device !== "touch" && <kbd>{buttons.device === "pad" ? buttons.button(1) : buttons.key("KeyX")}</kbd>}
          </button>
        </div>
      )}

      {p?.kind === "store" && (
        <div className="chat-trade">
          <h4>{t(`chat.store.title.${p.store}`)}</h4>
          <p className="dim small">{t("chat.store.load", { bag: p.bagLoad, bagCap: BAG_CAP, held: p.heldLoad, cap: p.heldCap })}</p>
          <ul className="chat-rows">
            {p.store === "peti" && (
            <li>
              <span>{t("item.pitis")}</span>
              <b>
                {p.pitis} · {p.petiPitis}
              </b>
              <span className="chat-pair">
                <button className="btn sm" disabled={p.pitis <= 0} onClick={() => game?.stashItem("pitis", true)}>
                  {t("chat.store.put")}
                </button>
                <button className="btn sm" disabled={p.petiPitis <= 0} onClick={() => game?.stashItem("pitis", false)}>
                  {t("chat.store.take")}
                </button>
              </span>
            </li>
            )}
            {ITEM_IDS.filter((id) => ITEMS[id].kind !== "tool" && ((p.bag[id] ?? 0) > 0 || (p.held[id] ?? 0) > 0)).map((id: ItemId) => (
              <li key={id}>
                <span>{t(`item.${id}`)}</span>
                <b>
                  {p.bag[id] ?? 0} · {p.held[id] ?? 0}
                </b>
                <span className="chat-pair">
                  <button className="btn sm" disabled={!(p.bag[id] ?? 0) || p.heldLoad >= p.heldCap} onClick={() => game?.stashItem(id, true)}>
                    {t("chat.store.put")}
                  </button>
                  <button className="btn sm" disabled={!(p.held[id] ?? 0) || p.bagLoad >= BAG_CAP} onClick={() => game?.stashItem(id, false)}>
                    {t("chat.store.take")}
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <p className="dim small">
            {t("chat.store.bag")} · {t(`chat.store.in.${p.store}`)}
          </p>
          <button className="btn ghost" onClick={() => game?.chatBack()}>
            {t("chat.store.close")} {buttons.device !== "touch" && <kbd>{buttons.device === "pad" ? buttons.button(1) : buttons.key("KeyX")}</kbd>}
          </button>
        </div>
      )}
    </div>
  );
}

/** The clothes in the pause menu's gear tab: his own and those bought, to change into. */
export function Pakaian({ clothes, wear, game, lang }: { clothes: OutfitId[]; wear: OutfitId; game: Game | null; lang: Lang }) {
  const t = useT(lang);
  return (
    <div className="charms bekal">
      <h3>{t("menu.slot.clothing")}</h3>
      <ul>
        {OUTFIT_IDS.filter((o) => o === "pendekar" || clothes.includes(o)).map((o) => (
          <li key={o} className={`charm${o === wear ? " on" : ""}`}>
            <b>{t(`outfit.${o}`)}</b>
            <span className="small dim">{t(`outfit.${o}.desc`)}</span>
            <button className="btn ghost sm" disabled={o === wear} onClick={() => game?.wearOutfit(o)}>
              {o === wear ? t("outfit.worn") : t("menu.charms.wear")}
            </button>
          </li>
        ))}
      </ul>
      {!clothes.length && <p className="small dim">{t("outfit.where")}</p>}
    </div>
  );
}

/** The bag in the pause menu's gear tab: the blades (and how far the smith has taken each), coins, food to eat, goods to sell. */
export function Bekal({ pitis, bag, arms, wield, forged, game, lang }: { pitis: number; bag: Partial<Record<ItemId, number>>; arms: ArmId[]; wield: WeaponId; forged: Partial<Record<WeaponId, number>>; game: Game | null; lang: Lang }) {
  const t = useT(lang);
  const items = ITEM_IDS.filter((id) => (bag[id] ?? 0) > 0);
  const fish = items.filter(isFish);
  const book = game?.catchBook();
  const season = fishSeason(game?.fishingDays() ?? 0);
  const fed = Math.ceil(game?.tenaga.fed ?? 0);
  const grilling = game?.grillLeft();
  const blades = WEAPON_IDS.filter((w) => w === "keris" || arms.includes(w));
  return (
    <div className="charms bekal">
      <h3>{t("arm.title")}</h3>
      <ul>
        {blades.map((w) => (
          <li key={w} className="charm">
            <b>
              {t(`arm.${w}`)}
              {(forged[w] ?? 0) > 0 && <em className="gold small"> · {t(`forge.${w}.${forged[w]}.name`)}</em>}
            </b>
            <span className="small dim">{t(`arm.${w}.desc`)}</span>
            <button className="btn ghost sm" disabled={w === wield} onClick={() => game?.wieldWeapon(w)}>
              {w === wield ? t("arm.wielded") : t("arm.wield")}
            </button>
          </li>
        ))}
        {arms.includes("sumpit") && (
          <li className="charm">
            <b>{t("item.sumpit")}</b>
            <span className="small dim">{t("tool.sumpit.desc")}</span>
          </li>
        )}
      </ul>
      <h3>
        {t("bekal.title")} <span className="dim small">{t("bekal.pitis", { n: pitis })}</span>
      </h3>
      {!items.length && <p className="small dim">{t("bekal.empty")}</p>}
      <ul>
        {items.map((id) => (
          <li key={id} className="charm">
            <b>
              {t(`item.${id}`)} ×{bag[id]}
            </b>
            <span className="small dim">{ITEMS[id].kind === "food" ? t("bekal.heal", { n: ITEMS[id].heal ?? 0 }) : t("bekal.sell")}</span>
            {ITEMS[id].kind === "food" && (
              <button className="btn ghost sm" onClick={() => game?.eatItem(id)}>
                {t("bekal.eat")}
              </button>
            )}
          </li>
        ))}
      </ul>
      {fed > 0 && <p className="gold small">{t("food.fed", { n: fed })}</p>}
      {game && fish.length > 0 && !fed && (
        <section className="charms">
          <h3>{t("food.fire")}</h3>
          {grilling ? <p>{t("food.grilling", { n: grilling })}</p>
          : !game.fireSpot() ? <p className="small dim">{t("food.needSpot")}</p>
          : <>
            <p className="small">{t("food.recipe", { n: GRILL.seconds })}</p>
            <ul>
              {fish.map((id) => (
                <li key={id} className="charm">
                  <b>{t(`item.${id}`)} ×{bag[id]}</b>
                  <button className="btn ghost sm" onClick={() => game.grill(id, false)}>{t("food.plain", { n: GRILL.plain })}</button>
                  <button className="btn ghost sm" disabled={!bag.nasi} onClick={() => game.grill(id, true)}>{t("food.rice", { n: GRILL.rice })}</button>
                  {!bag.nasi && <span className="small dim">{t("food.needRice")}</span>}
                </li>
              ))}
            </ul>
          </>}
        </section>
      )}
      {(arms.includes("kail") || book) && (
        <section className="charms">
          <h3>{t("food.journal")} · {t(`food.${season}`)}</h3>
          <p className="small dim">{t("food.seasons")}</p>
          <ul>
            {fishIds.map((id) => {
              const entry = book?.[id];
              const when = SPECIES[id].season;
              return (
                <li key={id} className={when === season ? "charm on" : "charm"}>
                  <b>{t(`food.species.${id}`)}</b>
                  <span className="small dim">{t(`food.${when}`)} · {t(SPECIES[id].big ? "item.ikan_besar" : "item.ikan_segar")}</span>
                  <span className="small">{entry ? t("food.record", { n: entry.count, cm: entry.best }) : t("food.none")}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
