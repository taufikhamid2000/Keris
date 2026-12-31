import test from 'node:test'
import assert from 'node:assert/strict'
import {sea} from './afloat.mjs'
const {burn, kindle, newFire, slow, spread} = await import('../../jetty/src/fire.js')

const run = (f, sail, force, seconds) => { let t = 0; while (t < seconds && f.heat) burn(f, sail, force, 1 / 30), t += 1 / 30; return t }

test('a full sail feeds the fire, a lowered one lets the crew put it out', () => {
  const up = newFire(), down = newFire()
  kindle(up)
  kindle(down)
  assert.ok(run(up, 1, 0.9, 40) >= 40)
  assert.ok(up.heat > 0.6 && up.heat < 1)
  assert.ok(run(down, 0, 0.9, 40) < 15)
  assert.ok(slow(up) < slow(down) && slow(up) > 0.4)
  assert.ok(!kindle(down), 'wet cloth does not catch again at once')
})

test('sparks reach a close ship downwind, never one upwind or far off', () => {
  const at = (x, z, heat = 0) => ({b:{x, z}, fire:{...newFire(), heat}}), wind = {to:0, force:0.9}
  const a = at(0, 0, 0.6), near = at(0, 25), up = at(0, -25), far = at(0, 80)
  let lit = [], t = 0
  while (!lit.length && t < 20) lit = spread([a, near, up, far], wind, 1 / 30), t += 1 / 30
  assert.deepEqual(lit, [near])
  assert.ok(t > 3, 'caught after ' + t)
  assert.equal(up.fire.near + far.fire.near, 0)
})

test('left alone his fire costs speed and some hull, never the ship, and is mended at a jetty', async () => {
  const {battle, kapal, dock, tick, world, b, p, part} = await sea(3)
  battle.light(battle.me)
  assert.ok(kapal.blaze.heat)
  tick(90, () => { b.up = true; b.port = null })
  assert.ok(kapal.health >= 0.25)
  assert.ok(kapal.blaze.char > 0.4)
  part.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.ok(kapal.blaze.char > 0.4)
  p.mode = null
  world.pitis = 100
  Object.assign(b, {x:-286.2, z:4, speed:0, port:'upeh', up:false})
  tick(0.1)
  assert.equal(kapal.blaze.heat, 0)
  p.mode = p.action = null
  dock.open('upeh')
  const box = [...document.querySelectorAll('#dock')].at(-1)
  ;[...box.querySelectorAll('nav button')].find(o => o.querySelector('span').textContent === 'Mend the hull').click()
  assert.equal(kapal.blaze.char, 0)
  assert.ok(world.pitis < 100)
  dock.close()
})

test('water and a lowered sail put it out in seconds, from any start', async () => {
  for (const n of [1, 4, 9]) {
    const {battle, kapal, tick, b, p, part} = await sea(n)
    b.up = true
    tick(4)
    battle.light(battle.me)
    let acts = []
    const at = part.update
    part.update = (...a) => { at(...a); acts = p.acts }
    tick(1 / 60)
    const water = acts.find(a => a.label === 'Throw water')
    assert.ok(water)
    let t = 0
    b.up = false
    tick(12, () => (water.go(), t += 1 / 60, !kapal.blaze.heat))
    assert.ok(t < 5, `out after ${t} s`)
    assert.ok(kapal.health > 0.95 && kapal.blaze.char < 0.1)
  }
})

test('a burning robber slows down and is weakened, but only the guns finish her', async () => {
  for (const n of [2, 6]) {
    const {battle, tick} = await sea(n)
    battle.spawn(['aru', 'perahu'], -60, 250)
    for (const o of battle.pack) o.fire.heat = 0.9
    tick(12, () => { for (const o of battle.pack) o.fire.heat = Math.max(o.fire.heat, 0.8) })
    for (const o of battle.pack) assert.ok(!o.out && o.hp >= 1 && o.hp < o.full && !o.b.up, o.kind + o.hp)
  }
})
