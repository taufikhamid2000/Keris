import * as T from "three";
import { LOW } from "./denah.js";
import { say } from "./words.js";

export const stations = [
  { at: [3.6, LOW + .8, 12.6], label: "Lift weights", stat: "strength", count: 5, seconds: 1.2 },
  { at: [5.6, LOW + .8, 12.6], label: "Pedal", stat: "stamina", count: 20, seconds: .65 }
];
export const SETS = 3, WORTH = .8, WEARY = .35, READY = .6, REST = .065, BAND = { strength: [.8, 1], stamina: [.52, .78] };
export const price = (stat, body) => stat === "strength" ? .18 - .0008 * body.strength : .05 - .00025 * body.stamina;
export const liftedTo = t => .76 + .78 * Math.sin(Math.PI*t)**2;
export const BARS = 1.24;

function meter() {
  const box = document.createElement("div"), style = document.createElement("style");
  style.textContent = `#gym{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(300px,62vw);display:grid;gap:6px;padding:9px 13px;border-radius:12px;background:#080c0ecc;pointer-events:none;font:600 13px/1.3 system-ui;color:#f4ead6}
#gym[hidden]{display:none!important}#gym div{position:relative;height:9px;border-radius:5px;background:#26323a;overflow:hidden}#gym .lift{height:14px}
#gym i,#gym u,#gym b{position:absolute;top:0;bottom:0;left:0}#gym i{width:100%;background:#ffc27a;transform-origin:left}#gym .low i{background:#ff7a5a}
#gym u{background:#ffd34d;opacity:.85}#gym b{width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 0 1px #0009}#gym span{display:flex;flex-wrap:wrap;gap:0 14px;justify-content:space-between}
@media (pointer:coarse) and (orientation:landscape){#gym{bottom:calc(14px + var(--tip,0px) + env(safe-area-inset-bottom))}}`;
  document.head.append(style);
  box.id = "gym";
  box.hidden = true;
  box.innerHTML = '<span><em style="font-style:normal"></em><em style="font-style:normal"></em></span><div class="lift"><u></u><b></b></div><div class="tank"><i></i></div>';
  document.body.append(box);
  const [name, set] = box.querySelectorAll("em"), band = box.querySelector("u"), pin = box.querySelector("b"), tank = box.querySelector(".tank");
  return (o) => {
    box.hidden = !o;
    if (!o) return;
    name.textContent = o.name;
    set.textContent = o.set;
    band.style.left = o.band[0] * 100 + "%";
    band.style.width = (o.band[1] - o.band[0]) * 100 + "%";
    pin.style.left = Math.min(1, o.at) * 100 + "%";
    tank.classList.toggle("low", o.tank < WEARY || o.spent);
    tank.firstElementChild.style.transform = `scaleX(${o.tank})`;
  };
}

export function workout(show = typeof document === "undefined" ? () => {} : meter()) {
  let current, reps = 0, tank = 1, spent = false, phase = "", up = 0, over = 0, down = 0, speed = 0, turn = 0, was = false, good = 0;
  const reset = () => (reps = up = over = down = speed = turn = good = 0, phase = "");
  const count = (station, body, ok, report) => {
    const { stat } = station, cost = price(stat, body) * (ok ? 1 : stat === "strength" ? 1.5 : 2);
    tank = Math.max(0, tank - cost);
    if (!tank || tank < price(stat, body) * .6) spent = true;
    const before = Math.floor(body[stat]);
    if (ok || stat === "strength") body.train(stat, stat, WORTH / station.count * (ok ? 1 : .5));
    reps++;
    good += ok;
    const full = reps === station.count;
    if (full) body.sets = { ...body.sets, [stat]: (body.sets?.[stat] ?? 0) + 1 };
    report({ reps, ok, full, spent, risen: Math.floor(body[stat]) > before, sets: body.sets?.[stat] ?? 0, good }, body);
    if (full) reps = good = 0;
  };
  return (station, dt, held, body, report) => {
    if (station !== current) {
      current?.pose(0);
      current = station;
      reset();
    }
    if (!phase || spent) tank = Math.min(1, tank + REST * dt);
    if (spent && tank >= READY) spent = false;
    const pressed = held && !was;
    was = held;
    if (!station || !body) return show(null), undefined;
    const { stat, label } = station, sets = body.sets?.[stat] ?? 0, slow = tank < WEARY ? 1.42 : 1, shake = tank < WEARY && phase ? .012 * Math.sin(over * 90 + up * 120) : 0;
    if (sets >= SETS && !phase) return show(null), station.pose(0), { done: true };
    if (stat === "strength") {
      if (!phase && pressed && !spent && dt > 0) phase = "up", up = over = 0;
      if (phase === "up") {
        up = Math.min(1, up + dt / (.85 * slow));
        if (up === 1) over += dt;
        if (!held || over > .4) {
          const ok = up >= BAND.strength[0] && over <= .22;
          phase = "down";
          down = up;
          count(station, body, ok, report);
        }
      } else if (phase === "down" && (down -= dt / .6) <= 0) down = 0, phase = "";
      station.pose(Math.max(0, (phase === "up" ? up : down) * .5 + shake));
    } else {
      if (!phase && pressed && !spent && dt > 0) phase = "ride";
      if (phase) {
        speed += ((held && !spent ? 1.05 : 0) - speed) * Math.min(1, dt * (held ? .95 : .7));
        turn += dt * speed * 2.1;
        if (turn >= 1) {
          turn -= 1;
          count(station, body, speed >= BAND.stamina[0] && speed <= BAND.stamina[1], report);
        }
        if (speed < .06 && !held || spent && speed < .2) phase = "", speed = 0;
      }
      station.pose(turn % 1);
    }
    show({ name: spent ? say("Catch your breath") : `${say(label)} · ${reps}/${station.count}`, set: say("Set %1 of %2").replace("%1", Math.min(SETS, sets + 1)).replace("%2", SETS), band: BAND[stat], at: stat === "strength" ? phase === "up" ? up : down : speed, tank, spent });
    if (spent) return { resting: true };
    return { text: say(stat === "strength" ? "Hold to lift, let go in the gold" : "Hold to pedal, keep it in the gold"), label, hold: true, tip: true, go() {} };
  };
}

export function equipment(root, skin) {
  const rubber = 0x202833, steel = 0xb8c1c7, red = 0xd34929;
  const mats = new Map([rubber, steel, red].map((color) => [color, skin({ vertexColors: false, color, roughness: .62 })]));
  const mesh = (parent, geo, color, x, y, z) => {
    const o = new T.Mesh(geo, mats.get(color));
    parent.add(o);
    o.position.set(x,y,z);
    return o;
  };
  const bar = (p,x,y,z,w,h,d,c) => mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const disc = (p,x,y,z,r,d,c) => {
    const o = mesh(p,new T.CylinderGeometry(r,r,d,24),c,x,y,z);
    o.rotation.z = Math.PI/2;
    return o;
  };
  const [rack,bike] = stations.map(({at:[x,,z]}) => {
    const g = new T.Group();
    root.add(g);
    g.position.set(x,LOW,z);
    bar(g,0,.016,0,1.64,.032,1.6,rubber);
    return g;
  });
  const weight = new T.Group();
  rack.add(weight);
  disc(weight,0,0,0,.025,1.54,steel);
  for (const s of [-1,1]) {
    bar(rack,s*.45,.38,0,.065,.72,.065,steel);
    bar(rack,s*.45,.065,0,.1,.07,.8,red);
    disc(weight,s*.61,0,0,.23,.16,rubber);
    disc(weight,s*.71,0,0,.17,.045,red);
    bar(bike,0,.08,s*.53,.77,.09,.12,steel);
    bar(bike,0,.22,s*.44,.075,.37,.08,red).rotation.x = -s*.48;
  }
  bar(bike,0,.4,0,.13,.12,.86,red);
  disc(bike,0,.37,.36,.29,.15,rubber);
  disc(bike,0,.37,.36,.19,.16,red);
  bar(bike,0,.72,-.28,.065,.7,.065,steel).rotation.x = -.19;
  bar(bike,0,1.06,-.33,.28,.09,.3,rubber);
  bar(bike,0,.8,.34,.065,.9,.065,red);
  disc(bike,0,BARS,.34,.038,.75,rubber);
  const crank = new T.Group();
  bike.add(crank);
  crank.position.y = .34;
  const pedals = [-1,1].map(s => {
    bar(crank,s*.125,s*.1,0,.035,.23,.04,steel);
    return bar(crank,s*.21,s*.2,0,.16,.05,.11,rubber);
  });
  weight.position.y = .76;
  return stations.map((s,i) => ({ ...s, room: "yard", near: 2.65, stand: i ? [0, -.3, Math.PI] : [0, .48, 0], k: 0, pose(t) {
    this.k = t;
    if (!i) weight.position.y = liftedTo(t);
    else {
      crank.rotation.x = t * Math.PI * 2;
      for (const p of pedals) p.rotation.x = -crank.rotation.x;
    }
  }}));
}
