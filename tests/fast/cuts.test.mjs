import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {loadHero} from '../../jetty/src/hero.js'
import {loadShop} from '../../jetty/src/shop.js'
import {pieces, cuts} from '../../jetty/src/dye.js'
import {fitting} from '../../jetty/src/physique.js'

test('independent cuts cost once per heir and revert without losing dye', async () => {
  const {part, p, folk, world, tick} = await field(loadShop)
  folk.list.push({who:'devi',name:'Devi',x:0,y:0,z:2,a:Math.PI})
  world.pitis = 34
  tick()
  const click = name => [...document.querySelectorAll('#shop nav button')].find(b=>b.querySelector('span').textContent===name).click()
  const {shop} = part
  shop.open()
  shop.give('shirt','songket')
  for (const [page,item] of [['Shirt cut','Loose baju'],['Headcloth fold','Tengkolok']]) {
    click(page)
    click(item)
    click('Back')
  }
  assert.equal(world.pitis,0)
  assert.equal(world.fine,1)
  click('Shirt cut')
  click('As it was')
  assert.equal(shop.wearing['damak:cut'],undefined)
  assert.equal(shop.wearing['damak:fold'],'tengkolok')
  click('Loose baju')
  shop.close()
  const saved = JSON.parse(JSON.stringify(part.keep()))
  assert.equal(saved.shop.wearing['damak:cut'],'baju')
  assert.equal(saved.shop.wearing['damak:shirt'],'songket')
  p.parts.push({heirs:{holder:'wan'}})
  shop.open()
  click('Headcloth fold')
  click('Tengkolok')
  assert.equal(shop.wearing['wan:fold'],undefined)
  shop.close()
  const other = await loadShop({world,folk})
  other.recall(saved)
  assert.deepEqual(other.keep(),saved)
})

test('both cuts fit all four rigs and restore trained meshes without drift',async()=>{
  await field(async ({renderer})=>{
    for (const dir of ['hero/','people/awang/','people/suri/','people/steward/']) {
      const man = await loadHero(renderer,{dir}), parts = pieces(man.meshes)
      assert.ok(parts.shirt.length,dir)
      assert.equal(parts.head.length===0,dir==='people/suri/')
      const cut = cuts(man,parts), fit = fitting(man)
      const indices = man.meshes.map(m=>m.geometry.index)
      for (const size of [-.6,0,1.2]) {
        fit(size,size)
        const mesh = b=>b.mesh.geometry.attributes.position.array
        const before = man.meshes.map(m=>m.geometry.attributes.position.array.slice())
        cut('baju','tengkolok')
        const hat = man.bone.head.getObjectByName('tengkolok')
        assert.ok(Object.hasOwn(hat.material,'onBeforeCompile'),'the game shader needs patch()')
        assert.ok(hat.visible)
        assert.ok(parts.shirt.some(b=>b.vertices.some(i=>Math.hypot(...[0,1,2].map(k=>mesh(b)[3*i+k]-before[man.meshes.indexOf(b.mesh)][3*i+k]))>.015)),dir)
        for (const b of parts.head) {
          assert.ok(b.mesh.geometry.index.count < indices[man.meshes.indexOf(b.mesh)].count)
          assert.equal(b.mesh.geometry.index.count%3,0)
        }
        cut(null,null)
        assert.ok(!hat.visible)
        man.meshes.forEach((m,i)=>assert.equal(m.geometry.index,indices[i]))
        man.meshes.forEach((m,i)=>assert.ok(m.geometry.attributes.position.array.every((v,j)=>v===before[i][j]),dir))
      }
    }
    return {}
  })
})
