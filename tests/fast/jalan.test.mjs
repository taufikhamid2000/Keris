import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {length, route} = await import('../../jetty/src/jalan.js')
const {BRIDGE} = await import('../../jetty/src/plan.js')
const {height} = await import('../../jetty/src/map.js')

test('the horse keeps to roads, crosses the bridge and never heads through deep water', () => {
  for (const [from, to] of [[[-10, -40], [-330, -60]], [[-10, -40], [410, -90]], [[-300, -90], [30, -570]], [[-60, -900], [-20, -70]]]) {
    const way = route(from, to), straight = Math.hypot(from[0] - to[0], from[1] - to[1])
    assert.deepEqual(way.at(-1), to)
    assert.ok(length(way, from) < straight * 2.4, `${from} to ${to}`)
    let [x, z] = from
    for (const [u, v] of way) {
      const n = Math.ceil(Math.hypot(u - x, v - z) / 3)
      for (let i = 1; i <= n; i++) {
        const a = x + (u - x) * i / n, b = z + (v - z) * i / n, bridge = a > BRIDGE.x0 - 4 && a < BRIDGE.x1 + 4 && Math.abs(b - BRIDGE.z) < 4 || a < -60 && a > -100 && b < -368 && b > -416
        assert.ok(bridge || height(a, b) > -1.2, `water at ${a.toFixed()}, ${b.toFixed()}`)
      }
      [x, z] = [u, v]
    }
  }
})
