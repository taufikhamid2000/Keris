import * as T from "three";
import { LOW } from "./denah.js";
import { say } from "./words.js";

export const stations = [
  { at: [3.6, LOW + .8, 12.6], label: "Lift weights", stat: "strength", count: 5, seconds: 1.2 },
  { at: [5.6, LOW + .8, 12.6], label: "Pedal", stat: "stamina", count: 10, seconds: .65 }
];
export const liftedTo = t => .76 + .78 * Math.sin(Math.PI*t)**2;
export const BARS = 1.24;
export function workout() {
  let current, reps = 0, time = 0, moving = false;
  return (station, dt, held, body, report) => {
    if (station !== current) {
      current?.pose(0);
      current = station;
      time = reps = 0;
      moving = false;
    }
    if (!station || !body) return;
    const { stat, seconds, count, label } = station;
    if (moving && dt > 0) {
      time += dt;
      if (time >= seconds) {
        body.train(stat, stat, 1.5 / count);
        reps++;
        report(reps, body);
        moving = held && reps < count;
        time = moving ? time - seconds : 0;
      }
      station.pose(time / seconds);
    }
    const name = say(stat === "strength" ? "Strength" : "Stamina");
    return { text: say(label) + " · " + reps + "/" + count + " · " + name + " " + body[stat].toFixed(1),
      label, hold: true, go() {
        if (current !== station || moving) return;
        if (reps === count) reps = 0;
        moving = true;
      } };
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
