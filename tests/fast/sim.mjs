import {field, seed} from './field.mjs'
import {pathToFileURL} from 'node:url'
const {loadFight, MEN} = await import('../../jetty/src/fight.js')
const {loadHero} = await import('../../jetty/src/hero.js')
const {puppet} = await import('../../jetty/src/tackle.js')
const {hour} = await import('../../jetty/src/hours.js')
const {MOVES} = await import('../../jetty/src/silat.js')
const STEP = 1 / 60, LIMIT = 120, HIT = {fist:MOVES.cross.hit, spear:MOVES.thrust.hit, parang:MOVES.chop.hit}
const guard = weapon => ({kind:'soldier', weapon, ...MEN.guard})
const robber = {hp:4, full:4, wary:0.1}, chief = {hp:7, full:7, wary:0.2, weapon:'parang', cd:2.4}
export const FOES = {
  'Dock thugs, two':[{kind:'thug', ...MEN.thug, cd:0.5}, {kind:'thug', ...MEN.thug, cd:1.6}],
  'Guard, fists':[guard('fist')],
  'Guard, spear':[guard('spear')],
  'Guards, spear and fists':[guard('spear'), guard('fist')],
  'Robber chief, parang':[chief],
  'Robber crew':[{...robber, cd:0.6}, {...robber, cd:1.6}, chief],
  'Pak Damar, first lesson':0, 'Pak Damar, second lesson':1, 'Pak Damar, third lesson':2, 'Pak Damar, sparring':3,
}

const near = (p, foes) => foes.filter(f => f.on && !f.down).sort((a, b) => Math.hypot(a.b.x - p.x, a.b.z - p.z) - Math.hypot(b.b.x - p.x, b.b.z - p.z))
const hold = (p, on) => on ? p.keys.has('KeyL') || p.press('KeyL') : p.keys.has('KeyL') && p.release('KeyL')
const PLAYERS = {
  perfect({p, fight}) {
    const up = near(p, fight.foes), blow = up.find(f => f.st === 'wind' && !f.done), left = blow && HIT[blow.weapon] - blow.t
    if (blow) return hold(p, left < 0.14)
    hold(p, false)
    if (!fight.state.act && up[0]) fight.strike()
  },
  new({p, fight, me}) {
    const blow = near(p, fight.foes).find(f => f.st === 'wind' && !f.done)
    if (blow && me.blow !== blow) me.plan = Math.random(), me.at = 0.25 + Math.random() * 0.2
    me.blow = blow
    if (blow && me.plan < 0.5 && blow.t > me.at) return hold(p, true)
    if (blow && me.plan > 0.85 && blow.t > me.at && !me.rolled) return me.rolled = true, p.press('Space'), p.release('Space')
    if (!blow) me.rolled = false
    hold(p, false)
    if ((me.wait = (me.wait ?? 0.5) - STEP) < 0) me.wait = 0.3 + Math.random() * 0.6, fight.strike()
  },
  masher({fight, me}) {
    if ((me.wait = (me.wait ?? 0) - STEP) < 0) me.wait = 0.12, fight.strike()
  },
}

export async function arena() {
  hour('evening')
  localStorage.clear()
  const f = await field(loadFight, {x:-24.3, z:-54, also:[{guards:[], level:0, hunted:false, nav:() => ({stand:(x, z, y) => y, straight:() => true})}]}), {p, part, cam} = f, {fight} = part
  await f.loaded(() => fight.ready)
  const men = []
  for (const who of ['rempah', 'beras', 'jusuh']) {
    const [m, pose] = await Promise.all([loadHero({getRenderTarget:() => null, setRenderTarget() {}, compileAsync:async () => {}, initTexture() {}}, {dir:`people/${who}/`}), fight.read('people/' + who)])
    men.push({m, pose, b:{name:who, tall:1.55}, circle:{}, puppet:puppet(m, pose.bones), move:null, v:0})
  }
  p.fallen = () => {}
  const tick = () => {
    p.step(STEP)
    p.offer = null
    p.acts = []
    part.update(p, cam, STEP)
  }
  return (foes, player, n, each) => {
    seed(n * 7919 + 1)
    fight.reset()
    fight.dismiss()
    fight.foes.length = 0
    fight.teacher.f = null
    p.drop()
    p.heard = []
    Object.assign(p, {x:-24.3, z:-54, feet:0, mode:null, action:null, heading:Math.PI, yaw:0, health:1, energy:1, spent:false, winded:0})
    for (let i = 0; i < 30; i++) tick()
    p.health = 1
    const lesson = typeof foes === 'number', list = lesson ? [] : foes.map((o, i) => fight.join(Object.assign(men[i], {b:{...men[i].b, x:p.x + 2.4 * Math.sin(i * 1.1 + 2.6), z:p.z + 2.4 * Math.cos(i * 1.1 + 2.6), y:0, yaw:0}}), {...o}))
    fight.skill = lesson ? foes : 0
    if (lesson) fight.spar(), list.push(fight.teacher.f)
    else fight.engage()
    const me = {}
    for (let t = 0; t < LIMIT; t += STEP) {
      if (list.every(f => f.out)) return {won:true, t, health:p.health}
      if (fight.state.down) return {won:false, t, health:0}
      if (p.mode?.name !== 'fight') fight.engage()
      PLAYERS[player]({p, fight, me})
      tick()
      each?.(f, list)
    }
    return {won:false, t:LIMIT, health:p.health}
  }
}

export async function table(fights = 60) {
  const play = await arena(), rows = []
  for (const [name, foes] of Object.entries(FOES)) for (const player of Object.keys(PLAYERS)) {
    const all = Array.from({length:fights}, (_, n) => play(foes, player, n + 1)), won = all.filter(r => r.won), mean = (l, k) => l.length ? l.reduce((a, r) => a + r[k], 0) / l.length : 0
    rows.push({name, player, wins:Math.round(won.length / fights * 100), seconds:+mean(all, 't').toFixed(1), health:Math.round(mean(won, 'health') * 100)})
  }
  return rows
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await table(+process.argv[2] || 60)
  console.log('Opponent'.padEnd(27) + Object.keys(PLAYERS).map(n => n.padEnd(22)).join(''))
  for (const name of Object.keys(FOES)) console.log(name.padEnd(27) + rows.filter(r => r.name === name).map(r => `${r.wins}% ${r.seconds}s, ${r.health}% left`.padEnd(22)).join(''))
  process.exit()
}
