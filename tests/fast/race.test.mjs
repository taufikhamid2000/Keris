import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
import * as THREE from 'three'
import {advanceRun, beginRun, COURSES, ghostPose, loadRace, timeGap} from '../../jetty/src/race.js'
import {deep} from '../../jetty/src/float.js'

const at = ([x,z], yaw = 0) => [x,0,z,yaw]
const course = {radius:1, gates:[[0,0],[10,0],[10,10],[0,0]]}

test('a run starts at the start circle and only counts gates in order', () => {
  const run = beginRun(course)
  advanceRun(run,at(course.gates[2]),2)
  assert.equal(run.time,0)
  advanceRun(run,at(course.gates[0]),1)
  advanceRun(run,at(course.gates[2]),2)
  advanceRun(run,at(course.gates[0]),2)
  assert.equal(run.gate,1)
  for (const gate of course.gates.slice(1,-1)) advanceRun(run,at(gate),1)
  const best = advanceRun(run,at(course.gates[0]),2)
  assert.equal(best.time,8)
  assert.deepEqual(best.splits,[5,6,8])
})

test('the ghost interpolates its path and timing uses the current leg', () => {
  const best = {time:4,splits:[2,4],path:[[0,0,0,0,3],[1,10,0,0,-3],[2,20,0,0,-3],[4,0,0,0,0]]}
  const pose = ghostPose(best,0.5)
  assert.deepEqual(pose.slice(0,3),[5,0,0])
  assert.ok(Math.abs(pose[3]-Math.PI)<1e-9)
  assert.equal(timeGap(best,{gate:1,time:1.3},at([10,0])).toFixed(1),'0.3')
  assert.equal(timeGap(best,{gate:2,time:2.5},at([10,0])),-0.5)
})

test('helm offers a race, persists only a faster finish and restores a transparent ghost', () => {
  const scene = new THREE.Scene(), base = [], world = {}, course = COURSES.ship
  const S = {scene, thin:{base}, hideInDeck:[], hideInWater:[]}
  const kapal = {b:{hd:0,y:0},ready:true,sailing:true}
  let writes = 0
  const hero = {parts:[{kapal}],saveRace:() => writes++}
  const cam = new THREE.PerspectiveCamera()
  const race = loadRace({S,world})
  const tick = ([x,z],dt = 1) => {
    Object.assign(kapal.b,{x,z})
    hero.acts = []
    race.update(hero,cam,dt)
  }
  const start = () => {
    tick(course.gates[0])
    hero.acts.find(a=>a.label==='Start race').go()
    tick(course.gates[0])
  }
  start()
  assert.equal(hero.seaRace,true)
  for (const gate of course.gates.slice(1)) tick(gate)
  const saved = JSON.parse(JSON.stringify(race.keep()))
  assert.equal(writes,1)
  assert.equal(saved.races.ship.time,5)
  race.recall(saved)
  start()
  assert.equal(scene.children.length,2)
  assert.ok(scene.children[1].visible)
  assert.equal(scene.children[1].children[0].material.transparent,true)
  assert.equal(base[1],scene.children[1])
  for (const gate of course.gates.slice(1)) tick(gate,2)
  assert.equal(writes,1)
  start()
  kapal.sailing = false
  tick(course.gates[1])
  assert.equal(hero.seaRace,false)
  assert.equal(scene.children[1].visible,false)
  assert.equal(race.keep().races.ship.time,5)
})

test('only the horse can start the land race and a dismount cancels it', () => {
  const S = {scene:new THREE.Scene(),hideInDeck:[],hideInWater:[]}
  const world = {riding:'elephant'}, course = COURSES.horse
  const steed = {x:course.gates[0][0],z:course.gates[0][1],y:6,yaw:0}
  const hero = {mode:{name:'ride'},parts:[{herd:[{name:'horse',steed}]}]}
  const race = loadRace({S,world}), cam = new THREE.PerspectiveCamera()
  const tick = () => {
    hero.acts = []
    race.update(hero,cam,0.1)
  }
  tick()
  assert.deepEqual(hero.acts,[])
  world.riding = 'horse'
  tick()
  assert.deepEqual(hero.acts,[])
  world.leave = () => true
  tick()
  hero.acts[0].go()
  tick()
  assert.equal(hero.acts[0].label,'Stop the round')
  hero.mode = null
  tick()
  assert.deepEqual(hero.acts,[])
  assert.deepEqual(race.keep().races,{})
})

test('the island circuit has ship depth along its direct lines', () => {
  const {gates} = COURSES.ship
  for (const [[x,z],[a,b]] of gates.slice(1).map((gate,i)=>[gates[i],gate])) {
    for (let k=0;k<=100;k++) assert.ok(deep(x+(a-x)*k/100,z+(b-z)*k/100)>1.35)
  }
})
