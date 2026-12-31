import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {loadFit} from '../../jetty/src/fit.js'
import {equipment, workout} from '../../jetty/src/workout.js'
import {Group, MeshStandardMaterial} from 'three'

test('only completed yard movements train Taufik, once each, across saves', async () => {
  const {part, p, tick} = await field(loadFit)
  tick(.1)
  const [lift, bike] = equipment(new Group(), o => new MeshStandardMaterial(o)), step = workout()
  const {aiman, damak} = part.fit.bodies, before = JSON.stringify(damak)
  p.mode = {name:'now'}
  assert.equal(part.fit.me(), aiman)
  const events = [], frame = (o, dt, held=false) => step(o,dt,held,aiman,n=>events.push(n))
  frame(lift,1).go()
  frame(lift,.6)
  frame(lift,0)
  frame(null,1)
  assert.deepEqual(events,[])
  frame(lift,0).go()
  frame(lift,1.2)
  frame(lift,1.2)
  assert.deepEqual(events,[1])
  assert.ok(aiman.strength > 15 && aiman.stamina === 20)
  frame(bike,0).go()
  for (let i=0;i<12;i++) frame(bike,.65,true)
  assert.deepEqual(events,[1,1,2,3,4,5,6,7,8,9,10])
  assert.ok(aiman.stamina > 20)
  assert.equal(JSON.stringify(damak),before)
  const other = await field(loadFit)
  other.part.recall({fit:{bodies:{damak}}})
  assert.equal(other.part.fit.bodies.aiman.stamina,20)
  other.part.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.equal(other.part.fit.bodies.aiman.stamina,aiman.stamina)
})
