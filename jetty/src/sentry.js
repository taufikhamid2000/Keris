import * as THREE from "three";
import { air } from "./hours.js";
import { loadHero } from "./hero.js";
import { devout } from "./devout.js";
import { reacting } from "./poses.js";
import { pack } from "./labour.js";
import { say } from "./words.js";
const { min, max, abs, sin, cos, hypot, atan2, PI } = Math, V3 = THREE.Vector3, TOP = 6.8;
const POSTS = [
  { at: [-14, -79.2], skin: [0.9, 0.82, 0.76], name: "Hang Usop, gate guard", lines: ["The Sultan’s gate. Go in quietly, come out the same way.", "On my feet since dawn, and my spear hasn’t moved. Neither have I."] },
  { at: [-7.2, -79.2], skin: [0.78, 0.7, 0.64], name: "Hang Salam, gate guard", lines: ["Horses, elephants, envoys from China. They all pass between us.", "Walk, don’t run. Running makes my arm twitch."] },
  { at: [-15.3, -114.2], skin: [1, 0.93, 0.87], name: "Hang Setia, palace guard", lines: ["Wash the mud from your feet before you climb.", "The people of the house live round the back. Take the path on the left side."] },
  { at: [-5.9, -114.2], skin: [0.84, 0.76, 0.7], name: "Hang Daud, palace guard", lines: ["Up these steps you keep your voice low and your hands still.", "I smell the kitchen from here. That is the hard part of this post."] }
];
const SHOUTS = ["There he is! Over there!", "Guards! He’s here, by us!"];
const matrix = new THREE.Matrix4(), third = new V3();
const basis = (x, y, r) => r.setFromRotationMatrix(matrix.makeBasis(x, y, third.crossVectors(x, y)));

export function sentries({ renderer, world, folk }) {
  const fog = { value: 0.4 }, up = new THREE.Quaternion(), q = new THREE.Quaternion(), along = new V3(), palm = new V3(), v = new V3();
  const men = POSTS.map((o, i) => {
    const group = new THREE.Group(), [x, z] = o.at, circle = { x, z, r: 0.24, y0: TOP, y1: TOP + 1.6, person: true };
    world.circles.push(circle);
    return { o, i, group, circle, clock: i * 1.3, point: 0, listed: false };
  });
  const see = [];
  const ready = Promise.all(men.map(async (g) => {
    const m = g.m = await loadHero(renderer, { dir: "people/awang/" }), f = (k) => m.bone[k + "_r"], out = f("middle_01").position.clone().normalize();
    if (g.i) m.meshes.forEach((o, k) => o.geometry = men[0].m?.meshes[k].geometry ?? o.geometry);
    m.mats.skin.color.multiply(new THREE.Color(...g.o.skin));
    for (const o of Object.values(m.mats)) {
      const w = o.onBeforeCompile;
      o.onBeforeCompile = (s, r) => {
        w(s, r);
        s.uniforms.uFogK = fog;
      };
    }
    for (const o of m.meshes) o.castShadow = false;
    const across = new V3().subVectors(f("pinky_01").position, f("index_01").position).normalize(), face = new V3().crossVectors(across, out).normalize();
    Object.assign(g, { flat: basis(out, face, new THREE.Quaternion()).invert(), curl: new V3().crossVectors(out, face).normalize(), fingers: ["index", "middle", "ring", "pinky"].flatMap((k) => [1, 2, 3].map((j) => [f(k + "_0" + j), j])), set: devout(m.group, m.bone) });
    const [x, z] = g.o.at, real = reacting(m.group, m.bone);
    g.p = { ...folk.list[0], who: "sentry", crew: false, x, z, y: TOP, a: 0, circle: g.circle, home: { x, z }, away: new V3(0, 0, 1), flinch: 0, dodge: 0, point: 0, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, sore: 0, look: 0, dy: 0, dp: 0, n: 0, tall: 1.5, name: say(g.o.name), lines: g.o.lines.map(say), m: { ...m, move: (_, dt) => stand(g, dt) }, body: { reset() {}, pose: (o) => real.pose({ ...o, dodge: 0 }) } };
    Object.defineProperty(g.p, "step", { get: () => null, set() {} });
    m.group.position.set(x, TOP, z);
    m.group.visible = false;
    g.group.add(m.group);
    see.push(...m.see);
  }));
  const stand = (g, dt) => {
    const { group, bone } = g.m, hand = bone.hand_r;
    g.clock += dt;
    group.position.set(g.p.x, g.p.y, g.p.z);
    group.rotation.y = 0;
    const k = g.point, a = g.aim ?? 0, breath = 0.004 * sin(g.clock * 1.4);
    g.set(pack({ hip: [0.885 + breath, 0], lean: -1, bend: 0, head: 0, l: [0.075, 0.07, 0.01, 0], r: [-0.075, 0.07, 0.01, 0], L: [0.24 + (0.2 + sin(a) * 0.6 - 0.24) * k, 0.83 + 0.55 * k, 0.02 + cos(a) * 0.6 * k], R: [-0.27, 1.06, 0.24] }), dt || 1, dt ? 9 : 99);
    group.updateMatrixWorld(true);
    along.set(0, 0, 1).applyQuaternion(group.quaternion);
    palm.set(1, 0, 0).applyQuaternion(group.quaternion);
    hand.quaternion.copy(hand.parent.getWorldQuaternion(up).invert()).multiply(basis(along, palm, q).multiply(g.flat));
    for (const [o, n] of g.fingers) o.quaternion.setFromAxisAngle(g.curl, [62, 78, 45][n - 1] * PI / 180);
    if (!g.spear) return;
    hand.updateMatrixWorld(true);
    group.worldToLocal(hand.getWorldPosition(v).addScaledVector(along, 0.085).addScaledVector(palm, 0.03));
    g.spear.position.set(v.x, 0, v.z);
  };
  let quiet = 0, clock = 0, turn = 0, law = null;
  const arm = (hero) => {
    law = hero.parts.find((p) => p.guards && p.nav) ?? {};
    const from = law.guards?.find((g) => g.spear);
    if (!from) return;
    const keris = from.m.bone.spine_01.children.find((o) => o.geometry && !o.isBone);
    for (const g of men) {
      g.m.mats.cloth.map = from.m.mats.cloth.map;
      g.spear = new THREE.Mesh(from.spear.geometry, from.spear.material);
      g.m.group.add(g.spear);
      if (keris) g.m.bone.spine_01.add(keris.clone());
    }
  };
  const update = (hero, cam, dt) => {
    if (!law) arm(hero);
    clock += dt;
    const near = hero.z < -52 && hero.z > -152 && abs(hero.x + 10.6) < 80, tan = Math.tan(cam.fov * PI / 360) * cam.aspect;
    fog.value = 1 - 0.7 * min(1, max(0, (-56 - hero.z) / 16));
    for (const g of men) {
      const { p } = g, dx = hero.x - p.x, dz = hero.z - p.z, d = hypot(dx, dz), a = atan2(dx, dz), hunted = law.level > 1 && folk.busy;
      const spot = near && hunted && d < 24 && abs(hero.feet - p.y) < 5;
      g.aim = max(-1.2, min(1.7, a));
      g.point += (+(spot && abs(a) < 2.2) - g.point) * min(1, dt * 7);
      p.lookUntil = near && d < 15 && abs(a) < 0.98 ? Infinity : 0;
      if (spot && clock > quiet) {
        quiet = clock + 7;
        folk.hail(p.name, say(SHOUTS[turn++ % SHOUTS.length]), 2.4);
        for (const o of law.guards ?? []) if (o.brain.state !== "alert" && hypot(o.x - hero.x, o.z - hero.z) < 40) Object.assign(o, { brain: { state: "alert", timer: 0 }, meter: 1, seen: { x: hero.x, z: hero.z }, way: null });
      }
      const listed = near && d < 12;
      if (listed !== g.listed) {
        g.listed = listed;
        if (listed) folk.list.push(p);
        else folk.list.splice(folk.list.indexOf(p), 1);
      }
      if (listed) continue;
      v.set(p.x, p.y + 1, p.z).applyMatrix4(cam.matrixWorldInverse);
      g.m.group.visible = near && v.z < 1 && v.z > -48 * air.reach && abs(v.x) < -v.z * tan + 1.6;
      if (g.m.group.visible) stand(g, dt);
    }
  };
  return { groups: men.map((g) => g.group), see, ready, update };
}
