import * as THREE from "three";
import { P } from "./profile.js";
import { COMMON, G } from "./shading.js";
const { exp, random, min, sqrt } = Math;
const KIND = {
  dust: { look: 0, wet: 0, drag: 2.6, fall: 0, life: [0.7, 1.5], size: (k) => 0.5 + 2.4 * sqrt(k), alpha: 0.42 },
  wet: { look: 0, wet: 1, drag: 0.6, fall: 9.8, life: [0.35, 0.65], size: () => 0.22, alpha: 0.7 },
  column: { look: 0, wet: 1, drag: 0.5, fall: 9.8, life: [0.8, 1.4], size: (k) => 0.35 + 0.8 * k, alpha: 0.75 },
  smoke: { look: 1, wet: 0, drag: 1.7, fall: -0.3, life: [1.8, 3.8], size: (k) => 0.5 + 2.1 * sqrt(k), alpha: 0.8 },
  flash: { look: 2, wet: 0, drag: 0, fall: 0, life: [0.07, 0.12], size: (k) => 0.7 + 0.6 * k, alpha: 1 },
  flame: { look: 4, wet: 0, drag: 1.1, fall: -2.2, life: [0.45, 1], size: (k) => 1 - 0.8 * k, alpha: 1 },
  chip: { look: 3, wet: 1, drag: 0.4, fall: 9.8, life: [0.7, 1.3], size: () => 0.16, alpha: 1 }
};

export function dust(S, scene) {
  const N = P.name === "phone" ? 220 : 380, g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), look = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.index = quad.index;
  g.attributes = { ...quad.attributes, aAt: at, aLook: look };
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: G,
    vertexShader: "attribute vec4 aAt, aLook; varying vec2 vQ; varying vec4 vL; varying vec3 vP; void main(){ vQ=position.xy; vL=aLook; vec4 p=modelViewMatrix*vec4(aAt.xyz,1.); float a=aLook.z*6.28, c=cos(a), s=sin(a); p.xy+=mat2(c,s,-s,c)*position.xy*aAt.w; vP=aAt.xyz; gl_Position=projectionMatrix*p; }",
    fragmentShader: `varying vec2 vQ; varying vec4 vL; varying vec3 vP; uniform sampler2D uNoise; uniform float uClear; ${COMMON}
void main(){ float r=length(vQ), n=texture2D(uNoise,vQ*.16+vL.zz).r, wet=vL.y; float a=mix(smoothstep(1.,.15,r+(n-.5)*.7),smoothstep(1.,.55,r),wet)*vL.x; if(a<.004) discard;
 vec3 c=mix(mix(uFogC*.42,vec3(.95,.76,.55),uClear),mix(uFogC*.9,vec3(1.5,1.6,1.65),uClear),wet);
 if(vL.w>3.5) c=mix(vec3(2.6,.3,.02),vec3(4.6,2.1,.3),clamp(1.25-r-n*.6,0.,1.)); else if(vL.w>2.5) c=mix(uFogC*.2+vec3(.03,.018,.01),vec3(.34,.2,.11),uClear); else if(vL.w>1.5) c=mix(vec3(9.,3.6,.9),vec3(7.,5.,2.6),1.-r); else if(vL.w>.5) c=mix(uFogC*.62+.012,vec3(1.25,1.24,1.2),uClear)*(.72+.4*n); float l=length(vP-cameraPosition); c=mix(fogTint((vP-cameraPosition)/l),c,exp(-fogTau(uFogCamY,vP.y,l))); gl_FragColor=vec4(c,a); }` }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  S.hideInDeck.push(mesh);
  S.hideInWater.push(mesh);
  const live = [];
  const puff = (x, y, z, n = 3, { vx = 0, vz = 0, size = 0.16, wet = 0, up = 0.7, kind = wet ? "wet" : "dust", wide = 1 } = {}) => {
    const k = KIND[kind];
    for (let i = 0; i < n && live.length < N; i++) live.push({ k, x: x + (random() - 0.5) * 0.24 * wide, y: y + 0.04, z: z + (random() - 0.5) * 0.24 * wide, vx: vx + (random() - 0.5) * 1.1 * wide, vy: up * (0.4 + random()), vz: vz + (random() - 0.5) * 1.1 * wide, s: size * (0.6 + random() * 0.8), t: 0, life: k.life[0] + random() * (k.life[1] - k.life[0]), a: random() });
  };
  const step = (dt) => {
    if (!live.length) return mesh.visible = false;
    for (let i = live.length; i--;) {
      const p = live[i], drag = exp(-dt * p.k.drag);
      if ((p.t += dt) > p.life) {
        live.splice(i, 1);
        continue;
      }
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.k.fall > 0 ? p.vy - p.k.fall * dt : p.vy * drag - p.k.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
    live.forEach((p, i) => {
      const t = p.t / p.life, { k } = p;
      at.setXYZW(i, p.x, p.y, p.z, p.s * k.size(t));
      look.setXYZW(i, k.look === 2 ? 1 : k.look === 4 ? (1 - t) ** 0.5 : k.alpha * min(1, t * 9) * (1 - t) ** 1.3, k.wet, p.a + t * 0.12, k.look);
    });
    g.instanceCount = live.length;
    at.needsUpdate = look.needsUpdate = mesh.visible = true;
  };
  return { puff, step, mesh };
}
