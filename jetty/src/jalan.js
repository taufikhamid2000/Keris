import { ROADS } from "./map.js";
import { BRIDGE } from "./plan.js";
const { hypot, min } = Math, JOIN = 15, ROUGH = 2.2;
let made = null;

function graph() {
  const nodes = [], links = [], tie = (a, b) => {
    const d = hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
    links[a].push([b, d]);
    links[b].push([a, d]);
  }, add = (x, z, road) => (links.push([]), nodes.push([x, z, road]) - 1);
  ROADS.forEach(({ line: { p, n } }, r) => {
    for (let i = 0, was = -1; i < n; i++) {
      const k = add(p[i * 3], p[i * 3 + 1], r);
      if (was >= 0) tie(was, k);
      was = k;
    }
  });
  const over = [BRIDGE.x0 - 9, BRIDGE.x0 - 1, BRIDGE.x1 + 1, BRIDGE.x1 + 7].map((x) => add(x, BRIDGE.z, -1));
  for (const k of over) nodes[k][3] = true;
  over.forEach((k, i) => i && tie(over[i - 1], k));
  nodes.forEach(([x, z, r], i) => {
    if (i === over[1] || i === over[2]) return;
    for (let j = i + 1; j < nodes.length; j++) if (nodes[j][2] !== r && j !== over[1] && j !== over[2] && hypot(nodes[j][0] - x, nodes[j][1] - z) < JOIN) tie(i, j);
  });
  return { nodes, links };
}

export function route(from, to) {
  const straight = hypot(to[0] - from[0], to[1] - from[1]);
  if (straight < 40) return [to];
  const { nodes, links } = made ??= graph(), cost = nodes.map(([x, z]) => hypot(x - from[0], z - from[1]) * ROUGH), back = nodes.map(() => -1), end = nodes.map(([x, z]) => hypot(x - to[0], z - to[1]) * ROUGH), open = new Set(nodes.keys());
  let best = straight * ROUGH * 1.3, last = -1;
  while (open.size) {
    let k = -1;
    for (const i of open) if (k < 0 || cost[i] < cost[k]) k = i;
    open.delete(k);
    if (cost[k] >= best) break;
    if (cost[k] + end[k] < best) best = cost[k] + end[k], last = k;
    for (const [j, d] of links[k]) if (cost[k] + d < cost[j]) cost[j] = cost[k] + d, back[j] = k;
  }
  const way = [to];
  for (let k = last; k >= 0; k = back[k]) way.unshift(nodes[k][3] ? [nodes[k][0], nodes[k][1], true] : nodes[k].slice(0, 2));
  return way;
}
export function trot(way, at, ahead) {
  while (way.length > 1 && hypot(way[0][0] - at[0], way[0][1] - at[1]) < (way[0][2] ? 2.4 : ahead)) way.shift();
  return way[0];
}
export const length = (way, at) => way.reduce(([d, [x, z]], p) => [d + hypot(p[0] - x, p[1] - z), p], [0, at])[0];
export const near = (way, at) => min(...way.map((p) => hypot(p[0] - at[0], p[1] - at[1])));
