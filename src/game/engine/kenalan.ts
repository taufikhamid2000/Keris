// The named people of the town on the open map: their houses found, their places kept, their figures (../kenalan.ts).
import { CrowdView, type Person } from "../folk";
import { dayPart, type HouseAt } from "../homes";
import { dayFraction } from "../daycycle";
import { doneIn } from "../jobs";
import { Company } from "../company";
import { SITES, stageOf, type KenalanId, type Site } from "../kenalan";
import type { Game } from "./index";

export const kenalan = {
  /** Where each is by now; the houses that are theirs, and their places at work, are told to the households (homes.ts). */
  stepKenalan(this: Game): void {
    const hm = this.homes;
    if (this.def.world !== "melaka" || !this.world || !hm) return;
    const co = (this.company ??= new Company());
    const homes = [SITES.awang, SITES.melur, SITES.jusuh].map((s) => this.siteHouse(s)?.i);
    if (hm.kin.size < homes.length) hm.kin = new Set(homes.filter((i) => i !== undefined));
    co.update((s) => this.siteHouse(s), dayPart(dayFraction(this.dayT)), doneIn(this.jobLog), this.p);
    hm.taken = co.taken;
  },

  /** the house or stall that stands there, once it is in */
  siteHouse(this: Game, s: Site): HouseAt | null {
    const was = this.siteHouses.get(s);
    if (was) return was;
    const h = this.world?.housesNear(s.x, s.z, 2, new Set([s.asset]))[0];
    if (h) this.siteHouses.set(s, h);
    return h ?? null;
  },

  /** who this is, if they are one of them */
  knownAs(this: Game, q: Person | null): KenalanId | null {
    return (q && this.company?.idOf(q)) ?? null;
  },

  /** what one of them says to the player now: their greeting goes by how far their story has come */
  helloOf(this: Game, id: KenalanId): string {
    return `kenalan.${id}.hello.${stageOf(id, doneIn(this.jobLog))}`;
  },

  /** Draw them; the figures are made the first time there is anyone to draw. */
  syncKenalan(this: Game, dt: number): void {
    const co = this.company;
    if (!co || (!this.companyView && !co.people.some((q) => q))) return;
    if (!this.companyView) {
      this.companyView = new CrowdView(this.rigs.pendekar ?? null, 53, { woman: this.rigs.perempuan, pandai: this.rigs.pandai });
      this.scene.add(this.companyView.root);
    }
    this.companyView.sync(co.people, dt, this.p);
  },
};

export type KenalanSystem = typeof kenalan;
