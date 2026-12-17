import * as T from 'three'
import {scene,R,pick,at,box,cyl,line,oval,patch,pole,rect,flush,sin,cos,abs,max,min,PI} from './craft.js'
import {gable,carved,post,dark,brown,red,gold} from './town.js'

export const WEST=-98,EAST=-22,NORTH=-48,SOUTH=48
export const HILL=[-58,-8],SHRINE=[-46,22],BRIDGE=-52
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const riverZ=x=>36+2*sin(x*.08)
const route=[[-25,-5.5],[-31,-7],[-36,-8],[-45,-11],[-50,-9]]
const lanes=[[[-34,-8],[-40,6],[-46,13]],[[-40,6],[-56,14],[-57,25],[-52,30.5]]]
function toSegment(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a-t*dx,z-b-t*dz)
}
const toPath=(x,z,points)=>points.slice(1).reduce((m,p,i)=>min(m,toSegment(x,z,points[i],p)),Infinity)
export const onPath=(x,z)=>min(toPath(x,z,route),...lanes.map(l=>toPath(x,z,l)))<1.3

function natural(x,z){
  const d=Math.hypot(x-HILL[0],z-HILL[1])
  const hill=min(10,12*Math.exp(-d*d/(2*13*13)))
  const roll=.35*sin(x*.13)*cos(z*.11)*smooth(-30,-40,x)
  const ridge=7*smooth(-80,-98,x)
  return -2.2+2.45*smooth(-22,-30,x)+roll+hill+ridge
}
const level=natural(...SHRINE)
export function ground(x,z){
  let h=natural(x,z)
  h+=(level-h)*(1-smooth(8,22,Math.hypot(x-SHRINE[0],z-SHRINE[1])))
  h=Math.min(h,h*(1-smooth(44,49,abs(z)))-2.2*smooth(44,49,abs(z)))
  const bank=smooth(2.4,4.6,abs(z-riverZ(x)))
  return h*bank-2.6*(1-bank)
}
export function deck(x,z){
  if(abs(x-BRIDGE)<1.25&&abs(z-riverZ(BRIDGE))<5.2)return .62
  if(abs(z+5.5)<1&&x<=-18.2&&x>-27.5)return 0
  return null
}
export function steep(x,z){
  const e=.4
  return Math.hypot(ground(x+e,z)-ground(x-e,z),ground(x,z+e)-ground(x,z-e))/(2*e)
}
export function onLand(x,z){
  if(deck(x,z)!==null)return true
  if(x<WEST+2||x>-24.5||z<NORTH+1||z>SOUTH-1)return false
  return ground(x,z)>-.3&&steep(x,z)<.72
}
export function floor(x,z){
  const d=deck(x,z)
  return d??(x<-24.5?max(0,ground(x,z)):0)
}

function terrain(){
  const w=EAST-WEST+6,d=SOUTH-NORTH+6,geo=new T.PlaneGeometry(w,d,Math.round(w/1.2),Math.round(d/1.2))
  geo.rotateX(-PI/2);geo.translate((EAST+WEST)/2,0,(SOUTH+NORTH)/2)
  const pos=geo.attributes.position,colors=[],c=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=ground(x,z)
    pos.setY(i,h)
    const n=.025*sin(x*.37+z*.23)+.02*cos(x*.21-z*.41)+R(-.018,.018)
    if(h<-.4)c.set('#5b4a35')
    else if(onPath(x,z))c.set('#a07850')
    else if(h<.55&&x>-34)c.set('#c6a46e')
    else c.set(h>9?'#6d7a3a':'#57702f').lerp(new T.Color('#3f5a2a'),smooth(.5,3,h)*.5)
    colors.push(c.r+n,c.g+n,c.b+n*.6)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.receiveShadow=true
  scene.add(mesh)
}

function boardwalk(){
  for(let x=-18.6;x>-27.6;x-=.3)box(x,-.07,-5.5,.27,.13,2,pick(['#ae8059','#b68c64','#a87855']))
  for(let x=-19;x>-27.5;x-=2.2)for(const s of [-1,1])post(x,-5.5+s*1.05,.7,.1)
  rect(-23,-5.5,9.4,2,true)
}

function bridge(){
  const z0=riverZ(BRIDGE),y=.62
  for(let z=z0-5.2;z<z0+5.2;z+=.28)box(BRIDGE,y-.06,z,2.5,.12,.25,pick(['#9c6b47','#8f6142','#a5764f']))
  for(const s of [-1,1]){
    box(BRIDGE+s*1.2,y+.9,z0,.1,.1,10.4,brown)
    for(let z=z0-5;z<=z0+5;z+=2){
      cyl(BRIDGE+s*1.2,y-1.4,z,.13,3.6,dark,'oak')
      cyl(BRIDGE+s*1.2,y+.45,z,.06,.9,brown,'oak')
    }
  }
}

function istana(){
  const top=ground(...HILL)
  at(HILL[0],top,HILL[1],PI/2,()=>{
    for(let x=-7;x<=7;x+=2)for(const z of [-4,-1.4,1.4,4])cyl(x,.9,z,.17,1.8,dark,'oak')
    box(0,1.9,0,16,.25,10,brown)
    box(0,3.6,-.6,14,3.2,7.6,'#7d4630')
    for(let x=-6;x<=6;x+=2)box(x,3.7,3.25,.9,1.6,.1,'#241915')
    for(let x=-6.9;x<=6.9;x+=1.15)cyl(x,3.55,4.7,.11,3.1,dark,'oak')
    box(0,5.15,4.7,15,.22,.32,red)
    carved(15,5.02,4.86,gold,.3)
    gable(17,11.4,5.2,4.4,'#6e3b2c',true)
    gable(10,6.5,8.4,3.6,'#5e3328',true)
    at(0,0,5.6,0,()=>{
      for(let i=0;i<7;i++)box(0,1.75-i*.26,.35*i,3,.12,.38,brown)
      gable(4.6,3.4,3.9,1.9,'#6e3b2c',true)
    })
  })
  rect(HILL[0]-.5,HILL[1],10.5,16.5)
}

function masjid(){
  const [x0,z0]=SHRINE,y0=max(0,ground(x0,z0))
  at(x0,y0,z0,PI,()=>{
    box(0,.3,0,13,.6,13,'#d9c7a3','stone')
    for(let i=0;i<4;i++)box(0,.75-i*.15,7+i*.35,4,.15,.35,'#cbb791','stone')
    box(0,2.3,0,10,3.4,10,'#8a5636')
    for(let s=0;s<4;s++)at(0,0,0,s*PI/2,()=>{
      for(let x=-3;x<=3;x+=3)box(x,2.4,5.02,1.1,2,.1,'#241915')
      for(let x=-6;x<=6;x+=2)cyl(x,2.1,6.1,.13,3.1,dark,'oak')
    })
    const tiers=[[13.6,4,2.2],[8.6,6.6,2],[4.6,9,2.2]]
    for(const [w,y,h] of tiers){
      for(let s=0;s<4;s++)at(0,0,0,s*PI/2,()=>{
        patch('reed','#5a3a2c',6,4,(u,v)=>[(u-.5)*w*(1-v*.42),y+h*v,w*.5*(1-v*.42)],[3,3])
        line([-w*.5,y,w*.5],[w*.5,y,w*.5],.07,gold,'oak')
      })
      box(0,y-.5,0,w*.6,1,w*.6,'#7a4a30')
    }
    pole([0,11.2,0],[0,13.4,0],.32,gold,'plain',9,.04)
    oval(0,11.4,0,.6,.5,.6,gold)
  })
  rect(x0,z0,13,13)
}

function trees(){
  const spots=[]
  for(let i=0;i<220&&spots.length<70;i++){
    const x=R(WEST+4,-34),z=R(NORTH+3,SOUTH-3),h=ground(x,z)
    if(h<.3||onPath(x,z)||abs(z-riverZ(x))<6)continue
    if(Math.hypot(x-HILL[0],z-HILL[1])<12||Math.hypot(x-SHRINE[0],z-SHRINE[1])<11)continue
    if(spots.some(([a,b])=>Math.hypot(a-x,b-z)<4))continue
    spots.push([x,z])
    const tall=R(4.5,9),colour=pick(['#2f5128','#3d6030','#4a6a2e','#36502a'])
    cyl(x,h+tall*.4,z,.2,tall*.8,'#4a3527','oak',6)
    for(let j=0;j<3;j++)oval(x+R(-1.2,1.2),h+tall*R(.75,.95),z+R(-1.2,1.2),R(1.6,2.6),R(1.2,2),R(1.6,2.6),colour,6,4)
    rect(x,z,.5,.5)
  }
  flush()
}

export function land(){
  terrain()
  boardwalk()
  bridge()
  flush()
  istana()
  flush()
  masjid()
  flush()
  trees()
}
