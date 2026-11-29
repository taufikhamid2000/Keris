// Hujan: rain streaks round the camera for the open map's showers (daycycle.ts). One draw call: every drop is a short
// line whose place is worked out on the GPU from a fixed seed, the time and the camera, so the drops stay put in the
// world as you walk (tiled in a BOX-sized block round the camera) and fall at FALL m/s with a little wind slant.
import * as THREE from "three";

const COUNT = 5000;
const BOX = { x: 44, y: 26, z: 44 };
const FALL = 13;
const LENGTH = 0.55;

export class RainView {
  readonly mesh: THREE.LineSegments;
  private mat: THREE.ShaderMaterial;

  constructor() {
    const seeds = new Float32Array(COUNT * 2 * 4);
    for (let i = 0; i < COUNT; i++) {
      const sx = Math.random();
      const sy = Math.random();
      const sz = Math.random();
      // the top and bottom of each streak share a seed; w tells them apart
      seeds.set([sx, sy, sz, 0, sx, sy, sz, 1], i * 8);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 2 * 3), 3));
    geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 4));
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new THREE.Vector3() },
        uAmount: { value: 0 },
        uColor: { value: new THREE.Color(0xb8c4cc) },
      },
      vertexShader: `
attribute vec4 seed;
uniform float uTime;
uniform vec3 uCam;
uniform float uAmount;
varying float vA;
void main() {
  vec3 box = vec3(${BOX.x.toFixed(1)}, ${BOX.y.toFixed(1)}, ${BOX.z.toFixed(1)});
  vec3 wind = vec3(1.6, -${FALL.toFixed(1)}, 0.7);
  // drops fixed in the world, falling; wrapped into the block round the camera
  vec3 p = seed.xyz * box + wind * uTime;
  p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
  p -= normalize(wind) * ${LENGTH.toFixed(2)} * seed.w;
  // only a share of the drops fall in a light shower
  float on = step(seed.x * 0.999 + seed.z * 0.001, uAmount);
  vA = on * (1.0 - smoothstep(10.0, 22.0, length(p.xz - uCam.xz)));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `
uniform vec3 uColor;
uniform float uAmount;
varying float vA;
void main() {
  if (vA <= 0.0) discard;
  gl_FragColor = vec4(uColor, vA * (0.25 + 0.3 * uAmount));
}`,
    });
    this.mesh = new THREE.LineSegments(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 4;
  }

  /** amount 0..1 (the shower's strength); colour: the fog's, so the streaks sit in the light of the hour */
  update(seconds: number, cam: THREE.Vector3, amount: number, fog: THREE.Color) {
    this.mesh.visible = amount > 0.02;
    if (!this.mesh.visible) return;
    const u = this.mat.uniforms;
    u.uTime.value = seconds % 1000;
    u.uCam.value.copy(cam);
    u.uAmount.value = amount;
    u.uColor.value.copy(fog).lerp(new THREE.Color(0xdfe6ea), 0.55);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }
}
