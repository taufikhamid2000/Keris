import * as THREE from "three";
import { air } from "./hours.js";
import { lift } from "./lift.js";
import { murk, RIVER, shoreline, ss, WATER } from "./map.js";
import { G } from "./shading.js";
const { atan2, cos, hypot, min, sin } = Math, COUNT = 44, SPAN = 84, STRAIT = 0.8, STREAM = 0.6;

export function flow(x, z) {
  const river = murk(x, z), open = STRAIT * ss(22, 100, -shoreline(x, z)) * (1 - river), way = 0.22 * sin(x / 210 + z / 160);
  let u = -cos(way) * open, v = sin(way) * open;
  if (river > 0) {
    RIVER.far(x, z, 110);
    const a = RIVER.spot(RIVER.at)[2];
    u -= sin(a) * river * STREAM;
    v -= cos(a) * river * STREAM;
  }
  return [u, v];
}

export async function loadCurrent({ S }) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), seen = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage), tone = { value: 1 };
  g.setAttribute("seen", seen);
  const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tone }, vertexShader: "attribute float seen; varying float vA; varying vec2 vU; void main(){ vA=seen; vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }", fragmentShader: "uniform float tone; varying float vA; varying vec2 vU; void main(){ float w=1.-smoothstep(.2,1.,abs(vU.x+.35*sin(vU.y*3.))); gl_FragColor=vec4(vec3(.82,.93,.95)*tone,vA*w*(1.-vU.y*vU.y)); }" }), COUNT);
  Object.assign(mesh, { visible: false, frustumCulled: false, renderOrder: 3 });
  mesh.userData.own = true;
  S.hideInDeck.push(mesh);
  S.hideInWater.push(mesh);
  S.thin?.base.push(mesh);
  const list = Array.from({ length: COUNT }, () => ({ x: 1e6, z: 1e6, t: 0, long: 1, u: 0, v: 0 })), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3();
  const drop = (o, cam) => {
    o.x = cam.position.x + (Math.random() - 0.5) * SPAN;
    o.z = cam.position.z + (Math.random() - 0.5) * SPAN;
    o.t = 0;
    o.long = 4 + Math.random() * 4;
    [o.u, o.v] = flow(o.x, o.z);
  };
  return {
    groups: [mesh],
    see: [mesh],
    current: { flow, mesh, list },
    update(h, cam, dt) {
      const afloat = /^(helm|row|swim)$/.test(h.mode?.name) && G.uSwell.value > 0;
      mesh.visible = afloat && !h.mode.under;
      if (!mesh.visible) return;
      tone.value = 0.12 + 0.88 * min(1, air.sky);
      list.forEach((o, i) => {
        if ((o.t += dt) > o.long || hypot(o.x - cam.position.x, o.z - cam.position.z) > SPAN) drop(o, cam), o.t = dt ? 0 : o.long * i / COUNT;
        const k = hypot(o.u, o.v);
        o.x += o.u * dt * 2.4;
        o.z += o.v * dt * 2.4;
        seen.setX(i, 0.34 * sin(Math.PI * min(1, o.t / o.long)) * ss(0.12, 0.5, k));
        mesh.setMatrixAt(i, m4.compose(at.set(o.x, WATER + lift(o.x, o.z).y + 0.05, o.z), q.setFromAxisAngle(up, atan2(o.u, o.v)), size.set(0.34, 1, 3 + 3 * k)));
      });
      seen.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
