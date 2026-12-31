import * as THREE from "three";
import { air } from "./hours.js";
import { COMMON, G } from "./shading.js";
const { abs, floor, hypot, max, min } = Math, CELL = 32, NEAR = 44;

export function solids(world) {
  const cells = new Map(), KIND = ["circles", "boxes", "floors", "roofs"], on = Object.fromEntries(KIND.map((k) => [k, new Set()]));
  let last = null, dirty = false, ver = 0;
  const box = (s) => s.x0 !== undefined ? [s.x0, s.x1, s.z0, s.z1] : s.r !== undefined ? [s.x - s.r, s.x + s.r, s.z - s.r, s.z + s.r] : (({ x, z, hx, hz }) => {
    const r = hypot(hx, hz);
    return [x - r, x + r, z - r, z + r];
  })(s);
  const key = (i, j) => i * 4096 + j;
  return {
    add(kind, s) {
      const [x0, x1, z0, z1] = box(s);
      for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++) for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) {
        const k = key(i, j);
        if (!cells.has(k)) cells.set(k, { circles: [], boxes: [], floors: [], roofs: [] });
        cells.get(k)[kind].push(s);
      }
      dirty = true;
      return s;
    },
    get version() {
      return ver;
    },
    update(hero, now) {
      if (last && !dirty && !now && hypot(hero.x - last[0], hero.z - last[1]) < 7) return;
      last = [hero.x, hero.z];
      dirty = false;
      const want = Object.fromEntries(KIND.map((k) => [k, new Set()])), a = floor((hero.x - NEAR) / CELL), b = floor((hero.x + NEAR) / CELL), c = floor((hero.z - NEAR) / CELL), d = floor((hero.z + NEAR) / CELL);
      for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) {
        const q = cells.get(key(i, j));
        if (q) for (const k of KIND) for (const s of q[k]) want[k].add(s);
      }
      let changed = false;
      for (const k of KIND) {
        const was = on[k], to = want[k], more = [...to].filter((s) => !was.has(s)), less = [...was].some((s) => !to.has(s));
        if (!more.length && !less) continue;
        changed = true;
        const swap = (list, pick) => {
          let n = 0;
          for (const s of list) if (!was.has(s) || to.has(s)) list[n++] = s;
          list.length = n;
          for (const s of more) if (!pick || pick(s)) list.push(s);
        };
        swap(world[k]);
        if (k === "circles" || k === "boxes") {
          hero.solids = [...hero.solids];
          swap(hero.solids);
          const top = (s) => !s.closed && (s.r != null ? s.r >= 0.3 : min(s.hx, s.hz) >= 0.18);
          swap(hero.tops, top);
          for (const s of was) if (!to.has(s)) hero.flat.delete(s);
          for (const s of more) if (top(s)) hero.flat.add(s);
        }
        on[k] = to;
      }
      if (changed) hero.stale = 0, world.version = ++ver;
    }
  };
}

export const SUNNY = { value: new THREE.Vector3() }, SHADY = { value: new THREE.Vector3() }, REACH = { value: 5000 };
const LIGHT = { evening: [0.1, 0.36], night: [0.05, 0.1], morning: [1.3, 0.55], day: [2.75, 0.92], sunset: [3.6, 0.5] }, SOFT = { evening: [0.8, 0.95, 1.05], night: [0.7, 0.9, 1.2], morning: [1.05, 0.95, 0.95], day: [0.86, 0.96, 1.12], sunset: [1.05, 0.82, 0.92] };
export function lightFar() {
  const blend = (list) => air.from ? list[air.to].map((v, i) => list[air.from][i] * (1 - air.part) + v * air.part) : list[air.to], [a, b] = blend(LIGHT), t = air.tint;
  SUNNY.value.set(t[0] * a, t[1] * a, t[2] * a);
  SHADY.value.set(...blend(SOFT)).multiplyScalar(b);
}
export function moonlit(group) {
  const list = group.children.map((o) => [o.material.color, o.material.color.clone()]);
  return () => {
    const k = Math.min(1, Math.sqrt((SHADY.value.y + SUNNY.value.y * 0.6) / 2.4));
    for (const [now, day] of list) now.copy(day).multiplyScalar(k);
  };
}
const HIDE = "float away=distance(at.xyz,cameraPosition), gone=step(away,cut)+step(uReach,away);";

export function farHouses(haze) {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, uSunny: SUNNY, uShady: SHADY, uReach: REACH, uCut: { value: 90 }, uFogK: haze }, vertexColors: true,
    vertexShader: `varying vec3 vP,vC,vN; uniform float uCut,uReach;
void main(){ vec4 at=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float cut=uCut; ${HIDE} vec4 w=modelMatrix*instanceMatrix*vec4(position*(1.-min(1.,gone)),1.); vP=w.xyz; vC=color;
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `#define FOG_K uFogK
uniform float uFogK; varying vec3 vP,vC,vN; uniform vec3 uSunny,uShady,uSunDir; ${COMMON}
void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); float s=max(0.,dot(n,normalize(uSunDir))); vec3 c=vC*(uSunny*s+uShady*(.62+.38*n.y)); gl_FragColor=vec4(applyFog(c,vP,cameraPosition,0.),1.); }`,
    side: THREE.DoubleSide
  });
}

export function pictures(renderer, shapes, haze) {
  const W = 128, H = 256, cols = 8, rows = Math.ceil(shapes.length / cols), rt = new THREE.WebGLRenderTarget(W * cols, H * rows, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.anisotropy = 4;
  const ink = new THREE.ShaderMaterial({
    vertexColors: true, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vC,vN; varying float vY; uniform float uTall; void main(){ vC=color.rgb; vN=normal; vY=position.y/uTall; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 vC,vN; varying float vY; void main(){ vec3 n=normalize(vN); float k=(.62+.38*abs(n.y))*mix(.62,1.08,smoothstep(.1,.95,vY)); gl_FragColor=vec4(sqrt(clamp(vC*k,0.,1.)),1.); }",
    uniforms: { uTall: { value: 1 } }
  }), scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(), sizes = [], was = renderer.getRenderTarget(), clear = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(rt);
  renderer.clear();
  shapes.forEach((g, i) => {
    g.computeBoundingBox();
    const b = g.boundingBox, w = max(abs(b.min.x), abs(b.max.x), 0.1) * 1.02, h = b.max.y * 1.01, o = new THREE.Mesh(g, ink);
    o.frustumCulled = false;
    ink.uniforms.uTall.value = h;
    ink.uniformsNeedUpdate = true;
    sizes.push([w * 2, h]);
    Object.assign(eye, { left: -w, right: w, top: h, bottom: 0, near: -60, far: 60 });
    eye.updateProjectionMatrix();
    rt.viewport.set(i % cols * W, floor(i / cols) * H, W, H);
    rt.scissor.copy(rt.viewport);
    rt.scissorTest = true;
    renderer.setRenderTarget(rt);
    scene.add(o);
    renderer.render(scene, eye);
    scene.remove(o);
  });
  rt.scissorTest = false;
  rt.viewport.set(0, 0, W * cols, H * rows);
  renderer.setRenderTarget(was);
  renderer.setClearAlpha(clear);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...G, uSunny: SUNNY, uShady: SHADY, uReach: REACH, uCut: { value: 90 }, uFogK: haze, uPic: { value: rt.texture }, uSize: { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector2(...sizes[i] ?? [1, 1])) }, uGrid: { value: new THREE.Vector2(cols, rows) } },
    vertexShader: `attribute vec4 at; attribute vec4 kind; varying vec3 vP,vT; varying vec2 vU,vS; uniform float uCut,uReach; uniform vec2 uSize[16]; uniform vec2 uGrid;
void main(){ float cut=uCut*(.93+.14*kind.y); ${HIDE} vec2 size=uSize[int(kind.x)]*at.w*(1.-min(1.,gone)); vec3 to=cameraPosition-at.xyz; vec2 f=normalize(to.xz); float up=clamp(to.y/max(length(to),1.),-.2,.75);
 vec3 side=vec3(f.y,0.,-f.x), rise=normalize(vec3(-f.x*up,1.,-f.y*up)); float flip=kind.z>.5?-1.:1.; vec3 w=at.xyz+side*position.x*size.x+rise*position.y*size.y; vP=w; vS=vec2(position.x*2.,position.y); vT=vec3(.78+.44*kind.y,.8+.4*kind.w,.8+.3*kind.y); vU=(vec2(mod(kind.x,uGrid.x),floor(kind.x/uGrid.x))+vec2(position.x*flip+.5,position.y))/uGrid; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `#define FOG_K uFogK
uniform float uFogK; varying vec3 vP,vT; varying vec2 vU,vS; uniform sampler2D uPic; uniform vec3 uSunny,uShady,uSunDir; ${COMMON}
void main(){ vec4 t=texture2D(uPic,vU); vec2 dx=dFdx(vU)*vec2(${W * cols}.,${H * rows}.), dy=dFdy(vU)*vec2(${W * cols}.,${H * rows}.); float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); if(t.a*(1.+mip*.42)<.45) discard; vec3 c=t.rgb/max(t.a,.01); c=c*c*vT;
 vec3 n=normalize(vec3(vS.x*.8,.45+.5*vS.y,.55)), f=normalize(cameraPosition-vP), w=normalize(vec3(f.z,0.,-f.x))*n.x+vec3(0.,n.y,0.)+normalize(vec3(f.x,0.,f.z))*n.z; float s=max(0.,dot(normalize(w),normalize(uSunDir))); gl_FragColor=vec4(applyFog(c*(uSunny*(.18+.82*s)*mix(.55,1.,vS.y)+uShady*mix(.5,1.,vS.y)),vP,cameraPosition,0.),1.); }`,
    side: THREE.DoubleSide
  });
  const corner = new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3), face = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1), all = new THREE.Group();
  return { mat, rt, sizes, all, thin(p) {
    for (const o of all.children) {
      const { few, most } = o.userData, d = o.geometry.boundingSphere.distanceToPoint(p);
      o.geometry.instanceCount = floor(few + (most - few) * (d > 900 ? 0.4 : d > 480 ? 0.62 : 1));
    }
  }, lay(list) {
    const tiles = new Map();
    for (const t of list) {
      const k = floor(t.x / 340) * 64 + floor(t.z / 340);
      tiles.has(k) ? tiles.get(k).push(t) : tiles.set(k, [t]);
    }
    for (const some of tiles.values()) {
      const thick = (t) => /rimba|tualang|buluh/.test(t.kind), mine = [...some.filter((t) => !thick(t)), ...some.filter(thick).sort((a, b) => a.b - b.b)];
      const at = new Float32Array(mine.length * 4), kind = new Float32Array(mine.length * 4), geo = new THREE.InstancedBufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3();
      mine.forEach((t, i) => {
        at.set([t.x, t.y - 0.1, t.z, t.s], i * 4);
        kind.set([t.pic, t.a, t.b > 0.5 ? 1 : 0, t.b], i * 4);
        box.expandByPoint(v.set(t.x, t.y + 8, t.z));
      });
      geo.setAttribute("position", corner);
      geo.setIndex(face);
      geo.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4));
      geo.setAttribute("kind", new THREE.InstancedBufferAttribute(kind, 4));
      geo.instanceCount = mine.length;
      geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      geo.boundingSphere.radius += 24;
      const o = new THREE.Mesh(geo, mat);
      Object.assign(o.userData, { few: some.filter((t) => !thick(t)).length, most: mine.length });
      o.name = "far trees";
      o.matrixAutoUpdate = false;
      all.add(o);
    }
  } };
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
export const seat = (t) => M.compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E.set(t.rx ?? 0, t.yaw, t.rz ?? 0, "YXZ")), S.setScalar(t.s));

export class Crop {
  constructor(group, parts, most, { cast = false, name = "crop" } = {}) {
    this.most = most;
    this.meshes = parts.map(({ geo, mat, dye, cast: c = cast }) => {
      const o = new THREE.InstancedMesh(geo, mat, most);
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
      Object.assign(o, { count: 0, frustumCulled: false, castShadow: c, receiveShadow: true, name });
      o.userData.dye = !!dye;
      group.add(o);
      return o;
    });
  }
  show(list) {
    const n = min(list.length, this.most);
    for (const o of this.meshes) {
      for (let i = 0; i < n; i++) {
        seat(list[i]).toArray(o.instanceMatrix.array, i * 16);
        o.instanceColor.array.set(o.userData.dye && list[i].dye || list[i].c || [1, 1, 1], i * 3);
      }
      o.count = n;
      o.visible = n > 0;
      o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
    }
  }
}
