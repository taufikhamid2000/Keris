import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {indoors, sound} = await import('../../jetty/src/sound.js')
const {CX, CZ, TOP} = await import('../../jetty/src/map.js')

const delays = [], levels = []
let into = 0
const param = () => ({value:0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime(v) { levels.push([this, v]) }})
const node = () => ({gain:param(), frequency:param(), Q:param(), pan:param(), delayTime:param(), start() {}, stop() {}, connect(to) { if (to === delays[0]) into++; return to }})
globalThis.AudioContext = window.AudioContext = class {
  state = 'running'
  currentTime = 0
  sampleRate = 100
  destination = node()
  createDelay() { const d = node(); delays.push(d); return d }
  createBuffer(_, n) { return {getChannelData:() => new Float32Array(n)} }
}
for (const k of ['Gain', 'StereoPanner', 'BiquadFilter', 'Oscillator', 'BufferSource', 'DynamicsCompressor']) window.AudioContext.prototype['create' + k] = node

const hall = {x:CX, z:CZ, feet:TOP + 3.06}, mosque = {x:-51, z:-47, feet:1.62}, jetty = {x:0, z:0, feet:0}
const bone = {getWorldPosition:v => v.set(0, 9, 0)}
const heard = (at, cue) => {
  Object.assign(p, at)
  p.heard.push(cue)
  into = 0
  levels.length = 0
  hear(0.016)
  return into
}
const p = {...jetty, speed:0, w:{roofs:[], floors:[]}, roof:() => -9, hero:{bone:{foot_l:bone, foot_r:bone}}}, hear = sound(p)
window.dispatchEvent(new window.KeyboardEvent('keydown', {code:'KeyO'}))

test('the palace and the masjid are indoors, their yards and roofs are not', () => {
  assert.ok(indoors(hall) && indoors(mosque))
  for (const at of [jetty, {...hall, z:CZ + 12}, {...hall, feet:TOP}, {...hall, feet:TOP + 30}, {...mosque, x:-41}, {...mosque, feet:6.5}, {...hall, away:true}]) assert.ok(!indoors(at))
})

test('a hit rings indoors and stays dry outdoors', () => {
  assert.equal(heard(jetty, 'hit'), 0)
  assert.ok(heard(hall, 'hit') > 0)
  assert.ok(heard(mosque, 'hurt') > 0)
})

test('a warning gets no echo and hushes the one still ringing', () => {
  for (const cue of ['swing', {cue:'threat', pan:0.85}]) {
    assert.equal(heard(hall, cue), 0)
    assert.ok(levels.some(([, v]) => v === 0))
  }
})
