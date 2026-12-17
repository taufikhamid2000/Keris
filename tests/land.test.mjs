import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {ground,onLand,floor,deck,steep,riverZ,HILL,SHRINE,BRIDGE,WEST}=await import('../src/land.js')

const walk=(points,step=.25)=>{
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)/step)
  for(let k=0;k<=n;k++){
   const x=a+(c-a)*k/n,z=b+(d-b)*k/n
   assert.ok(onLand(x,z),'blocked at '+x.toFixed(2)+', '+z.toFixed(2))
  }
 }
}

test('the market and the bay are untouched', () => {
 for(const [x,z] of [[0,9],[1,-10],[12,-4],[4,5],[-15,0],[-23,10]]){
  assert.equal(onLand(x,z),false)
  assert.equal(floor(x,z),0)
 }
})

test('the gate path climbs to the palace stairs', () => {
 walk([[-19,-5.5],[-25,-5.5],[-31,-7],[-36,-8],[-45,-11],[-50,-9]])
 assert.ok(floor(-50,-9)>5,'the stairs stand high on the hill')
})

test('lanes reach the mosque and cross the river only by the bridge', () => {
 walk([[-34,-8],[-40,6],[-46,13]])
 walk([[-40,6],[-56,14],[-57,25],[-52,30.5],[BRIDGE,riverZ(BRIDGE)+5]])
 for(const x of [-30,-45,-60,-80])assert.equal(onLand(x,riverZ(x)),false,'river at '+x)
 assert.equal(deck(BRIDGE,riverZ(BRIDGE)),.62)
})

test('the palace stands on a level hilltop and the mosque on flat ground', () => {
 const spread=(cx,cz,w,d)=>{
  const h=[];for(let x=-w/2;x<=w/2;x+=1)for(let z=-d/2;z<=d/2;z+=1)h.push(ground(cx+x,cz+z))
  return Math.max(...h)-Math.min(...h)
 }
 assert.ok(spread(HILL[0],HILL[1],8,14)<1.2)
 assert.ok(spread(...SHRINE,12,12)<1)
 assert.ok(ground(...HILL)>9)
})

test('the edges are not walkable and steep ground is refused', () => {
 assert.equal(onLand(WEST,0),false)
 assert.equal(onLand(-40,-47.5),false)
 assert.ok(steep(-45,-11)<.72)
})
