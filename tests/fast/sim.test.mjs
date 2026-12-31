import test from 'node:test'
import assert from 'node:assert/strict'
import {FOES, arena} from './sim.mjs'
import {hash} from './built.mjs'

test('timing beats two armed guards more often than hammering strike', async () => {
  const play = await arena(), foes = FOES['Guards, spear and fists']
  const wins = player => Array.from({length:12}, (_, n) => play(foes, player, n + 1)).filter(r => r.won).length
  const timed = wins('perfect'), mashed = wins('masher')
  assert.ok(timed >= 10 && mashed <= 9, `${timed} and ${mashed} of 12`)
})

test('seeded fights go the same way frame by frame', async () => {
  const play = await arena(), went = {}
  for (const [name, player, n] of [['Dock thugs, two', 'new', 2], ['Guards, spear and fists', 'masher', 3], ['Robber crew', 'perfect', 4], ['Pak Damar, third lesson', 'new', 5]]) {
    const film = []
    play(FOES[name], player, n, ({p, part:{fight}, cam}, list) => {
      const {t, ...now} = fight.state, {bone} = p.hero
      p.pose(1 / 60)
      film.push([p.x, p.z, p.heading, p.yaw, p.energy, cam.position.toArray(), p.heard.splice(0), now, t, p.acts.map(a => a.label), list.map(f => [f.b.x, f.b.z, f.b.yaw, f.st, f.t, f.cd, f.hp, f.pose]), [bone.head, bone.hand_r, bone.foot_l].map(b => b.quaternion.toArray())])
      cam.position.set(p.x, p.feet + 2, p.z + 3)
      cam.updateMatrixWorld()
    })
    went[name] = [film.length, hash(film)]
  }
  assert.deepEqual(went, {
    'Dock thugs, two':[209, 'c529f0769328'],
    'Guards, spear and fists':[381, '312b1cd7e661'],
    'Robber crew':[385, '174c9bed16df'],
    'Pak Damar, third lesson':[1290, '2c476754f098'],
  })
})
