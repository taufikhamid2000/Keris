import assert from 'node:assert/strict'
import test from 'node:test'
import {DOORS,LOW,ROOMS,SHELL,SOLID,STEPS,YARD,level,roomAt,walk} from '../../jetty/src/denah.js'

const go=(at,to,open=true,front=false)=>{
  let [x,z]=at
  for(let i=0;i<900;i++){
    const d=Math.hypot(to[0]-x,to[1]-z)
    if(d<0.08)break
    ;[x,z]=walk(x,z,(to[0]-x)/d*0.03,(to[1]-z)/d*0.03,open,front)
  }
  return [x,z]
}
const near=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<0.1,`${a} is not ${b}`)

test('he walks from the study through every room and back', () => {
  let at=[0,1.45]
  for(const to of [[1.38,1.6],[1.38,3.1],[1.5,2.9],[3,2.9],[3.4,0.5],[3,2.9],[1.5,2.9],[1.4,4.75],[3.1,4.75],[1.4,4.75],[1.38,3.1],[1.38,1.6],[0,1.45]]){
    at=go(at,to)
    near(at,to)
  }
})

test('the shut study door and the front door keep him in', () => {
  assert.equal(roomAt(...go([1.38,1.6],[1.38,4],false)),'study')
  assert.ok(go([0.7,5.5],[0.7,9])[1]<6.6)
})

test('he walks out to the gate, round the yard and back in', () => {
  let at=[1.4,4.75]
  for(const to of [[0.7,5.6],[0.7,8],[2,8],[0.7,8.6],[0.7,12],[0.75,16.5],[-5.4,16],[-5.4,1],[-5.4,11.6],[7,11.6],[9.4,8],[7,0.6],[7,11.6],[0.7,11.6],[0.7,8],[0.7,5.6]]){
    at=go(at,to,true,true)
    near(at,to)
  }
})

test('the ground falls smoothly down the steps', () => {
  assert.equal(level(0.7,5),0)
  assert.equal(level(0.7,8),0)
  for(let z=9;z<12;z+=0.03)assert.ok(Math.abs(level(0.7,z+0.03)-level(0.7,z))<0.03)
  assert.equal(level(0.7,14),LOW)
  assert.equal(level(7,4),LOW)
})

test('the shut front door keeps him out', () => {
  assert.equal(roomAt(...go([0.7,8],[0.7,5],true,false)),'porch')
})

test('he slides into a doorway he meets a little off centre', () => {
  let [x,z]=[1.75,1.5]
  for(let i=0;i<80;i++)[x,z]=walk(x,z,0,0.03,true)
  assert.equal(roomAt(x,z),'living')
})

test('no walk ends inside a wall or furniture', () => {
  let seed=7,at=[0,1.45]
  const r=()=>(seed=seed*16807%2147483647)/2147483647
  const seen=new Set()
  for(let i=0;i<4000;i++){
    const a=r()*7
    for(let k=0;k<25;k++){
      at=walk(...at,Math.cos(a)*0.07,Math.sin(a)*0.07,true,true)
      const [x,z]=at,within=([a,b,c,d],g=0)=>x>a-g&&x<c+g&&z>b-g&&z<d+g
      seen.add(roomAt(x,z))
      const out=within(YARD,-0.29)&&![SHELL,ROOMS.porch,STEPS].some(q=>within(q,0.29))
      assert.ok(out||Object.values(ROOMS).some(q=>within(q,-0.29))||Object.values(DOORS).some(q=>within(q,0.33)),`${at}`)
      assert.ok(!Object.values(SOLID).some(q=>within(q,0.2)),`${at}`)
    }
  }
  assert.equal(seen.size,6)
})
