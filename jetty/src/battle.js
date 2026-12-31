import * as THREE from "three";
import { PORTS } from "./berths.js";
import { boarding } from "./boarding.js";
import { blaze, BUCKET, burn, kindle, quench, spread } from "./fire.js";
import { bearing, newShip, ride, tilt, toLocal, WATER } from "./float.js";
import { gunnery, LOAD, sighting } from "./guns.js";
import { warm } from "./hulls.js";
import { ISLES } from "./map.js";
import { P } from "./profile.js";
import { haven, hit, raider, RAIDERS, shy, think } from "./raiders.js";
import { heading } from "./sail.js";
import { wrap } from "./sums.js";
import { GOODS, lose, used } from "./trade.js";
import { JONG, packs, shape } from "./vessel.js";
import { wake } from "./wake.js";
import { say } from "./words.js";
const { abs, atan2, cos, floor, hypot, max, min, PI, random, round, sign, sin } = Math, V3 = THREE.Vector3;
const PACKS = [["perahu"], ["perahu", "perahu"], ["perahu", "perahu"], ["aru"], ["perahu", "perahu", "perahu"], ["aru", "perahu"], ["aru", "perahu", "perahu"]], SAFE = 105, NAMES = ["the western island", "the middle island", "the eastern island"];
const DARK = [[0.24, 0.2, 0.18], [0.34, 0.12, 0.1], [0.2, 0.22, 0.24], [0.38, 0.32, 0.24]], TONE = [[0.8, 0.72, 0.65], [0.7, 0.62, 0.55], [0.86, 0.78, 0.71]], LOOT = ["pepper", "cloth", "nutmeg", "china", "clove"];
const RARE = [["sail", "indigo"], ["sail", "sunset"], ["sail", "night"], ["flag", "purple"], ["trim", "white"], ["hilt", "jade"], ["sheath", "flame"]], CHANCE = 0.05, DRY = 15;
const CUES = { perahu: "Small boats fear the bow gun. Point her bow at them and fire.", aru: "Turn her side to the lancaran and fire. The side guns open her for boarding." };
export const worth = (i) => 8 + 3 * i + i * (i - 1) / 2;
export const bounty = (day) => ({ day, isle: day % 3, pack: day < 3 ? ["perahu", "perahu"] : day % 2 ? ["aru"] : ["perahu", "perahu", "perahu"], pay: day < 3 ? 40 : 70 });

export async function loadBattle({ renderer, S, world, folk }) {
  const group = new THREE.Group(), bars = document.createElement("div");
  group.userData.own = true;
  bars.id = "hulls";
  document.body.append(bars);
  let h = null, kapal = null, guns = null, board = null, dock = null, pack = [], mood = "calm", next = 100, wins = 0, clock = 0, over = 0, hunt = null, told = -99, sight = null, focus = null, held = [], spare = [], phase = 0, floats = [], crates = null, lastShot = -99, sore = {}, asked = 0, stock = 6, pot = { n: 0, sum: 0, boats: 0 }, taught = false, met = {}, cue = null, scared = -99, dry = 0, chest = null, lesson = 0, flames = 0, wet = 0;
  const wait = { "-1": 0, 0: 0, 1: 0 }, me = { b: null, get f() {
    return kapal.f;
  }, own: true, fire: null, rich: false, out: false }, v = new V3(), jong = shape(JONG);
  const hear = (n) => h.heard?.push(n), part = (n) => h.parts.find((p) => p[n])?.[n], call = (id, line, s) => kapal.call(id, line, s), alive = () => pack.filter((o) => !o.out && !o.gone);

  const where = (o) => {
    const a = bearing(kapal.b, o.b.x, o.b.z);
    return abs(a) < 0.7 ? "ahead" : abs(a) > 2.45 ? "behind us" : a > 0 ? "on the left" : "on the right";
  };
  const hullFor = (o) => {
    const at = o.k ? spare.findIndex((q) => q.kind === o.kind) : -1;
    if (at >= 0) return spare.splice(at, 1)[0];
    const { k, paint } = RAIDERS[o.kind], hull = kapal.yard.make(k, paint);
    if (paint.trim) hull.dress({ sail: { sail: paint.sail }, trim: paint.trim, flag: paint.flag });
    group.add(hull.group);
    S.hideInDeck.push(hull.group);
    S.hideInWater.push(...hull.small);
    part("towns")?.hang(...hull.lamps);
    return { kind: o.kind, hull, foam: wake(S, { wide: k.B * 0.55, life: 9, from: k.L * 0.4 }) };
  };
  const prepare = (dt) => {
    if (!kapal.sailing || pack.length || (stock -= dt) > 0) return;
    const kind = ["perahu", "perahu", "aru", "perahu"].find((q, i, a) => spare.filter((o) => o.kind === q).length < a.slice(0, i + 1).filter((o) => o === q).length);
    stock = kind ? 2 : 1e9;
    if (!kind) return;
    const kit = hullFor({ kind, k: null });
    kit.hull.group.visible = false;
    for (const l of kit.hull.lamps) l.p.y = -99;
    spare.push(kit);
  };
  const drop = (o) => {
    if (!o.kit) return;
    o.kit.hull.group.visible = false;
    for (const l of o.kit.hull.lamps) l.p.y = -99;
    spare.push(o.kit);
    o.kit = null;
  };
  const struck = (o) => (ball) => {
    if (ball.own !== me) return;
    const small = o.kind === "perahu", r = hit(o, small ? 1 : ball.bow ? 0.5 : 1.5), near = hypot(o.b.x - me.b.x, o.b.z - me.b.z) < 60;
    hear(near ? "smash" : "smack");
    if (r === "hit" && random() < 0.18 * (0.4 + 0.6 * o.b.sail)) light(o);
    if (r === "sink") sink(o);
    if (r === "hit" && small && ball.bow) {
      shy(o);
      if (clock - scared > 20) scared = clock, call("batu", "That scared them! They’re keeping off.", 2.6);
    }
    if (r === "beaten") hear("gong"), call("mudi", alive().length ? "She’s beaten! Finish the others, then we board her!" : "She’s beaten! Bring us alongside and board her!", 4);
  };
  const light = (o, heat) => {
    if (!kindle(o.fire, heat)) return;
    hear("rustle");
    if (o === me) return call("layar", "Fire in the sail! Lower it and throw water!", 4);
    if (!flames++) h.tell?.("Her sail is alight. The wind carries the sparks, so stay out of her smoke.", 5);
  };
  const douse = () => {
    if (wet > 0 || !kapal.blaze.heat) return;
    wet = 1.2;
    hear("splash");
    const { b } = kapal, m = kapal.hull?.sails[0];
    if (m) S.dust?.puff(b.x, WATER + b.y + m.turn.position.y + 1, b.z, 16, { kind: "column", size: 0.6, up: 4, wide: 6 });
    if (quench(kapal.blaze, BUCKET)) out();
  };
  const out = () => call("layar", kapal.blaze.char > 0.25 ? "It’s out! The sail is full of holes. She’ll be slower until it’s mended." : "It’s out! Well done.", 3.4);
  const fires = (dt) => {
    const { b, blaze: f } = kapal, { wind } = kapal, near = f.near;
    wet = max(0, wet - dt);
    if (b.port && f.heat) quench(f);
    if (burn(f, b.sail, wind.force, dt)) out();
    if (f.heat > 0.55) kapal.health = max(min(kapal.health, 0.25), kapal.health - dt * 0.006);
    if (!f.heat && mood === "calm" && f.char > 0.25) f.char = max(0.25, f.char - dt / 300);
    const list = pack.filter((o) => !o.gone && o.st !== "sink");
    for (const o of list) {
      burn(o.fire, o.b.sail, wind.force, dt);
      if (o.fire.heat && !o.out) o.hp = max(min(o.hp, o.kind === "aru" ? 5 : 1), o.hp - o.fire.heat * dt * 0.12);
      blaze(S, o.fire, o.b, o.kit?.hull, wind, dt);
    }
    for (const o of spread(b.port ? list : [me, ...list], wind, dt)) light(o, 0.25);
    if (near < 0.7 && f.near >= 0.7) call("batu", "Sparks on the wind! Get out of her smoke!", 3);
    blaze(S, f, b, kapal.hull, wind, dt);
  };
  const sink = (o) => {
    const n = o.kind === "aru" ? 4 : 1 + floor(random() * 2);
    for (let i = 0; i < n; i++) floating(LOOT[floor(random() ** 1.4 * LOOT.length)], o.b.x + (random() - 0.5) * 7, o.b.z + (random() - 0.5) * 7);
    floating("coins", o.b.x, o.b.z, (o.kind === "aru" ? 30 : 7) + floor(random() * 8), o.kind === "aru");
    for (let i = 0; i < (o.kind === "aru" ? 3 : 1); i++) pot.sum += worth(pot.n++);
    pot.boats++;
    if (!taught) taught = true, lesson = 3.4;
    call("batu", "She’s going down! They’re swimming for it!", 3);
  };
  const spawn = (kinds, x, z, least = 175, from = null) => {
    for (const o of pack) drop(o);
    pack = [];
    const start = from ?? random() * 2 * PI;
    for (const [i, kind] of kinds.entries()) for (let j = 0; j < 60; j++) {
      const a = start + (from === null ? 0 : (j % 2 ? 1 : -1) * j * 0.12) + i * 0.13 + (from === null ? j * 0.7 : 0), d = least + i * 16 + (j % 5) * 8, u = x + sin(a) * d, w = z + cos(a) * d;
      if (!haven(u, w) || hypot(u - kapal.b.x, w - kapal.b.z) < 120 && j < 50) continue;
      const o = raider(kind, u, w, atan2(-(kapal.b.x - u), -(kapal.b.z - w)));
      o.struck = struck(o);
      o.kit = hullFor(o);
      pack.push(o);
      break;
    }
    if (!pack.length) return false;
    if (kinds.includes("aru")) board.bring().catch((e) => console.error(e));
    mood = "hunted";
    focus = null;
    hear("gong");
    const o = pack[0], big = pack.some((q) => q.kind === "aru");
    call("batu", say(big ? "A robber lancaran, %1!" : pack.length > 1 ? "Robbers! %2 boats, %1!" : "Robbers! One boat, %1!").replace("%1", say(where(o))).replace("%2", pack.length), 4.4);
    const kind = ["aru", "perahu"].find((k) => !met[k] && pack.some((q) => q.kind === k));
    if (kind) met[kind] = true, cue = { line: CUES[kind], t: 3.2 };
    return true;
  };

  const volley = (o, s, off, range) => {
    const { hull } = o.kit, { spread } = RAIDERS[o.kind], a = s * PI / 2, list = hull.mounts.filter((g) => g.s === s).slice(0, 2);
    guns.volley(o, (list.length ? list : hull.mounts.slice(-1)).map((g) => () => {
      if (o.out || !o.kit) return;
      g.yaw = a + max(-0.7, min(0.7, wrap(off - a)));
      g.pitch = tilt(range);
      g.back = 1;
      guns.shoot(o, guns.muzzle(o, g), heading(o.b.hd) + off, range, spread, hypot(o.b.x - me.b.x, o.b.z - me.b.z) < 45);
    }));
  };
  const range = () => max(45, min(150, 95 + (h.pitch + 0.035) * 170));
  const level = (far, s) => s ? far : max(12, far - 9 - 800 / (far - 9));
  const fire = () => {
    if (!kapal?.armed || !sight || !kapal.hull) return;
    const { s, a } = sight, far = level(sight.range ?? range(), s);
    if (wait[s] > 0) return;
    const list = kapal.hull.mounts.filter((g) => g.on && g.s === s);
    if (!list.length) return;
    wait[s] = LOAD * (kapal.load ?? 1);
    lastShot = clock;
    h.tried.fired = (h.tried.fired ?? 0) + 1;
    guns.volley(me, list.map((g) => () => {
      g.back = 1;
      g.pitch = tilt(far);
      guns.shoot(me, guns.muzzle(me, g), heading(me.b.hd) + a, far, 0.012);
      guns.live.at(-1).bow = !g.s;
      me.b.rolling -= s * 0.05;
      kapal.shake(0.16);
    }));
  };
  const harm = (n, line = true) => {
    if (kapal.health <= 0) return;
    kapal.health = max(0, kapal.health - n / (kapal.tough ?? 1));
    if (!kapal.health && mood !== "calm") return beaten();
    if (line && kapal.health < 0.35 && clock - told > 14) told = clock, call("mudi", "She’s taking water! One more like that and we’re done!", 3.4);
    else if (line && random() < 0.3 && clock - told > 9) told = clock, call("layar", ["Ha! Is that all?", "That was my favourite plank!", "Keep your heads down!"][floor(random() * 3)], 2.4);
  };
  me.struck = (ball) => {
    const o = ball.own;
    hear("smash");
    kapal.shake(0.5);
    me.b.rolling += (random() - 0.5) * 0.35;
    harm(RAIDERS[o.kind]?.hurt ?? 0.05);
    if (wins && random() < 0.14 * (0.4 + 0.6 * me.b.sail)) light(me);
  };
  const bank = () => {
    world.pitis = (world.pitis ?? 0) + pot.sum;
    hear("coins");
    h.tell?.(say(pot.boats > 1 ? "The harbour master pays %1 pitis for %2 robber boats." : "The harbour master pays %1 pitis for a robber boat.").replace("%1", pot.sum).replace("%2", pot.boats), 4.5, true);
    pot = { n: 0, sum: 0, boats: 0 };
    next = max(next, 130);
  };
  const lucky = (big) => {
    if (++dry < DRY && random() > (big ? CHANCE * 4 : CHANCE)) return null;
    dry = 0;
    const left = RARE.filter(([k, id]) => !(k === "hilt" || k === "sheath" ? part("shop") : dock)?.own.has(`${k}:${id}`));
    return left.length ? left[floor(random() * left.length)] : ["coins", 100];
  };
  const reveal = () => {
    const { n, rare } = chest;
    chest = null;
    if (!rare || rare[0] === "coins") {
      const coins = rare ? rare[1] : n;
      world.pitis = (world.pitis ?? 0) + coins;
      hear("coins");
      return h.tell?.(say("You found %1 pitis.").replace("%1", coins), 2.6, true);
    }
    const [k, id] = rare, name = say((k === "hilt" || k === "sheath" ? part("shop") : dock).give(k, id)).toLowerCase();
    hear("gong");
    kapal.cheering = 3;
    h.tell?.(say({ sail: "Something rare! Sails: %1.", flag: "Something rare! A flag: %1.", trim: "Something rare! Hull paint: %1.", hilt: "Something rare! A keris hilt: %1.", sheath: "Something rare! A keris sheath: %1." }[k]).replace("%1", name), 5, true);
    call("layar", "Look at that! Nobody else has one like it!", 3.4);
  };
  const beaten = () => {
    const { hold } = dock, gone = lose(hold, 0.6), n = Object.values(gone).reduce((a, q) => a + q, 0), coins = min(40, round((world.pitis ?? 0) * 0.35));
    world.pitis = (world.pitis ?? 0) - coins;
    kapal.health = 0.22;
    kapal.b.up = false;
    kapal.b.speed *= 0.2;
    for (const o of alive()) o.st = "flee", o.t = 0;
    mood = "leaving";
    over = clock;
    if (hunt) hunt.on = false;
    const missed = pot.sum;
    pot = { n: 0, sum: 0, boats: 0 };
    h.tell?.(say(n || coins ? "They took %1 loads and %2 pitis, and left us afloat." : "They found nothing worth taking, and left us afloat.").replace("%1", n).replace("%2", coins), 5, true);
    call("mudi", missed ? say("There goes our reward, all %1 pitis. Find a jetty and we’ll mend her.").replace("%1", missed) : "Still floating. Find a jetty and we’ll mend her.", 4);
  };
  const steal = (o) => {
    const { hold } = dock, all = Object.keys(hold.goods);
    o.loot = 0;
    if (!all.length) return o.st = "flee";
    const good = all.sort((a, b) => GOODS[b].base - GOODS[a].base)[0], n = min(3, hold.goods[good]);
    hold.goods[good] -= n;
    if (!hold.goods[good]) delete hold.goods[good], delete hold.paid[good];
    o.took = [good, n];
    o.st = "flee";
    o.side = random() < 0.5 ? 1 : -1;
    hear("grabbed");
    call("layar", say("Thieves! They took %1 of the %2!").replace("%1", n).replace("%2", say(GOODS[good].name).toLowerCase()), 3.4);
  };

  const floating = (kind, x, z, n = 1, big = false) => {
    if (floats.length < 12) floats.push({ kind, n, big, b: newShip({ x, z, hd: random() * 6 }), t: 0 });
  };
  const spill = () => {
    const { goods, paid } = dock.hold;
    for (const [i, g] of Object.keys(goods).entries()) {
      const n = Math.ceil(goods[g] * 0.35), a = i * 1.1, d = 13 + i * 2;
      if (!(goods[g] -= n)) delete goods[g], delete paid[g];
      floating(g, me.b.x + sin(a) * d, me.b.z + cos(a) * d, n);
    }
  };
  const bales = () => {
    const { crate, bale } = packs(), M = kapal.yard.M;
    crates = [[bale.build(), M.mats], [crate.build(), M.wood]].map(([g, m]) => {
      const o = new THREE.InstancedMesh(g, m, 12);
      for (let i = 0; i < 12; i++) o.setMatrixAt(i, new THREE.Matrix4()), o.setColorAt(i, new THREE.Color(1, 1, 1));
      Object.assign(o, { visible: false, frustumCulled: false, castShadow: true, receiveShadow: true });
      group.add(o);
      return o;
    });
  };
  const flotsam = (dt) => {
    if (!floats.length && !crates?.some((o) => o.visible)) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YXZ"), one = new V3(1.9, 1.9, 1.9), n = [0, 0], c = new THREE.Color();
    for (let i = floats.length; i--;) {
      const o = floats[i], [u, w] = toLocal(me.b, o.b.x, o.b.z);
      o.t += dt;
      if (dt > 0) ride(o.b, { L: 1.4, B: 1.2 }, dt, null);
      if (o.t > 150) floats.splice(i, 1);
      else if (kapal.sailing && !kapal.fallen && o.t > 1 && abs(w) < me.f.H + 1.5 && abs(u) < me.f.half(max(-9, min(9, w))) + 3.2) {
        const { hold } = dock;
        if (o.kind === "coins") {
          if (chest) continue;
          chest = { n: o.n, rare: lucky(o.big), t: 1.3 };
          hear("lock");
          h.tell?.("A chest! Let’s see what’s in it.", 1.3);
        } else if (used(hold) >= hold.room) {
          if (clock - asked > 6) asked = clock, h.tell?.("The hold is full.", 2);
          continue;
        } else {
          const n = min(o.n, hold.room - used(hold));
          hold.goods[o.kind] = (hold.goods[o.kind] ?? 0) + n;
          hear("knock");
          h.tell?.(`+${n} ${say(GOODS[o.kind].name)}`, 2.2, true);
          asked = clock;
          if (o.n -= n) continue;
        }
        floats.splice(i, 1);
      }
    }
    for (const o of floats) {
      const j = o.kind === "coins" ? 1 : 0, m = crates[j];
      m.setMatrixAt(n[j], m4.compose(v.set(o.b.x, WATER + o.b.y - 0.22, o.b.z), q.setFromEuler(e.set(o.b.pitch * 2 + 0.12, o.b.hd + o.t * 0.05, o.b.roll * 2)), one));
      m.setColorAt(n[j]++, c.setRGB(...o.kind === "coins" ? [0.62, 0.42, 0.24] : GOODS[o.kind].dye));
    }
    crates.forEach((m, j) => (m.count = n[j], m.visible = n[j] > 0, m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true));
  };

  const won = () => {
    mood = "calm";
    wins++;
    next = 75 + random() * 75;
    kapal.cheering = 4;
    call("mudi", ["That’s the last of them! Well done, all of you!", "Ha! Tell them the Helang Laut did it!"][kapal.k.name === "lancaran" ? wins % 2 : 0], 3.6);
    h.train?.("battle", "focus", 1);
    world.trust = min(3, (world.trust || 0) + 0.5);
    if (hunt?.on) hunt.on = false, hunt.done = true, h.tell?.("The robbers are beaten. The harbour master’s clerk will pay for this, at either jetty.", 5);
  };
  const boxes = (o) => ({ x: o.b.x, z: o.b.z, hx: o.k.B * 0.42, hz: o.k.L * 0.44, a: o.b.hd });
  const ram = (dt) => {
    for (const o of alive()) {
      if ((o.bruise = (o.bruise ?? 0) - dt) > 0) continue;
      const [u, w] = toLocal(me.b, o.b.x, o.b.z);
      if (abs(u) > me.f.half(max(-9, min(9, w))) + o.k.B * 0.5 + 0.7 || abs(w) > me.f.H + 2.4 || w < 3 || me.b.speed < 4.5) continue;
      o.bruise = 2.5;
      hear("smash");
      kapal.shake(0.6);
      me.b.speed *= 0.72;
      o.b.x += sign(u || 1) * -cos(me.b.hd) * 1.4;
      o.b.z += sign(u || 1) * sin(me.b.hd) * 1.4;
      if (hit(o, 2) === "sink") sink(o);
      harm(0.03, false);
    }
  };
  const traders = () => (dock.fleet?.list ?? []).filter((o) => o.near && hypot(o.x - me.b.x, o.z - me.b.z) < 200).map((o) => o.ship ??= { b: o.b, f: jong, kind: "trader", struck(ball) {
    hear("smack");
    if (ball.own === me && !(sore[o.i] > clock)) sore[o.i] = clock + 6, folk.hail(o.person.name, say("Are you mad? We’re merchants!"), 3, o.person), world.trust = max(-3, (world.trust || 0) - 0.5);
  } });

  const draw = (cam) => {
    const list = kapal.sailing ? alive().filter((o) => o.d < 230) : [];
    while (bars.children.length < list.length) bars.append(Object.assign(document.createElement("div"), { innerHTML: "<i></i>" }));
    [...bars.children].forEach((e, i) => {
      const o = list[i];
      e.hidden = !o;
      if (!o) return;
      v.set(o.b.x, WATER + (o.kind === "aru" ? 14 : 8), o.b.z).project(cam);
      e.hidden = v.z > 1 || abs(v.x) > 1.1;
      e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth - 32).toFixed(1)}px,${max(8, (1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
      e.firstChild.style.transform = `scaleX(${max(0, o.hp / o.full).toFixed(3)})`;
      e.classList.toggle("on", sight?.foe === o);
      e.firstChild.style.background = o.fire.heat ? "#ffb02e" : "";
    });
  };
  const marks = () => {
    const see = kapal.sight ? 900 : 260, list = alive().filter((o) => o.d < see).map((o) => ({ a: bearing(me.b, o.b.x, o.b.z), foe: true }));
    for (const o of pack) if (o.st === "beaten" && !o.gone) list.push({ a: bearing(me.b, o.b.x, o.b.z), goal: true });
    if (hunt?.on && !hunt.done && mood === "calm") list.push({ a: bearing(me.b, ISLES[hunt.isle][0], ISLES[hunt.isle][1]), goal: true });
    if (mood === "calm") for (const p of PORTS) if (p.id === "muar" && dock.hold.freight.some((f) => f.to === p.id)) list.push({ a: bearing(me.b, p.berth.x, p.berth.z), goal: true });
    if (kapal.sight && mood === "calm") for (const o of dock.fleet?.list ?? []) if (hypot(o.x - me.b.x, o.z - me.b.z) < 420) list.push({ a: bearing(me.b, o.x, o.z) });
    return list;
  };

  const direct = (dt) => {
    const { b } = kapal, port = PORTS.some((p) => hypot(p.berth.x - b.x, p.berth.z - b.z) < SAFE), left = alive();
    if (mood === "calm") {
      if (!kapal.sailing || b.port || kapal.docking || kapal.trading || port || board.on || dt <= 0) return;
      if (hunt?.on && hypot(b.x - ISLES[hunt.isle][0], b.z - ISLES[hunt.isle][1]) < ISLES[hunt.isle][2] + 130) {
        const [x, z, r] = ISLES[hunt.isle], a = atan2(b.x - x, b.z - z);
        spawn(hunt.pack, x, z, r + 34, a + PI * 0.62);
        return;
      }
      if (h.seaRace || hunt?.on && !hunt.done) return;
      if (b.speed > 2) next -= dt;
      if (next > 0 || (dock.fleet?.list ?? []).some((o) => hypot(o.x - b.x, o.z - b.z) < 85)) return;
      next = 40;
      spawn(PACKS[wins < 3 ? wins : min(PACKS.length - 1, 1 + floor(random() * 3) + floor(pot.n / 2))], b.x, b.z);
      return;
    }
    if (mood === "hunted") {
      if (port && kapal.sailing || !h.away && !board.on && !kapal.sailing && hypot(h.x - b.x, h.z - b.z) > 60) {
        for (const o of left) o.st = "flee", o.t = 0;
        if (port && left.length) call("mudi", "They won’t follow us in here. Good.", 3);
        mood = "leaving";
        over = clock;
        next = 120;
      } else if (left.length && left.every((o) => o.st === "flee" && o.d > 200)) {
        for (const o of left) o.gone = true;
        won();
      } else if (left.length && left.every((o) => o.d > 290)) {
        call("batu", "We’ve lost them!", 2.6);
        mood = "leaving";
        over = clock;
        next = 130;
      } else if (!left.length && !pack.some((o) => o.st === "beaten")) {
        won();
      }
    }
    if (mood === "leaving" && (!left.length || clock - over > 50)) {
      for (const o of left) o.gone = true;
      mood = "calm";
    }
  };
  const mouse = (e) => e.pointerType === "mouse" && e.button === 0 && document.pointerLockElement && kapal?.sailing && fire();
  addEventListener("pointerdown", mouse);

  return {
    groups: [group],
    see: [],
    battle: { fire, light, douse, spawn, floating, wait, me, get pack() {
      return pack;
    }, get mood() {
      return mood;
    }, get wins() {
      return wins;
    }, set wins(n) {
      wins = n;
    }, get sight() {
      return sight;
    }, get hunt() {
      return hunt;
    }, set hunt(o) {
      hunt = o;
    }, get board() {
      return board;
    }, get guns() {
      return guns;
    }, get floats() {
      return floats;
    }, get pot() {
      return pot;
    }, lucky, isle: (o) => NAMES[o.isle] },
    keep: () => ({ battle: { wins, hunt, next: round(next), pot, taught, met, dry, flames, chest } }),
    recall({ battle: s }) {
      if (!s) return;
      wins = s.wins ?? 0;
      hunt = s.hunt ?? null;
      next = max(60, s.next ?? 100);
      Object.assign(pot, s.pot);
      taught = !!s.taught;
      Object.assign(met, s.met);
      dry = s.dry ?? 0;
      flames = s.flames ?? 0;
      chest = s.chest ?? null;
    },
    update(hero, cam, dt) {
      if (!h) h = hero;
      if (!kapal) {
        kapal = part("kapal");
        dock = part("dock");
        if (!kapal || !dock) return;
        Object.assign(me, { b: kapal.b, fire: kapal.blaze });
        guns = gunnery({ S, group, hear });
        Object.assign(kapal, { fire, spill, marks, reward: () => pot.sum, others: () => alive().map(boxes), hurt: (n) => mood === "calm" ? kapal.health = max(0.3, kapal.health - n / (kapal.tough ?? 1)) : harm(n, false), guns: () => kapal.hull?.mounts.filter((g) => g.on).map((g) => ({ s: g.s, i: g.s ? kapal.k.guns.indexOf(g.z) : 0, ready: wait[g.s] <= 0 })) });
        const crowd = kapal.crowd;
        kapal.crowd = (pool) => {
          crowd?.(pool);
          for (const o of pack) if (o.kit?.hull.group.visible && o.d < 130 * P.far && (!o.out || o.st === "beaten")) o.kit.hull.pegs.forEach(({ seat }, i) => pool.add(i, o.st === "beaten" ? "rest" : o.kit.hull.pow > 0.35 ? "row" : "rest", o.kit.hull.group.matrixWorld, seat, PI, DARK[(i + o.full) % 4], TONE[i % 3]));
        };
        const offer = kapal.offer, acts = kapal.acts;
        kapal.offer = () => {
          const o = pack.find((q) => q.st === "beaten" && hypot(q.b.x - me.b.x, q.b.z - me.b.z) < 34);
          if (o && !board.on && !alive().length && abs(me.b.speed) < 5) {
            h.offer = { text: say("Pull alongside and board her"), label: "Board her", first: true, go: () => board.start(o) };
            return true;
          }
          return mood === "hunted" ? true : offer?.();
        };
        kapal.acts = (list) => {
          if (kapal.armed) list.push({ label: "Fire", key: "J", go: fire });
          if (kapal.blaze.heat) list.push({ label: "Throw water", key: "G", go: douse });
          acts?.(list);
        };
        board = boarding({ renderer, S, world, folk, kapal, group, hero: () => h, done(o, taken) {
          sink(o);
          if (!taken) return;
          const { hold } = dock, coins = 45 + floor(random() * 40), got = {};
          for (let i = 0; i < 5 && used(hold) < hold.room; i++) {
            const g = LOOT[floor(random() * LOOT.length)];
            hold.goods[g] = (hold.goods[g] ?? 0) + 1;
            got[g] = (got[g] ?? 0) + 1;
          }
          floats = floats.filter((q) => q.t > 0);
          world.pitis = (world.pitis ?? 0) + coins;
          hear("coins");
          h.tell?.([`${coins} pitis`, ...Object.entries(got).map(([g, n]) => `${n} ${say(GOODS[g].name).toLowerCase()}`)].join(", ") + ".", 5, true);
        }, lost(o) {
          Object.assign(o, { st: "flee", out: false, hp: 8, t: 0 });
          kapal.moor(null);
          beaten();
          for (const q of pack) q.gone = true;
          const port = PORTS[0];
          Object.assign(kapal.b, { ...port.berth, hd: PI, speed: 0, sail: 0, up: false });
          kapal.moor(port);
        } });
      }
      clock += dt;
      if (!kapal.ready) return;
      if (!crates) bales(), warm(renderer, S.scene, group).catch(() => null);
      const { b } = kapal, wind = kapal.wind;
      me.rich = Object.keys(dock.hold.goods).length > 0;
      kapal.armed = kapal.sailing && !kapal.fallen && !b.port && !kapal.docking && !kapal.trading && !board.on;
      for (const s in wait) wait[s] = max(0, wait[s] - dt);
      if (kapal.cheering > 0) kapal.cheering -= dt;
      direct(dt);
      prepare(dt);
      if (dt > 0) for (const o of pack) {
        if (o.gone) {
          drop(o);
          continue;
        }
        think(o, me, pack, wind, dt, volley);
        if (o.st === "beaten" && o.d > 260) o.gone = true;
        if (o.loot > 5 && !o.out) steal(o);
        if (o.st === "sink" && o.took) floating(o.took[0], o.b.x + 3, o.b.z + 2, o.took[1]), o.took = null;
        if (o.st === "sink" && random() < dt * 7 && o.sunk < 8) S.dust?.puff(o.b.x + (random() - 0.5) * 4, WATER + 0.1, o.b.z + (random() - 0.5) * 4, 2, { kind: "column", size: 0.6, up: 1.4, wide: 2 });
        if (o.sunk > 11 && o.st === "sink") o.gone = true;
      }
      if (dt > 0) fires(dt);
      if (mood === "calm") pack = pack.filter((o) => !o.gone || (drop(o), false));
      phase += dt * 0.46;
      for (const o of pack) if (o.kit) {
        const { hull, foam } = o.kit;
        hull.place(o.b, wind, clock + o.full, dt, { rowing: !o.out && o.push > 0.35 ? 1 : 0, phase, cam, tatter: max(o.tatter, o.fire.char) });
        foam.step(o.b.x, o.b.z, o.b.hd, hull.group.visible && !o.out ? o.b.speed * 0.9 : 0, dt);
      }
      ram(dt);
      board.update(dt);
      Object.assign(guns.me, { x: b.x, z: b.z });
      guns.step(dt, [me, ...pack.filter((o) => !o.gone && o.st !== "sink"), ...traders()], innerHeight / 700);
      flotsam(dt);
      if (chest && (chest.t -= dt) < 0) reveal();
      if (cue && mood !== "hunted") cue = null;
      if (cue && (cue.t -= dt) < 0) h.tell?.(cue.line, 5), cue = null;
      if (lesson > 0 && (lesson -= dt) <= 0) h.tell?.("The harbour master pays for every robber boat, and more for each one after it. Tie up at a jetty to collect. Lose the ship and it’s gone.", 7);
      if (b.port && pot.sum) bank();
      const foes = alive();
      kapal.aiming = h.hunted = mood === "hunted" && foes.length > 0;
      if (kapal.armed) {
        const near = foes.sort((p, q) => p.d - q.d)[0];
        if (!focus || focus.out || focus.gone || near && focus !== near && focus.d > near.d + 35) focus = near ?? null;
        if (kapal.aiming && focus && h.looked > 1.4 && dt > 0) h.yaw += max(-1.1, min(1.1, wrap(atan2(b.x - focus.b.x, b.z - focus.b.z) - h.yaw) * 2.4)) * dt * min(1, h.looked - 1.4);
        sight = sighting(b, wrap(h.yaw - b.hd), foes);
        const mounts = kapal.hull?.mounts ?? [], far = level(sight.range ?? range(), sight.s), list = mounts.filter((g) => g.on && g.s === sight.s);
        for (const g of mounts) {
          const on = g.s === sight.s && (kapal.aiming || clock - lastShot < 4);
          g.yaw += ((on ? sight.a : g.s * PI / 2) - g.yaw) * min(1, dt * 6);
          g.pitch += ((on ? tilt(far) : 0.02) - g.pitch) * min(1, dt * 6);
        }
        kapal.loaded = wait[sight.s] <= 0;
        guns.aim(kapal.aiming || clock - lastShot < 4, wait[sight.s] <= 0, list.map((g) => guns.muzzle(me, g)), heading(b.hd) + sight.a, far);
        const pad = h.pads ?? [];
        if (pad[7] && !held[7]) fire();
        held = [...pad];
      } else {
        sight = null;
        guns.aim(false);
      }
      draw(cam);
    }
  };
}
