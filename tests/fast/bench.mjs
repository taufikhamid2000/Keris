import {Bone, Group} from 'three'
import {Player} from '../../jetty/src/player.js'
import {loadKerja} from '../../jetty/src/kerja.js'
import {air} from '../../jetty/src/hours.js'
import {file} from '../../jetty/src/load.js'
import {translate} from '../../jetty/src/words.js'

export async function atBench(time = 'evening') {
  translate(document.body)
  document.querySelector('#load').remove()
  document.querySelector('#help').hidden = false
  const pose = JSON.parse(new TextDecoder().decode(await file('hero/pose.json')))
  const bones = Object.keys(pose.bones)
  air.name = time

  const floor = {x0:-900, x1:900, z0:-900, z1:900, y:0}
  const world = {away:1, boxes:[], circles:[], roofs:[], floors:[floor]}
  const part = await loadKerja({world, S:{land:{mats:{}}, hideInDeck:[], hideInWater:[]}, folk:{list:[]}})
  const bone = Object.fromEntries(bones.map(name => [name, new Bone()]))
  const player = new Player(world, document.createElement('canvas'), {group:new Group(), bone, meshes:[]})
  player.parts = [part]
  part.update(player, null, 0)
  const seat = part.kerja.seats.find(s => s.bench)
  floor.y = seat.y
  Object.assign(player, {x:seat.x, z:seat.z, feet:seat.y})

  function tick() {
    player.step(1/60)
    player.offer = null
    player.acts = []
    part.update(player, null, 1/60)
    player.ui.draw()
  }
  tick()
  return {player, tick}
}
