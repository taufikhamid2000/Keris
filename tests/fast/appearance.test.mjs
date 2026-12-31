import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {loadShop} from '../../jetty/src/shop.js'
import {loadSteed} from '../../jetty/src/steeds.js'
import {loadHero} from '../../jetty/src/hero.js'
import {pieces,cuts} from '../../jetty/src/dye.js'
import {fitting} from '../../jetty/src/physique.js'

test('switching hairstyles and jaw shapes restores each fitted model exactly',async()=>{
  await field(async ({renderer})=>{
    for (const dir of ['hero/','people/awang/','people/suri/','people/steward/']) {
      const man=await loadHero(renderer,{dir}), cut=cuts(man,pieces(man.meshes))
      fitting(man)(.7,.45)
      const head=man.bone.head, skin=man.meshes.find(m=>m.name==='skin').geometry.attributes.position.array
      const before=skin.slice()
      cut('baju','tengkolok',undefined,'curls','broad')
      const curls=head.getObjectByName('curls')
      assert.ok(curls.visible && skin.some((v,i)=>Math.abs(before[i]-v)>.004))
      cut('baju','tengkolok',undefined,'braid','taper')
      assert.ok(!curls.visible && head.getObjectByName('braid').visible)
      assert.ok(skin.some((v,i)=>Math.abs(before[i]-v)>.002))
      cut('baju','tengkolok')
      assert.ok(!head.getObjectByName('braid').visible && head.getObjectByName('tengkolok').visible)
      assert.ok(skin.every((v,i)=>v===before[i]))
    }
    return {}
  })
})

test('Devi previews without charging and saves saddles by animal and faces by ancestor',async()=>{
  const herd=await Promise.all(['horse','elephant'].map(async (name,i)=>({name,steed:await loadSteed(name,i?2.4:1)})))
  const heirs={holder:'damak'}
  const {part,world,folk,tick}=await field(loadShop,{also:[{herd,heirs}]})
  folk.list.push({who:'devi',name:'Devi',x:0,y:0,z:2,a:Math.PI})
  tick()
  const {shop}=part
  const row=name=>[...document.querySelectorAll('#shop nav button')].find(b=>b.querySelector('span').textContent===name)
  const horse=herd[0].steed, seat=[...horse.marks.seat]
  world.pitis=46
  shop.open()
  row('Horse saddle').click()
  row('High back').onpointerenter({pointerType:'mouse'})
  const high=horse.bone.spine.getObjectByName('high')
  assert.ok(high.visible)
  shop.close()
  assert.equal(high.visible,false)
  assert.equal(world.pitis,46)
  shop.open()
  for (const [page,item] of [['Horse saddle','Rolled leather'],['Elephant saddle','High back'],['Face','Broad jaw'],['Hair','Low braid']]){
    row(page).click()
    row(item).click()
    row('Back').click()
  }
  assert.equal(world.pitis,10)
  assert.equal(shop.wearing.elephantSeat,undefined)
  assert.deepEqual(horse.marks.seat,seat)
  shop.give('elephantSeat','high')
  assert.ok(herd[1].steed.bone.spine.getObjectByName('high').visible)
  shop.close()
  heirs.holder='som'
  shop.open()
  row('Face').click()
  row('High cheekbones').click()
  shop.close()
  const other=await loadShop({world,folk})
  other.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.deepEqual(other.shop.wearing,{'damak:hair':'braid','damak:face':'broad','som:face':'taper',horseSeat:'roll',elephantSeat:'high'})
})
