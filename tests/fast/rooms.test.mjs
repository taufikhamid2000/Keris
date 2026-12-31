import assert from 'node:assert/strict'
import test from 'node:test'
import {build, hash, shape} from './built.mjs'
import {loadIstana} from '../../jetty/src/istana.js'
import {BACK, BAY, CX, CZ, FL, FRONT, HALF, LOFT, TOP} from '../../jetty/src/rooms.js'

const made = await build(loadIstana)
const {p, part, folk, cam, world} = made
const [outer] = part.groups, rooms = [...outer.children[0].children, ...outer.children.slice(1)]
const go = (x, z, y = 0) => {
  Object.assign(p, {x:CX + x, z:CZ + z, feet:TOP + FL + y, mode:null, action:null, offer:null, rung:false})
  cam.position.set(p.x, p.feet + 1.7, p.z)
}
const look = yaw => {
  cam.rotation.y = yaw
  cam.updateMatrixWorld()
  part.update(p, cam, 1 / 60)
}

test('the palace keeps every mesh, wall, floor, roof and painted cloth', () => {
  assert.deepEqual({...shape(made), paint:made.paint, plan:[BACK, BAY, CX, CZ, FL, FRONT, HALF, LOFT, TOP]}, {
    meshes:142, vertices:491019, bounds:[-82.6, -10.01, -188, 61.4, 46.67, -58.24], parts:'24e2e30ae08a',
    boxes:284, circles:347, solids:'7511212796f6', floors:21, ground:'f67a9107805d', roofs:20, cover:'647dca3ce866',
    see:'3b3dc6941533', hidden:'cb942c852c0e',
    people:['Encik Yusuf, palace scribe', 'Pak Leman, nobat drummer', 'Megat, treasury guard', 'Dayang Seri, keeper of the curtain', 'Hassan, palace guard', 'Daud, palace guard', 'Tun Kadir, keeper of the hall', 'Dang Sari, lady of the court'],
    paint:'6eb30738a896', plan:[-12, 3.9, -10.6, -142, 3.06, 8.6, 33.15, 6.9, 6.8],
  })
})

test('the keepers warn him near the treasury and the curtain', () => {
  folk.said.length = 0
  go(22, -7)
  look(0)
  go(16, 1)
  for (let i = 0; i < 60; i++) look(0)
  assert.deepEqual([folk.said, hash(made.part.see.map(o => o.parent?.scale.z))], [['That’s close enough. The next room is the Sultan’s treasury.', 'Stop there, please. The curtain is closed, and the Sultan’s rooms are behind it.'], 'c4b6aeebce7c'])
})

test('each room shows only what can be seen from it', () => {
  const shown = {}
  for (const [name, x, z] of [['hall', 0, 0], ['meet', -25, 1], ['nobat', -24, -7], ['books', 21, -7], ['gold', 29, -7], ['sit', 21, 2], ['bed', 29, 3], ['out', 0, 30]]) {
    go(x, z)
    shown[name] = [0, 1, 2, 3].map(k => {
      look(k * Math.PI / 2)
      return parseInt(rooms.map(g => +g.visible).join(''), 2).toString(16)
    }).join(' ')
  }
  go(-25, 0, LOFT)
  look(-Math.PI / 2)
  shown.loft = parseInt(rooms.map(g => +g.visible).join(''), 2).toString(16)
  assert.deepEqual(shown, {
    hall:'d80c07 de1f0f d80c07 d98cc7', meet:'540a07 d40a07 d40a07 5d9ecf', nobat:'d2190f d2190f 52190f db9dcf', books:'d10887 df1f8f 510887 5188c7',
    gold:'508847 df9fcf 508847 508847', sit:'504827 504827 504827 506837', bed:'502817 506837 502817 502817', out:'ff1f8f f40a07 f00807 f00807', loft:'de1f0f',
  })
})

test('he climbs the ladder to the loft and back, and crouches there', () => {
  world.floors.push({x0:CX - 40, x1:CX - 20, z0:CZ - 9, z1:CZ - 5, y:TOP + FL, at:() => TOP + FL})
  const path = []
  const climb = (z, y, dz) => {
    go(-31.4, z, y)
    const input = {dx:0, dz}
    p.mode = part.enter(p, input)
    assert.equal(p.mode?.name, 'ladder')
    for (let i = 0; i < 600 && p.mode; i++) {
      p.mode.step(p, input, 1 / 60)
      p.mode?.pose(p)
      if (i % 30 === 0) path.push([p.x, p.feet, p.z])
    }
    assert.equal(p.mode, null)
  }
  climb(-5.3, 0, 0.03)
  assert.ok(Math.abs(p.feet - TOP - FL - LOFT) < 0.05)
  climb(-3.5, LOFT, -0.03)
  assert.ok(p.feet < TOP + FL + 0.1)
  go(-25, 0, LOFT)
  assert.equal(part.enter(p, {dx:0, dz:0, down:true})?.name, 'crouch')
  assert.deepEqual(hash(path), '39bee3caf7a9')
})

test('on a beam he is offered a way down, and running up there is heard', () => {
  folk.said.length = 0
  go(0, 1.6, LOFT)
  look(0)
  assert.equal(p.offer?.label, 'Drop down')
  p.offer.go()
  assert.deepEqual(p.moves.map(m => m.name), ['fall', 'catch', 'hang', 'fall', 'land'])
  const steps = hash(p.moves)
  go(0, 1.6, LOFT)
  p.speed = 4
  for (let i = 0; i < 120; i++) look(0)
  assert.deepEqual([folk.said, steps], [['What was that? Rats in the beams again?', 'There’s a man up in the beams! Guards!'], 'ad78098bf785'])
})
