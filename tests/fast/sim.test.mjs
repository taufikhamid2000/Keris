import test from 'node:test'
import assert from 'node:assert/strict'
import {FOES, arena} from './sim.mjs'

test('timing beats two armed guards more often than hammering strike', async () => {
  const play = await arena(), foes = FOES['Guards, spear and fists']
  const wins = player => Array.from({length:12}, (_, n) => play(foes, player, n + 1)).filter(r => r.won).length
  const timed = wins('perfect'), mashed = wins('masher')
  assert.ok(timed >= 10 && mashed <= 9, `${timed} and ${mashed} of 12`)
})
