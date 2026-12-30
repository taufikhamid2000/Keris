import test from 'node:test'
import assert from 'node:assert/strict'
import {primaryActions} from '../../jetty/src/actions.js'
import {MS} from '../../jetty/src/words.js'

test('primary controls match the mode and have Malay labels', () => {
  for (const [name, up, dash] of [
    [null, 'Jump', 'Sprint'],
    ['ride', 'Jump', 'Sprint'],
    ['fight', 'Dodge', 'Strike'],
    ['swim', null, 'Sprint'],
    ['row', null, 'Sprint'],
    ['ship', null, 'Sprint'],
  ]) {
    const actions = primaryActions(name && {name})
    assert.deepEqual([actions.up, actions.dash], [up, dash], name ?? 'on foot')
    for (const label of [up, dash]) if (label) assert.ok(MS[label], label)
  }
})

test('other modes keep their own actions without inheriting Jump and Sprint', () => {
  for (const name of ['sit', 'sleep', 'work', 'fish', 'grill', 'sip', 'raga', 'crouch', 'ladder', 'caught', 'arrest', 'hand', 'now', 'new-mode']) {
    const {up, dash} = primaryActions({name})
    assert.equal(up, null, name)
    assert.equal(dash, null, name)
  }
})

test('a ladder and stepping into the sampan offer no Sprint', () => {
  for (const name of ['ship', 'row']) assert.deepEqual(primaryActions({name, steady:true}), {up:null, dash:null})
})
