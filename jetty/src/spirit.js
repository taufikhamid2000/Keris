import * as THREE from "three";
import { armed, hear, real } from "./foes.js";
import { say } from "./words.js";
const { sin, max } = Math, v = new THREE.Vector3();
const CALLED = 10, ENDING = 2;
export const BLOCKS = 3;

export function halo() {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHot: { value: 0 } },
    vertexShader: "varying vec2 vAt; void main(){ vAt = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uHot; varying vec2 vAt; void main(){ float d = max(0., 1. - length(vAt)); gl_FragColor = vec4(vec3(1.5, .8, .2) * uHot * (d * d * .7 + pow(d, 8.) * 2.), 1.); }" }));
  o.visible = false;
  o.renderOrder = 9;
  return o;
}

export function summon(s) {
  const { foes } = s;
  if (s.h.mode !== s.mode || s.down || s.power || s.clean < BLOCKS || !foes.some(real)) return;
  s.clean = 0;
  s.power = CALLED;
  for (const f of foes) if (real(f) && /^(wind|ward)$/.test(f.st)) f.st = "near", f.t = 0;
  hear(s, "gong");
}

export function wane(s, dt) {
  if (!s.power) return;
  const was = s.power;
  s.power = max(0, s.power - dt);
  if (was > ENDING && s.power <= ENDING) hear(s, "sheathed");
  if (!s.power) for (const f of s.foes) f.cd = max(f.cd, 0.5);
}

export function haunt(s, cam) {
  const { belt } = s, lit = s.h.mode === s.mode && !s.down, late = s.power > 0 && s.power <= ENDING;
  s.spirit.classList.toggle("on", s.power > 0);
  s.spirit.classList.toggle("ending", late);
  if (s.power) {
    const left = `${say("Ancestor")} · ${Math.ceil(s.power)}`, [name, bar] = s.spirit.children;
    if (name.textContent !== left) name.textContent = left;
    bar.firstElementChild.style.transform = `scaleX(${s.power / CALLED})`;
  }
  const at = armed(s) ? belt.palm : belt.hip;
  s.glow.visible = lit && !!at && (s.power > 0 || s.clean >= BLOCKS);
  if (!s.glow.visible) return;
  at.getWorldPosition(s.glow.position);
  s.glow.position.addScaledVector(v.subVectors(cam.position, s.glow.position).normalize(), 0.3);
  s.glow.quaternion.copy(cam.quaternion);
  s.glow.material.uniforms.uHot.value = late ? 0.3 + 0.7 * +(s.power * 5 % 2 > 1) : s.power ? 1 : 0.6 + 0.2 * sin(s.clock * 5);
}
