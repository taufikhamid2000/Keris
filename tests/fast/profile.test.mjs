import test from 'node:test'
import assert from 'node:assert/strict'
import {guess, PROFILES} from '../../jetty/src/profile.js'

test('each device gets its profile and anything unknown gets the Deck one', () => {
  for (const [gpu, phone, want] of [
    ['Adreno (TM) 740', true, 'phone'],
    ['ANGLE (AMD, AMD Custom GPU 0405 (0x0000163F) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, 'deck'],
    ['ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)', false, 'deck'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)', false, 'deck'],
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', false, 'pc'],
    ['ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11)', false, 'pc'],
    ['ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)', false, 'pc'],
    ['Apple M2', false, 'pc'],
    ['', false, 'deck'],
  ]) assert.equal(guess(gpu, phone), want, gpu)
})

test('phone never asks for more than Deck, or Deck for more than PC', () => {
  const {phone, deck, pc} = PROFILES
  for (const k in deck) if (k !== 'name') assert.ok(phone[k] <= deck[k] && deck[k] <= pc[k], k)
})
