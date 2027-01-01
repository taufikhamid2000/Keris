import * as THREE from "three";
import { BOAT, row } from "../../src/rowing.js";
import { GB, mat4, rope, sag, wrap } from "./kit.js";
import { COMMON, G, patch } from "./shading.js";
import { MOVES, path } from "./parkour.js";
import { PADDLE, rower, stroke } from "./rower.js";
import { lift } from "./lift.js";
import { HEAVE } from "./swell.js";
import { wake } from "./wake.js";
import { glide } from "./sail.js";
import { flow } from "./current.js";
import { say } from "./words.js";
import { heel } from "./float.js";
import { ss, wrap as wrapped } from "./sums.js";
const { sin, cos, abs, min, max, hypot, sign, atan2, PI } = Math, V3 = THREE.Vector3;
const WATER = -1.45, L = 4.6, W = 1.1, H = 0.55, DRAFT = 0.16, SEAT = -0.35, FLOOR = 0.1, EYE = -0.85;

const SPOTS = [];
for (let k = -5; k <= 5; k++) for (let d = 0.7; d < 1.56; d += 0.1) for (const s of [-1, 1]) SPOTS.push([s * d, SEAT + k * 0.35]);
SPOTS.sort((a, b) => hypot(a[0], a[1] - SEAT) - hypot(b[0], b[1] - SEAT));
const KEEL = [[-1.95, 0.2], [-1, 0.42], [0, 0.54], [1, 0.42], [1.95, 0.2]];
const HULL = [[-10, 2.3], [-8, 3.2], [-6, 3.7], [-3, 4.1], [0, 4.25], [3, 4.25], [6, 4], [8, 3.7], [10, 3.2], [11, 2.5], [12, 0.75]];
const block = (x, z, hx, hz, a = 0) => ({ x, z, hx, hz, a });
const SCENERY = [block(0, -4.4, 1.25, 24.7), block(-6.4, -19, 2.1, 2), block(6.6, 14.5, 2.1, 2), block(-6.8, 19.5, 2.4, 2), block(2.55, 3.6, 1.35, 2.1), ...[[-7.5, -15], [-6.9, -23], [-10.4, -20], [8.5, 19], [-8.7, 14]].map(([x, z]) => ({ x, z, r: 0.25 }))];

export function wood(like, gloss = 0.5) {
  const m = like.clone();
  Object.assign(m, { map: G.uDetD.value, normalMap: G.uDetN.value, roughnessMap: null, metalnessMap: null, aoMap: null, roughness: gloss < 0.5 ? 0.9 : 0.62, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
  m.normalScale = new THREE.Vector2(1.3, 1.3);
  patch(m, "plain", { shade: 0.35 });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    base(s);
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vBoat;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBoat=position;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec3 vBoat;\nvoid main() {").replace("cav=1.;\n", `cav=1.;
{ vec4 a=texture2D(uNoise,vBoat.zx*vec2(.31,.9)+vBoat.y*.7), b=texture2D(uNoise,vec2(vBoat.z*.8,vBoat.y*5.+vBoat.x*4.)); float l=dot(diffuseColor.rgb,vec3(.33)); float wet=1.-smoothstep(-1.42,-1.2,vWPos.y+a.r*.08);
 diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.8)*mix(.55,1.3,a.g)*mix(.75,1.15,b.r)*mix(1.,.5,wet); roughnessFactor=mix(roughnessFactor*mix(.75,1.1,b.g),.24,max(wet,smoothstep(.5,.75,a.b)*${gloss.toFixed(2)})); }
`);
  };
  m.customProgramCacheKey = () => "sampan" + gloss;
  return m;
}

function solo(gb, m) {
  const o = new THREE.InstancedMesh(gb.build(), m, 1);
  o.setMatrixAt(0, new THREE.Matrix4());
  o.setColorAt(0, new THREE.Color(1, 1, 1));
  o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}

function sheet(gb, n, k, at, tint, across = 0.5) {
  const g = new THREE.PlaneGeometry(1, 1, n, k), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, p = at(u, v);
    P.setXYZ(i, ...p);
    U.setXY(i, across + v * 0.16, p[2] * 0.55 + across * 3);
  }
  g.computeVertexNormals();
  gb.add(g, new THREE.Matrix4(), { tint });
}

function bar(gb, a, b, w, h, tint) {
  const A = new V3(...a), B = new V3(...b), g = new THREE.BoxGeometry(w, h, 1), U = g.attributes.uv, P = g.attributes.position, long = A.distanceTo(B);
  for (let i = 0; i < U.count; i++) U.setXY(i, (P.getX(i) + P.getY(i)) * 0.8 + a[2], P.getZ(i) * long * 0.55 + a[0]);
  gb.add(g, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), B.clone().sub(A).normalize()), new V3(1, 1, long)), { tint });
}

const bottom = (s) => H * (0.45 * s ** 4 + 0.12 * s) - DRAFT;
const beam = (s, v) => W * 0.5 * max(0, 1 - abs(s) ** 2.35) * (0.52 + 0.48 * v);
const rim = (s, v, side, off = 0) => [side * max(0, beam(s, v) + off), bottom(s) + H * v, s * L * (0.43 + 0.07 * v)];

function build(m) {
  const gb = new GB(), n = 30, rows = 5, worn = [[0.62, 0.55, 0.48], [0.78, 0.68, 0.56], [0.7, 0.6, 0.5], [0.84, 0.72, 0.58], [0.72, 0.26, 0.17]];
  for (const side of [-1, 1]) {
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows, v1 = (j + 1) / rows, p = (u, v) => rim(u * 2 - 1, v0 + (v1 + 0.012 - v0) * v, side, 0.02 - 0.014 * v);
      sheet(gb, n, 1, p, worn[j], j * 0.21 + side);
      sheet(gb, n, 1, (u) => rim(u * 2 - 1, v0, side, u % 1 ? 0.02 : 0), [0.2, 0.16, 0.13], j * 0.13);
      sheet(gb, n, 1, (u, v) => rim(u * 2 - 1, v0 + (v1 - v0) * v, side, -0.012), worn[(j + 1) % 4].map((c) => c * 0.72), j * 0.17 + 3 * side);
    }
    for (let i = 0; i < n; i++) {
      const a = rim(i / n * 2 - 1, 1, side), b = rim((i + 1) / n * 2 - 1, 1, side);
      bar(gb, a, b, 0.055, 0.035, [1, 0.84, 0.64]);
    }
    for (const s of [-0.72, -0.5, -0.29, 0.06, 0.3, 0.52, 0.74]) for (let j = 1; j < 6; j++) bar(gb, rim(s, j / 6, side, -0.022), rim(s, (j + 1) / 6, side, -0.022), 0.045, 0.03, [0.55, 0.46, 0.38]);
  }
  sheet(gb, n, 2, (u, v) => {
    const s = u * 2 - 1;
    return [beam(s, 0) * (v * 2 - 1), bottom(s), s * L * 0.43];
  }, [0.4, 0.35, 0.3]);
  sheet(gb, n, 2, (u, v) => {
    const s = (u * 2 - 1) * 0.94, y = max(0.082, bottom(s) + 0.01), k = (y - bottom(s)) / H;
    return [max(0, beam(s, k) - 0.01) * (v * 2 - 1), y, s * L * (0.43 + 0.07 * k)];
  }, [0.22, 0.18, 0.15]);
  for (let i = -2; i <= 2; i++) {
    const far = abs(i) > 1 ? 1.02 : 1.36;
    bar(gb, [i * 0.135, FLOOR - 0.012, -far], [i * 0.135, FLOOR - 0.012, far - (i % 2) * 0.05], 0.122, 0.022, worn[(i + 2) % 4]);
  }
  for (const [z, w] of [[SEAT - 0.03, 0.27], [0.95, 0.2], [-1.35, 0.22]]) {
    const s = z / (L * 0.48), k = (0.3 - bottom(s)) / H, x = beam(s, k) - 0.005;
    bar(gb, [-x, 0.31, z], [x, 0.31, z], w, 0.032, [0.95, 0.8, 0.62]);
  }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) bar(gb, rim(s, j / 4 - 0.03, 1), rim(s, (j + 1) / 4 + (j > 2 ? 0.16 : 0.02), 1), 0.06, 0.07, [0.5, 0.4, 0.32]);
  rope(gb, wrap([0, bottom(1) + H * 1.02, L * 0.497], 0.05, 3, 0.024, 5), 0.012, [1, 0.9, 0.7]);
  const ring = Array.from({ length: 58 }, (_, i) => new V3(0.17 * cos(i * 0.42) * (1 - i * 0.007), 0.115 + 0.0012 * i, 1.35 + 0.13 * sin(i * 0.42) * (1 - i * 0.007)));
  rope(gb, ring, 0.013, [1, 0.88, 0.68]);
  const hull = solo(gb, m), pb = new GB();
  bar(pb, [0, 0, 0], [0, 0, PADDLE - 0.3], 0.033, 0.033, [1, 0.82, 0.6]);
  const leaf = new THREE.SphereGeometry(1, 14, 10), U = leaf.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 0.3, U.getY(i) * 0.4);
  pb.add(leaf, mat4([0, 0, PADDLE - 0.26], 0, [0.092, 0.013, 0.3]), { tint: [0.95, 0.76, 0.55] });
  pb.add(leaf, mat4([0, 0, 0], 0, [0.034, 0.028, 0.03]), { tint: [0.9, 0.72, 0.52] });
  return [hull, solo(pb, m)];
}

function ripples() {
  const MAX = 2400, pos = new Float32Array(MAX * 3), lit = new Float32Array(MAX), geo = new THREE.BufferGeometry(), index = new Uint16Array(MAX * 6);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("lit", new THREE.BufferAttribute(lit, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(new THREE.BufferAttribute(index, 1).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: G,
    vertexShader: "attribute float lit; varying float vA; varying vec3 vP; uniform float uTime;" + HEAVE + " void main(){ vA=lit; vP=position; if(uSwell>0.){ vec2 bed=bedAt(vP.xz); vP+=heave(vP.xz)*calmAt(vP.xz,-1.45-bed.x)*(1.-bed.y); vP.y+=.03; } gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }",
    fragmentShader: "varying float vA; varying vec3 vP; uniform sampler2D uNoise; uniform float uLite;" + COMMON + `void main(){ vec4 n=texture2D(uNoise,vP.xz*.9+uTime*.01), k=texture2D(uNoise,vP.xz*3.1); float a=vA*smoothstep(.32,.66,n.r*.45+k.g*.55);
      vec3 c=fogTint(vec3(0.,.25,-.97))*.55+vec3(.02,.03,.034); for(int i=0;i<6;i++){ vec3 q=uLP[i].xyz-vP; c+=uLC[i]*3./(dot(q,q)+1.); } gl_FragColor=vec4(applyFog(c,vP,cameraPosition,uLite),a); }`
  }));
  mesh.frustumCulled = false;
  let trail = [], rings = [], v = 0, n = 0;
  const strip = (pts) => {
    pts.forEach(({ x, z, nx, nz, w, a }, i) => {
      if (v + 3 > MAX) return;
      for (const k of [-1, 0, 1]) {
        pos.set([x + nx * w * k, WATER + 0.008, z + nz * w * k], v * 3);
        lit[v++] = k ? 0 : a;
      }
      if (i) for (const o of [v - 6, v - 5]) {
        index.set([o, o + 1, o + 3, o + 1, o + 4, o + 3], n);
        n += 6;
      }
    });
  };
  const ring = (x, z, a) => rings.push({ x, z, a, t: 0 });
  const update = (b, dt) => {
    const fx = -sin(b.hd), fz = -cos(b.hd), last = trail[0], at = (t) => ({ x: b.x + fx * 1.7, z: b.z + fz * 1.7, nx: fz, nz: -fx, v: abs(b.speed), t });
    for (const p of trail) p.t += dt;
    for (const r of rings) r.t += dt;
    trail = trail.filter((p) => p.t < 4.5);
    rings = rings.filter((r) => r.t < 1.8);
    if (b.speed > 0.3 && (!last || hypot(last.x - b.x - fx * 1.7, last.z - b.z - fz * 1.7) > 0.28)) trail.unshift(at(0));
    v = n = 0;
    if (trail.length > 1 && !(G.uSwell.value > 0)) for (const s of [-1, 1]) for (const [out, wide, k] of [[0.3, 0.05, 1], [0.17, 0.09, 0.45]]) strip(trail.map((p, i) => {
      const d = 0.06 + p.t * out + 0.5 * ss(0, 1, p.t * p.v / 1.9);
      return { x: p.x + p.nx * d * s, z: p.z + p.nz * d * s, nx: p.nx, nz: p.nz, w: wide * (1 + p.t * 0.6), a: k * 0.5 * min(1, p.v / 2.4) * (1 - p.t / 4.5) ** 1.6 * min(1, i / 2) };
    }));
    for (const r of rings) strip(Array.from({ length: 21 }, (_, i) => {
      const nx = cos(i * PI / 10), nz = sin(i * PI / 10), R = (0.07 + r.t * 0.42);
      return { x: r.x + nx * R, z: r.z + nz * R, nx, nz, w: 0.045 + r.t * 0.05, a: r.a * (1 - r.t / 1.8) ** 1.5 };
    }));
    geo.setDrawRange(0, n);
    for (const k of [geo.attributes.position, geo.attributes.lit, geo.index]) k.needsUpdate = true;
  };
  return { mesh, ring, update };
}

function push(s, x, z, r) {
  let dx = x - s.x, dz = z - s.z;
  if (s.r != null) {
    const d = hypot(dx, dz) || 1e-6, k = s.r + r - d;
    return k > 0 ? [dx / d * k, dz / d * k] : null;
  }
  const c = cos(s.a), b = sin(s.a), u = dx * c - dz * b, v = dx * b + dz * c, du = abs(u) - s.hx, dv = abs(v) - s.hz;
  if (du >= r || dv >= r) return null;
  let a = 0, h = 0;
  if (du > 0 && dv > 0) {
    const d = hypot(du, dv);
    if (d >= r) return null;
    a = sign(u) * du / d * (r - d);
    h = sign(v) * dv / d * (r - d);
  } else if (du > dv) a = (sign(u) || 1) * (r - du);
  else h = (sign(v) || 1) * (r - dv);
  return [a * c + h * b, -a * b + h * c];
}

function harbour(world, scene, own) {
  const solids = [...SCENERY, ...world.boxes.filter((s) => !own.includes(s)), ...world.circles], slopes = [];
  for (const f of world.floors) {
    if (f.at) slopes.push(f);
    else if (f.y < 1.2 && f.y > -1.7) solids.push(block((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2, (f.z1 - f.z0) / 2));
  }
  let ship = null;
  scene.traverse((o) => {
    if (/ship.*hull/.test(o.material?.name)) ship ??= o.parent;
  });
  if (ship) {
    ship.updateMatrixWorld(true);
    HULL.slice(1).forEach(([x1, w1], i) => {
      const [x0, w0] = HULL[i], p = new V3((x0 + x1) / 2, 0, 0.09).applyMatrix4(ship.matrixWorld), k = ship.scale.x;
      solids.push(block(p.x, p.z, (x1 - x0) / 2 * k, (w0 + w1) / 2 * k, ship.rotation.y));
    });
  }
  const shallow = (f, x, z) => {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) return false;
    const y = f.at(x, z);
    return y > -1.7 && y < 1.2;
  };
  const beach = (x, z, r) => {
    for (const f of slopes) {
      let px = 0, pz = 0, n = 0;
      for (let i = 0; i < 8; i++) {
        const dx = cos(i * PI / 4), dz = sin(i * PI / 4);
        if (shallow(f, x + dx * r, z + dz * r)) px -= dx, pz -= dz, n++;
      }
      if (n) return [px / n * 0.12, pz / n * 0.12];
    }
    return null;
  };
  let close = solids;
  const settle = (b, still) => {
    let most = 0;
    for (let i = still ? 7 : 0; i < 8; i++) {
      most = 0;
      for (const [t, r] of KEEL) {
        const ax = -sin(b.hd) * t, az = -cos(b.hd) * t;
        const shove = (p) => {
          if (!p) return;
          most = max(most, hypot(...p));
          if (still) return;
          b.x += p[0];
          b.z += p[1];
          b.hd += (az * p[0] - ax * p[1]) / (t * t + 1.5);
        };
        for (const s of close) if (s.y0 === undefined || (s.y0 < 0.3 && s.y1 > -1.6)) shove(push(s, b.x + ax, b.z + az, r));
        shove(beach(b.x + ax, b.z + az, r));
      }
      if (most < 0.004) break;
    }
    return most;
  };
  return (b, was) => {
    close = solids.filter((s) => hypot(s.x - b.x, s.z - b.z) < 7 + (s.r ?? s.hx + s.hz));
    const slack = max(0.02, settle(was, true)) + 1e-6, x = b.x, z = b.z, hd = b.hd;
    settle(b);
    if (settle(b, true) <= slack) return true;
    Object.assign(b, { x, z, hd });
    return settle(b, true) <= slack;
  };
}

export async function loadBoat({ S, world }) {
  const [hull, paddle] = build(wood(S.deckMesh.children[0].material)), body = new THREE.Group(), water = ripples(), foam = wake(S), line = new GB();
  body.add(hull);
  body.rotation.order = "YXZ";
  const b = { x: -2.05, z: 3.75, hd: PI, speed: 0, roll: 0, rolling: 0, pitch: 0 }, inHull = (x, y, z, out = new V3()) => body.localToWorld(out.set(x, y, z));
  const shell = [[-1.65, 0.3, 0.6], [0, 0.5, 1.1], [1.65, 0.3, 0.6]].map(([z, hx, hz]) => ({ x: 0, z: 0, hx, hz, a: 0, y0: 0, y1: 0, off: z }));
  world.boxes.push(...shell);
  let turned = 0;
  const place = (t, afloat = true) => {
    for (const s of shell) Object.assign(s, { x: b.x + sin(b.hd) * s.off, z: b.z + cos(b.hd) * s.off, a: b.hd, y0: afloat ? WATER - 0.4 : -1000, y1: afloat ? WATER + FLOOR : -1000 });
    G.uHull.value.set(b.x, b.z, cos(b.hd), sin(b.hd));
    const w = lift(b.x, b.z), fx = -sin(b.hd), fz = -cos(b.hd);
    body.position.set(b.x, WATER + 0.014 * sin(t * 1.3) + w.y * 0.9, b.z);
    body.rotation.set(b.pitch + 0.009 * sin(t * 0.9 + 1) - (w.sx * fx + w.sz * fz) * 0.8, b.hd + PI, b.roll + 0.02 * sin(t * 1.1) + (w.sx * fz - w.sz * fx) * 0.8 + 0.3 * (b.tip ?? 0) * (b.lean ?? 1) + turned);
    body.updateMatrixWorld(true);
  };
  place(0);
  rope(line, sag([-1.22, 0.45, 5.79], inHull(0, bottom(1) + H * 1.05, L * 0.497).toArray(), 0.12), 0.014, [1, 0.88, 0.7]);
  rope(line, wrap([-1.22, 0.4, 5.79], 0.13, 4, 0.03, 3), 0.014, [1, 0.88, 0.7]);
  const tied = solo(line, hull.material);
  let pose = null, free = null, seen = 0, spot = null, wait = 0, phase = 0, power = 0, side = -1, want = -1, clock = 0, settle = 0, moved = false;
  const top = new V3(), blade = new V3(), at = new V3(), z = new V3(0, 0, 1);
  const lay = () => {
    inHull(0.24, 0.36, -1.45, top);
    inHull(0.12, 0.35, 0.15, blade);
    paddle.position.copy(top);
    paddle.quaternion.setFromUnitVectors(z, blade.sub(top).normalize());
  };
  lay();
  const shift = (hero, m, turnTo, done) => {
    const from = hero.turned;
    let t = 0;
    hero.input = null;
    hero.mode = {
      name: "row",
      steady: true,
      step(h, input, dt) {
        t += dt;
        const p = h.p = min(1, t / m.seconds), o = path(m, p);
        Object.assign(h, { x: o.x, z: o.z, feet: o.y, action: m });
        h.heading = from + wrapped(turnTo - from) * ss(m.spin[0], m.spin[1], p);
        if (p === 1) {
          h.action = null;
          done(h);
        }
        return 0;
      },
      pose(h, dt) {
        h.hero.act(m.name, h.p, m.edge);
        pose.blend(dt);
      }
    };
  };
  const board = (hero) => {
    pose ??= rower(hero.hero);
    const swum = hero.mode?.name === "swim", a = hero.here(), to = inHull(0, FLOOR, SEAT), d = hypot(to.x - a.x, to.z - a.z) || 1, ux = (to.x - a.x) / d, uz = (to.z - a.z) / d;
    const facing = atan2(ux, uz), low = { x: a.x + ux * d * 0.45, y: max(a.y, WATER + 0.45) + 0.06, z: a.z + uz * d * 0.45 };
    pose.watch();
    b.speed = 0;
    if (swum) hero.heard?.push("out");
    shift(hero, { name: swum ? "climb" : "fall", from: { ...a, facing }, to: { x: to.x, y: to.y, z: to.z }, via: low, edge: swum ? { x: a.x + ux * max(0.2, d - 0.5), y: WATER + 0.42, z: a.z + uz * max(0.2, d - 0.5) } : undefined, seconds: swum ? 1 : MOVES.fall.seconds, spin: [0.45, 1] }, b.hd + PI, (h) => {
      pose.watch();
      tied.visible = false;
      b.rolling += 0.45 * sign(cos(b.hd) * ux - sin(b.hd) * uz || 1);
      settle = 1;
      moved = false;
      spot = null;
      wait = power = 0;
      h.feet = EYE;
      h.mode = rowing;
    });
  };
  const aboard = (hero) => {
    pose ??= rower(hero.hero);
    pose.watch();
    tied.visible = moved = false;
    spot = null;
    wait = power = 0;
    hero.feet = EYE;
    hero.mode = rowing;
  };
  const leave = (hero) => {
    if (!spot || hero.mode !== rowing) return;
    const a = inHull(0, FLOOR, SEAT), { x, y, z: sz } = spot, d = hypot(x - a.x, sz - a.z), ux = (x - a.x) / d, uz = (sz - a.z) / d, facing = atan2(ux, uz), rise = y - a.y;
    let lip = 0;
    while (lip < d && abs(hero.floor(a.x + ux * lip, a.z + uz * lip, y) - y) > 0.05) lip += 0.05;
    const name = rise > 1.4 ? "pull" : rise > 0.4 ? "climb" : "jump", back = max(0, lip - 0.3);
    pose.watch();
    pose.release();
    b.speed = 0;
    b.rolling -= 0.3 * sign(cos(b.hd) * ux - sin(b.hd) * uz || 1);
    hero.turned = b.hd + PI;
    shift(hero, { name, from: { x: a.x, y: a.y, z: a.z, facing }, to: { x, y, z: sz }, via: { x: a.x + ux * back, y: y + 0.04, z: a.z + uz * back }, edge: rise > 0.4 ? { x: a.x + ux * lip, y, z: a.z + uz * lip } : undefined, arc: 0.3, seconds: name === "jump" ? 0.5 : MOVES[name].seconds + 0.15, spin: [0, 0.35] }, facing, (h) => {
      Object.assign(h, { x, z: sz, feet: y, heading: facing, turned: facing, mode: null });
      lay();
    });
  };
  const capsize = (hero) => {
    pose.watch();
    pose.release();
    Object.assign(b, { over: true, speed: 0, sail: 0, tip: 0 });
    hero.heard?.push("splash");
    inHull(b.lean * -1.5, 0, 0, at);
    Object.assign(hero, { x: at.x, z: at.z, feet: WATER - 1.3, mode: null, action: null });
    place(clock);
    lay();
    hero.tell?.("Over she goes. I can turn her back up from the water.", 4.5);
  };
  const land = (hero) => {
    for (const low of [-1.6, -2.15]) for (const [s, k] of SPOTS) {
      inHull(s, 0, k, at);
      const y = hero.floor(at.x, at.z, 0.6);
      if (y > low && y < 0.75 && hero.footing(at.x, at.z, y) && !hero.hits(at.x, at.z, y)) return { x: at.x, y, z: at.z };
    }
    return null;
  };
  const rowing = {
    name: "row",
    get steady() {
      return b.sail > 0.3;
    },
    step(hero, input, dt) {
      const turn = max(-1, min(1, input.x)), go = abs(input.z) > 0.12 ? max(-1, min(1, input.z)) : 0, was = { x: b.x, z: b.z, hd: b.hd };
      if (go || abs(turn) > 0.2) moved = true;
      const pull = max(abs(go), abs(turn) * 0.75), beat = max(0, sin(phase * 2 * PI));
      const [mx, mz] = b.sail > 0.3 ? glide(b, turn, go, dt, b.wind) : row(b, turn, go * (0.78 + 0.44 * beat), input.run, dt);
      const hd = b.hd, [cx, cz] = flow(b.x, b.z), tries = [[1, 1], [1, 0], [0, 1]];
      const fits = tries.some(([go, spin]) => {
        Object.assign(b, { x: was.x + mx * go + cx * dt, z: was.z + mz * go + cz * dt, hd: spin ? hd : was.hd });
        return free(b, was);
      });
      if (!fits) {
        Object.assign(b, was);
        b.speed = 0;
      } else if (dt > 0) {
        const fx = -sin(b.hd), fz = -cos(b.hd), real = ((b.x - was.x) * fx + (b.z - was.z) * fz) / dt - cx * fx - cz * fz;
        if (real * b.speed <= 0) b.speed = 0;
        else if (abs(real) < abs(b.speed)) b.speed = real;
      }
      const spun = wrapped(b.hd - was.hd), tip = heel(b, turn, dt > 0 ? spun / dt : 0, dt, b.wind ?? { to: 0, force: 0 }, { load: b.laden ? 1 : 0, swing: 0.17, rate: 0.5 });
      if (tip === "warn") hero.heard?.push("timber"), hero.tell?.("She’s tipping! Straighten up, or drop the sail!", 3);
      if (tip === "over") return capsize(hero), 0;
      hero.yaw += spun;
      if (settle > 0) {
        settle -= dt;
        hero.yaw += wrapped(b.hd - hero.yaw) * min(1, dt * 4);
      }
      if (abs(turn) > 0.3) want = turn > 0 ? 1 : -1;
      side += max(-dt * 3.2, min(dt * 3.2, want - side));
      power += (pull - power) * min(1, dt * 5);
      if (pull > 0) {
        const old = phase;
        phase = (phase + (go < 0 ? -1 : 1) * dt * (input.run ? 0.95 : 0.66) + 1) % 1;
        if ((old < 0.12) !== (phase < 0.12) && phase < 0.5 && abs(side) > 0.8) {
          water.ring(blade.x, blade.z, 0.4);
          hero.heard?.push("stroke");
        }
        if ((old < 0.5) !== (phase < 0.5) && abs(side) > 0.8) water.ring(blade.x, blade.z, 0.28);
      } else phase += (Math.round(phase) - phase) * min(1, dt * 3);
      b.rolling += dt * (turn * abs(b.speed) * 0.25 - side * beat * power * 0.35);
      const s = inHull(0, FLOOR, SEAT, at);
      Object.assign(hero, { x: s.x, z: s.z, feet: EYE, heading: b.hd + PI });
      return 0;
    },
    pose(hero, dt) {
      const g = hero.hero.group, k = stroke(phase, power, side);
      place(clock, false);
      inHull(0, FLOOR, SEAT, g.position);
      g.quaternion.copy(body.quaternion);
      hero.turned = b.hd + PI;
      inHull(k.top[0], k.top[1], SEAT + k.top[2], top);
      inHull(k.blade[0], k.blade[1], SEAT + k.blade[2], blade);
      pose.sit(dt, { ...k, top, blade });
      paddle.position.copy(top);
      paddle.quaternion.setFromUnitVectors(z, at.subVectors(blade, top).normalize());
      blade.copy(top).addScaledVector(at, PADDLE - 0.25);
    }
  };
  const offer = (hero) => {
    if (hero.mode === rowing) {
      if (abs(b.speed) > 1.2) return spot = null;
      if (--wait < 0) {
        wait = 6;
        spot = land(hero);
      }
      const how = moved ? "" : `<span class="talkKey"><br>${say("W S row · A D turn · Shift harder")}</span>`;
      if (spot) hero.offer = { text: say("Get out of the sampan") + how, label: "Get out", first: true, go: () => leave(hero) };
      return;
    }
    const swum = hero.mode?.name === "swim";
    if (hero.mode && !swum || swum && hero.mode.under || hero.action || hero.feet > 0.8) return;
    at.set(hero.x, 0, hero.z);
    body.worldToLocal(at);
    const toward = (b.x - hero.x) * Math.sin(hero.yaw + PI) + (b.z - hero.z) * Math.cos(hero.yaw + PI) > 0.75 * hypot(b.x - hero.x, b.z - hero.z);
    if (hypot(at.x, max(0, abs(at.z) - 1.6)) < (b.over || !swum && toward ? 2.4 : 1.75)) hero.offer = b.over ? { text: say("Turn the sampan the right way up"), label: "Turn her over", first: swum, go: () => (b.over = false, hero.heard?.push("splash")) } : { text: say("Row the sampan"), label: "Row", first: swum, go: () => board(hero) };
  };
  const update = (hero, cam, dt) => {
    if (!free || seen !== S.land?.solid.version) free = harbour(world, S.scene, shell), seen = S.land?.solid.version;
    clock += dt;
    b.rolling += (-b.roll * 14 - b.rolling * 2.4) * dt;
    b.roll += b.rolling * dt;
    b.pitch += (-0.012 * b.speed - b.pitch) * min(1, dt * 2);
    turned += max(-dt * 2.4, min(dt * 3.4, (b.over ? PI : 0) - turned));
    if (hero.mode !== rowing) {
      place(clock);
      lay();
    }
    water.update(b, dt);
    foam.step(b.x, b.z, b.hd, hero.mode === rowing ? b.speed : 0, dt);
    offer(hero);
  };
  return { groups: [body, paddle, tied, water.mesh], see: [water.mesh], update, boat: b, body, aboard };
}
