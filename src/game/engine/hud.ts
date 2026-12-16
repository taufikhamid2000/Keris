// What the screen is told each frame.
import { missionText } from "../levels";
import { gateLabel } from "../worldgraph";
import { t as tr } from "../i18n";
import { HOMES } from "../homes";
import { clock, dayFraction } from "../daycycle";
import { dist2D, wrapAngle, yawTo, type GuardState, type Vec2 } from "../logic";
import { type Mode, type UseKind } from "../context";
import { hudMsg } from "../hudMsg";
import { type HudState } from "./types";
import { GUARDS_NEAR, SWIM, GUARD_ATK } from "./shared";
import type { Game } from "./index";

export const hud = {
  // ------------------------------------------------------------------ HUD

  buildHud(this: Game): HudState {
    const p = this.p;
    let meter = 0;
    let rank = 0;
    let alert: GuardState | "calm" = "calm";
    const order: Record<GuardState, number> = { patrol: 0, suspicious: 1, search: 2, alert: 3 };
    for (const g of this.guards) {
      if (g.dead) continue;
      meter = Math.max(meter, g.meter);
      if (g.brain.state !== "patrol" && order[g.brain.state] >= rank) {
        rank = order[g.brain.state];
        alert = g.brain.state;
      }
    }
    const sanc = this.inSanctuary();
    const tg = sanc ? { guard: null, near: false, air: false } : this.takedownTarget();
    let prompt = "";
    const barredDoor = !this.horse && !this.boat && !this.swim ? this.homes?.barredNear(p) : null;
    const onFoot = !this.horse && !this.boat && !this.swim && !this.carrying;
    const ownIn = onFoot && !!this.homes?.atOwn(p);
    const lootIn = onFoot && !ownIn && !!this.homes?.lootable(p);
    const talkTo = this.canTalk() && !!this.talkTarget();
    const incoming = this.guards.some((g) => g.atk !== null && g.atk < GUARD_ATK.windup && !g.dead && dist2D(g, p) < GUARD_ATK.reach + 0.5);
    const foe = sanc ? null : this.hostileNear(this.wpn.reach + 0.6);
    const grilling = this.grillLeft();
    const cast = !this.fishing && !(this.boat && this.dest) && !!this.castSpot();
    if (this.climb || this.leap) prompt = "";
    else if (grilling) prompt = hudMsg("food.grilling", { n: grilling });
    else if (this.rest) prompt = this.rest.sleep ? "" : hudMsg("play.prompt.resting", { time: clock(dayFraction(this.dayT)) });
    else if (this.gateNow) prompt = hudMsg("play.prompt.gate", { label: gateLabel(this.lang, this.gateNow) });
    else if (this.swim)
      prompt = this.nearBoat()
        ? hudMsg("play.prompt.climbBoat")
        : !this.swim.under && this.findClimb(this.swimReach)
          ? hudMsg("play.prompt.climbUp")
          : this.swim.under ? hudMsg("play.prompt.diving") : this.swim.gasp > 0 ? hudMsg("play.prompt.gasp") : hudMsg("play.prompt.dive");
    else if (incoming && !this.roll) prompt = hudMsg("play.prompt.parryRoll");
    else if (this.fishing) prompt = hudMsg(this.fishing.bite > 0 ? "play.prompt.fishStrike" : "play.prompt.fishWait");
    else if (this.boat && cast) prompt = hudMsg("food.cast");
    else if (this.boat && talkTo) prompt = hudMsg("play.prompt.talk");
    else if (this.boat && this.autoRide) prompt = hudMsg("play.prompt.autoPaddling");
    else if (this.boat && this.dest) prompt = hudMsg("play.prompt.autoPaddle");
    else if (this.boat) prompt = this.shoreSpot() ? hudMsg("play.prompt.ashore") : "";
    else if (this.horse && this.autoRide) prompt = hudMsg("play.prompt.autoRiding");
    else if (this.horse && this.dest) prompt = hudMsg("play.prompt.autoRide");
    else if (this.horse) prompt = this.horseSpot() ? hudMsg("play.prompt.dismount") : "";
    else if (this.charge !== null) prompt = hudMsg(this.charge >= this.wpn.hold && !this.tenaga.blown ? "play.prompt.heavyGo" : "play.prompt.heavyHold");
    else if (this.nearCharm() && !this.carrying && this.charm) prompt = hudMsg("play.prompt.takeCharm", { name: this.charm.name });
    else if (this.nearLoot() && !this.carrying) prompt = missionText(this.lang, this.def, "take") ? `E  ${missionText(this.lang, this.def, "take")}` : hudMsg("play.prompt.take");
    else if (tg.guard && tg.air) prompt = tg.guard.isTarget && missionText(this.lang, this.def, "leap") ? `E  ${missionText(this.lang, this.def, "leap")}` : hudMsg("play.prompt.air");
    else if (tg.guard) prompt = tg.guard.isTarget && missionText(this.lang, this.def, "strike") ? `E  ${missionText(this.lang, this.def, "strike")}` : tg.guard.parried && tg.guard.stagger > 0 ? hudMsg("play.prompt.kunci") : tg.guard.stagger > 0 ? hudMsg("play.prompt.finish") : tg.guard.stun > 0 ? hudMsg("play.prompt.finishStunned") : hudMsg("play.prompt.takedown");
    else if (foe && !this.carrying) prompt = hudMsg("play.prompt.fight");
    else if (this.carrying) prompt = hudMsg("play.prompt.dropBody");
    else if (tg.near) prompt = hudMsg("play.prompt.behind");
    else if (this.pantun.prompt(p)) prompt = this.pantun.prompt(p);
    else if (this.forcing) prompt = hudMsg("play.prompt.forcing", { pct: Math.round((this.forcing.t / HOMES.force) * 100) });
    else if (barredDoor) prompt = hudMsg("play.prompt.barred");
    else if (ownIn) prompt = hudMsg("play.prompt.peti");
    else if (lootIn) prompt = hudMsg("play.prompt.rummage");
    else if (this.nearCarcass()) prompt = hudMsg("play.prompt.takeCarcass", { what: tr(this.lang, `item.${this.nearCarcass()!.item}`) });
    else if (this.nearTorch()) prompt = hudMsg("play.prompt.takeTorch");
    else if (this.nearRider()) prompt = hudMsg("play.prompt.pullRider");
    else if (this.nearBoat()) prompt = hudMsg("play.prompt.board");
    else if (this.nearHorse()) prompt = hudMsg(this.nearHorse()!.kind === "gajah" ? "play.prompt.mountGajah" : "play.prompt.mount");
    else if (this.nearestBody()) prompt = hudMsg("play.prompt.carryBody");
    else if (talkTo) prompt = hudMsg("play.prompt.talk");
    else if (cast) prompt = hudMsg("food.cast");
    else if (this.packHere()) prompt = hudMsg(`play.prompt.${this.packHere()}`);
    else if (this.hidden) prompt = hudMsg("play.prompt.hidden");
    else if (this.world && !p.moving && this.underRoof()) prompt = hudMsg("play.prompt.sleep");

    // the situation's own actions, for the touch buttons (the keyboard reads the prompt)
    const use: UseKind[] = [];
    if (!this.climb && !this.leap) {
      if (this.rest && !this.rest.sleep) use.push("getUp");
      else if (this.rest) {
        /* asleep: nothing to press */
      } else if (this.swim) {
        if (this.nearBoat()) use.push("board");
        else if (!this.swim.under && this.findClimb(this.swimReach)) use.push("climbUp");
      } else if (this.boat) {
        if (this.autoRide) use.push("stopRide");
        else if (this.dest && !this.fishing) use.push("ride");
        if (this.shoreSpot()) use.push("ashore");
      } else if (this.horse) {
        if (this.autoRide) use.push("stopRide");
        else if (this.dest) use.push("ride");
        if (this.horseSpot()) use.push("dismount");
      } else if (!this.carrying && !this.gateNow) {
        if ((this.nearCharm() && this.charm) || this.nearLoot()) use.push("take");
        else if (this.nearCarcass() || this.nearTorch()) use.push("take");
        else if (this.nearRider()) use.push("pull");
        else if (this.nearBoat()) use.push("board");
        else if (this.nearHorse()) use.push("mount");
        else if (this.forcing || barredDoor) use.push("force");
        else if (ownIn) use.push("store");
        else if (lootIn) use.push("loot");
        else if (this.world && !foe && this.underRoof()) use.push("sleep");
      }
    }
    if (talkTo) use.push("talk");
    else {
      const pk = this.packHere();
      if (pk) use.push(pk);
    }
    if (this.fishing || cast) use.push((this.fishing?.bite ?? 0) > 0 ? "strike" : "fish");
    if (onFoot && !foe) {
      const boat = this.canCallBoat();
      if (boat && (!this.canCall() || this.lastMount === "boat")) use.push("callBoat");
      else if (this.canCall()) use.push("callHorse");
    }
    // what the keyboard has on Z out in the open: sit and rest, offered once the player stands still somewhere safe
    if (!this.rest && !foe && !p.moving && !use.includes("sleep") && !this.restBar() && !this.underRoof()) use.push("rest");
    const mode: Mode = this.swim ? "swim" : this.boat ? "boat" : this.horse ? "horse" : "foot";
    const guardsNear = this.guards.some((g) => !g.dead && dist2D(g, p) < GUARDS_NEAR);

    const o = this.def.objective;
    const tgt: Vec2 | null | undefined =
      this.objective !== "main" ? null : o.kind === "steal" ? o.at : this.guards.find((g) => g.isTarget && !g.dead);
    const obj: Vec2 = tgt ?? this.level.exit;
    const rel = wrapAngle(yawTo(p, obj) - this.camYaw);
    const free = o.kind === "free";
    const wind = this.swim || this.boat ? null : this.horse ? this.horse.tenaga : this.tenaga;
    return {
      meter,
      chat: this.chatHud(),
      pitis: this.wallet.pitis,
      mode,
      guardsNear,
      use,
      worldLoad: this.world && !this.worldPlaced ? (this.worldFailed ? "failed" : "loading") : null,
      breath: this.swim ? this.swim.breath / (SWIM.breath * this.mods.breath) : null,
      stamina: wind?.left ?? null,
      blown: !!wind?.blown,
      alert,
      objective: free ? this.jobGoal() || this.storyGoal() : ((this.objective === "main" ? missionText(this.lang, this.def, "objective") : missionText(this.lang, this.def, "escape")) ?? ""),
      northDeg: (this.camYaw * 180) / Math.PI,
      mini: this.miniMapState(),
      objDeg: free ? (this.dest ? (-wrapAngle(yawTo(p, this.dest) - this.camYaw) * 180) / Math.PI : null) : (-rel * 180) / Math.PI,
      eagle: this.eagle,
      semangat: this.ghaib.semangat,
      crouched: this.crouched,
      hidden: this.hidden,
      knives: this.knives,
      tool: this.tool,
      ammo: { knife: this.knives, stone: this.stones, pepper: this.pepper, sumpit: this.darts, obor: this.torches },
      weapon: this.wallet.wield,
      wheel: this.wheel?.sel ?? null,
      prompt,
      carrying: !!this.carrying,
      canCarry: !!this.nearestBody(),
      toast: this.toastT > 0 ? this.toastText : "",
      talk: this.talk.t > 0 ? this.talk.text : "",
      hp: this.hp,
      maxHp: this.maxHp,
      combat: this.hp < this.maxHp || !!this.hostileNear(8),
      incoming,
      narration: this.dalang.line && tr(this.lang, this.dalang.line),
      shadow: this.shade,
      pantun: this.pantun.hud(),
      tide: this.tide,
      fade: Math.max(this.gateNow ? Math.max(0, (this.gateDwell - 0.3) / 0.3) : this.gateFade, this.sleepFade()),
    };
  },
};

export type HudSystem = typeof hud;
