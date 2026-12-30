import test from 'node:test'
import assert from 'node:assert/strict'
import { Motion, UP, path } from '../jetty/src/parkour.js'

const jetty = () => ({
  floors: [
    {x0:-1.2,x1:1.2,z0:-22.9,z1:11.4,y:0},
    {x0:1,x1:3.72,z0:-6.3,z1:1.5,y:0},
    {x0:-4.2,x1:-1.1,z0:-3.9,z1:1,y:0.135}
  ],
  roofs: [
    {x0:-4.6,x1:-1,z0:-4.5,z1:1.8,h:x=>2.41-(x+1)*1.9/3.6},
    {x0:1.8,x1:4.8,z0:-0.6,z1:1.95,h:x=>2.97+(x-1.8)*0.5}
  ],
  circles: [
    ...[[2.12,-1.72],[2.52,-2.38],[2.9,-1.52],[-0.72,10.95]].map(([x,z])=>({x,z,r:0.35,y0:0,y1:0.92})),
    ...[[-0.72,0.98],[0.74,1.6]].map(([x,z])=>({x,z,r:0.24,person:true,y0:0,y1:1.6}))
  ],
  boxes: [
    {x:-2.8,z:-3.85,hx:1.3,hz:0.05,a:0,y0:0,y1:4},
    {x:1.9,z:-0.41,hx:0.45,hz:0.22,a:0.35,y0:0,y1:0.38},
    {x:1.96,z:-0.45,hx:0.41,hz:0.2,a:0.12,y0:0.36,y1:0.71},
    {x:0.82,z:10.86,hx:0.45,hz:0.22,a:0.2,y0:0,y1:0.38},
    {x:0.86,z:10.91,hx:0.41,hz:0.2,a:-0.1,y0:0.36,y1:0.71}
  ]
})

function walk(hero, dx, dz, run = false) {
  const n = Math.ceil(Math.hypot(dx,dz)/0.06)
  const dt = Math.hypot(dx,dz)/n/(run ? 4.3 : 2.32)
  for (let i=0; i<n; i++) hero.advance(dt,dx/n,dz/n,run)
}

function until(hero, stop, dx = 0, dz = 0, run = false) {
  const names = new Set()
  for (let i=0; i<240; i++) {
    if (hero.moves[0]) names.add(hero.moves[0].name)
    if (stop(hero)) return [...names]
    hero.advance(1/60,dx/60,dz/60,run)
  }
  assert.fail(`Movement did not settle: ${JSON.stringify(hero.here())}, ${[...names]}`)
}

function finish(hero) {
  const names = until(hero, h=>!h.moves.length)
  assert.ok(hero.footing(hero.x,hero.z,hero.feet))
  assert.ok(!hero.hits(hero.x,hero.z))
  return names
}

function catchLeft() {
  const hero = new Motion(jetty())
  walk(hero,0,-4.8)
  walk(hero,-0.22,0)
  hero.advance(1/60,-2.32/60,0,false,'up')
  return hero
}

test('walk from spawn, catch, pull, run, leap and step off the other roof', () => {
  const hero = catchLeft()
  const grip = path(hero.moves.find(m=>m.name==='catch'),0.5)
  assert.ok(grip.x>-1 && grip.x<-0.6 && grip.y>0.4 && grip.y<0.5)
  assert.deepEqual(finish(hero),['jump','catch','pull'])
  const y = hero.feet
  walk(hero,-1,0,true)
  assert.ok(hero.feet>y+0.5)
  walk(hero,1.02,0,true)
  hero.advance(1/60,4.3/60,0,true,'up')
  assert.deepEqual(until(hero,h=>h.moves[0]?.name==='land',4.3,0,true),['leap','land'])
  assert.ok(hero.x>1.8 && hero.feet>2.97)
  until(hero,h=>!h.moves.length)
  walk(hero,-0.09,0)
  assert.deepEqual(finish(hero),['fall','land'])
  assert.equal(hero.feet,0)
})

test('lower over the eave, release the hang and land on the path', () => {
  const hero = catchLeft()
  finish(hero)
  hero.advance(1/60,2.32/60,0,false,'down')
  assert.deepEqual(until(hero,h=>h.moves[0]?.live==='hang'),['fall','catch','hang'])
  assert.ok(hero.feet>0.4 && hero.feet<0.7)
  hero.advance(1/60,0,0,false,'down')
  assert.deepEqual(finish(hero),['fall','land'])
  assert.equal(hero.feet,0)
})

test('the shed wall ends at the roof and the camera can rise above it', () => {
  const hero = new Motion(jetty())
  const top = hero.w.roofs[0].h(-2)
  assert.equal(hero.floor(-2,0),0.135)
  assert.equal(hero.floor(-2,-3.85,top),top)
  assert.ok(hero.hits(-2,-3.85,0.135) && !hero.hits(-2,-3.85,top))
  assert.ok(!hero.clear(-2,top,-3.85) && hero.clear(-2,top+0.5,-3.85))
  assert.equal(hero.floor(0.86,10.91,0.71),0.71)
  assert.equal(hero.floor(2.12,-1.72,0.92),0.92)
})

test('run over a barrel, climb at walking speed, or pull up on a higher edge', () => {
  for (const [height,run,names] of [[0.92,true,['vault']],[0.92,false,['climb']],[1.8,false,['catch','pull']]]) {
    const w = jetty()
    w.circles.push({x:0,z:4.1,r:0.35,y0:0,y1:height})
    const hero = new Motion(w)
    hero.advance(1/60,0,-(run?4.3:2.32)/60,run,'up')
    const m = hero.moves[0]
    assert.equal(m.name,names[0])
    if (run) assert.ok(Math.abs((m.from.z-m.to.z)/m.seconds-4.3)<1e-6)
    assert.deepEqual(finish(hero),names)
    assert.equal(hero.feet,run?0:height)
  }
})

test('reject people, thin grips and an obstructed vault', () => {
  for (const solid of [{r:0.35,person:true},{r:0.22},{hx:0.17,hz:0.4,a:0}]) {
    const w = jetty()
    w[solid.r?'circles':'boxes'].push({...solid,x:0,z:4.1,y0:0,y1:1})
    const hero = new Motion(w)
    hero.advance(1/60,0,0,false,'up')
    assert.deepEqual(finish(hero),['jump','land'])
  }
  const w = jetty()
  w.circles.push({x:0,z:4.1,r:0.35,y0:0,y1:1},{x:0,z:4.1,r:0.12,y0:1.8,y1:3})
  const hero = new Motion(w)
  assert.equal(hero.vault(hero.around(0),hero.here(),4.3),false)
  assert.deepEqual(hero.moves,[])
})

test('100,000 seeded inputs keep a clear body, supported landings and finite moves', () => {
  const hero = new Motion(jetty())
  let seed = 1511, angle = 0, run = false, previous, frames = 0
  const random = () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/2**32
  for (let i=0; i<100000; i++) {
    if (i%35===0) {
      angle = Math.floor(random()*8)*Math.PI/4
      run = random()<0.6
    }
    const d = (run?4.3:2.32)/60, button = random()
    hero.advance(1/60,d*Math.sin(angle),d*Math.cos(angle),run,button<0.022?'up':button<0.03?'down':null)
    const where = () => `input ${i}: ${JSON.stringify(hero.here())}, ${hero.moves.map(m=>m.name)}`
    const {x,z,feet} = hero
    if (![x,z,feet].every(Number.isFinite)) assert.fail(where())
    if (!hero.moves.length) {
      if (!Number.isFinite(hero.floor(x,z,feet+UP)) || hero.body(x,z,feet,undefined,UP)) assert.fail(where())
    }
    if (hero.action !== previous && ['land','roll'].includes(hero.action?.name)) {
      if (Math.abs(hero.floor(x,z,feet)-feet)>1e-5) assert.fail(where())
    }
    frames = hero.action && hero.action===previous ? frames+1 : 0
    if (hero.action && !hero.action.live && frames>Math.ceil(60*hero.action.seconds)) assert.fail(where())
    if (hero.action?.live==='fly' && frames>360) assert.fail(where())
    previous = hero.action
  }
  finish(hero)
})
