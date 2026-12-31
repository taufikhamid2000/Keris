import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {sea} from './afloat.mjs'
import {field, seed} from './field.mjs'
const {heel, newShip, run} = await import('../../jetty/src/float.js')
const {loadBoat} = await import('../../jetty/src/boat.js')
const {loadSail} = await import('../../jetty/src/sail.js')
const {loadSwim} = await import('../../jetty/src/swim.js')

const try1 = ({force = 1, off = Math.PI / 2, turn = 1, load = 0, harm = 0, ease = false, seconds = 14}) => {
  const wind = {to:0, force}, b = newShip({hd:Math.PI - off, up:true, sail:1})
  let warned = null, top = 0
  for (let t = -40; t < seconds; t += 1 / 60) {
    const hard = t < 0 || ease && warned !== null && t > warned + 1.5 ? 0 : turn
    run(b, {turn:hard}, 1 / 60, wind)
    const r = heel(b, hard, b.spin, 1 / 60, wind, {load, harm})
    top = Math.max(top, b.tip)
    if (r === 'warn') warned ??= t
    if (r === 'over') return {over:t, warned, top}
  }
  return {over:null, warned, top}
}

test('only a hard turn under full sail tips her, and an empty sound ship holds', () => {
  for (const off of [0.5, 1, 1.57, 2]) for (const turn of [-1, 1]) {
    for (const force of [0.66, 0.82, 1]) assert.equal(try1({off, turn, force}).over, null, 'empty ' + off + ' ' + force)
    assert.equal(try1({off, turn:0, load:1, harm:0.8, seconds:60}).top, 0, 'sailing straight is always safe')
    assert.equal(try1({off, turn, force:0.66, load:0.5}).over, null, 'half full in light wind')
  }
  assert.ok(try1({turn:-1}).warned !== null, 'strong wind already gives a warning')
})

test('a full hold in strong wind goes over, with time to react, and easing the helm saves her', () => {
  for (const off of [0.5, 1.57]) for (const more of [{load:1}, {load:0.8, harm:0.7}]) {
    const turn = -1, r = try1({off, turn, ...more})
    assert.ok(r.over !== null && r.warned !== null, JSON.stringify(r))
    assert.ok(r.over - r.warned > 2.8, 'warned ' + (r.over - r.warned) + ' s before')
    assert.equal(try1({off, turn, ...more, ease:true}).over, null)
  }
})

test('she is pulled upright again with most of her cargo, and he keeps the helm and his save', async () => {
  for (const n of [1, 5, 8]) {
    const {kapal, battle, dock, tick, b, p, part} = await sea(n)
    Object.assign(dock.hold.goods, {rice:8, clove:4})
    tick(0.1)
    kapal.health = 0.35
    b.tip = 0.999
    Object.assign(b, {sail:1, up:true, speed:10, helm:1})
    const say = []
    p.tell = s => say.push(s)
    assert.ok(tick(20, () => (p.stickX = Math.sin(b.hd) > 0 ? 1 : -1, b.sail = 1, b.up = true, kapal.fallen)), 'went over')
    p.stickX = 0
    tick(4)
    assert.ok(Math.abs(b.roll) > 0.9, 'on her side: ' + b.roll)
    assert.ok(say.some(s => /on her side/.test(s)))
    assert.ok(kapal.health >= 0.3)
    assert.deepEqual([dock.hold.goods.rice, dock.hold.goods.clove], [5, 2])
    assert.equal(battle.floats.reduce((a, o) => a + o.n, 0), 5)
    part.recall(JSON.parse(JSON.stringify(part.keep())))
    assert.ok(tick(8, () => !kapal.fallen))
    tick(6)
    assert.equal(p.mode.name, 'helm')
    assert.ok(Math.abs(b.roll) < 0.2 && Math.abs(b.y) < 1)
    b.up = true
    tick(20)
    assert.ok(b.speed > 2, 'and she sails on')
  }
})

test('the sampan rolls over, he swims, turns her up and rows again', async () => {
  for (const n of [1, 4]) {
    seed(n)
    const parts = []
    const g = await field(async o => {
      Object.assign(o.S, {deckMesh:{children:[{material:new THREE.MeshStandardMaterial()}]}, noPre:[]})
      for (const load of [loadSwim, loadBoat, loadSail]) parts.push(await load(o))
      return Object.assign({}, ...parts, {update(p, c, dt) { for (const q of parts) q.update(p, c, dt); g.offer = p.offer }})
    }, {y:-6, x:0, z:300})
    window.__off ??= new Set()
    const {p, tick} = g, b = parts[1].boat
    p.parts = parts
    Object.assign(b, {x:0, z:300, hd:1, sail:1})
    tick()
    parts[1].aboard(p)
    parts[2].sail.raise()
    tick(20)
    assert.equal(p.mode.name, 'row')
    assert.ok(!(b.tip > 0.3), 'straight is safe')
    Object.assign(b, {tip:0.99, speed:7})
    const way = Math.sign(b.lean ?? 1)
    if (!tick(6, () => (p.stickX = way, Object.assign(b.wind, {force:1}), b.over))) assert.ok(tick(12, () => (p.stickX = -way, b.tip = Math.max(b.tip, 0.9), b.over)), 'over')
    p.stickX = 0
    tick(1)
    assert.equal(p.mode?.name, 'swim')
    assert.ok(Math.abs(parts[1].body.rotation.z) > 2)
    assert.equal(g.offer.label, 'Turn her over')
    g.offer.go()
    tick(2)
    assert.ok(Math.abs(parts[1].body.rotation.z) < 0.4)
    assert.equal(g.offer.label, 'Row')
    g.offer.go()
    tick(3)
    assert.equal(p.mode.name, 'row')
  }
})
