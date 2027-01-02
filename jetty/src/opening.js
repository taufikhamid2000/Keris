import { say } from "./words.js";

export const startOpening = () => ({ line: 0, wait: 3.6, sparred: false });

function damak(h) {
  const holder = h.parts.find(p => p.heirs)?.heirs.holder ?? h.w.holder;
  return !holder || holder === "damak";
}

function available(h) {
  const law = h.parts.find(p => p.nav);
  return !h.away && damak(h) &&
    !law?.prison?.jailed && !law?.hunted && !(law?.level > 0) && !["fight", "caught", "hand"].includes(h.mode?.name);
}

export function completeBout(h) {
  const m = h.w.opening;
  if (m && !m.sparred && damak(h)) {
    m.sparred = true;
    m.wait = Math.max(m.wait, 10);
  }
}

export function beginVisit(h) {
  const m = h.w.opening;
  if (!m || m.line < 7 || !damak(h) || !h.parts.find(p => p.dinner)?.dinner.done || m.visit?.done) return;
  m.visit ??= {};
  m.visit.active = true;
  h.saveRace?.();
}

export function notice(h, key) {
  const v = h.w.opening?.visit;
  if (!v?.active || v.done || v[key]) return false;
  v[key] = true;
  h.saveVisit?.();
  return true;
}

export function objective(h, teacher) {
  const m = h.w.opening;
  if (!m || m.visit?.done || !available(h)) return null;
  if (m.line >= 7) {
    const next = h.parts.find(p => p.dinner)?.dinner;
    return next ? next.phase ? null : next.goal : { at: [-14.2, -43], line: say("Go home and eat") };
  }
  if (!teacher) return null;
  return { at: [teacher.x, teacher.z], line: say(m.sparred ? "Listen to Pak Damar" : "Spar with Pak Damar") };
}

export function advance(h, folk, think, dt) {
  const m = h.w.opening;
  if (!m || m.line >= 7 || !available(h) || !dt) return false;
  const near = (p, r) => p && !p.gone && Math.hypot(h.x - p.x, h.z - p.z) < r;
  const teacher = h.parts.find(p => p.fight)?.fight.teacher.b;
  if (m.line >= 5 && (!m.sparred || !near(teacher, 8))) return false;
  if ((m.wait -= dt) > 0) return true;
  const dara = folk.list.find(p => p.who === "dara");
  const call = (p, line, seconds = 5) => folk.hail(p.name, say(line), seconds, p);
  m.wait = 5.4;
  switch (m.line++) {
    case 0: think("Whose hands are these?", 3.4); m.wait = 3.8; break;
    case 1:
      if (near(dara, 14)) call(dara, "Damak! Are you asleep on your feet?");
      else m.wait = 0;
      break;
    case 2: think("Damak. My ancestor.", 3.6); m.wait = 4; break;
    case 3: think("The Portuguese take Melaka this year. What happens to him?", 5); break;
    case 4:
      if (!m.sparred && near(dara, 14)) call(dara, "Pak Damar asked for you. He’s at the training ground.");
      else m.wait = 0;
      break;
    case 5: call(teacher, "A sailor at the jetty says a Portuguese fleet is coming. If they land, I want you ready.", 7); m.wait = 7.4; break;
    case 6:
      call(teacher, "Go home and eat, Damak. You look like you’ve seen a ghost.");
      h.parts.find(p => p.dinner)?.dinner.begin();
      break;
  }
  return true;
}
