import { enter } from "./bout.js";
import { MEN, any, foe, remove, speak, stand, straight, walk } from "./foes.js";
import { air } from "./hours.js";
import { height, outside } from "./map.js";
import { wrap } from "./sums.js";
import { say } from "./words.js";
const { sin, cos, min, max, abs, hypot, atan2, random, floor, PI } = Math;
const TOLL = ["You there. Five pitis, and you walk on.", "This path belongs to us tonight. Five pitis."], GREED = ["Wrong answer.", "Then we take it ourselves."], ROUTED = ["Run! He knows silat!", "Not worth five pitis!"];
export const THUGS = [{ who: "rempah", cloth: [0.42, 0.3, 0.24], skin: [0.84, 0.76, 0.7], name: "Dock thug" }, { who: "beras", cloth: [0.3, 0.34, 0.36], skin: [0.74, 0.66, 0.6], name: "Dock thug" }];

function ambush(s) {
  const { h } = s;
  for (let i = 0; i < 24; i++) {
    const a = h.yaw + (random() - 0.5) * 1.6 + (i % 2 ? PI : 0), d = 9 + random() * 6, x = h.x - sin(a) * d, z = h.z - cos(a) * d, y = stand(s, x, z, h.feet);
    if (y === null || !straight(s, { x, z }, h, y) && i < 18) continue;
    s.gang.forEach((n, k) => {
      Object.assign(n.b, { x: x + (k ? 0.7 : 0), z: z + (k ? 0.5 : 0), y, yaw: atan2(h.x - x, h.z - z) });
      n.f = null;
      n.v = 0;
      n.m.group.visible = true;
    });
    s.mood = "coming";
    s.told = s.clock;
    return;
  }
}

function settle(s) {
  s.mood = "flee";
  s.gangT = 380 + random() * 260;
  s.told = s.clock;
}

function anger(s) {
  const { world, gang } = s;
  s.mood = "fight";
  gang.forEach((n, k) => {
    const f = n.f = foe({ kind: "thug", b: n.b, puppet: n.puppet, ...MEN.thug, on: true, cd: 0.5 + k * 1.1 });
    f.beaten = () => {
      const left = gang.find((o) => o.f && !o.f.down);
      if (left) {
        left.f.on = false;
        remove(s, left.f);
        left.f = null;
        speak(s, left.b, any(ROUTED));
      }
      const coins = 4 + floor(random() * 6);
      world.pitis = (world.pitis ?? 0) + coins;
      s.h.tell?.(say("They dropped %1 pitis.").replace("%1", coins), 4, true);
      world.trust = min(3, (world.trust || 0) + 1);
      settle(s);
    };
    s.foes.push(f);
  });
}

function approach(s, lead, d, dt) {
  const { world, folk, h, gang } = s;
  gang.forEach((n, k) => {
    const { b } = n, aim = { x: h.x + (k ? 0.9 : -0.2), z: h.z + (k ? 0.5 : 0) }, e = hypot(aim.x - b.x, aim.z - b.z), go = min(2.4, max(0, e - 1.55) * 3);
    n.v = go;
    b.yaw += wrap(atan2(h.x - b.x, h.z - b.z) - b.yaw) * min(1, dt * 7);
    if (go > 0.05) walk(s, { b }, (aim.x - b.x) / e * go * dt, (aim.z - b.z) / e * go * dt);
  });
  if (s.mood === "coming" && d < 2.6) {
    s.mood = "ask";
    s.told = s.clock;
    folk.hail(lead.name, say(any(TOLL)), 4, lead);
  }
  if (s.mood === "ask") {
    if ((world.pitis ?? 0) >= 5 && !h.mode) h.offer = { text: say("Pay 5 pitis. You have %1.").replace("%1", world.pitis), label: "Pay 5 pitis", first: true, go() {
      world.pitis -= 5;
      folk.hail(lead.name, say("Wise. Walk safely."), 2.6, lead);
      settle(s);
    } };
    if (h.mode === s.mode || s.clock - s.told > 8 && d < 4) {
      if (h.mode !== s.mode) folk.hail(lead.name, say(any(GREED)), 2.2, lead);
      anger(s);
      if (h.mode !== s.mode) enter(s);
    }
  }
  if (d > 17 || s.clock - s.told > 40) settle(s);
}

function flee(s, dt) {
  const { h, gang } = s;
  for (const n of gang) if (!n.f?.down) {
    const { b } = n, a = atan2(b.x - h.x, b.z - h.z);
    n.v = 4;
    b.yaw += wrap(a - b.yaw) * min(1, dt * 6);
    if (!walk(s, { b }, sin(b.yaw) * 4 * dt, cos(b.yaw) * 4 * dt)) b.yaw += 1.2;
  }
  if (s.clock - s.told > 7 && gang.every((n) => hypot(n.b.x - h.x, n.b.z - h.z) > 11 || s.clock - s.told > 40)) {
    gang.forEach((n) => {
      if (n.f) remove(s, n.f), n.f = null;
      n.b.y = -40;
      n.circle.y0 = n.circle.y1 = -1000;
      n.m.group.visible = false;
    });
    s.mood = "away";
  }
}

export function thugs(s, dt) {
  const { world, h, gang } = s, calm = s.ready && world.holder !== "wan" && !h.mode && !h.action && !(s.law?.level > 0) && !world.arrest && !s.bout, open = !air.clear && (outside(h.x, h.z) > 0 ? abs(h.feet - height(h.x, h.z, true)) < 0.5 : h.z < 14 && h.z > -58 && h.feet < 1.2);
  if (s.mood === "away") {
    if (h.moved && calm && open && (world.pitis ?? 0) > 2 && (s.gangT -= dt) < 0) ambush(s), s.gangT = max(s.gangT, 12);
    return;
  }
  const lead = gang[0].b, d = hypot(lead.x - h.x, lead.z - h.z);
  if (s.mood === "coming" || s.mood === "ask") approach(s, lead, d, dt);
  if (s.mood === "flee") flee(s, dt);
}
