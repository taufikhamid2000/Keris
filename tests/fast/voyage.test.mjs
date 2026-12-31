import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {ROUND, TIDE, voyage} = await import('../../jetty/src/traders.js')
const {FLEET, PORTS} = await import('../../jetty/src/berths.js')
const {height} = await import('../../jetty/src/map.js')
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

test('trader ships leave the jetty, sail out and come back without a jump, a scrape or running aground', () => {
  const guests = FLEET.filter(o => o.docked)
  assert.deepEqual(guests.map(o => o.docked), ['upeh', 'hilir'])
  for (const o of guests) {
    const ship = {berth:{x:o.x, z:o.z}, out:o.out}, port = PORTS.find(p => p.id === o.docked), others = FLEET.filter(q => !q.docked)
    let was = voyage(ship, 0), seen = new Set()
    for (let t = 0; t <= ROUND; t += 0.5) {
      const p = voyage(ship, t), fx = -Math.sin(p.hd), fz = -Math.cos(p.hd)
      seen.add(p.state)
      assert.ok(Math.hypot(p.x - was.x, p.z - was.z) < 2.6, `${o.docked} jumps at ${t}`)
      assert.ok(Math.abs(wrap(p.hd - was.hd)) < 0.09, `${o.docked} spins at ${t}: ${was.hd} to ${p.hd}`)
      for (const n of [-11.5, 0, 11.5]) {
        const x = p.x + fx * n, z = p.z + fz * n
        assert.ok(height(x, z, false) < -1.45 - 1.4 || p.state === 'moored', `${o.docked} aground at ${t}`)
        if (z < port.z1 + 1) assert.ok(Math.abs(x - port.x) > 1.05 + 1.2, `${o.docked} scrapes the jetty at ${t}`)
        for (const q of others) assert.ok(Math.hypot(q.x - x, q.z - z) > 17, `${o.docked} meets ship ${q.i} at ${t}`)
      }
      was = p
    }
    assert.deepEqual([...seen], ['moored', 'leaving', 'away', 'coming'])
  }
})
