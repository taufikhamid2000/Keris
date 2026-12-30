const { hypot, max, min } = Math;
const MUSCLE = { upperarm: 0.0195, lowerarm: 0.0091, forearm_twist: 0.0078, clavicle: 0.0169, spine_03: 0.0195, spine_02: 0.0065, thigh: 0.0169, calf: 0.0117, neck_01: 0.0065 };
const FAT = { thigh: 0.022, upperarm: 0.012, neck_01: 0.01, lowerarm: 0.005 }, belly = (y) => 0.016 + 0.05 * Math.exp(-(((y - 1) / 0.17) ** 2));
const of = (table, name) => table[name] ?? table[name.replace(/_[lr]$/, "")] ?? 0;

function smooth(P, N) {
  const sums = new Map(), key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, out = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const s = sums.get(key(i)) ?? sums.set(key(i), [0, 0, 0]).get(key(i));
    s[0] += N.getX(i);
    s[1] += N.getY(i);
    s[2] += N.getZ(i);
  }
  for (let i = 0; i < P.count; i++) {
    const s = sums.get(key(i)), l = hypot(...s) || 1;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = s[c] / l;
  }
  return out;
}

export function sculptor(man, alone) {
  const parts = man.meshes.filter((m) => m.isSkinnedMesh && !/^(keris|eyes|brows)/.test(m.name)).map((m) => {
    if (!alone) m.geometry = m.geometry.clone();
    const { position: P, normal: N, skinIndex: J, skinWeight: W } = m.geometry.attributes, names = m.skeleton.bones.map((b) => b.name), base = P.array.slice(), out = smooth(P, N), grow = new Float32Array(P.count), wide = new Float32Array(P.count), over = /^skin/.test(m.name) ? 1 : /^gear/.test(m.name) ? 1.25 : 1.12;
    for (let i = 0; i < P.count; i++) {
      const front = 0.55 + 0.75 * max(0, out[i * 3 + 2]);
      for (let k = 0; k < 4; k++) {
        const w = W.getComponent(i, k), n = names[J.getComponent(i, k)];
        if (!w || !n) continue;
        grow[i] += w * of(MUSCLE, n) * over;
        wide[i] += w * over * (/spine|pelvis/.test(n) ? belly(P.getY(i)) * front : of(FAT, n));
      }
    }
    return { P, base, out, grow, wide };
  });
  let was = "0,0";
  return (muscle, fat) => {
    const a = max(-0.6, min(1.2, muscle)), b = max(-0.5, min(1.2, fat)), key = `${a.toFixed(2)},${b.toFixed(2)}`;
    if (key === was) return;
    was = key;
    for (const { P, base, out, grow, wide } of parts) {
      for (let i = 0; i < P.count; i++) {
        const d = grow[i] * a + wide[i] * b;
        P.setXYZ(i, base[i * 3] + out[i * 3] * d, base[i * 3 + 1] + out[i * 3 + 1] * d * 0.3, base[i * 3 + 2] + out[i * 3 + 2] * d);
      }
      P.needsUpdate = true;
    }
  };
}
