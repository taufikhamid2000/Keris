import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {fend, deep, keelOf, newShip, ride, run, toLocal, toWorld, deckY, PACE, WATER} = await import('../../jetty/src/float.js')
const {heading} = await import('../../jetty/src/sail.js')
const {LANCARAN, PENJAJAP, JONG, PERAHU, build, shape, Sail} = await import('../../jetty/src/vessel.js')

const calm = () => ({y:0, sx:0, sz:0})
const sail = (off, input = {}, seconds = 60, more = {}) => {
  const wind = {to:0.3, force:1}, b = newShip({hd:Math.PI + 0.3 - off, up:true, sail:1, ...more})
  for (let i = 0; i < seconds * 60; i++) { const [x, z] = run(b, input, 1 / 60, wind); b.x += x; b.z += z }
  return b
}

test('she is slow to start, fast across the wind and dead against it', () => {
  assert.ok(sail(Math.PI / 2, {}, 2).speed < 5)
  assert.ok(sail(Math.PI / 2).speed > 9 && sail(Math.PI / 2).speed <= PACE.sail)
  assert.ok(sail(0).speed > 7.5)
  assert.ok(Math.abs(sail(Math.PI).speed) < 0.1)
})

test('the oars move her without wind, stop her and back her out', () => {
  const still = {up:false, sail:0}
  assert.ok(Math.abs(sail(Math.PI, {go:1}, 40, still).speed - PACE.oars) < 0.1)
  assert.ok(sail(0, {go:-1}, 40, still).speed < -1.2)
  const b = sail(Math.PI / 2, {go:-1}, 14, {speed:9})
  assert.ok(b.speed < 3, 'oars held against the water slow her down')
})

test('she turns wide, leans in the wind and stands up again', () => {
  const wind = {to:0.3, force:1}, b = newShip({hd:Math.PI + 0.3 - Math.PI / 2, up:true, sail:1, speed:9})
  const from = b.hd
  for (let i = 0; i < 180; i++) run(b, {turn:1}, 1 / 60, wind)
  const turned = Math.abs(b.hd - from)
  assert.ok(turned > 0.6 && turned < 1.4, 'turned ' + turned)
  const c = newShip({hd:Math.PI + 0.3 - Math.PI / 2, sail:1})
  for (let i = 0; i < 600; i++) ride(c, LANCARAN, 1 / 60, wind, calm)
  assert.ok(Math.abs(c.roll) > 0.08 && Math.abs(c.roll) < 0.16)
  c.sail = 0
  for (let i = 0; i < 900; i++) ride(c, LANCARAN, 1 / 60, wind, calm)
  assert.ok(Math.abs(c.roll) < 0.01)
})

test('a slow or stuttering phone gives the same lean and never throws her about', () => {
  const wind = {to:0, force:1}, at = dt => {
    const b = newShip({hd:1, sail:1, roll:0.3})
    for (let t = 0; t < 12; t += dt) ride(b, LANCARAN, dt, wind, calm), assert.ok(Math.abs(b.roll) < 0.6 && Math.abs(b.y) < 1)
    return b.roll
  }
  assert.ok(Math.abs(at(1 / 60) - at(0.075)) < 0.02)
})

test('she cannot be driven ashore, through a jetty or off the map', () => {
  const f = shape(LANCARAN), keel = keelOf(LANCARAN, f), wind = {to:0, force:1}
  for (const [x, z, hd] of [[-300, 60, 0], [120, 60, 0], [410, 40, 0.3], [150, 130, Math.PI], [-560, 170, Math.PI], [700, 210, -Math.PI / 2], [-132, 90, 0]]) {
    const b = newShip({x, z, hd, speed:8})
    for (let i = 0; i < 60 * 60; i++) {
      const [dx, dz] = run(b, {go:1}, 1 / 60, wind)
      b.x += dx
      b.z += dz
      if (fend(b, keel, []).ground > 0.02) b.speed *= 0.9
    }
    for (const k of keel) assert.ok(deep(...toWorld(b, 0, k.z)) > k.need - 0.12, `aground at ${b.x | 0},${b.z | 0} from ${x},${z}`)
  }
  const wall = {x:0, z:200, hx:6, hz:1, a:0}, b = newShip({x:0, z:260, hd:0, speed:8})
  for (let i = 0; i < 1200; i++) { const [dx, dz] = run(b, {go:1}, 1 / 60, wind); b.x += dx; b.z += dz; fend(b, keel, [wall], () => 5) }
  assert.ok(b.z > 200 && Number.isFinite(b.hd))
  const out = newShip({x:1380, z:300, hd:-Math.PI / 2, speed:9})
  for (let i = 0; i < 3000; i++) { const [dx, dz] = run(out, {go:1}, 1 / 60, wind); out.x += dx; out.z += dz; fend(out, keel, []) }
  assert.ok(out.x > 1400 && out.x <= 1445)
})

test('places on her deck go to the world and back, and follow her lean', () => {
  const b = newShip({x:40, z:-7, hd:2.1}), f = shape(LANCARAN)
  for (const [x, z] of [[0, 0], [1.4, 6], [-1, -8]]) {
    const back = toLocal(b, ...toWorld(b, x, z))
    assert.ok(Math.hypot(back[0] - x, back[1] - z) < 1e-9)
  }
  const [bx, bz] = toWorld(b, 0, 11), way = heading(b.hd)
  assert.ok(Math.hypot(bx - 40 - Math.sin(way) * 11, bz + 7 - Math.cos(way) * 11) < 1e-9, 'the bow points where she sails')
  b.roll = 0.1
  assert.ok(deckY(b, f, 1.5, 0) > deckY(b, f, -1.5, 0) + 0.25)
  assert.equal(f.floorAt(9, 0), -Infinity)
  assert.ok(f.floorAt(0, -8) > f.floorAt(0, -6) + 0.3, 'the steering deck is raised')
})

test('all four ships build whole and light enough for a phone', () => {
  for (const k of [LANCARAN, PENJAJAP, PERAHU, JONG]) {
    const b = build(k)
    let tris = 0
    for (const n of ['wood', 'mats', 'band', 'roof', 'lines']) {
      assert.ok(b[n].p.every(Number.isFinite) && b[n].n.every(Number.isFinite), k.name + ' ' + n)
      tris += b[n].i.length / 3
    }
    assert.ok(tris > 5000 && tris < 16000, k.name + ' has ' + tris)
    const s = new Sail(k.masts[0])
    for (const a of [0, 0.4, 1]) {
      s.set(a, 1, 0.5, 2)
      assert.ok(s.geo.attributes.position.array.every(Number.isFinite) && s.geo.attributes.normal.array.every(Number.isFinite))
    }
  }
})
