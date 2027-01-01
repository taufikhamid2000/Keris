import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { WATER, height } from "./map.js";
import { mix, wrap } from "./sums.js";
import { say } from "./words.js";

const SAMPLE = 0.25, LIMIT = 1200, { hypot, min, max, PI } = Math;

export const COURSES = {
  horse: { name: "Bunga Raya round", words: ["Start the round", "Stop the round", "Round stopped"], radius: 9, approach: 70, gates: [[-60, -78], [-57, -172], [-78, -372], [-138, -240], [-111, -112], [-60, -78]] },
  ship: { name: "Island circuit", words: ["Start race", "Cancel race", "Race cancelled"], radius: 34, approach: 115, gates: [[-286, 68], [-670, 139], [-670, 368], [244, 369], [245, 110], [-286, 68]] }
};

const distance = (pose, [x, z]) => hypot(pose[0] - x, pose[2] - z);
const sample = (t, pose) => [t, ...pose.map((n) => Math.round(n * 1000) / 1000)];
export const beginRun = (course) => ({ course, gate: 0, time: 0, splits: [], path: [] });

export function advanceRun(run, pose, dt) {
  const { gates, radius } = run.course;
  if (!run.gate) {
    if (distance(pose, gates[0]) > run.course.approach) return false;
    if (distance(pose, gates[0]) <= radius) {
      run.gate = 1;
      run.path.push(sample(0, pose));
    }
    return;
  }
  run.time += dt;
  if (run.time > LIMIT) return false;
  if (distance(pose, gates[run.gate]) <= radius) {
    run.splits.push(run.time);
    run.gate++;
  }
  const done = run.gate === gates.length;
  if (done || run.time - run.path.at(-1)[0] >= SAMPLE) run.path.push(sample(run.time, pose));
  if (done) return { time: run.time, splits: run.splits, path: run.path };
}

function valid(best, course) {
  if (!best || !(best.time > 0 && best.time <= LIMIT)) return false;
  const { path, splits } = best;
  return Array.isArray(splits) && splits.length === course.gates.length - 1 && splits.every((t, i) => t > (splits[i - 1] ?? 0)) && splits.at(-1) === best.time
    && Array.isArray(path) && path.length >= 2 && path.length <= LIMIT / SAMPLE + 2
    && path[0]?.[0] === 0 && path.at(-1)?.[0] === best.time
    && path.every((p, i) => Array.isArray(p) && p.length === 5 && p.every(Number.isFinite) && (!i || p[0] > path[i - 1][0]));
}

function after(path, time) {
  let lo = 1, hi = path.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid][0] < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function ghostPose(best, time) {
  const { path } = best, i = after(path, time), a = path[i - 1], b = path[i];
  const f = max(0, min(1, (time - a[0]) / (b[0] - a[0])));
  return [mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f), a[4] + wrap(b[4] - a[4]) * f];
}

export function timeGap(best, run, pose) {
  const from = best.splits[run.gate - 2] ?? 0, to = best.splits[run.gate - 1];
  const { path } = best;
  let nearest = Infinity, matched = from;
  for (let i = after(path, from); i < path.length && path[i - 1][0] < to; i++) {
    const a = path[i - 1], b = path[i], dx = b[1] - a[1], dz = b[3] - a[3];
    const f = ((pose[0] - a[1]) * dx + (pose[2] - a[3]) * dz) / (dx * dx + dz * dz || 1);
    const time = max(from, min(to, mix(a[0], b[0], max(0, min(1, f)))));
    const k = (time - a[0]) / (b[0] - a[0]);
    const d = hypot(pose[0] - mix(a[1], b[1], k), pose[2] - mix(a[3], b[3], k));
    if (d < nearest) {
      nearest = d;
      matched = time;
    }
  }
  return run.time - matched;
}

function shipGhost(material) {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), material);
  hull.scale.set(2.2, 1.15, 10.8);
  hull.position.y = 0.72;
  group.add(hull);
  for (const [z, tall, wide] of [[1.35, 8, 6.8], [6.5, 6, 5.1]]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, tall + 1.5, 6), material);
    mast.position.set(0, (tall + 1.5) / 2, z);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall * 0.7), material);
    sail.position.set(0, tall * 0.68 + 1.2, z);
    sail.rotation.y = 0.55;
    group.add(mast, sail);
  }
  return group;
}

const seconds = (n) => n.toFixed(1) + "\u202fs";
const line = (key, ...values) => values.reduce((s, value, i) => s.replace("%" + (i + 1), value), say(key));

export function loadRace({ S, world }) {
  const hud = document.createElement("div"), arrow = document.createElement("span"), status = document.createElement("span");
  hud.id = "race";
  arrow.textContent = "↑";
  arrow.setAttribute("aria-hidden", "true");
  hud.hidden = true;
  hud.append(arrow, status);
  document.body.append(hud);
  const marker = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffdb90, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  marker.rotation.x = -PI / 2;
  marker.visible = false;
  const material = new THREE.MeshBasicMaterial({ color: 0xa0eaff, transparent: true, opacity: 0.33, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const ghosts = {}, best = {}, direction = new THREE.Vector3();
  let run = null, kind, result, remaining = 0, nextSplit = 0, gap = "";

  const add = (o) => {
    o.visible = false;
    o.userData.own = true;
    S.scene.add(o);
    S.thin?.base.push(o);
    S.hideInDeck.push(o);
    S.hideInWater.push(o);
    return o;
  };
  const ghost = (type, horse) => {
    if (!ghosts[type]) {
      const model = type === "ship" ? shipGhost(material) : clone(horse.steed.group);
      model.traverse((o) => {
        if (o.isMesh) o.material = material, o.castShadow = o.receiveShadow = false;
      });
      model.position.set(0, 0, 0);
      model.rotation.set(0, 0, 0);
      ghosts[type] = add(model);
    }
    return ghosts[type];
  };

  const show = (next, course, at, cam) => {
    const [x, z] = next;
    cam.getWorldDirection(direction);
    arrow.style.transform = `rotate(${Math.atan2(direction.x, direction.z) - Math.atan2(x - at[0], z - at[2])}rad)`;
    marker.position.set(x, course === COURSES.ship ? WATER + 0.65 : height(x, z, false) + 1.9, z);
    marker.scale.setScalar(course.radius);
    marker.visible = true;
  };
  const finish = (hero, save) => {
    hero.seaRace = false;
    run = null;
    remaining = 5;
    if (save && kind === "horse") world.round?.(save.time < best.horse?.time);
    else if (save) hero.done?.(kind);
    if (save && (!best[kind] || save.time < best[kind].time)) {
      best[kind] = save;
      result = ["New best: %1", seconds(save.time)];
      hero.saveRace?.();
    } else result = save ? ["Finished: %1 · Best: %2", seconds(save.time), seconds(best[kind].time)] : [COURSES[kind].words[2]];
  };

  return {
    race: { get next() {
      return run && kind === "horse" ? run.course.gates[run.gate] : null;
    } },
    keep: () => ({ races: best }),
    recall({ races }) {
      for (const [type, course] of Object.entries(COURSES)) {
        delete best[type];
        if (valid(races?.[type], course)) best[type] = races[type];
      }
    },
    update(hero, cam, dt) {
      if (!marker.parent) add(marker);
      for (const model of Object.values(ghosts)) model.visible = false;
      hud.hidden = true;
      arrow.hidden = true;
      marker.visible = false;
      remaining -= dt;
      const ship = hero.parts.find((p) => p.kapal)?.kapal;
      const horse = hero.parts.find((p) => p.herd)?.herd.find((o) => o.name === "horse");
      const helm = ship?.ready && ship.sailing && !ship.b.port && !ship.docking && !ship.trading && !hero.hunted;
      const riding = hero.mode?.name === "ride" && world.riding === "horse" && world.leave?.() && horse?.steed;
      const type = hero.away ? null : helm ? "ship" : riding ? "horse" : null;
      if (run && type !== kind) finish(hero);
      if (type) {
        const b = ship?.b, s = horse?.steed, course = COURSES[type];
        const at = type === "ship" ? [b.x, WATER + b.y, b.z, b.hd + PI] : [s.x, s.y, s.z, s.yaw];
        if (run) {
          const saved = dt > 0 ? advanceRun(run, at, dt) : undefined;
          if (saved !== undefined) finish(hero, saved);
          else {
            hero.acts.push({ key: "R", label: course.words[1], go: () => !world.halt && !world.paper && finish(hero) });
            const next = course.gates[run.gate];
            show(next, course, at, cam);
            arrow.hidden = hud.hidden = false;
            if (!run.gate) status.textContent = line("Cross the start circle · %1 m", Math.round(distance(at, next)));
            else {
              const record = best[type];
              if (record) {
                const model = ghost(type, horse);
                const [x, y, z, yaw] = ghostPose(record, run.time);
                model.position.set(x, y, z);
                model.rotation.y = yaw;
                model.visible = run.time <= record.time;
                if (run.time >= nextSplit) {
                  const delta = timeGap(record, run, at);
                  gap = (delta >= 0 ? "+" : "−") + seconds(Math.abs(delta));
                  nextSplit = run.time + 0.1;
                }
              }
              status.textContent = line("Gate %1/%2 · %3 m · %4", run.gate, course.gates.length - 1, Math.round(distance(at, next)), seconds(run.time)) + (gap ? line(" · %1 vs ghost", gap) : "");
            }
            return;
          }
        }
        if (distance(at, course.gates[0]) < course.approach) {
          hero.acts.push({ key: "R", label: course.words[0], go() {
            if (world.halt || world.paper || hero.away || run) return;
            kind = type;
            run = beginRun(course);
            remaining = nextSplit = 0;
            gap = "";
            hero.seaRace = type === "ship";
          } });
          if (remaining <= 0) {
            show(course.gates[0], course, at, cam);
            hud.hidden = arrow.hidden = false;
            status.textContent = best[type] ? line("%1 · Best: %2", say(course.name), seconds(best[type].time)) : say(course.name);
          }
        }
      }
      if (remaining > 0) hud.hidden = false, status.textContent = line(...result);
    }
  };
}
