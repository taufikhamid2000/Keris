import { Matrix4, Quaternion, Vector3 } from "three";
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math;
export const wrap = (a) => atan2(sin(a), cos(a)), ss = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}, mix = (a, b, t) => a + (b - a) * t;
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);

export const HORSE = {
  name: "horse", big: 1, walk: 1.9, run: 7.6, turn: 2.5, quick: 1.7, stride: (v) => 1 + 0.42 * v, duty: (l) => min(0.62, 0.96 / l), lift: 0.13, tol: 0.09, stepTime: 0.42, tall: 2.35, hop: 3.7, wade: 0.45,
  shape: [[1.12, 0.2], [0.62, 0.3], [0.08, 0.34], [-0.48, 0.33]],
  legs: [["b", "L", [1, 0.9, -1.15, 0.75], [0.6, 0.7, -0.75, -0.5]], ["f", "L", [1, 0.3, -0.85, 1.7, 0.8], [0, 0.6, -0.75, 0.05, -0.55]], ["b", "R"], ["f", "R"]],
  offs: (v) => {
    const t = ss(2.2, 3.4, v), g = ss(4.4, 5.8, v);
    return [0, mix(0.25 + 0.25 * t, 0.38, g), mix(0.5, 0.12, g), mix(0.75 + 0.25 * t, 0.5, g)];
  }
};
export const ELEPHANT = {
  name: "elephant", big: 2.4, walk: 1.5, run: 3.7, turn: 0.85, quick: 0.8, stride: (v) => 1.1 + 0.5 * v, duty: (l) => min(0.7, 1.32 / l), lift: 0.17, tol: 0.16, stepTime: 0.75, tall: 4.1, hop: 0, wade: 0.7,
  shape: [[2.02, 0.35], [1.4, 0.55], [0.6, 0.78], [-0.25, 0.86], [-1.0, 0.72]],
  legs: [["b", "L", [1, 1, -0.45], [1, 0.8, -0.3]], ["f", "L", [1, 0.35, -0.9, 1.2], [0, 0.5, -0.7, 0.2]], ["b", "R"], ["f", "R"]],
  offs: () => [0, 0.25, 0.5, 0.75]
};

export function walker(steed, spec, floor) {
  const { bone, group } = steed, legs = spec.legs.map(([k, side], i) => {
    const names = Object.keys(bone).filter((n) => n[0] === k && n[2] === side && n.length === 3), joints = names.map((n) => bone[n]), [, , air, load] = spec.legs[i % 2];
    const seg = joints.slice(1).map((b) => [b.home.y, b.home.z]), last = joints.at(-1), at = joints.reduce((a, b) => a.add(b === joints[0] ? b.rest : b.home), new Vector3());
    return { fore: k === "f", joints, seg, air, load, home: at, high: at.y, last, dx: at.x - joints[0].rest.x, x: 0, z: 0, fx: 0, fz: 0, s: 1, up: 0, tip: 0, folds: 0 };
  });
  const s = Object.assign(steed, { x: 0, y: 0, z: 0, yaw: 0, speed: 0, spin: 0, phase: 0, lift: 0, dip: 0, clock: Math.random() * 9, legs, landed: [] });
  const m = new Matrix4(), v = new Vector3(), q = new Quaternion(), spread = new Array(6);
  const spot = (l, yaw = s.yaw, x = s.x, z = s.z) => [x + cos(yaw) * l.home.x + sin(yaw) * l.home.z, z - sin(yaw) * l.home.x + cos(yaw) * l.home.z];
  const plant = () => legs.forEach((l) => {
    [l.x, l.z] = spot(l);
    l.s = 1;
    l.y = floor(l.x, l.z, s.y);
  });
  const length = (l, t, w) => {
    let a = 0, y = 0, z = 0;
    l.seg.forEach(([dy, dz], i) => {
      const g = t > 0 ? mix(l.load[i], l.air[i], w) : l.load[i];
      if (i) a += spread[i] = g * t;
      y += dy * cos(a) - dz * sin(a);
      z += dy * sin(a) + dz * cos(a);
    });
    return [hypot(y, z), y, z, a];
  };
  const reach = (l, tx, ty, tz, tip, w) => {
    const top = l.joints[0];
    top.parent.updateWorldMatrix(true, false);
    v.set(tx, ty, tz).applyMatrix4(m.copy(top.parent.matrixWorld).invert()).sub(top.home);
    const down = -Math.sqrt(max(0.01, v.x * v.x + v.y * v.y - l.dx * l.dx)), side = atan2(v.y, v.x) - atan2(down, l.dx), D = hypot(down, v.z);
    let lo = -0.75, hi = 1.5;
    for (let i = 0; i < 15; i++) {
      const t = (lo + hi) / 2;
      if (length(l, t, w)[0] > D) lo = t;
      else hi = t;
    }
    const [, y, z, bent] = length(l, (lo + hi) / 2, w), turn = atan2(v.z, down) - atan2(z, y);
    top.quaternion.setFromAxisAngle(Z, side).multiply(q.setFromAxisAngle(X, turn));
    for (let i = 1; i < l.seg.length; i++) l.joints[i].quaternion.setFromAxisAngle(X, spread[i]);
    l.last.quaternion.setFromAxisAngle(X, tip - turn - bent - s.tilt);
  };
  const move = (dt) => {
    const v = max(s.speed, abs(s.spin) * spec.shape[1][0] * 0.9), go = v > 0.12 && !s.lift, L = spec.stride(v), duty = spec.duty(L), T = L / max(v, 0.3), offs = spec.offs(s.speed);
    s.pace = min(1, v / spec.walk);
    s.gallop = ss(spec.walk * 1.4, spec.run * 0.85, s.speed);
    if (go) s.phase = (s.phase + dt / T) % 1;
    const vx = sin(s.yaw) * s.speed, vz = cos(s.yaw) * s.speed;
    let busy = 0;
    legs.forEach((l, i) => {
      l.phi = (s.phase - offs[i] + 1) % 1;
      if (l.s < 1) busy++;
    });
    if (!go && !busy && !s.lift) {
      const far = legs.map((l) => {
        const [x, z] = spot(l);
        return hypot(l.x - x, l.z - z);
      }), i = far.indexOf(max(...far));
      if (far[i] > spec.tol) Object.assign(legs[i], { s: 0, fx: legs[i].x, fz: legs[i].z, slow: true });
    }
    for (const l of legs) {
      if (go && l.s >= 1 && l.phi >= duty && l.phi < 0.97) Object.assign(l, { s: max(0, (l.phi - duty) / (1 - duty) - dt / T / (1 - duty)), fx: l.x, fz: l.z, slow: false });
      if (s.lift) {
        const [x, z] = spot(l), k = min(1, dt * 14);
        l.x += (x + vx * 0.05 * (l.fore ? 1 : -2) - l.x) * k;
        l.z += (z + vz * 0.05 * (l.fore ? 1 : -2) - l.z) * k;
        l.y = s.y + s.lift;
        l.folds += (1 - l.folds) * k;
        l.up = 0.2 * l.folds * min(1, s.lift * 4);
        l.tip = 0.9 * l.folds;
        l.s = 1;
        l.hung = true;
        continue;
      }
      if (l.hung) {
        l.hung = false;
        l.s = 1;
        l.y = floor(l.x, l.z, s.y);
        s.landed.push(1);
      }
      l.up = 0;
      if (l.s < 1) {
        const air = l.slow ? spec.stepTime : (1 - duty) * T;
        l.s = min(1, l.s + dt / air);
        const left = (1 - l.s) * air + (l.slow ? 0 : duty * T * 0.5), [x, z] = spot(l, s.yaw + s.spin * left, s.x + vx * left, s.z + vz * left), k = l.s, e = k < 1 ? k * k * (3 - 2 * k) * 0.75 + k * 0.25 : 1;
        l.x = mix(l.fx, x, e);
        l.z = mix(l.fz, z, e);
        l.y = floor(l.x, l.z, s.y);
        const high = spec.lift * (l.slow ? 0.6 : 0.75 + 0.75 * s.gallop) * (l.fore ? 1.15 : 0.9);
        l.up = high * sin(PI * k ** 0.8);
        l.tip = (l.slow ? 0.5 : 0.75 + 0.4 * s.gallop) * sin(PI * min(1, k * 1.5)) * (k < 2 / 3 ? 1 : 0) - 0.16 * sin(PI * max(0, (k - 2 / 3) * 3));
        l.folds = sin(PI * min(1, k * 1.12));
        if (l.s === 1) s.landed.push(min(1, 0.35 + s.speed * 0.1));
      } else {
        const late = go ? ss(0.72, 1, l.phi / duty) * +(l.phi < duty) : 0;
        l.tip = late * 0.38;
        l.up = l.tip * 0.075 * spec.big ** 0.5;
        l.folds = max(0, l.folds - dt * 9);
      }
    }
  };
  const feet = () => {
    for (const l of legs) reach(l, l.x, l.y + l.high + l.up, l.z, l.tip, l.folds);
  };
  const slope = () => {
    const [f, b] = [spec.shape[1][0], spec.shape.at(-1)[0]], at = (d) => floor(s.x + sin(s.yaw) * d, s.z + cos(s.yaw) * d, s.y), a = at(f), c = at(b);
    s.tilt = Number.isFinite(a + c) ? max(-0.35, min(0.35, -atan2(a - c, f - b))) : 0;
    s.even = Number.isFinite(a + c) ? (a * -b + c * f) / (f - b) : s.y;
  };
  const place = (dt) => {
    slope();
    s.lean = (s.lean ?? s.tilt) + (s.tilt - (s.lean ?? s.tilt)) * min(1, dt * 6 || 1);
    s.tilt = s.lean;
    s.base = (s.base ?? s.even) + (s.even - (s.base ?? s.even)) * min(1, dt * 9 || 1);
    group.position.set(s.x, s.base + s.lift, s.z);
    group.rotation.set(0, s.yaw, 0);
    group.updateMatrixWorld(true);
  };
  return Object.assign(s, { plant, move, feet, place });
}

const turnTo = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z, "YXZ");
const pulse = (t, every, len) => {
  const n = Math.floor(t / every), r = (sin(n * 91.7) * 43758.5) % 1, k = (t - (n + abs(r) * (1 - len / every)) * every) / len;
  return k > 0 && k < 1 ? sin(k * PI) : 0;
};

export function horseBody(s) {
  const b = s.bone;
  let act = "look", left = 5, graze = 0, gaze = 0, look = 0;
  return (dt, held, force) => {
    if (force) act = force, left = 9;
    const t = s.clock += dt, p = s.phase * 2 * PI, g = s.gallop, w = s.pace * (1 - g), still = 1 - min(1, s.pace * 3);
    if ((left -= dt) < 0) {
      act = held ? "look" : Math.random() < 0.65 ? "graze" : "look";
      left = 4 + Math.random() * 7;
      gaze = (Math.random() - 0.5) * 1.3;
    }
    if (held) act = "look";
    graze += (+(act === "graze" && still > 0.9) - graze) * min(1, dt * 1.5);
    look += ((act === "look" && !held ? gaze * still : max(-0.35, min(0.35, s.spin * 0.35))) - look) * min(1, dt * 2);
    const bob = 0.012 * w * cos(p * 2 + 0.6) - 0.02 * s.pace + g * 0.045 * cos(p - 5.4) - 0.035 * g, air = s.lift ? 1 : 0;
    b.root.position.set(0.012 * w * sin(p), bob - s.dip, 0);
    b.root.rotation.set(s.tilt + g * -0.065 * cos(p) - 0.16 * air * min(1, s.lift * 3) * Math.sign(s.fall || 1), 0, 0.012 * w * sin(p) - s.spin * s.speed * 0.012);
    turnTo(b.hips, -0.05 * g * cos(p - 5.6), 0.03 * w * sin(p), 0.02 * w * cos(p));
    turnTo(b.spine, 0.075 * g * cos(p - 5.6), -0.02 * w * sin(p) + s.spin * 0.05);
    turnTo(b.chest, -0.02 * g * cos(p - 5.6), s.spin * 0.05);
    const breath = 1 + (0.018 + 0.02 * g) * sin(t * (1.5 + 5 * g));
    b.belly.scale.set(breath, breath, 1);
    const nod = 0.045 * w * sin(p * 2 + 1.2) + g * 0.1 * cos(p - 3.4), sway = 0.02 * sin(t * 0.7);
    turnTo(b.neck1, 1.25 * graze + 0.22 * g + nod - 0.03 * w + (held ? -0.05 * (1 - g) : 0), look * 0.4);
    turnTo(b.neck2, 0.65 * graze + 0.06 * g + nod * 0.5 + sway, look * 0.35);
    turnTo(b.neck3, 0.35 * graze + nod * 0.3, look * 0.3);
    turnTo(b.head, -1.2 * graze - 0.2 * g - nod * 1.1 + (held ? 0.16 * (1 - g) : 0) + graze * 0.05 * sin(t * 2.1) + 0.03 * sin(t * 0.9), look * 0.2 + graze * 0.06 * sin(t * 1.3), look * 0.12);
    turnTo(b.jaw, graze * 0.05 * max(0, sin(t * 7)), graze * 0.05 * cos(t * 7));
    for (const [n, k] of [["L", 1], ["R", -1]]) turnTo(b["ear" + n], -0.5 * g + 0.35 * pulse(t + k * 2, 3.4, 0.3) + 0.1 * sin(t * 0.6 + k), k * (0.25 + 0.6 * pulse(t * 1.1 + k * 5, 4.7, 0.8)), k * -0.1);
    const swish = pulse(t, 5.2, 2.2) * sin(t * 5.2) * (1 - g);
    [0.32, 0.22, 0.14, 0.1].forEach((k, i) => turnTo(b["tail" + (i + 1)], (i ? 0.17 : 0.55) * g + 0.12 * air + 0.07 * w * sin(p * 2 - i) + g * 0.12 * sin(p - i), 0, swish * k * 1.3 + 0.045 * sin(t * 1.1 - i * 0.7) + 0.05 * w * sin(p - i * 0.8)));
  };
}

const TRUNK = {
  hang: [0, 0, 0, 0, 0, 0, 0], sniff: [0.06, 0.05, 0.02, -0.05, -0.2, -0.45, -0.6], curl: [-0.12, 0.06, 0.3, 0.62, 0.82, 0.8, 0.5], reach: [-0.42, -0.24, -0.12, 0.02, -0.1, -0.35, -0.5], carry: [-0.05, 0.02, 0.08, 0.14, 0.2, 0.26, 0.3]
};
export function elephantBody(s) {
  const b = s.bone, now = [...TRUNK.hang];
  let act = "hang", left = 2, gaze = 0, look = 0, fan = 0.5, swing = 0;
  return (dt, held, force) => {
    if (force) act = force, left = 9;
    const t = s.clock += dt, p = s.phase * 2 * PI, g = s.gallop, w = s.pace, still = 1 - min(1, w * 3);
    if ((left -= dt) < 0) {
      act = ["hang", "sniff", "curl", "sniff", "reach"][Math.floor(Math.random() * 5)];
      left = act === "curl" ? 2.6 : 3.5 + Math.random() * 5;
      gaze = (Math.random() - 0.5) * 0.8;
    }
    const want = TRUNK[still > 0.6 ? act : "carry"];
    look += ((held ? max(-0.3, min(0.3, s.spin * 0.6)) : gaze * still) - look) * min(1, dt * 1.2);
    swing += (w - swing) * min(1, dt * 2);
    const rock = still * 0.012 * sin(t * 0.8), step = cos(p * 2 + 0.5);
    b.root.position.set(0.03 * w * sin(p) + rock, 0.02 * w * step - 0.045 * w - 0.03 * g - s.dip, 0);
    b.root.rotation.set(s.tilt + 0.012 * w * sin(p * 2), 0, 0.022 * w * sin(p) + rock * 0.4);
    turnTo(b.hips, 0, 0.025 * w * sin(p), 0.02 * w * cos(p));
    turnTo(b.spine, 0, -0.025 * w * sin(p) + s.spin * 0.05, -0.02 * w * cos(p));
    turnTo(b.chest, 0, s.spin * 0.07);
    const breath = 1 + 0.014 * sin(t * 1.1);
    b.belly.scale.set(breath, breath, 1);
    turnTo(b.neck1, 0.03 * w * sin(p * 2 + 1) + 0.02 * sin(t * 0.6), look * 0.5, 0.02 * sin(t * 0.45));
    turnTo(b.head, -0.07 * w + 0.035 * w * sin(p * 2 + 0.6) - 0.1 * g + (act === "reach" ? -0.08 * still : 0), look * 0.5, 0.025 * sin(t * 0.5 + 1));
    turnTo(b.jaw, act === "curl" ? 0.05 * max(0, sin(t * 4)) : 0);
    now.forEach((k, i) => {
      now[i] = k + (want[i] - k) * min(1, dt * 1.7);
      turnTo(b["t" + (i + 1)], now[i] + 0.035 * sin(t * 0.9 - i * 0.55) + 0.05 * swing * sin(p * 2 - i * 0.5), 0, 0.045 * still * sin(t * 0.62 - i * 0.5) + 0.075 * swing * sin(p - i * 0.45));
    });
    fan += (0.35 + 0.65 * pulse(t, 7, 5) - fan) * min(1, dt * 2);
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      const f = fan * sin(t * 2.5 + k * 0.25);
      turnTo(b["ear" + n], 0.03 * f, k * (-0.16 - 0.24 * f - 0.12 * g));
      turnTo(b["flap" + n], 0, k * -0.26 * fan * sin(t * 2.5 - 0.9 + k * 0.25));
    }
    const flick = pulse(t, 4.3, 1.6) * sin(t * 6);
    for (let i = 1; i < 5; i++) turnTo(b["tail" + i], 0.06 * w * sin(p * 2 - i) + 0.05 * g, 0, 0.05 * sin(t * 1.2 - i * 0.6) + flick * 0.16 + 0.05 * w * sin(p - i * 0.7));
  };
}
