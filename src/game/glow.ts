// Things that give light (flames, lanterns, lit windows, fireflies, the sun's disc) are drawn brighter than white
// when the High look's bloom is on (postfx.ts): past anything the sun can light, so they alone spill a glow round
// themselves. Drawn straight to the screen (Low quality, or the effects turned off) they look as they always did.
import * as THREE from "three";

/** how many times its own colour a light-giving thing is drawn: 1 without bloom. The engine sets it (postfx.ts FX.glow). */
export const GLOW = { value: 1 };

/** Draw an unlit material (MeshBasicMaterial) GLOW times as bright. Returns it. */
export function glowing<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = GLOW;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uGlow;")
      .replace("#include <opaque_fragment>", "outgoingLight *= uGlow;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "glow";
  return m;
}

/** a lit window's colour: as before straight to the screen, deeper and brighter than white under bloom */
export const WINDOW_GLSL = "(uGlow > 1.0 ? vec3(1.6, 0.88, 0.32) : vec3(1.0, 0.72, 0.38))";
