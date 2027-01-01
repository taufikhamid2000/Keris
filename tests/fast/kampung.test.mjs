import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {LANE, laned, level, LOW, walk} = await import('../../jetty/src/denah.js')
const {PEOPLE, SIGHTS} = await import('../../jetty/src/kampung.js')
const {lang, say} = await import('../../jetty/src/words.js')

function reach(x, z) {
  const seen = new Map(), todo = [[x, z]], key = (a, b) => `${Math.round(a * 4)},${Math.round(b * 4)}`
  seen.set(key(x, z), [x, z])
  while (todo.length) {
    const [a, b] = todo.pop()
    for (const [u, v] of [[.25, 0], [-.25, 0], [0, .25], [0, -.25]]) {
      const [c, d] = walk(a, b, u, v, true, true)
      if (Math.hypot(c - a, d - b) > .2 && !seen.has(key(c, d))) seen.set(key(c, d), [c, d]), todo.push([c, d])
    }
  }
  return [...seen.values()]
}

test('the lane is shut until he opens the gate', () => {
  Object.assign(LANE, {open:false, way:false})
  assert.ok(reach(.75, 15).every(([x, z]) => z < 17.1 && x > -6 && x < 10))
})

test('he can walk the whole lane to every person and sight, and not out of it', () => {
  Object.assign(LANE, {open:true, way:true})
  const spots = reach(.75, 15)
  for (const o of [...SIGHTS.map(s => ({n:s.label, x:s.at[0], z:s.at[2], near:s.near, up:s.at[1]})), ...PEOPLE.map(p => ({n:p.name, x:p.at[0], z:p.at[1], near:p.near ?? 3.3, up:LOW + (p.up ?? 0) + 1.3}))]) {
    assert.ok(spots.some(([x, z]) => Math.hypot(x - o.x, z - o.z, o.up - LOW - 1.56) < o.near - .2), o.n)
  }
  assert.ok(Math.min(...spots.map(s => s[0])) > -42 && Math.max(...spots.map(s => s[0])) < 46)
  assert.ok(spots.some(([x]) => x < -38) && spots.some(([x]) => x > 42))
  for (const [x, z] of spots) if (laned(x, z)) assert.equal(level(x, z), LOW)
  Object.assign(LANE, {open:false, way:false})
})

test('everything said in the lane has Malay', async () => {
  const words = await import('node:fs').then(f => f.readFileSync(new URL('../../jetty/src/words.js', import.meta.url), 'utf8'))
  for (const line of [...PEOPLE.flatMap(p => p.lines), ...SIGHTS.flatMap(s => [s.label, s.say])]) assert.ok(words.includes(`'${line}':`), line)
  assert.ok(lang && say)
})
