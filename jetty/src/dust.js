import * as THREE from "three";
import { COMMON, G } from "./shading.js";
const { random, min, max } = Math, N = 110;

export function dust(S, scene) {
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), look = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.index = quad.index;
  g.attributes = { ...quad.attributes, aAt: at, aLook: look };
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: G,
    vertexShader: "attribute vec4 aAt, aLook; varying vec2 vQ; varying vec4 vL; varying vec3 vP; void main(){ vQ=position.xy; vL=aLook; vec4 p=modelViewMatrix*vec4(aAt.xyz,1.); float a=aLook.z*6.28, c=cos(a), s=sin(a); p.xy+=mat2(c,s,-s,c)*position.xy*aAt.w; vP=aAt.xyz; gl_Position=projectionMatrix*p; }",
    fragmentShader: `varying vec2 vQ; varying vec4 vL; varying vec3 vP; uniform sampler2D uNoise; uniform float uClear; ${COMMON}
void main(){ float r=length(vQ), n=texture2D(uNoise,vQ*.16+vL.zz).r, wet=vL.y; float a=mix(smoothstep(1.,.15,r+(n-.5)*.7),smoothstep(1.,.55,r),wet)*vL.x; if(a<.004) discard;
 vec3 c=mix(mix(uFogC*.42,vec3(.95,.76,.55),uClear),mix(uFogC*.9,vec3(1.5,1.6,1.65),uClear),wet); float l=length(vP-cameraPosition); c=mix(fogTint((vP-cameraPosition)/l),c,exp(-fogTau(uFogCamY,vP.y,l))); gl_FragColor=vec4(c,a); }` }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  S.hideInDeck.push(mesh);
  S.hideInWater.push(mesh);
  const live = [];
  const puff = (x, y, z, n = 3, { vx = 0, vz = 0, size = 0.16, wet = 0, up = 0.7 } = {}) => {
    for (let i = 0; i < n && live.length < N; i++) live.push({ x: x + (random() - 0.5) * 0.24, y: y + 0.04, z: z + (random() - 0.5) * 0.24, vx: vx + (random() - 0.5) * 1.1, vy: up * (0.4 + random()), vz: vz + (random() - 0.5) * 1.1, s: size * (0.6 + random() * 0.8), t: 0, life: wet ? 0.35 + random() * 0.3 : 0.7 + random() * 0.8, wet, a: random() });
  };
  const step = (dt) => {
    if (!live.length) return mesh.visible = false;
    for (let i = live.length; i--;) {
      const p = live[i], drag = Math.exp(-dt * (p.wet ? 0.6 : 2.6));
      if ((p.t += dt) > p.life) {
        live.splice(i, 1);
        continue;
      }
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.wet ? p.vy - 9.8 * dt : p.vy * drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
    live.forEach((p, i) => {
      const k = p.t / p.life;
      at.setXYZW(i, p.x, p.y, p.z, p.wet ? p.s * 0.22 : p.s * (0.5 + 2.4 * Math.sqrt(k)));
      look.setXYZW(i, (p.wet ? 0.7 : 0.42) * min(1, k * 9) * (1 - k) ** 1.3, p.wet, p.a + k * 0.12, 0);
    });
    g.instanceCount = live.length;
    at.needsUpdate = look.needsUpdate = mesh.visible = true;
  };
  return { puff, step, mesh };
}
