import assert from 'node:assert/strict'
import test from 'node:test'
import {build, hash, shape} from './built.mjs'
import {loadMasjid} from '../../jetty/src/masjid.js'

const made = await build(loadMasjid)
const {part, folk, cam, S, LAMPS, world} = made
const men = folk.list.slice(1)

test('the masjid keeps every mesh, wall, floor and roof', () => {
  assert.deepEqual(shape(made), {
    meshes:66, vertices:379486, bounds:[-89.8, -4.97, -63.07, -25.21, 18.49, -14], parts:'638b25ff3d4d',
    boxes:156, circles:189, solids:'b1f0e4eb967b', floors:27, ground:'911788277b4e', roofs:10, cover:'06bb5f1a27f7',
    see:'910f74361ab5', hidden:'97cc487896ca',
    people:['Imam Yusuf', 'Bilal Osman', 'Haji Salim', 'Ismail, carpenter', 'Mahmud, trader from Pasai', 'Pak Deris', 'Tok Jenal'],
  })
})

test('its lamps borrow the nearest lights and give them back', () => {
  const hero = {x:-51, z:-47, feet:1.62, yaw:0}, lent = () => LAMPS.map(l => l.light ? 1 : 0).join('')
  const before = lent()
  world.away = 0
  cam.position.set(-51, 4, -44)
  cam.updateMatrixWorld()
  part.update(hero, cam, 1 / 60)
  const inside = [lent(), hash(LAMPS.map(l => [l.p, l.power, l.near]))]
  cam.position.z = 0
  part.update({...hero, z:0}, cam, 1 / 60)
  assert.equal(lent(), before)
  assert.deepEqual(inside, ['0000101110000000000', '7e7ee567c82e'])
})

test('the drum calls the men in, they pray and they go home', () => {
  const hero = {x:-35, z:-40, feet:0.7, yaw:0}, days = []
  cam.position.set(-51, 4, -42)
  cam.updateMatrixWorld()
  for (let i = 0; i < 200 * 20; i++) {
    S.sun.intensity = 1
    part.update(hero, cam, 1 / 20)
    if (i % 100 === 0) days.push([folk.list.length, S.sun.intensity, men.map(p => [p.x, p.y, p.z, p.a, p.circle.y0, p.m.group.visible, p.m.group.rotation.y, p.m.bone.head.quaternion.toArray()])])
  }
  assert.equal(folk.list.length, 8)
  assert.deepEqual([days.map(d => d[0]).join(''), hash(days)], ['8888811111111111111111111111111111123468', 'ad20c262c69f'])
})

test('he finds a free place in a row, and never one that is taken or beside a pillar', async () => {
  const {PEOPLE, place} = await import('../../jetty/src/jemaah.js'), them = PEOPLE.map(o => ({o}))
  const at = place({hits:() => false}, 0, 6, them)
  assert.ok(at && PEOPLE.every(o => Math.hypot(o.row[0] - at[0], o.row[1] - at[1]) > 0.6))
  assert.ok(Math.abs(at[0]) < 2 || at[1] > -4)
  assert.equal(place({hits:() => true}, 0, 6, them), null)
})
