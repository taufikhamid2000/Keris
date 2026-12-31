const { abs, cos, floor, hypot, max, min, sin } = Math, HALF = 43, N = HALF * 2 + 1, ROOM = 0.66;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function approach({ world, land, spec, hero, cam, steed }) {
  const ox = floor(hero.x) - HALF, oz = floor(hero.z) - HALF, shut = new Uint8Array(N * N), cost = new Float64Array(N * N).fill(Infinity), y = new Float32Array(N * N), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N);
  const X = (c) => ox + c % N + 0.5, Z = (c) => oz + floor(c / N) + 0.5, cell = (x, z) => {
    const i = floor(x - ox), j = floor(z - oz);
    return i >= 0 && j >= 0 && i < N && j < N ? j * N + i : -1;
  };
  const mark = (o, x0, x1, z0, z1, hit) => {
    const g = land.soil(o.x, o.z);
    if (o.y0 > g + spec.tall || o.y1 < g + 0.25) return;
    for (let i = max(0, floor(x0 - ROOM - 1.4 - ox)); i <= min(N - 1, floor(x1 + ROOM + 1.4 - ox)); i++) for (let j = max(0, floor(z0 - ROOM - 1.4 - oz)); j <= min(N - 1, floor(z1 + ROOM + 1.4 - oz)); j++) {
      const c = j * N + i, d = hit(X(c), Z(c));
      if (d < ROOM) shut[c] = 2;
      else if (d < ROOM + 0.8) shut[c] ||= 1;
    }
  };
  for (const o of world.circles) if (!steed.circles.includes(o)) mark(o, o.x - o.r, o.x + o.r, o.z - o.r, o.z + o.r, (x, z) => hypot(x - o.x, z - o.z) - o.r);
  for (const o of world.boxes) {
    const r = hypot(o.hx, o.hz), c = cos(o.a), s = sin(o.a);
    mark(o, o.x - r, o.x + r, o.z - r, o.z + r, (x, z) => {
      const u = x - o.x, v = z - o.z, a = max(0, abs(u * c - v * s) - o.hx), b = max(0, abs(u * s + v * c) - o.hz);
      return hypot(a, b);
    });
  }
  const walk = (seed, high) => {
    const queue = [[seed]];
    let n = 0;
    cost[seed] = 0;
    y[seed] = high;
    for (let d = 0; d < queue.length; d++) for (const c of queue[d] ?? []) {
      if (done[c]) continue;
      done[c] = 1;
      n++;
      const i = c % N, j = floor(c / N);
      for (const [a, b] of STEPS) {
        const p = i + a, q = j + b, k = q * N + p;
        if (p < 0 || q < 0 || p >= N || q >= N || done[k] || shut[k] === 2) continue;
        const e = d + (a && b ? 14 : 10) + shut[k] * 6;
        if (e >= cost[k]) continue;
        const h = land.floor(X(k), Z(k), y[c]);
        if (abs(h - y[c]) > 0.55 || !land.clear(X(k), Z(k), h, spec)) continue;
        cost[k] = e;
        from[k] = c;
        y[k] = h;
        (queue[e] ??= []).push(k);
      }
    }
    return n;
  };
  const seeds = [];
  for (let c = 0; c < N * N; c++) {
    const r = hypot(X(c) - hero.x, Z(c) - hero.z);
    if (r < 11 && shut[c] < 2) seeds.push([r, c]);
  }
  seeds.sort((a, b) => a[0] - b[0]);
  let room = 0, tries = 0;
  const own = land.floor(hero.x, hero.z, hero.feet);
  for (const [r, c] of seeds) {
    if (done[c] || tries > 7) continue;
    const g = land.soil(X(c), Z(c)), h = r < 3 && abs(own - hero.feet) < 0.3 ? land.floor(X(c), Z(c), hero.feet) : g;
    if (!land.clear(X(c), Z(c), h, spec)) continue;
    tries++;
    if ((room = walk(c, h)) > 350) break;
  }
  if (room <= 350) return null;
  const e = cam.matrixWorld.elements, fl = hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl, here = cell(steed.x, steed.z);
  let start = here >= 0 && done[here] && abs(y[here] - steed.y) < 0.6 ? here : -1, fresh = start < 0, best = Infinity;
  if (fresh) for (let c = 0; c < N * N; c++) {
    if (!done[c] || shut[c]) continue;
    const u = X(c) - hero.x, v = Z(c) - hero.z, r = hypot(u, v);
    if (r < 25 || r > 41) continue;
    const a = X(c) - cam.position.x, b = Z(c) - cam.position.z, seen = (a * fx + b * fz) / hypot(a, b) > 0.62, score = cost[c] / 10 - r + abs(r - 36) * 0.4 + (seen ? 60 : 0) + hypot(steed.x - X(c), steed.z - Z(c)) * 0.002;
    if (score < best) best = score, start = c;
  }
  if (start < 0) return null;
  const line = [];
  for (let c = start; c >= 0; c = from[c]) line.push(c);
  const sees = (a, b) => {
    const x = X(a), z = Z(a), u = X(b) - x, v = Z(b) - z, n = Math.ceil(hypot(u, v) * 2);
    for (let i = 1; i < n; i++) {
      const c = cell(x + u * i / n, z + v * i / n);
      if (!done[c] || shut[c]) return false;
    }
    return true;
  }, path = [];
  for (let i = 0; i < line.length - 1;) {
    let j = min(line.length - 1, i + 26);
    while (j > i + 1 && !sees(line[i], line[j])) j--;
    path.push([X(line[i = j]), Z(line[j])]);
  }
  while (path.length > 1 && hypot(path.at(-2)[0] - hero.x, path.at(-2)[1] - hero.z) < 2.1) path.pop();
  const end = path.at(-1) ?? [X(start), Z(start)], was = path.at(-2) ?? [X(start), Z(start)], gap = hypot(end[0] - hero.x, end[1] - hero.z);
  if (gap < 2.1) {
    const u = was[0] - end[0], v = was[1] - end[1], l = hypot(u, v) || 1, k = min(l * 0.8, 2.1 - gap);
    path.length = max(0, path.length - 1);
    path.push([end[0] + u / l * k, end[1] + v / l * k]);
  }
  if (!path.length) path.push(fresh ? [X(start), Z(start)] : [steed.x, steed.z]);
  return { path, fresh, x: X(start), z: Z(start), y: y[start] };
}
