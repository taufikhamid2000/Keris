// Subtitles, guard chatter, conversations, shops and the bag.
import { variants } from "../tx";
import { World } from "../world";
import { dayPart } from "../homes";
import { HAWK_MAX, ITEMS, ITEM_IDS, SHOPS, buy, buyPrice, compass, eat, forge, forgeCost, hawkPrice, hawkSell, hawkable, lootOf, sell, sellPrice, stash, takeLoot, load, STORE_CAP, type ItemId, type Store, type Wallet } from "../trade";
import { KEEPERS, type Person } from "../folk";
import { Jemaah } from "../jemaah";
import { dayFraction } from "../daycycle";
import { clearContact } from "../engagement";
import { dist2D, hasLineOfSight, yawTo, type Vec2 } from "../logic";
import { BARK_PRIORITY, BARK_RANGE, barkLines, type BarkKind } from "../barks";
import { DARTS_MAX, WEAPON_IDS, type WeaponId } from "../weapons";
import { hudMsg, trMsg } from "../hudMsg";
import { STATIONED } from "../workProps";
import { keepsAt, sayTime } from "../talkCam";
import { type ChatOpt, type ChatHud } from "./types";
import { PEPPER_MAX, TORCH, FOLK_HEAR, type Guard } from "./shared";
import type { Game } from "./index";

/** seconds of a salam */
const GREET = 3.2;

export const talk = {
  /** A guard says a line of this kind, if the player is near enough to hear and nothing louder is being said. */
  say(this: Game, g: Guard, kind: BarkKind): void {
    if ((g.talkCd ?? 0) > 0 && kind !== "alert") return;
    if (dist2D(g, this.p) > BARK_RANGE[kind]) return;
    const pri = BARK_PRIORITY[kind];
    if (this.talk.t > 0 && pri < this.talk.pri) return;
    const pool = barkLines(this.def.id, kind, this.lang).filter((l) => l !== this.lastLine);
    const line = pool[Math.floor(Math.random() * pool.length)];
    if (!line) return;
    this.lastLine = line;
    this.talk = { text: line, t: 2.2 + line.length * 0.035, pri };
    g.talkCd = kind === "idle" ? 12 : 4;
  },

  /**
   * Townsfolk talking in pairs: near enough (FOLK_HEAR m) the player overhears them, line by line, each speaking in
   * turn. A guard's bark talks over them.
   */
  overhear(this: Game): void {
    const o = this.overheard;
    if (o) {
      const gone = o.a.with !== o.b || dist2D(o.a, this.p) > FOLK_HEAR + 4;
      if (gone || (this.talk.t <= 0 && o.i >= o.lines.length)) {
        o.a.speaking = o.b.speaking = false;
        this.overheard = null;
        return;
      }
      if (this.talk.t > 0) return;
      const line = o.lines[o.i];
      const sp = o.i % 2 === 0;
      o.a.speaking = sp;
      o.b.speaking = !sp;
      o.i++;
      this.talk = { text: line, t: 1.8 + line.length * 0.045, pri: 0 };
      // they keep talking while there is more to say
      o.a.idle = o.b.idle = Math.max(o.a.idle, 2.5);
      return;
    }
    if (this.talk.t > 0 || !this.crowd) return;
    const pair = this.crowd.talking.find(([a, b]) => Math.min(dist2D(a, this.p), dist2D(b, this.p)) < FOLK_HEAR);
    if (!pair) return;
    const all = variants(this.lang, "folk.talk");
    if (!all.length) return;
    let k = Math.floor(Math.random() * all.length);
    if (k === this.lastTalk) k = (k + 1) % all.length;
    this.lastTalk = k;
    this.overheard = { a: pair[0], b: pair[1], lines: all[k].split(" | "), i: 0 };
  },

  /** Patrolling guards near the player grumble now and then. */
  chatter(this: Game, dt: number): void {
    this.talk.t = Math.max(0, this.talk.t - dt);
    this.overhear();
    for (const g of this.guards) if (g.talkCd) g.talkCd = Math.max(0, g.talkCd - dt);
    this.idleT -= dt;
    if (this.idleT > 0 || this.talk.t > 0) return;
    this.idleT = 9 + Math.random() * 9;
    let best: Guard | null = null;
    for (const g of this.guards) {
      if (g.dead || g.stun > 0 || g.brain.state !== "patrol" || g.seesPlayer) continue;
      if (!best || dist2D(g, this.p) < dist2D(best, this.p)) best = g;
    }
    if (best) this.say(best, "idle");
  },

  /** The kampung house nearest the open map's start is the player's: no family there, the peti inside. */
  findOwnHome(this: Game, w: World): void {
    if (this.def.world !== "melaka" || !this.homes) return;
    const s = this.level.start;
    const h = w.housesNear(s.x, s.z, 400, new Set(["rumah_bujang", "rumah_serambi", "rumah_dapur", "rumah_besar"]))[0];
    if (!h) return;
    this.homes.own = h.i;
    this.ownHome = { x: h.x, z: h.z };
    this.homesAt = null;
  },

  /** whoever is near enough to talk to, and not behind a wall (townsfolk, or someone at home who is not asleep or afraid) */
  talkTarget(this: Game): Person | null {
    const p = this.p;
    let best: Person | null = null;
    let bd = 2.6;
    // past a counter at the chest or under an awning at the head will do: a wall stops both
    const open = (q: Person) => clearContact(p, q, this.solid) || hasLineOfSight({ x: p.x, y: p.y + 1.5, z: p.z }, { x: q.x, y: q.y + 1.5, z: q.z }, this.solid);
    const look = (q: Person | null) => {
      // (not one sitting or at prayer in a hall)
      if (!q || q.lie || q.cower || q.fear > 0 || Jemaah.still(q)) return;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd && Math.abs(q.y - p.y) < 1.6 && open(q)) {
        bd = d;
        best = q;
      }
    };
    this.crowd?.live.forEach(look);
    this.homes?.people.forEach(look);
    this.company?.people.forEach(look);
    // the boatmen and their passengers (from a bank or from alongside in your own sampan)
    this.boatPeople.forEach(look);
    // (those of a street event before a passer-by just as near)
    bd = Math.min(2.6, bd + 0.8);
    this.street?.talkable().forEach(look);
    return best;
  },

  canTalk(this: Game): boolean {
    return !!this.world && !this.chat && !this.swim && !this.horse && (!this.boat || Math.abs(this.boat.speed) < 1) && !this.carrying && !this.climb && !this.leap && !this.roll && !this.hostileNear(8);
  },

  /** T / d-pad up near someone: speak to them; with no one near, the saddlebags or the hold. */
  tryTalk(this: Game): void {
    const q = this.canTalk() ? this.talkTarget() : null;
    if (!q) {
      const pk = this.packHere();
      if (pk) this.openStore(pk);
      else this.fishKey();
      return;
    }
    if (this.talkStreet(q)) return;
    const f = dayFraction(this.dayT);
    const shopOpen = !!q.asset && q.asset in SHOPS && dayPart(f) === "day";
    const kind: "folk" | "shop" | "ulama" = shopOpen ? "shop" : q.asset === "rumah_ulama" ? "ulama" : "folk";
    const house = q.house ?? -1;
    const opts: ChatOpt[] = ["greet", "way", "news"];
    if (kind === "shop" && !this.tauntedShops.has(house)) {
      opts.push("trade");
      // a smith also takes the blades you carry to his anvil
      if (SHOPS[q.asset!].forge) opts.push("forge");
    }
    // sitting still in your own sampan: goods from its hold can be sold to whoever is alongside
    if (this.boat && load(this.wallet.petak) > 0) opts.push("hawk");
    const tale = this.taleWith(q);
    if (tale) opts.push("story");
    const job = this.jobTalk(q);
    if (job) opts.push(job.act === "give" ? "jobGive" : "job");
    // (last but one, well away from where the hand rests)
    opts.push("taunt", "bye");
    const p = this.p;
    this.standStill();
    if (q.house === undefined) q.idle = Math.max(q.idle, 8); // a passer-by stops to listen
    // a smith at his anvil or his helper at the bellows keeps at it, and answers over his work
    const busy = !!q.pose && STATIONED.has(q.pose);
    if (!busy) q.yaw = Math.atan2(p.x - q.x, p.z - q.z);
    p.yaw = yawTo(p, q);
    // a greeting is returned
    if (!q.lie && !q.cower && !keepsAt(q.pose)) q.greet = GREET;
    const known = this.knownAs(q);
    const hello = this.taleHello(q) ?? (known ? this.helloOf(known) : shopOpen && SHOPS[q.asset!].forge ? "chat.hello.forge" : shopOpen && q.asset! in KEEPERS ? `chat.hello.${q.asset}.${this.chatN % 2}` : `chat.hello.${kind}`);
    this.chat = { who: q, as: known ? `kenalan.${known}.name` : undefined, kind, shop: shopOpen ? q.asset! : null, house, opts, sel: opts.includes("jobGive") ? opts.indexOf("jobGive") : tale ? opts.indexOf("story") : kind === "shop" && opts.includes("trade") ? opts.indexOf("trade") : 0, line: [hudMsg(hello)], panel: null };
    this.hudTimer = 0;
  },

  /** E in one's own rumah: the peti; T on (or beside) the mount: the saddlebags; T in the sampan: its hold. */
  openStore(this: Game, store: Store = "peti"): void {
    this.chat = { who: null, kind: "peti", shop: null, house: this.homes?.own ?? -1, opts: [], sel: 0, line: [], panel: "store", store };
    this.hudTimer = 0;
  },

  /** the saddlebags or the hold within reach: riding and stood still, or on foot beside one's own mount */
  packHere(this: Game): "pelana" | "petak" | null {
    if (!this.world || this.chat || this.swim || this.carrying || this.climb || this.leap || this.hostileNear(8)) return null;
    if (this.horse) return Math.abs(this.horse.speed) < 0.6 ? "pelana" : null;
    if (this.boat) return Math.abs(this.boat.speed) < 0.6 ? "petak" : null;
    const h = this.myHorse;
    if (h && h !== this.called?.h && dist2D(h, this.p) < h.spec.mount + 0.6) return "pelana";
    return null;
  },

  /** E inside someone else's house: go through it (once). A sleeping house may stir. */
  rummage(this: Game): void {
    const h = this.homes?.lootable(this.p);
    if (!h || !this.homes) return;
    const loot = lootOf(h.asset, this.homes.rummage(h));
    this.setW(takeLoot(this.wallet, loot));
    const item = loot.items[0];
    if (!loot.pitis && !item) this.toast(hudMsg("play.toast.lootNone"));
    else if (item) this.toast(hudMsg(`play.toast.loot.${item}`, { pitis: loot.pitis }));
    else this.toast(hudMsg("play.toast.loot", { pitis: loot.pitis }));
  },

  /** Stopped to talk: the world holds still from here, so the legs must too. */
  standStill(this: Game): void {
    this.p.moving = this.p.running = false;
  },

  /** What was last said in the talk is spoken: the hands go with it for as long as it takes (render.ts, every frame). */
  voice(this: Game): void {
    const c = this.chat;
    if (!c?.who || c.said === c.line) return;
    c.said = c.line;
    c.who.saying = sayTime(c.line.map((m) => trMsg(this.lang, m)).join(" "));
    c.who.sayN = (c.who.sayN ?? 0) + 1;
  },

  closeChat(this: Game): void {
    this.chat = null;
    this.hudTimer = 0;
  },

  chatKey(this: Game, code: string): void {
    const c = this.chat!;
    if (c.panel) {
      if (["KeyX", "Backspace", "KeyT", "Escape", "KeyE"].includes(code)) {
        if (c.panel === "store") this.closeChat();
        else c.panel = null;
      }
      return;
    }
    const n = c.opts.length;
    if (/^Digit[1-9]$/.test(code) && Number(code.slice(5)) <= n) this.pickChat(Number(code.slice(5)) - 1);
    else if (["KeyW", "ArrowUp", "ToolPrev"].includes(code)) c.sel = (c.sel + n - 1) % n;
    else if (["KeyS", "ArrowDown", "PadDown", "ToolNext"].includes(code)) c.sel = (c.sel + 1) % n;
    // the choices stand in two columns
    else if (["KeyA", "ArrowLeft"].includes(code)) c.sel = Math.max(0, c.sel - Math.ceil(n / 2));
    else if (["KeyD", "ArrowRight"].includes(code)) c.sel = Math.min(n - 1, c.sel + Math.ceil(n / 2));
    else if (["KeyE", "Space", "Enter", "Mouse0"].includes(code)) this.pickChat(c.sel);
    else if (["KeyX", "Backspace", "KeyT"].includes(code)) this.closeChat();
  },

  /** Touch or a click on the talk panel. */
  chatPick(this: Game, i: number): void {
    if (this.chat && !this.chat.panel) this.pickChat(i);
  },

  /** Close the talk panel (or step back from the trade to the talk). */
  chatBack(this: Game): void {
    if (!this.chat) return;
    if (this.chat.panel === "trade" || this.chat.panel === "forge") {
      this.chat.panel = null;
      this.chat.hawk = false;
    } else this.closeChat();
    this.hudTimer = 0;
  },

  pickChat(this: Game, i: number): void {
    const c = this.chat;
    if (!c) return;
    const o = c.opts[i];
    if (!o) return;
    c.sel = i;
    const n = this.chatN++;
    const p = this.p;
    if (o === "bye") this.closeChat();
    else if (o === "greet") {
      if (c.kind === "shop") this.greetedShops.add(c.house);
      c.line = [hudMsg(`chat.greet.${c.kind}.${n % 3}`)];
      if (c.who && !c.who.lie && !c.who.cower && !keepsAt(c.who.pose)) c.who.greet = GREET;
      // both hands together, and once is enough
      this.greetT = GREET;
      c.opts = c.opts.filter((x) => x !== "greet");
      c.sel = Math.min(c.sel, c.opts.length - 1);
    } else if (o === "taunt") {
      for (const g of this.guards) if (!g.dead && dist2D(g, p) < 20) this.hear(g, p);
      const q = c.who;
      if (c.kind === "folk" && q && q.house === undefined) {
        // a passer-by takes offence and hurries off
        this.crowd?.scare(p, Math.hypot(q.x - p.x, q.z - p.z) + 0.3);
        this.toast(hudMsg(`chat.taunt.${n % 4}`));
        this.closeChat();
        return;
      }
      if (c.house >= 0) this.tauntedShops.add(c.house);
      c.opts = c.opts.filter((x) => !["trade", "taunt", "greet", "job", "jobYes", "jobNo"].includes(x));
      c.sel = 0;
      c.line = [hudMsg(`chat.taunt.${n % 4}`)];
    } else if (o === "way") c.line = this.wayLine();
    else if (o === "news" && n % 2 === 0 && this.knownAs(c.who)) c.line = [hudMsg(`kenalan.${this.knownAs(c.who)}.about`)];
    else if (o === "news") c.line = [hudMsg(c.kind === "ulama" ? `chat.ulama.${n % 4}` : `chat.news.${n % 12}`)];
    else if (o === "job" || o === "jobGive" || o === "jobYes" || o === "jobNo") this.pickJob(o);
    else if (o === "story" || o === "storyGo" || o === "storyNo") this.pickStory(o);
    else if (o === "goods" || o === "walk") this.pickStreet(o);
    else if (o === "trade") c.panel = "trade";
    else if (o === "forge") c.panel = "forge";
    else if (o === "hawk") {
      if ((c.hawked ?? 0) >= HAWK_MAX) c.line = [hudMsg("chat.hawk.enough")];
      else {
        c.panel = "trade";
        c.hawk = true;
      }
    }
    this.hudTimer = 0;
  },

  /** A job spoken of: asked about, taken, put off, or a step of it handed over. */
  pickJob(this: Game, o: "job" | "jobGive" | "jobYes" | "jobNo"): void {
    const c = this.chat;
    const t = c?.who && this.jobTalk(c.who);
    if (!c || !t) return;
    const id = t.job.id;
    const swap = (to: ChatOpt[]) => {
      const rest = c.opts.filter((x) => !["job", "jobGive", "jobYes", "jobNo", "bye"].includes(x));
      c.opts = [...rest, ...to, "bye"];
      c.sel = to.length ? rest.length : c.opts.length - 1;
    };
    if (o === "jobGive") {
      const n = this.jobLog[id];
      if (!this.stepJob(t.job)) return;
      c.line = [hudMsg(`job.${id}.give.${n}`)];
      // they may have something else to ask, or to be given
      const next = this.jobTalk(c.who!);
      swap(next && next.act !== "wait" ? [next.act === "give" ? "jobGive" : "job"] : []);
    } else if (o === "jobYes") {
      this.acceptJob(id);
      c.line = [hudMsg(`job.${id}.yes`)];
      swap([]);
    } else if (o === "jobNo") {
      c.line = [hudMsg("chat.job.no")];
      swap(["job"]);
      c.sel = c.opts.length - 1;
    } else if (t.act === "offer") {
      c.line = [hudMsg(`job.${id}.ask`), hudMsg("chat.job.pay", { n: t.job.pay })];
      swap(["jobYes", "jobNo"]);
    } else c.line = [hudMsg(`job.${id}.wait`)];
  },

  /** the way to the map marker, else to the objective: which way and how far */
  wayLine(this: Game): string[] {
    const p = this.p;
    const o = this.def.objective;
    const tgt: Vec2 | null | undefined = this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    if (!this.dest && !tgt) return [hudMsg("chat.way.none")];
    const to: Vec2 = this.dest ?? tgt ?? this.level.exit;
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const d = Math.hypot(dx, dz);
    const lead = hudMsg(this.dest ? "chat.way.dest" : "chat.way.obj");
    if (d < 30) return [lead, hudMsg("chat.way.here")];
    return [lead, hudMsg(`dir.${compass(dx, dz)}`), d >= 1000 ? hudMsg("chat.way.km", { km: (d / 1000).toFixed(1) }) : hudMsg("chat.way.m", { m: Math.round(d / 10) * 10 })];
  },

  /** room on the belt for a bought tool */
  beltRoom(this: Game, id: ItemId): number {
    const t = ITEMS[id].tool;
    if (t === "dart") return this.wallet.arms.includes("sumpit") ? DARTS_MAX - this.darts : 0;
    if (t === "torch") return TORCH.max - this.torches;
    return t === "knife" ? this.maxKnives - this.knives : t === "pepper" ? PEPPER_MAX - this.pepper : Infinity;
  },

  /** Buy one at the open shop. */
  tradeBuy(this: Game, id: ItemId): void {
    const c = this.chat;
    if (!c?.shop || c.panel !== "trade" || c.hawk) return;
    const r = buy(this.wallet, c.shop, id, this.greetedShops.has(c.house), this.beltRoom(id));
    if (!r.ok) {
      c.line = [hudMsg(`chat.trade.${r.why}`)];
      this.hudTimer = 0;
      return;
    }
    const t = ITEMS[id].tool;
    if (t === "knife") this.knives++;
    else if (t === "pepper") this.pepper++;
    else if (t === "dart") this.darts++;
    else if (t === "torch") this.torches++;
    c.line = [hudMsg("chat.trade.bought")];
    this.setW(r.w);
  },

  /** Have the smith at the open forge take one of your blades a step further. */
  forgeArm(this: Game, id: WeaponId): void {
    const c = this.chat;
    if (!c?.shop || c.panel !== "forge" || !SHOPS[c.shop]?.forge) return;
    const r = forge(this.wallet, id, this.greetedShops.has(c.house));
    if (!r.ok) {
      c.line = [hudMsg(`chat.forge.why.${r.why}`)];
      this.hudTimer = 0;
      return;
    }
    c.line = [hudMsg(`chat.forge.done.${id}.${r.w.forged[id]}`)];
    this.setW(r.w);
  },

  /** Sell one to the open shop. */
  tradeSell(this: Game, id: ItemId): void {
    const c = this.chat;
    if (c?.panel === "trade" && c.hawk) {
      // from the sampan's hold, to whoever is alongside, a few at a time
      if ((c.hawked ?? 0) >= HAWK_MAX) {
        c.line = [hudMsg("chat.hawk.enough")];
        c.panel = null;
        c.hawk = false;
        this.hudTimer = 0;
        return;
      }
      const h = hawkSell(this.wallet, id);
      if (!h.ok) return;
      c.hawked = (c.hawked ?? 0) + 1;
      c.line = [hudMsg("chat.trade.sold")];
      this.setW(h.w);
      return;
    }
    if (!c?.shop || c.panel !== "trade") return;
    const r = sell(this.wallet, c.shop, id);
    if (!r.ok) return;
    c.line = [hudMsg("chat.trade.sold")];
    this.setW(r.w);
  },

  /** Put one into the peti at home (into = true) or take one out; "pitis": all the coins. */
  stashItem(this: Game, id: ItemId | "pitis", into: boolean): void {
    if (this.chat?.panel !== "store") return;
    this.setW(stash(this.wallet, id, into, this.chat.store ?? "peti"));
  },

  /** Eat one from the bag (from the pause menu or a panel). */
  eatItem(this: Game, id: ItemId): void {
    if (this.hp >= this.maxHp) {
      this.toast(hudMsg("play.toast.notHungry"));
      return;
    }
    const r = eat(this.wallet, id);
    if (!r) return;
    this.hp = Math.min(this.maxHp, this.hp + r.heal);
    this.toast(hudMsg("play.toast.ate"));
    this.setW(r.w);
  },

  /** the wallet as it is now (the pause menu reads it) */
  walletNow(this: Game): Wallet {
    return this.wallet;
  },

  chatHud(this: Game): ChatHud | null {
    const c = this.chat;
    if (!c) return null;
    const w = this.wallet;
    let panel: ChatHud["panel"] = null;
    if (c.panel === "trade" && c.hawk) {
      panel = {
        kind: "trade",
        shop: "hawk",
        hawk: true,
        greeted: false,
        pitis: w.pitis,
        sells: [],
        buys: ITEM_IDS.filter((id) => hawkable(id) && (w.petak[id] ?? 0) > 0).map((id) => ({ id, price: hawkPrice(id), n: w.petak[id] ?? 0 })),
      };
    } else if (c.panel === "trade" && c.shop) {
      const greeted = this.greetedShops.has(c.house);
      const sh = SHOPS[c.shop];
      panel = {
        kind: "trade",
        shop: c.shop,
        greeted,
        pitis: w.pitis,
        sells: sh.sells.map((id) => ({ id, price: buyPrice(id, greeted), ok: w.pitis >= buyPrice(id, greeted) && this.beltRoom(id) > 0 })),
        buys: sh.buys.map((id) => ({ id, price: sellPrice(id), n: w.bag[id] ?? 0 })),
      };
    } else if (c.panel === "forge" && c.shop) {
      const greeted = this.greetedShops.has(c.house);
      panel = {
        kind: "forge",
        greeted,
        pitis: w.pitis,
        rows: WEAPON_IDS.filter((id) => id === "keris" || w.arms.includes(id)).map((id) => {
          const tier = w.forged[id] ?? 0;
          const price = forgeCost(id, tier, greeted);
          return { id, tier, price, ok: price !== null && w.pitis >= price };
        }),
      };
    } else if (c.panel === "store") {
      const st = c.store ?? "peti";
      panel = { kind: "store", store: st, pitis: w.pitis, petiPitis: w.petiPitis, bag: w.bag, held: w[st], bagLoad: load(w.bag), heldLoad: load(w[st]), heldCap: STORE_CAP[st] };
    }
    const who = c.kind === "peti" ? `chat.who.${c.store ?? "peti"}` : c.kind === "shop" && c.shop ? `chat.who.${c.shop}` : `chat.who.${c.kind}`;
    return { who: hudMsg(c.as ?? who), line: c.line, opts: c.opts, sel: c.sel, panel, face: !!c.who };
  },
};

export type TalkSystem = typeof talk;
