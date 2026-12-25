import * as THREE from "three";
import { G, COMMON } from "./shading.js";
import { rng } from "./noise.js";
import { MOVES } from "./parkour.js";
import { SWIM, newSwim, breathe, swimSpeed } from "../../src/swim.js";
import { createSplash } from "../../src/splash.js";
import { say } from "./words.js";
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math;
export const WATER = -1.45, BED = -4.8;
const FLOAT = WATER - 1.35, SHALLOW = WATER - 0.8, CLIMB = 2.5, UNDER = FLOAT - 0.5;
const $ = (i) => document.getElementById(i), ahead = (p, a, d) => [p.x + sin(a) * d, p.z + cos(a) * d];

function hullOf(scene) {
  let mesh;
  scene.traverse((o) => {
    if (/ship.*hull/.test(o.material?.name ?? "")) mesh = o;
  });
  if (!mesh) return () => false;
  mesh.updateWorldMatrix(true, false);
  const P = mesh.geometry.attributes.position, wide = new Map(), back = mesh.matrixWorld.clone().invert(), v = new THREE.Vector3(), scale = mesh.getWorldScale(v).x;
  const key = (x, y) => Math.floor(x / 0.4) * 100 + Math.floor(y / 0.4);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    if (y > 1) continue;
    for (const a of [-0.4, 0, 0.4]) for (const b of [-0.4, 0]) {
      const k = key(x + a, y + b);
      wide.set(k, max(wide.get(k) ?? 0, abs(P.getZ(i))));
    }
  }
  return (x, y, z, r) => {
    v.set(x, y, z).applyMatrix4(back);
    const w = wide.get(key(v.x, v.y));
    return w !== undefined && abs(v.z) < w + r / scale;
  };
}

const LIGHT = `float ripple(vec2 p){ vec2 a=texture2D(uWaterN,p*.21+vec2(.021,.013)*uTime).xy, b=texture2D(uWaterN,p.yx*.27-vec2(.017,.023)*uTime).xy; float l=1.-abs(a.x+b.y-1.)*6.; return pow(clamp(l,0.,1.),3.); }`;
const WRAP = "vec3 wrap(vec3 p, float s){ p.xz=mod(p.xz-cameraPosition.xz+s*.5,s)+cameraPosition.xz-s*.5; return p; }";
const paint = (vertex, fragment, more) => new THREE.ShaderMaterial({
  uniforms: G,
  vertexShader: `varying vec3 vP; varying vec3 vC; varying vec3 vN; uniform float uTime; ${WRAP} void main(){ vC=vec3(1.); vN=vec3(0.,1.,0.); ${vertex} gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: `varying vec3 vP; varying vec3 vC; varying vec3 vN; uniform sampler2D uNoise,uWaterN; ${COMMON} ${LIGHT} void main(){ vec3 c=vec3(0.); float a=1.; ${fragment} gl_FragColor=vec4(applyFog(c,vP,cameraPosition,0.),a); }`,
  ...more
});

function sea(world) {
  const group = new THREE.Group(), r = rng(1511), add = (o) => {
    o.frustumCulled = false;
    group.add(o);
    return o;
  };
  const sand = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-PI / 2), paint(
    "vP=(modelMatrix*vec4(position,1.)).xyz;",
    `vec4 n=texture2D(uNoise,vP.xz*.11), m=texture2D(uNoise,vP.xz*.9); float w=sin(vP.x*3.1+vP.z*5.3+n.r*9.)*.5+.5;
     c=mix(vec3(.060,.075,.062),vec3(.115,.122,.088),n.r*.6+m.g*.4)*(.72+.28*w)*(.7+.5*m.r); c+=vec3(.10,.15,.13)*ripple(vP.xz);`
  )));
  const top = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(PI / 2), paint(
    "vP=(modelMatrix*vec4(position,1.)).xyz;",
    `vec3 d=normalize(vP-cameraPosition); vec2 n=texture2D(uWaterN,vP.xz*.16+vec2(.02,.03)*uTime).xy+texture2D(uWaterN,vP.zx*.41-vec2(.03,.02)*uTime).xy-1.;
     float up=smoothstep(.52,.86,d.y+dot(n,vec2(.5))); c=mix(vec3(.030,.066,.070),vec3(.21,.33,.33),up)+vec3(.10,.15,.14)*pow(clamp(.5+n.x*1.6,0.,1.),4.);`
  )));
  const posts = world.circles.filter((c) => c.y0 < -2.3 && c.r < 0.4), one = new THREE.CylinderGeometry(1, 1.12, 1, 10, 1, true).translate(0, -0.5, 0);
  const legs = add(new THREE.InstancedMesh(one, paint(
    "vP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vN=normalize(vec3(position.x,.25,position.z));",
    `vec4 n=texture2D(uNoise,vec2(atan(vN.x,vN.z)*.35+vP.x,vP.y*.22)); c=mix(vec3(.022,.026,.021),vec3(.055,.068,.045),n.r)*(.55+.45*vN.x)*(.6+.8*n.g)+vec3(.03,.05,.04)*ripple(vP.xz+vP.y);`
  ), posts.length));
  const m = new THREE.Matrix4();
  posts.forEach((c, i) => {
    const y = c.y0 + 0.25;
    legs.setMatrixAt(i, m.makeScale(c.r * 0.92, y - BED + 0.05, c.r * 0.92).setPosition(c.x, y, c.z));
  });
  const blades = [], roots = [], tones = [];
  for (let i = 0; i < 90; i++) {
    const x = r() * 26, z = r() * 26, tall = 0.35 + r() * 0.9;
    for (let k = 0; k < 7; k++) {
      const a = r() * 6.28, d = r() * 0.3, h = tall * (0.6 + r() * 0.5), w = 0.022 + r() * 0.02, g = 0.7 + r() * 0.6;
      const bx = x + cos(a) * d, bz = z + sin(a) * d, dx = cos(a * 3) * w, dz = sin(a * 3) * w, up = [[0, 1], [0.5, 0.75], [1, 0.04]];
      for (let j = 0; j < 2; j++) {
        const [[y0, w0], [y1, w1]] = [up[j], up[j + 1]], at = (s, y, n) => {
          blades.push(dx * s * n, y * h, dz * s * n);
          roots.push(bx, BED, bz);
          tones.push(0.030 * g * (0.4 + y), 0.062 * g * (0.4 + y), 0.026 * g * (0.4 + y));
        };
        at(-1, y0, w0), at(1, y0, w0), at(1, y1, w1), at(-1, y0, w0), at(1, y1, w1), at(-1, y1, w1);
      }
    }
  }
  const mesh = (pos, home, tone, material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("home", new THREE.Float32BufferAttribute(home, 3));
    g.setAttribute("tone", new THREE.Float32BufferAttribute(tone, 3));
    return add(new THREE.Mesh(g, material));
  };
  const both = { side: THREE.DoubleSide };
  const extra = (mat, line) => {
    mat.vertexShader = line + mat.vertexShader;
    return mat;
  };
  mesh(blades, roots, tones, extra(paint(
    "vP=wrap(home,26.)+position; float s=position.y*position.y; vP.x+=s*.28*sin(uTime*.9+home.x*2.+home.z); vP.z+=s*.2*cos(uTime*.7+home.z*2.); vC=tone;",
    "c=vC*(1.+1.4*ripple(vP.xz));", both
  ), "attribute vec3 home; attribute vec3 tone;"));
  const fish = [], homes = [], tint = [], shape = [[0, 0, 0.11, 0.06, 0, -0.01, -0.05], [0, 0.034, 0.02], [0, -0.034, 0.02], [0, 0, -0.07], [0, 0.03, -0.12], [0, -0.03, -0.12]];
  for (let s = 0; s < 6; s++) {
    const x = r() * 26, z = r() * 26, y = BED + 0.7 + r() * 1.7, phase = r() * 6.28;
    for (let i = 0; i < 9; i++) {
      const hx = x + (r() - 0.5) * 1.6, hz = z + (r() - 0.5) * 1.6, hy = y + (r() - 0.5) * 0.7, k = 0.8 + r() * 0.7;
      for (const n of [0, 1, 2, 1, 3, 2, 3, 4, 5]) {
        const [px, py, pz] = shape[n];
        fish.push(px, py * k, pz * k);
        homes.push(hx, hy, hz);
        tint.push(phase, i * 1.7, 0.7 + r() * 0.3);
      }
    }
  }
  mesh(fish, homes, tint, extra(paint(
    `float a=uTime*.22+tone.x; vec3 h=home; h.x+=cos(a)*3.; h.z+=sin(a)*3.; h.y+=.12*sin(uTime+tone.y); h=wrap(h,26.);
     vec3 f=vec3(-sin(a),0.,cos(a)), s=vec3(f.z,0.,-f.x); float wag=.35*(.06-position.z)*sin(uTime*9.+tone.y); vP=h+f*position.z+s*(position.x+wag)+vec3(0.,position.y,0.); vC=vec3(tone.z,position.y*20.,0.);`,
    "c=mix(vec3(.17,.20,.19),vec3(.045,.065,.07),smoothstep(-.4,.4,vC.y))*vC.x;", both
  ), "attribute vec3 home; attribute vec3 tone;"));
  const dust = new THREE.BufferGeometry();
  dust.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 260 }, () => [r() * 9, BED + r() * (WATER - BED - 0.05), r() * 9]).flat(), 3));
  add(new THREE.Points(dust, paint(
    "vec3 q=position; q.x+=.2*sin(uTime*.3+q.z); q.z+=.2*cos(uTime*.25+q.x); vP=wrap(q,9.); gl_PointSize=clamp(5./max(.3,-(viewMatrix*vec4(vP,1.)).z),1.,4.);",
    "a=.35*smoothstep(.5,.1,length(gl_PointCoord-.5)); c=vec3(.16,.22,.20);", { transparent: true, depthWrite: false }
  )));
  group.visible = false;
  return { group, move: (x, z) => {
    sand.position.set(x, BED, z);
    top.position.set(x, WATER, z);
  } };
}

function gauge() {
  const box = document.createElement("div");
  box.id = "breath";
  box.style.cssText = "position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top));transform:translateX(-50%);text-align:center;font-size:14px;pointer-events:none;opacity:0;transition:opacity .3s;width:min(440px,72vw)";
  box.innerHTML = '<div style="display:inline-flex;align-items:center;gap:10px;padding:7px 14px;border-radius:8px;background:rgba(8,12,14,.62)"><span></span><div style="width:150px;height:6px;border-radius:3px;background:#26323a;overflow:hidden"><div style="height:100%;transform-origin:left"></div></div></div><div style="margin-top:8px;text-shadow:0 1px 4px #000"></div>';
  document.body.append(box);
  const [name, fill] = [box.querySelector("span"), box.querySelector(":scope > div > div > div")], tip = box.lastElementChild;
  name.textContent = say("Breath");
  return (part, help) => {
    box.style.opacity = part < 1 || help ? 1 : 0;
    fill.style.transform = `scaleX(${part})`;
    fill.style.background = part < 0.3 ? "#ff7a5a" : "#9fd8dc";
    if (help) tip.textContent = help;
    tip.style.visibility = help ? "visible" : "hidden";
  };
}

export async function loadSwim({ S, world }) {
  const below = sea(world), spray = new THREE.Group(), splash = createSplash(spray, WATER), bar = gauge();
  const foam = new THREE.RingGeometry(0.86, 1.06, 56, 2), edge = foam.attributes.position;
  foam.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: edge.count }, (_, i) => [1, 1, 1, abs(hypot(edge.getX(i), edge.getY(i)) - 0.96) < 0.03 ? 1 : 0]).flat(), 4));
  for (const o of spray.children) {
    o.material.fog = false;
    if (o.geometry.type === "RingGeometry") {
      o.geometry = foam;
      o.material.vertexColors = true;
      o.material.color.multiplyScalar(0.2);
    } else {
      o.scale.setScalar(0.45);
      o.material.color.multiplyScalar(0.4);
    }
  }
  const deep = new THREE.Group();
  deep.add(below.group);
  const hull = hullOf(S.scene), clear = Object.fromEntries(["uFogC", "uFogE", "uFogT", "uFogL", "uFogP"].map((k) => [k, G[k].value.clone()]));
  const dim = { uFogC: [0.036, 0.098, 0.1], uFogE: [0.02, 0.06, 0.064], uFogT: [0.06, 0.14, 0.14], uFogL: [0.012, 0.036, 0.038], uFogP: [0.3, 0, 1.5, WATER] };
  let s = null, sunk = false, offered = false, told = 0, tell = 0, out = null, look = 0, label = "";

  const solid = (p, x, z, lo, hi, r = 0.26) => {
    if (lo < -2.5) hi = max(hi, -2.3);
    return p.hits(x, z, lo, r, hi - lo) || hull(x, lo, z, r) || hull(x, hi, z, r) || hull(x, (lo + hi) / 2, z, r);
  };
  const hill = (x, z) => world.floors.reduce((y, f) => f.at && f.x1 - f.x0 > 30 && f.z1 - f.z0 > 20 && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 ? max(y, f.at(x, z)) : y, BED);
  const ground = (p, x, z) => max(hill(x, z), p.floor(x, z, WATER - 0.15));
  const inside = (x, z) => abs(x) < 90 && z > -110 && z < 90;
  const open = (p, x, z) => inside(x, z) && ground(p, x, z) < SHALLOW - 0.3 && !solid(p, x, z, WATER - 0.6, WATER + 0.35);
  const covered = (x, z, y0, y1) => world.floors.some((f) => {
    if (x < f.x0 - 0.1 || x > f.x1 + 0.1 || z < f.z0 - 0.1 || z > f.z1 + 0.1) return false;
    const y = f.at ? f.at(x, z) : f.y;
    return y > y0 && y < y1;
  });

  const plan = (p, run, press) => {
    const from = p.here(), lip = p.lip(from);
    if (lip > (run ? 1.05 : 0.8)) return null;
    const leap = press === "up", hop = (leap ? 0.32 : 0.04) + max(0, p.floor(...ahead(from, from.facing, max(0, lip - 0.02)), from.y + 0.3) - from.y), over = lip + 0.24, first = max(0.2, over / 3.2), u = leap ? run ? 2.7 : 1.5 : 0.7;
    const fall = Math.sqrt(2 * max(0.2, from.y - WATER + 0.7) / 9.8);
    if (!leap && p.floor(...ahead(from, from.facing, lip + 0.32), from.y - 0.2) > SHALLOW) return null;
    for (const turn of [0, 0.3, -0.3, 0.6, -0.6]) {
      const a = from.facing + turn, at = (t) => {
        const k = min(1, t / first), w = max(0, t - first), [x, z] = ahead(from, a, over * k + u * w);
        return { x, z, y: from.y + hop * sin(k * PI / 2) - 4.9 * w * w };
      };
      const end = first + fall + 0.05, last = at(end);
      if (!open(p, last.x, last.z)) continue;
      let free = true;
      for (let i = 1; free && i <= 40; i++) {
        const t = end * i / 40, q = at(t);
        free = !p.hits(q.x, q.z, max(q.y, WATER - 0.6), 0.2, 1.5) && !hull(q.x, q.y + 0.8, q.z, 0.2) && !(t > first && covered(q.x, q.z, q.y + 0.02, q.y + 1.5)) && !(t > first && p.floor(q.x, q.z, q.y) > max(q.y, SHALLOW));
      }
      if (free) return { at, a, first, u, head: leap && run };
    }
    return null;
  };
  const parkour = (p, run, speed, press, facing) => {
    const { x, z, heading } = p, end = () => {
      const [m] = p.moves;
      p.moves = [];
      p.elapsed = 0;
      return m;
    };
    p.heading = facing;
    let yes = false;
    for (let d = 0; !yes && d <= speed * 0.15 + 0.01; d += 0.15) {
      [p.x, p.z] = ahead({ x, z }, facing, d);
      if (d && !p.footing(p.x, p.z, p.floor(p.x, p.z))) break;
      if (!(press === "down" ? p.drop(run) : p.up(run, speed))) continue;
      const m = end();
      yes = m.name !== "jump" || !!m.edge || hypot(m.to.x - p.x, m.to.z - p.z) > p.lip(p.here());
    }
    Object.assign(p, { x, z, heading });
    return yes;
  };

  const begin = (p, state) => {
    s = { ...newSwim(), down: false, sink: 0, wish: 0, vx: 0, vz: 0, vy: 0, stroke: 0, lap: 0, lean: 0, wet: false, t: 0, go: null, ...state };
    p.input = null;
    p.buffer = 0;
    out = null;
    if (told++ < 2) tell = 9;
    return mode;
  };
  const enter = (p, { dx, dz, run, up, down }) => {
    if (p.moves.length) return null;
    if (p.feet < SHALLOW - 0.05 && ground(p, p.x, p.z) < SHALLOW) return begin(p, { wet: true });
    const press = down ? "down" : up ? "up" : null, going = dx || dz, facing = going ? atan2(dx, dz) : p.heading;
    if (!press) {
      if (!going || p.feet > WATER + 0.2) return null;
      const [x, z] = ahead(p, facing, 0.4);
      return !p.footing(x, z, p.floor(x, z)) && open(p, x, z) ? (Object.assign(p, { x, z, heading: facing }), begin(p, { wet: true })) : null;
    }
    const speed = going ? run ? 4.3 : 2.32 : 0;
    if (parkour(p, !!(run && going), speed, press, facing)) return null;
    const was = p.heading;
    p.heading = facing;
    const go = plan(p, !!(run && going), press);
    if (!go) {
      p.heading = was;
      return null;
    }
    p.heading = go.a;
    p.heard.push("leap");
    return begin(p, { go });
  };

  const edgeNear = (p) => {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) for (const reach of [0.55, 0.8, 1.05]) {
      const a = p.heading + turn, [x, z] = ahead(p, a, reach);
      let y = WATER + CLIMB;
      for (let n = 0; n < 5; n++) {
        y = p.floor(x, z, y - 0.18);
        if (!(y > SHALLOW)) break;
        if (p.footing(x, z, y) && !p.hits(x, z, y)) {
          let d = reach;
          while (d > 0.02 && abs(p.floor(...ahead(p, a, d - 0.04), y) - y) < 0.12) d -= 0.04;
          const [ex, ez] = ahead(p, a, d), [gx, gz] = ahead(p, a, d - 0.3);
          const top = max(y, WATER) + 1.3;
          if (d > 0.02 && !p.hits(gx, gz, WATER - 0.5, 0.16, y + 0.5 - WATER) && !covered(gx, gz, WATER - 0.4, top) && !covered(p.x, p.z, WATER - 0.4, WATER + 0.9)) return { a, edge: { x: ex, y, z: ez }, grip: { x: gx, z: gz }, to: { x, y, z } };
        }
        y -= 0.02;
      }
    }
    return null;
  };
  const climb = (p) => {
    const { a, edge, grip, to } = out, facing = a, spot = (q, y) => ({ x: q.x, y, z: q.z, facing });
    const move = (name, from, to, extra) => ({ name, from, to, seconds: MOVES[name].seconds, edge, ...extra });
    const from = spot(p, p.feet), end = spot(to, to.y), via = spot(grip, edge.y + 0.04), low = spot(grip, max(p.feet, edge.y - 2)), rise = edge.y - low.y;
    p.moves = [
      { ...move("catch", from, low), seconds: 0.2 + 0.22 * max(0, low.y - from.y) },
      rise <= 1.4 ? move("climb", low, end, { via }) : move("pull", low, end, { via })
    ];
    p.elapsed = 0;
    p.heading = facing;
    leave(p);
    p.heard.push("out");
    splash.burst(p.x, p.z, 0.6);
  };
  const leave = (p) => {
    p.mode = null;
    s = out = null;
    tell = 0;
  };
  const dive = (p) => {
    if (s.gasp || ground(p, p.x, p.z) > FLOAT - 0.4) return;
    if (!s.down) p.heard.push("dive");
    s.down = true;
    s.sink = 0.7;
    tell = min(tell, 3);
  };

  const fly = (p, dt) => {
    const { x, z } = p, q = s.go.at(s.t += dt);
    Object.assign(p, { x: q.x, z: q.z, feet: q.y });
    if (q.y + (s.go.head ? 0.4 : 0.1) < WATER && !s.wet) {
      s.wet = true;
      p.heard.push("splash");
      splash.burst(q.x, q.z, 1.5);
      splash.ripple(q.x, q.z, 0.9);
    }
    if (q.y < WATER - 0.7 || s.t > s.go.first && ground(p, q.x, q.z) > q.y) {
      Object.assign(s, { vx: sin(s.go.a) * s.go.u, vz: cos(s.go.a) * s.go.u, vy: s.go.head ? -1.4 : -2.2, go: null });
    }
    return hypot(p.x - x, p.z - z);
  };
  const step = (p, { x, z, dx, dz, run, up, down }, dt) => {
    if (dt <= 0) return 0;
    offered = !!p.offer;
    if (s.go) return fly(p, dt);
    if (down) dive(p);
    if (up && s.down) s.down = false;
    else if (up) s.wish = 0.5;
    s.wish -= dt;
    if (s.wish > 0 && out && !s.down) {
      climb(p);
      return p.advance(dt, 0, 0, false, null);
    }
    const push = min(1, hypot(x, z)), along = hypot(dx, dz) || 1, speed = swimSpeed(s, run) * push, head = s.down && z > 0 ? p.pitch : 0;
    const held = p.keys.has("KeyC") || navigator.getGamepads?.()?.find?.((g) => g?.mapping === "standard")?.buttons[1]?.pressed;
    const k = min(1, dt * 3.2);
    s.vx += (dx / along * speed * cos(head) - s.vx) * k;
    s.vz += (dz / along * speed * cos(head) - s.vz) * k;
    s.sink = max(0, s.sink - dt);
    const bed = ground(p, p.x, p.z), idle = hypot(s.vx, s.vz) < 0.5;
    const want = s.down ? held || s.sink ? -SWIM.descend : idle && p.feet < bed - 0.3 ? 0.8 : sin(head) * speed : max(-0.4, min(SWIM.rise, (FLOAT - p.feet) * 4));
    s.vy += (want - s.vy) * min(1, dt * 4);
    if (push > 0.05) p.heading = atan2(dx, dz);

    const lo = (q) => max(q + 0.95, BED), hi = (q) => q + 1.55, stuck = solid(p, p.x, p.z, lo(p.feet), hi(p.feet)), wedged = stuck && solid(p, p.x, p.z, lo(p.feet), hi(p.feet), 0.16), pace = hypot(s.vx, s.vz), a = atan2(s.vx, s.vz), { x: x0, z: z0 } = p;
    const fits = (nx, nz, y) => inside(nx, nz) && (wedged || !solid(p, nx, nz, lo(y), hi(y), stuck ? 0.16 : 0.26)) && (ground(p, nx, nz) < y + 0.95 || !s.down && ground(p, nx, nz) >= SHALLOW && p.footing(nx, nz, ground(p, nx, nz)) && !p.hits(nx, nz, ground(p, nx, nz)));
    if (pace > 0.02) for (const t of [0, 0.5, -0.5, 1, -1, 1.35, -1.35]) {
      const [nx, nz] = ahead(p, a + t, pace * cos(t) * dt);
      if (!fits(nx, nz, p.feet)) continue;
      p.x = nx;
      p.z = nz;
      break;
    }
    const base = ground(p, p.x, p.z), feet = min(s.down ? UNDER + 0.25 : max(FLOAT, p.feet), max(base - (idle && p.feet >= base - 0.31 ? 0.3 : 0.93), p.feet + s.vy * dt));
    if (stuck || !solid(p, p.x, p.z, lo(feet), hi(feet))) p.feet = feet;
    else {
      s.vy = 0;
      search: for (let d = 0.4; !s.down && d < 6; d += 0.4) for (let n = 0; n < 12; n++) {
        const t = n * PI / 6, [nx, nz] = ahead(p, t, d);
        if (solid(p, nx, nz, lo(p.feet), WATER + 0.3)) continue;
        s.vx += sin(t) * dt * 6;
        s.vz += cos(t) * dt * 6;
        break search;
      }
    }
    if (s.down && !s.sink && !held && head > 0.12 && p.feet >= UNDER + 0.2) s.down = false;
    if (!s.down && base >= SHALLOW && p.footing(p.x, p.z, base) && !p.hits(p.x, p.z, base)) {
      p.feet = base;
      leave(p);
      return hypot(p.x - x0, p.z - z0);
    }

    const wet = p.feet < FLOAT - 0.2, breath = s.breath, tired = s.gasp;
    breathe(s, dt, s.down);
    if (s.gasp > tired) s.down = false;
    if (wet && !s.under) s.breath = min(s.breath, breath);
    if (s.wasWet && !wet) {
      p.heard.push(s.breath < 5 || s.gasp ? "gasp" : "surface");
      splash.ripple(p.x, p.z, 0.6);
    }
    s.wasWet = wet;
    const moved = hypot(p.x - x0, p.z - z0), rate = moved / dt;
    const before = s.stroke;
    s.fast = !!run && !s.down;
    s.stroke += dt * (rate > 0.4 ? s.fast ? 5.6 : 3.6 : 2);
    if (Math.floor(before / PI) !== Math.floor(s.stroke / PI)) {
      if (rate > 0.4) p.heard.push(s.down ? "kick" : "stroke");
      if (!wet) splash.ripple(...ahead(p, p.heading, rate > 0.4 ? 0.5 : 0), rate > 0.4 ? s.fast ? 0.38 : 0.3 : 0.22);
    }
    return moved;
  };
  const pose = (p, dt) => {
    if (!s) return;
    if (s.go && !s.go.head) {
      p.hero.act("fall", min(1, 0.15 + s.t * 0.9), null);
      return;
    }
    if (s.go) return p.hero.swim({ kind: "plunge", t: min(1, s.t / (s.go.first + 0.45)) }, dt);
    const pace = hypot(s.vx, s.vz), climbing = -atan2(s.vy, max(0.5, pace));
    p.hero.swim({ kind: pace < 0.5 && !(s.down && s.vy < -0.6) ? s.down ? "hover" : "tread" : s.fast ? "crawl" : "breast", phase: s.stroke, tip: s.down ? max(-0.9, min(1.1, climbing)) : 0, high: s.down ? 0 : 0.1 }, dt);
  };
  const mode = { name: "swim", step, pose, get under() {
    return !!s?.down || !!s && !s.go && s.wasWet;
  } };

  const update = (p, cam, dt) => {
    splash.step(dt);
    const on = p.mode === mode, wet = on && cam.position.y < WATER;
    if (wet !== sunk) {
      sunk = p.sunk = wet;
      below.group.visible = wet;
      window.__off[wet ? "add" : "delete"]("water");
      window.__off[wet ? "add" : "delete"]("deck");
      for (const k in clear) if (wet) G[k].value[G[k].value.isColor ? "setRGB" : "set"](...dim[k]);
      else G[k].value.copy(clear[k]);
    }
    if (wet) below.move(cam.position.x, cam.position.z);
    const next = on ? "Dive" : "Drop";
    if (next !== label) $("down").textContent = say(label = next);
    $("up").style.visibility = on && !s.go && !offered && !out && !s.down ? "hidden" : "";
    tell = max(0, tell - dt);
    if (!on) return bar(1, "");
    const pad = [...navigator.getGamepads?.() ?? []].some((g) => g?.mapping === "standard");
    bar(s.breath / SWIM.breath, !tell || matchMedia("(pointer:coarse)").matches ? "" : say(pad ? "B dives, A comes up or climbs out" : "C dives, Space comes up or climbs out, Shift swims faster"));
    if (s.go) return;
    if (s.down) {
      out = null;
      p.offer = { text: say("Swim up"), label: "Surface", go: () => s && (s.down = false) };
      return;
    }
    if ((look -= dt) < 0) {
      look = 0.12;
      out = p.feet > FLOAT - 0.3 ? edgeNear(p) : null;
    }
    if (out && !p.offer) p.offer = { text: say("Climb out"), label: "Climb", go: () => out && climb(p) };
  };
  return { groups: [deep, spray], see: [deep, spray], enter, update };
}
