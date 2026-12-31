const { PI, round } = Math, deg = (a) => round(-a * 180 / PI);
let box = null, last = {};

const at = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
function draw() {
  box = document.createElement("div");
  box.id = "dial";
  box.innerHTML = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="45" fill="#080c0e94"/>
<circle r="51" fill="none" stroke="#080c0e94" stroke-width="7"/><circle id="hurt" r="51" fill="none" stroke-width="5" stroke-linecap="round" pathLength="100" transform="rotate(-90)"/>
<g id="gust"><path d="M0 0L${at(45, -0.6)}A45 45 0 0 1 ${at(45, 0.6)}Z" fill="#ff6e5038"/><path d="M0-24L-9-44L0-39L9-44Z"/></g>
<path d="M0-21C8-11 8 8 4.5 18H-4.5C-8 8-8-11 0-21Z" fill="#d8b98a"/><path id="yard" d="M-15-1Q0-9 15-1" fill="none" stroke="#fff6e2" stroke-width="4" stroke-linecap="round"/><g id="guns"></g><g id="marks"></g></svg><b hidden></b>`;
  document.body.append(box);
}
const set = (id, name, value) => {
  const k = id + name;
  if (last[k] === value) return;
  last[k] = value;
  box.querySelector("#" + id).setAttribute(name, value);
};

export const shown = () => !!last.on;
export function dial(s) {
  if (!s) {
    if (last.on) box.classList.remove("on"), last.on = false;
    return;
  }
  if (!box) draw();
  if (!last.on) box.classList.add("on"), last.on = true;
  set("gust", "transform", `rotate(${deg(s.off) + 180})`);
  set("gust", "fill", s.pull > 0.55 ? "#8fe6cf" : s.pull > 0.2 ? "#ffd08a" : "#ff7a5a");
  set("yard", "transform", `rotate(${deg(s.trim)}) scale(${(0.35 + 0.65 * round(s.sail * 10) / 10).toFixed(2)} 1)`);
  const k = s.hull ?? 1;
  set("hurt", "stroke-dasharray", `${round(k * 100)} 100`);
  set("hurt", "stroke", s.hull === undefined ? "none" : k > 0.5 ? "#ffd79a" : k > 0.25 ? "#ff9d5a" : "#ff5a42");
  const guns = (s.guns ?? []).map(({ s, i, ready }) => `<circle cx="${s * -31}" cy="${s ? i * 11 - 9 : -32}" r="3.6" fill="${ready ? "#ffd79a" : "#ffffff30"}"/>`).join("");
  if (guns !== last.guns) box.querySelector("#guns").innerHTML = last.guns = guns;
  if (s.pot !== last.pot) {
    const o = box.lastElementChild;
    o.hidden = !s.pot;
    o.textContent = `${s.pot} pitis`;
    if (s.pot > (last.pot ?? 0)) o.getAnimations?.().forEach((a) => a.cancel()), o.animate?.([{ transform: "translateX(-50%) scale(1.5)" }, { transform: "translateX(-50%)" }], 600);
    last.pot = s.pot;
  }
  const marks = (s.marks ?? []).map(({ a, foe, goal }) => `<path d="${goal ? "M0-60L7-52L0-44L-7-52Z" : foe ? "M0-61L8-46L0-50L-8-46Z" : "M0-59L6-47L0-50L-6-47Z"}" transform="rotate(${deg(a)})" fill="${foe ? "#ff4a36" : goal ? "#ffe08a" : "#cfe3ea"}" stroke="#080c0e" stroke-width="1.5"/>`).join("");
  if (marks !== last.marks) box.querySelector("#marks").innerHTML = last.marks = marks;
}
