// Kesan: the High look. The world is drawn into a float picture with its depth, and four touches go over it before it
// reaches the screen:
//  - ambient occlusion: where things crowd together (corners, under eaves and floors, the foot of a wall, between the
//    stilts) a little of the light is gone; worked out from the depth alone, at half size, then smoothed;
//  - bloom: whatever shines past anything the sun can light (flames, lanterns, lit windows, the sun's disc, glints on
//    the water: glow.ts) spills a soft glow round itself;
//  - ink: a thin cool line where something stands in front of something well behind it, fading out with distance;
//  - grading: the tone map the renderer would have done, then warm light and cool shade, a touch more colour and a
//    soft vignette.
// What three drew past its tone map before (the sky, the fog) is handed in through that map's inverse (tone.ts), so it
// comes out as it was; the shadow play is drawn flat, its colours as they are.
// Low quality (phones) never builds any of this and draws straight to the screen as before.
import * as THREE from "three";
import { ACES_GLSL } from "./tone";
import { HAZE_CURVE_GLSL } from "./haze";
import { shareWaterDepth } from "./water";

export const FX = {
  /** how many times its colour a light-giving thing is drawn under bloom (glow.ts) */
  glow: 3,
  /** occlusion: reach (m), how dark, a small lift so flat ground does not shade itself, gone between these distances (m) */
  ao: { radius: 1.4, strength: 0.9, bias: 0.03, fadeFrom: 45, fadeTo: 90, samples: 12 },
  /** bloom: brightness (after exposure) where it starts, softened over `knee`; the sky's own colours start far higher,
   *  so only the sun's disc and the light round it glow; how strong; how many halvings wide it reaches */
  bloom: { threshold: 1.5, knee: 0.4, sky: 5, strength: 0.75, levels: 6 },
  /** ink: the step in depth (a share of the distance) from faint to a full line, how dark, the distances it fades over (m) */
  ink: { from: 0.06, to: 0.3, strength: 0.55, fadeFrom: 25, fadeTo: 75 },
  grade: { saturation: 1.06, warm: [1.035, 1.0, 0.955], cool: [0.955, 0.985, 1.05], vignette: 0.16 },
  /** past this many pixels the world is drawn with 2 samples a pixel instead of 4 (a big, sharp screen needs fewer) */
  bigPicture: 3.6e6,
};

/** What ?fx= turns off: "off" (or 0) everything (to compare before and after), or a list such as -ao,-ink,-bloom,-grade,-clouds,-foam (the water's contact foam). */
export function fxOff(search: string): Set<string> {
  const v = new URLSearchParams(search).get("fx");
  const out = new Set<string>();
  if (v === null) return out;
  if (v === "off" || v === "0" || v === "false") return out.add("all");
  for (const part of v.split(",")) {
    const p = part.trim().replace(/^-/, "");
    if (p) out.add(p);
  }
  return out;
}

/** a fog that never starts (m): nothing is drawn this far out */
const NO_FOG = 1e6;

/** samples a pixel for the world's picture at this size */
export const msaaSamples = (w: number, h: number) => (w * h > FX.bigPicture ? 2 : 4);

/** the bloom's halvings: half the picture, then half of that, while both sides keep at least 4 pixels */
export function bloomSizes(w: number, h: number, levels = FX.bloom.levels): [number, number][] {
  const out: [number, number][] = [];
  let x = w;
  let y = h;
  for (let i = 0; i < levels; i++) {
    x = Math.floor(x / 2);
    y = Math.floor(y / 2);
    if (x < 4 || y < 4) break;
    out.push([x, y]);
  }
  return out;
}

const VERT = `precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const HEAD = `precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 outColor;
`;

/** a full-screen pass */
function pass(frag: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: HEAD + frag,
    uniforms,
    defines,
    depthTest: false,
    depthWrite: false,
  });
}

/** distance from the camera at a depth-texture value, and its reciprocal (straight across a flat face) */
const DEPTH_GLSL = `
uniform vec2 uNearFar;
float invDist(float d) { return (uNearFar.y - d * (uNearFar.y - uNearFar.x)) / (uNearFar.x * uNearFar.y); }
float distAt(float d) { return 1.0 / invDist(d); }
`;

const AO_FRAG = `
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform mat4 uProjInv;
uniform float uScale;
uniform float uRadius;
uniform float uStrength;
uniform float uBias;
uniform vec2 uFade;
vec3 viewAt(vec2 uv) {
  float d = texture(tDepth, uv).x;
  vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
void main() {
  if (texture(tDepth, vUv).x >= 1.0) { outColor = vec4(1.0); return; }
  vec3 P = viewAt(vUv);
  float dist = -P.z;
  // the reach in pixels at this distance: too small to see, or too far to matter, costs nothing
  float rPix = min(uRadius * uScale / dist, 90.0);
  if (dist > uFade.y || rPix < 2.0) { outColor = vec4(1.0); return; }
  // the face's normal from the nearer neighbour on each side, so a silhouette's edge does not bend it
  vec3 pr = viewAt(vUv + vec2(uTexel.x, 0.0));
  vec3 pl = viewAt(vUv - vec2(uTexel.x, 0.0));
  vec3 pu = viewAt(vUv + vec2(0.0, uTexel.y));
  vec3 pd = viewAt(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;
  vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
  vec3 N = normalize(cross(dx, dy));
  if (dot(N, P) > 0.0) N = -N;
  // a spiral of samples round the pixel, turned a different way at each pixel (the blur after evens it out)
  float spin = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float r2 = uRadius * uRadius;
  float sum = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float a = (float(i) + 0.5) / float(SAMPLES);
    float th = spin + a * 7.0 * 6.2831853;
    vec3 v = viewAt(vUv + vec2(cos(th), sin(th)) * (a * rPix) * uTexel) - P;
    float vv = dot(v, v);
    float f = max(r2 - vv, 0.0);
    sum += f * f * f * max((dot(v, N) - uBias) / (vv + 0.01), 0.0);
  }
  float ao = max(0.0, 1.0 - sum * uStrength / (r2 * r2 * r2) * (5.0 / float(SAMPLES)));
  outColor = vec4(mix(ao, 1.0, smoothstep(uFade.x, uFade.y, dist)), 0.0, 0.0, 1.0);
}
`;

const BLUR_FRAG =
  DEPTH_GLSL +
  `
uniform sampler2D tAO;
uniform sampler2D tDepth;
uniform vec2 uStep;
void main() {
  float zc = distAt(texture(tDepth, vUv).x);
  float sum = 0.0;
  float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    vec2 uv = vUv + uStep * float(i);
    float z = distAt(texture(tDepth, uv).x);
    // only from the same surface: a near thing's shade does not run onto the far wall behind it
    float w = exp(-float(i * i) * 0.12) * max(0.0, 1.0 - abs(z - zc) / (0.04 * zc + 0.1));
    sum += texture(tAO, uv).r * w;
    wsum += w;
  }
  outColor = vec4(sum / max(wsum, 1e-4), 0.0, 0.0, 1.0);
}
`;

const BRIGHT_FRAG =
  DEPTH_GLSL +
  `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform float uExposure;
uniform float uThreshold;
uniform float uSky;
uniform float uKnee;
uniform vec3 uFog;
${HAZE_CURVE_GLSL}
void main() {
  vec2 o = uTexel;
  vec3 c = texture(tColor, vUv + vec2(-o.x, -o.y)).rgb + texture(tColor, vUv + vec2(o.x, -o.y)).rgb
    + texture(tColor, vUv + vec2(-o.x, o.y)).rgb + texture(tColor, vUv + vec2(o.x, o.y)).rgb;
  c = min(c * 0.25 * uExposure, vec3(60.0));
  // what the haze has taken (the same curve as the scene's, haze.ts) glows no more than the sky it fades into
  float d = texture(tDepth, vUv).x;
  float t = d >= 1.0 ? uSky : mix(uThreshold, uSky, hazeCurve(distAt(d), uFog.x, uFog.y, uFog.z, 1.0));
  float br = max(c.r, max(c.g, c.b));
  float rq = clamp(br - t + uKnee, 0.0, 2.0 * uKnee);
  rq = rq * rq / (4.0 * uKnee + 1e-5);
  outColor = vec4(c * max(rq, br - t) / max(br, 1e-5), 1.0);
}
`;

const DOWN_FRAG = `
uniform sampler2D tSrc;
uniform vec2 uTexel;
void main() {
  vec2 o = uTexel;
  vec3 c = texture(tSrc, vUv).rgb * 4.0
    + texture(tSrc, vUv + vec2(-o.x, -o.y)).rgb + texture(tSrc, vUv + vec2(o.x, -o.y)).rgb
    + texture(tSrc, vUv + vec2(-o.x, o.y)).rgb + texture(tSrc, vUv + vec2(o.x, o.y)).rgb;
  outColor = vec4(c / 8.0, 1.0);
}
`;

const UP_FRAG = `
uniform sampler2D tLow;
uniform sampler2D tHere;
uniform vec2 uTexel;
void main() {
  vec2 o = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0
    + (texture(tLow, vUv + vec2(o.x, 0.0)).rgb + texture(tLow, vUv - vec2(o.x, 0.0)).rgb
      + texture(tLow, vUv + vec2(0.0, o.y)).rgb + texture(tLow, vUv - vec2(0.0, o.y)).rgb) * 2.0
    + texture(tLow, vUv + o).rgb + texture(tLow, vUv - o).rgb
    + texture(tLow, vUv + vec2(o.x, -o.y)).rgb + texture(tLow, vUv + vec2(-o.x, o.y)).rgb;
  outColor = vec4(texture(tHere, vUv).rgb + s / 16.0, 1.0);
}
`;

const FINAL_FRAG =
  DEPTH_GLSL +
  ACES_GLSL +
  `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform float uExposure;
uniform float uBloom;
uniform float uAO;
uniform float uInk;
uniform vec2 uInkStep;
uniform vec2 uInkFade;
uniform float uInkPx;
uniform float uSat;
uniform vec3 uWarm;
uniform vec3 uCool;
uniform float uVig;
uniform float uAspect;
uniform float uFlat;
float invAt(vec2 uv) { return invDist(texture(tDepth, uv).x); }
vec3 toSrgb(vec3 c) {
  return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  // a little noise hides the steps in the sky's gradients
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  if (uFlat > 0.5) {
    // the shadow play: its flat colours as they are drawn, with no tone, shade, lines or glow
    outColor = vec4(toSrgb(clamp(c, 0.0, 1.0)) + grain, 1.0);
    return;
  }
  float d = texture(tDepth, vUv).x;
  if (d < 1.0) {
#ifdef AO
    c *= mix(1.0, texture(tAO, vUv).r, uAO);
#endif
#ifdef INK
    // 1/distance runs straight across a flat face, so its second difference is nought there and large where a near
    // thing stands before a far one; the line goes on the near side
    float w = invDist(d);
    vec2 o = uTexel * uInkPx;
    float lap = invAt(vUv + vec2(o.x, 0.0)) + invAt(vUv - vec2(o.x, 0.0)) + invAt(vUv + vec2(0.0, o.y)) + invAt(vUv - vec2(0.0, o.y)) - 4.0 * w;
    float edge = smoothstep(uInkStep.x, uInkStep.y, -lap / w) * (1.0 - smoothstep(uInkFade.x, uInkFade.y, 1.0 / w));
    c = mix(c, c * vec3(0.22, 0.24, 0.38), edge * uInk);
#endif
  }
  c *= uExposure;
#ifdef BLOOM
  c += texture(tBloom, vUv).rgb * uBloom;
#endif
  c = acesTone(c);
#ifdef GRADE
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= mix(uCool, uWarm, smoothstep(0.05, 0.6, l));
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= 1.0 - uVig * smoothstep(0.35, 1.05, length(q));
#endif
  outColor = vec4(toSrgb(clamp(c, 0.0, 1.0)) + grain, 1.0);
}
`;

function target(w: number, h: number, opts: THREE.RenderTargetOptions = {}) {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...opts });
}

export class PostFX {
  private w = 0;
  private h = 0;
  private world: THREE.WebGLRenderTarget;
  private aoA: THREE.WebGLRenderTarget;
  private aoB: THREE.WebGLRenderTarget;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  private tri: THREE.Mesh;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private aoMat: THREE.RawShaderMaterial;
  private blurMat: THREE.RawShaderMaterial;
  private brightMat: THREE.RawShaderMaterial;
  private downMat: THREE.RawShaderMaterial;
  private upMat: THREE.RawShaderMaterial;
  private finalMat: THREE.RawShaderMaterial;
  readonly ao: boolean;
  readonly bloom: boolean;
  readonly ink: boolean;
  /** the water may read this look's depth next frame (not where the GPU draws samples straight into it: it would read what it writes) */
  private shareDepth: boolean;
  /** the last frame's draws for the world itself (shadows included), without the look's own passes */
  sceneCalls = 0;

  /** The High look, or null where the GPU cannot draw into a float picture. */
  static make(renderer: THREE.WebGLRenderer, off: Set<string>): PostFX | null {
    const ext = renderer.extensions;
    if (!ext.has("EXT_color_buffer_float") && !ext.has("EXT_color_buffer_half_float")) return null;
    return new PostFX(renderer, off);
  }

  private constructor(
    private renderer: THREE.WebGLRenderer,
    off: Set<string>,
  ) {
    this.ao = !off.has("ao");
    this.bloom = !off.has("bloom");
    this.ink = !off.has("ink");
    this.shareDepth = !off.has("foam") && !renderer.extensions.has("WEBGL_multisampled_render_to_texture");
    // one frame is many draws now: count them all, not just the last (debug.ts reports the calls)
    renderer.info.autoReset = false;
    this.world = this.worldTarget(1, 1, 4);
    this.aoA = target(1, 1, { type: THREE.UnsignedByteType, format: THREE.RedFormat });
    this.aoB = target(1, 1, { type: THREE.UnsignedByteType, format: THREE.RedFormat });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    this.tri = new THREE.Mesh(g);
    this.tri.frustumCulled = false;
    const A = FX.ao;
    this.aoMat = pass(
      AO_FRAG,
      {
        tDepth: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uProjInv: { value: new THREE.Matrix4() },
        uScale: { value: 1 },
        uRadius: { value: A.radius },
        uStrength: { value: A.strength },
        uBias: { value: A.bias },
        uFade: { value: new THREE.Vector2(A.fadeFrom, A.fadeTo) },
      },
      { SAMPLES: A.samples },
    );
    this.blurMat = pass(BLUR_FRAG, { tAO: { value: null }, tDepth: { value: null }, uStep: { value: new THREE.Vector2() }, uNearFar: { value: new THREE.Vector2(0.1, 400) } });
    const B = FX.bloom;
    this.brightMat = pass(BRIGHT_FRAG, {
      tColor: { value: null },
      tDepth: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uNearFar: { value: new THREE.Vector2(0.1, 400) },
      uExposure: { value: 1 },
      uThreshold: { value: B.threshold },
      uSky: { value: B.sky },
      uKnee: { value: B.knee },
      uFog: { value: new THREE.Vector3(NO_FOG, NO_FOG * 2, 0) },
    });
    this.downMat = pass(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.upMat = pass(UP_FRAG, { tLow: { value: null }, tHere: { value: null }, uTexel: { value: new THREE.Vector2() } });
    const I = FX.ink;
    const G = FX.grade;
    const defines: Record<string, number> = {};
    if (this.ao) defines.AO = 1;
    if (this.ink) defines.INK = 1;
    if (this.bloom) defines.BLOOM = 1;
    if (!off.has("grade")) defines.GRADE = 1;
    this.finalMat = pass(
      FINAL_FRAG,
      {
        tColor: { value: null },
        tDepth: { value: null },
        tAO: { value: null },
        tBloom: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uNearFar: { value: new THREE.Vector2(0.1, 400) },
        uExposure: { value: 1 },
        uBloom: { value: 0 },
        uAO: { value: 1 },
        uInk: { value: I.strength },
        uInkStep: { value: new THREE.Vector2(I.from, I.to) },
        uInkFade: { value: new THREE.Vector2(I.fadeFrom, I.fadeTo) },
        uInkPx: { value: 1 },
        uSat: { value: G.saturation },
        uWarm: { value: new THREE.Vector3(...G.warm) },
        uCool: { value: new THREE.Vector3(...G.cool) },
        uVig: { value: G.vignette },
        uAspect: { value: 1 },
        uFlat: { value: 0 },
      },
      defines,
    );
  }

  private worldTarget(w: number, h: number, samples: number) {
    return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h) });
  }

  /** the drawing buffer's size, in device pixels */
  setSize(w: number, h: number) {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    const samples = msaaSamples(w, h);
    if (samples !== this.world.samples) {
      this.world.depthTexture?.dispose();
      this.world.dispose();
      this.world = this.worldTarget(w, h, samples);
    } else this.world.setSize(w, h);
    const hw = Math.max(1, Math.floor(w / 2));
    const hh = Math.max(1, Math.floor(h / 2));
    this.aoA.setSize(hw, hh);
    this.aoB.setSize(hw, hh);
    for (const t of [...this.down, ...this.up]) t.dispose();
    const sizes = bloomSizes(w, h);
    this.down = sizes.map(([x, y]) => target(x, y));
    this.up = sizes.slice(0, -1).map(([x, y]) => target(x, y));
    // a line two pixels wide on a sharp screen, so it reads the same size
    this.finalMat.uniforms.uInkPx.value = window.devicePixelRatio >= 1.5 ? 2 : 1;
  }

  private draw(m: THREE.Material, to: THREE.WebGLRenderTarget | null) {
    this.tri.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.tri, this.cam);
  }

  /**
   * Draw the world with the High look. `exposure` is the tone map's (the renderer's toneMappingExposure); `eagle`:
   * Mata Helang is on; `flat`: the shadow play, drawn as it is; `fog`: the scene's fog and its haze amount (haze.ts), whose far reaches bloom
   * like the sky.
   */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, o: { exposure: number; eagle?: boolean; flat?: boolean; fog?: { near: number; far: number; amount: number } | null }) {
    const { exposure, eagle = false, flat = false, fog = null } = o;
    const r = this.renderer;
    r.info.reset();
    r.setRenderTarget(this.world);
    r.render(scene, camera);
    this.sceneCalls = r.info.render.calls;
    const depth = this.world.depthTexture;
    // the water lays foam where it touches things from this depth, next frame (water.ts)
    shareWaterDepth(flat || !this.shareDepth ? null : depth, camera);
    const color = this.world.texture;
    const near = camera.near;
    const far = camera.far;
    const texel = (t: THREE.WebGLRenderTarget, v: THREE.Vector2) => v.set(1 / t.width, 1 / t.height);

    if (this.ao && !flat) {
      const u = this.aoMat.uniforms;
      u.tDepth.value = depth;
      texel(this.world, u.uTexel.value);
      u.uProjInv.value.copy(camera.projectionMatrixInverse);
      // pixels a metre spans one metre away
      u.uScale.value = camera.projectionMatrix.elements[5] * this.h * 0.5;
      this.draw(this.aoMat, this.aoA);
      const b = this.blurMat.uniforms;
      b.tDepth.value = depth;
      b.uNearFar.value.set(near, far);
      b.tAO.value = this.aoA.texture;
      b.uStep.value.set(1 / this.aoA.width, 0);
      this.draw(this.blurMat, this.aoB);
      b.tAO.value = this.aoB.texture;
      b.uStep.value.set(0, 1 / this.aoA.height);
      this.draw(this.blurMat, this.aoA);
    }

    const n = flat ? 0 : this.down.length;
    if (this.bloom && n > 0) {
      const u = this.brightMat.uniforms;
      u.tColor.value = color;
      u.tDepth.value = depth;
      texel(this.world, u.uTexel.value);
      u.uNearFar.value.set(near, far);
      u.uExposure.value = exposure;
      if (fog) u.uFog.value.set(fog.near, Math.max(fog.far, fog.near + 1e-3), fog.amount);
      else u.uFog.value.set(NO_FOG, NO_FOG * 2, 0);
      this.draw(this.brightMat, this.down[0]);
      const d = this.downMat.uniforms;
      for (let i = 1; i < n; i++) {
        d.tSrc.value = this.down[i - 1].texture;
        texel(this.down[i - 1], d.uTexel.value);
        this.draw(this.downMat, this.down[i]);
      }
      const p = this.upMat.uniforms;
      for (let i = n - 2; i >= 0; i--) {
        const low = i === n - 2 ? this.down[n - 1] : this.up[i + 1];
        p.tLow.value = low.texture;
        p.tHere.value = this.down[i].texture;
        texel(low, p.uTexel.value);
        this.draw(this.upMat, this.up[i]);
      }
    }

    const f = this.finalMat.uniforms;
    f.tColor.value = color;
    f.tDepth.value = depth;
    f.tAO.value = this.aoA.texture;
    f.tBloom.value = n > 1 ? this.up[0].texture : n === 1 ? this.down[0].texture : null;
    texel(this.world, f.uTexel.value);
    f.uNearFar.value.set(near, far);
    f.uExposure.value = exposure;
    f.uBloom.value = n > 0 ? FX.bloom.strength / n : 0;
    // Mata Helang has its own way of showing what matters: the lines step back for it
    f.uInk.value = FX.ink.strength * (eagle ? 0.5 : 1);
    f.uAspect.value = this.w / this.h;
    f.uFlat.value = flat ? 1 : 0;
    this.draw(this.finalMat, null);
  }

  dispose() {
    shareWaterDepth(null, new THREE.PerspectiveCamera());
    this.renderer.info.autoReset = true;
    this.world.depthTexture?.dispose();
    this.world.dispose();
    this.aoA.dispose();
    this.aoB.dispose();
    for (const t of [...this.down, ...this.up]) t.dispose();
    this.tri.geometry.dispose();
    for (const m of [this.aoMat, this.blurMat, this.brightMat, this.downMat, this.upMat, this.finalMat]) m.dispose();
  }
}
