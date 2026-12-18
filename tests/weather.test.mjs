import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {phases,nextPhase,phaseName,newWeather,stepWeather,restUntil,PHASES}=await import('../src/weather.js')
const {rng}=await import('../src/chickens.js')

test('the presets match the old golden hour and daylight exactly', () => {
 assert.deepEqual(phases(17.5),{late:1,night:0})
 assert.deepEqual(phases(11),{late:0,night:0})
 assert.equal(phases(23).night,1)
 assert.equal(phases(2).night,1)
})

test('the sky changes smoothly through a whole day', () => {
 let prev=phases(0)
 for(let h=.01;h<=24;h+=.01){
  const p=phases(h)
  assert.ok(Math.abs(p.late-prev.late)<.02&&Math.abs(p.night-prev.night)<.02,'jump at '+h)
  prev=p
 }
})

test('T steps through the four times of day and wraps', () => {
 let h=11,seen=[]
 for(let i=0;i<4;i++){const [name,at]=nextPhase(h);seen.push(name);h=at;assert.equal(phaseName(h),name)}
 assert.deepEqual(seen,['Golden hour','Night','Morning','Daylight'])
 assert.equal(PHASES.length,4)
})

test('showers come and go and never exceed full rain', () => {
 const w=newWeather(),random=rng(5)
 let wet=0,dry=0
 for(let i=0;i<24*60*4;i++){stepWeather(w,1/60,random);assert.ok(w.rain>=0&&w.rain<=1);w.rain>.3?wet++:dry++}
 assert.ok(wet>0&&dry>wet,'some rain, mostly dry')
})

test('sleeping at night wakes you in the morning, resting by day waits for evening', () => {
 assert.equal(restUntil(22),7)
 assert.equal(restUntil(3),7)
 assert.equal(restUntil(10),17.5)
})
