import {tree,fronds} from './rainforest.js'
import * as T from 'three'
import {scene,R,pick,at,box,cyl,line,oval,face,pole,rect,flush,discard,world,sin,cos,abs,max,min,PI} from './craft.js'
import {solid} from './body.js'
import {kampung,HOUSES} from './kampung.js'
import {post,dark,brown,gold} from './town.js'
import {palm} from './grove.js'
import {throne} from './perabot.js'
import {buildings,SITES,JETTIES} from './buildings.js'

export const WEST=-240,EAST=-22,NORTH=-170,SOUTH=170,SEA=60
export const HILL=[-100,-52],SHRINE=[-70,66],BRIDGE=-40,FORD=-150,PADDOCK=[-58,-80]
export const SAWAH={x0:-184,x1:-140,z0:-21,z1:9}
const YARD=[SHRINE[0]+2.8,SHRINE[1]]
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const bump=(v,c,w)=>Math.exp(-(((v-c)/w)**2))
const ends=x=>158+5*sin(x*.05)+3*cos(x*.13)
export const inland=(x,z)=>min(coast(z)-x,ends(x)-abs(z))
export function coast(z){
  const shape=z>0?26*bump(z,95,20)-26*smooth(115,165,z):14*bump(z,-80,15)-14*smooth(-92,-128,z)
  return EAST+(shape+4*sin(z*.09))*smooth(50,68,abs(z))
}
const width=x=>1+.4*smooth(-60,-130,x)
export const riverZ=x=>36+2*sin(x*.08)+smooth(-55,-120,x)*18*sin((x+55)*.022)
export const ROUTES={
  istana:[[-25,-5.5],[-31,-7],[-40,-14],[-55,-24],[-70,-36],[-80,-48],[-86.5,-52]],
  masjid:[[-36,-9.5],[-38,6],[-40,20],[-40,30],[-40,42],[-44,52],[-52,62],[-51,66]],
  hulu:[[-44,52],[-70,46],[-100,44],[-130,47],[-160,51],[-192,51]],
  ford:[[-150,49],[-150,FORD_N()],[-150,FORD_S()],[-146,4],[-130,-16],[-110,-26],[-94,-33],[-86.5,-48]],
  pantai:[[-40,-14],[-36,-40],[-40,-70],[-45,-95],[-45,-140]],
  paddock:[[-41.6,-78],[-48,-80]],
  pekan:[[-41,-12],[-43,-7.5],[-60,-7.5]],
  bendahara:[[-55,-24],[-64,-8],[-69.5,6]]
}
function FORD_N(){return riverZ(FORD)+9}
function FORD_S(){return riverZ(FORD)-9}
function toSegment(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a-t*dx,z-b-t*dz)
}
const toPath=(x,z,points)=>points.slice(1).reduce((m,p,i)=>min(m,toSegment(x,z,points[i],p)),Infinity)
const toRoads=(x,z)=>min(...Object.values(ROUTES).map(l=>toPath(x,z,l)))
export const onPath=(x,z)=>toRoads(x,z)<1.3

const KNOLLS=[[-190,-100,13,18],[-155,128,11,16],[-62,-150,7,12],[-118,102,6,13],[-205,40,8,14]]
function natural(x,z){
  const s=inland(x,z)
  const e=Math.hypot((x-HILL[0])/22,(z-HILL[1])/26),top=1-smooth(.85,1.05,e)
  const hill=15*(1-smooth(.85,2.7,e))
  const knolls=KNOLLS.reduce((h,[kx,kz,kh,kr])=>h+kh*Math.exp(-((x-kx)**2+(z-kz)**2)/(2*kr*kr)),0)
  const ridge=16*smooth(-198,-236,x)+9*smooth(110,140,abs(z))
  const roll=.35*sin(x*.13)*cos(z*.11)*smooth(8,18,s)+.9*(1+sin(x*.029+1.3)*cos(z*.034-.4))*smooth(25,60,s)
  return -2.2-2.4*smooth(0,-14,s)-6*smooth(-12,-46,s)+2.45*smooth(0,8,s)+roll*(1-top)+hill+(knolls+ridge)*smooth(10,40,s)
}
const PADS=[[...YARD,15.5,15.5,7],[(SAWAH.x0+SAWAH.x1)/2,(SAWAH.z0+SAWAH.z1)/2,(SAWAH.x1-SAWAH.x0)/2+1,(SAWAH.z1-SAWAH.z0)/2+1,7],[...PADDOCK,11,8,14],[-51,-5.5,9,6,9],[-80,6,11,10,10]]
  .map(([x,z,hx,hz,m])=>({x,z,hx,hz,m,level:max(.4,natural(x,z))}))
export function ground(x,z){
  let h=natural(x,z)
  for(const p of PADS)h+=(p.level-h)*(1-smooth(0,p.m,max(abs(x-p.x)-p.hx,abs(z-p.z)-p.hz)))
  const s=inland(x,z)
  const w=width(x),bank=smooth(2.4*w,4.6*w,abs(z-riverZ(x))),wet=(1-bank)*smooth(-214,-204,x)
  return h*(1-wet)+min(h,-3.4)*wet
}
const BRIDGES=[{x:BRIDGE,half:5.2},{x:FORD,half:7.4}]
function span(b){
  if(!b.z0){b.z0=riverZ(b.x);b.a=max(.62,ground(b.x,b.z0-b.half-.3));b.c=max(.62,ground(b.x,b.z0+b.half+.3))}
  return b
}
export function deck(x,z){
  for(const b of BRIDGES)if(abs(x-b.x)<1.25&&abs(z-riverZ(b.x))<b.half){
    const {z0,a,c,half}=span(b)
    return a+(c-a)*(z-z0+half)/(2*half)
  }
  if(abs(z+5.5)<1&&x<=-18.2&&x>-27.5)return 0
  for(const j of JETTIES)if(x>=j.x0&&x<=j.x1&&z>=j.z0&&z<=j.z1)return j.y
  return null
}
export function steep(x,z){
  const e=.4
  return Math.hypot(ground(x+e,z)-ground(x-e,z),ground(x,z+e)-ground(x,z-e))/(2*e)
}
const town=(x,z)=>x>-24.5&&abs(z)<46
export function onLand(x,z){
  if(deck(x,z)!==null)return true
  if(x<WEST+2||x>SEA||z<NORTH+2||z>SOUTH-2||town(x,z))return false
  return ground(x,z)>-.3&&steep(x,z)<.72
}
export function floor(x,z){
  const d=deck(x,z)
  return d??(town(x,z)?0:max(0,ground(x,z)))
}
function terrain(){
  const x0=WEST-3,x1=SEA,z0=NORTH-3,z1=SOUTH+3
  const geo=new T.PlaneGeometry(x1-x0,z1-z0,Math.round((x1-x0)/1.4),Math.round((z1-z0)/1.4))
  geo.rotateX(-PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2)
  const pos=geo.attributes.position,colors=[],c=new T.Color(),forest=new T.Color('#3f5a2a'),high=new T.Color('#4d5f32')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=ground(x,z),s=inland(x,z)
    pos.setY(i,h)
    const n=.022*sin(x*.37+z*.23)+.021*cos(x*.21-z*.41)+R(-.016,.016)+.014*sin(x*1.22+z)*sin(z*.9)
    if(h<-.4)c.set(s<0?'#8a7350':'#5b4a35')
    else if(onPath(x,z))c.set('#b48a59')
    else if(s<9&&h<1.2)c.set('#c6a46e')
    else c.set('#668537').lerp(forest,smooth(.5,3,h)*.5).lerp(high,smooth(8,16,h)*.6)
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

function bridges(){
  for(const b of BRIDGES){
    const {x,z0,half}=span(b),y=z=>deck(x,z)
    for(let z=z0-half;z<z0+half;z+=.28)box(x,y(z)-.06,z+.14,2.5,.12,.25,pick(['#9c6b47','#8f6142','#a5764f']))
    for(const s of [-1,1]){
      line([x+s*1.2,y(z0-half+.1)+.9,z0-half+.1],[x+s*1.2,y(z0+half-.1)+.9,z0+half-.1],.07,brown)
      for(let z=z0-half+.2;z<=z0+half;z+=2){
        cyl(x+s*1.2,y(z)-1.4,z,.13,3.6,dark,'oak')
        cyl(x+s*1.2,y(z)+.45,z,.06,.9,brown,'oak')
      }
    }
  }
}

function sawah(){
  const w=(SAWAH.x1-SAWAH.x0)/5,d=10,level=ground((SAWAH.x0+SAWAH.x1)/2,(SAWAH.z0+SAWAH.z1)/2)
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const x=SAWAH.x0+w*(i+.5),z=SAWAH.z0+d*(j+.5)
    box(x,level+.02,z,w-1.5,.04,d-1.5,pick(['#7f9a4a','#86a04c','#738f45']),'plain')
    for(let r=-d/2+1.4;r<d/2-1;r+=.6)box(x,level+.08,z+r,w-2,.08,.12,pick(['#5f8a35','#6a9338']),'plain')
  }
  at(SAWAH.x1+3,ground(SAWAH.x1+3,SAWAH.z0+4),SAWAH.z0+4,0,()=>{
    for(const [px,pz] of [[-1.2,-1],[1.2,-1],[-1.2,1],[1.2,1]])cyl(px,.9,pz,.07,1.8,dark,'oak',6)
    box(0,1.85,0,1.6,.08,1.4,'#7d5233')
    face('reed',[[-1.7,1.9,-1.5],[1.7,1.9,-1.5],[0,2.9,0]],'#7a5a38')
    face('reed',[[1.7,1.9,1.5],[-1.7,1.9,1.5],[0,2.9,0]],'#7a5a38')
    face('reed',[[-1.7,1.9,1.5],[-1.7,1.9,-1.5],[0,2.9,0]],'#7a5a38')
    face('reed',[[1.7,1.9,-1.5],[1.7,1.9,1.5],[0,2.9,0]],'#7a5a38')
  })
  rect(SAWAH.x1+3,SAWAH.z0+4,2.6,2.2)
}

function paddock(){
  const [px,pz]=PADDOCK,hx=9,hz=6,y=ground(px,pz)
  const rail=(x0,z0,x1,z1)=>{
    const l=Math.hypot(x1-x0,z1-z0),n=max(1,Math.round(l/2.4))
    for(let i=0;i<=n;i++)cyl(x0+(x1-x0)*i/n,y+.6,z0+(z1-z0)*i/n,.08,1.2,dark,'oak',6)
    for(const h of [.55,1.05])line([x0,y+h,z0],[x1,y+h,z1],.05,brown)
    solid(min(x0,x1)-.06,min(z0,z1)-.06,max(x0,x1)+.06,max(z0,z1)+.06,y-1,y+1.15)
  }
  rail(px-hx,pz-hz,px+hx,pz-hz);rail(px-hx,pz+hz,px+hx,pz+hz);rail(px-hx,pz-hz,px-hx,pz+hz)
  rail(px+hx,pz-hz,px+hx,pz-1.6);rail(px+hx,pz+1.6,px+hx,pz+hz)
  at(px-hx+2.6,y,pz-hz+2.2,0,()=>{
    for(const [sx,sz] of [[-2,-1.6],[2,-1.6],[-2,1.6],[2,1.6]])cyl(sx,1.25,sz,.09,2.5,dark,'oak',6)
    face('reed',[[-2.6,2.2,2.2],[2.6,2.2,2.2],[2.6,2.9,-2.1],[-2.6,2.9,-2.1]],'#7a5a38')
    oval(0,.35,-.6,1.2,.5,.9,'#c2a35a',8,5)
    box(1.2,.3,1,1.4,.5,.5,'#6b4a2c')
  })
}
const SIRAP='#4b2c1e',PLANK='#8a5a3a',TRIM='#5a3324',VOID='#241915',FLOORING='#7a5236',GLAZE='#8fc0c4'
const LATERITE='#8e5338',STONE='#9a948a',CLAY='#b5714a'
const rad=d=>d*PI/180
export function block(x,z,w,d,y0,y1){
  const a=world([x-w/2,y0,z-d/2]),b=world([x+w/2,y1,z+d/2])
  solid(a[0],a[2],b[0],b[2],min(a[1],b[1]),max(a[1],b[1]))
}
export function wallBlocks(a0,a1,fixed,y0,y1,doors,alongZ,thick=.2){
  const cuts=doors.map(([c,w])=>[c-w/2,c+w/2]).sort((p,q)=>p[0]-q[0])
  let from=a0
  for(const [c0,c1] of [...cuts,[a1,a1]]){
    if(c0>from)alongZ?block(fixed,(from+c0)/2,thick,c0-from,y0,y1):block((from+c0)/2,fixed,c0-from,thick,y0,y1)
    from=max(from,c1)
  }
}

function slab(L,hw,y0,pitch,ends,ov){
  const tn=Math.tan(rad(pitch)),a=hw+ov,yr=y0+hw*tn,ye=y0-ov*tn
  for(const s of [-1,1]){
    face('oak',[[-L/2,ye,s*a],[L/2,ye,s*a],[L/2,yr,0],[-L/2,yr,0]],SIRAP)
    line([-L/2,ye,s*a],[L/2,ye,s*a],.07,gold,'plain')
  }
  line([-L/2,yr,0],[L/2,yr,0],.06,TRIM)
  ends.forEach((on,k)=>{
    if(!on)return
    const s=k?1:-1,xe=s*(L/2-.2),xg=s*(L/2+.01)
    face('oak',[[xe,y0-.06,-hw*.92],[xe,yr-.27,0],[xe,y0-.06,hw*.92]],TRIM)
    for(const sz of [-1,1]){
      line([xg,ye,sz*a],[xg,yr,0],.055,gold)
      line([xg,yr-.54*tn,sz*.54],[xg,yr+.48,-sz*.42],.05,gold)
    }
    pole([xe,y0+hw*tn*.45,0],[xe+s*.04,y0+hw*tn*.45,0],.21,GLAZE,'plain',12)
  })
  return yr
}
function tiers(L,hw,y0,pitches,ends,{shrink=.68,gap=.42,ov=.72}={}){
  let yr=y0
  pitches.forEach((p,k)=>{
    if(k){
      const h2=hw*shrink,t0=Math.tan(rad(pitches[k-1])),t1=Math.tan(rad(p))
      const next=y0+(hw-h2-ov)*t0+gap+ov*t1,bot=y0+(hw-h2)*t0-.36
      for(const s of [-1,1])box(0,(bot+next)/2,s*h2,L-1.92,next-bot,.08,TRIM)
      hw=h2;y0=next;L-=1.92
    }
    yr=slab(L,hw,y0,p,ends,ov)
  })
  return yr
}
function crown(y,size){
  cyl(0,y+.09*size,0,.3*size,.18*size,gold,'plain',12)
  oval(0,y+.4*size,0,.32*size,.26*size,.32*size,gold,10,6)
  pole([0,y+.6*size,0],[0,y+1.8*size,0],.16*size,gold,'plain',10,.02)
}
function stilt(x,z,top,r=.12){
  box(x,.09,z,.36,.18,.36,STONE,'stone')
  cyl(x,.18+(top-.18)/2,z,r,top-.18,dark,'oak',8)
}
function bays(a0,a1,fixed,y0,y1,out,door){
  const n=max(1,Math.round((a1-a0)/1.92)),w=(a1-a0)/n
  for(let i=0;i<n;i++){
    const m=a0+w*(i+.5)
    box(m,(y0+y1)/2,fixed,w-.03,y1-y0,.08,PLANK)
    if(i===door)box(m,y0+.81,fixed+out*.05,1.08,1.62,.04,VOID)
    else{
      box(m,y0+.81,fixed+out*.05,.66,.9,.04,VOID)
      box(m,y0+1.53,fixed+out*.05,.78,.3,.04,TRIM)
    }
    box(m,y1-.06,fixed+out*.06,w,.07,.05,gold)
  }
}
function rail(x0,z0,x1,z1,y){
  const l=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0)
  at((x0+x1)/2,y,(z0+z1)/2,a,()=>{
    box(0,.24,0,.04,.39,l,TRIM)
    box(0,.46,0,.08,.05,l,dark)
  })
}

function istana(){
  const top=ground(...HILL),S=.6
  const BAY=1.92,HALF=BAY*17/2,HD=7*S,FLOOR=2.4*S,LOW=2*S,EW=5.4*S,EM=6*S,MID=8*S
  const xs=Array.from({length:18},(_,i)=>-HALF+BAY*i)
  at(HILL[0],top,HILL[1],PI/2,()=>{
    for(const x of xs)for(const z of [-HD,-HD/2,0,HD/2,HD]){
      const edge=abs(z)===HD||x===xs[0]||x===xs[17]
      stilt(x,z,edge?(abs(x)<=MID?EM:EW):FLOOR,abs(x)<=MID?.12:.1)
    }
    box(0,FLOOR-.07,0,2*HALF+.24,.15,2*HD+.24,FLOORING)
    for(const s of [-1,1]){
      bays(-HALF,-MID,s*HD,FLOOR,EW,s)
      bays(MID,HALF,s*HD,FLOOR,EW,s)
      bays(-MID,MID,s*HD,FLOOR,EM,s,2)
      at(s*HALF,0,0,PI/2,()=>bays(-HD,HD,0,FLOOR,EW,-s))
      box(s*MID,EW+.18,0,.09,EM-EW+.72,2*HD,PLANK)
    }
    const SZ=HD+1.8
    for(const x of xs)stilt(x,SZ,3,.09)
    box(0,LOW-.06,(SZ+HD)/2,2*HALF+.24,.12,SZ-HD+.3,FLOORING)
    face('oak',[[-HALF-.36,EW-.1,HD],[HALF+.36,EW-.1,HD],[HALF+.36,2.85,SZ+.6],[-HALF-.36,2.85,SZ+.6]],SIRAP)
    line([-HALF-.36,2.85,SZ+.6],[HALF+.36,2.85,SZ+.6],.065,gold)
    for(const [a,b] of [[-HALF,-3],[3,HALF]])rail(a,SZ,b,SZ,LOW)
    const A0=SZ,A1=SZ+3.6
    for(const x of [-2.88,2.88])for(const z of [A0,A0+1.8,A1])stilt(x,z,3.36,.12)
    box(0,LOW-.06,(A0+A1)/2,6.24,.12,A1-A0+.24,FLOORING)
    for(const x of [-2.88,2.88])rail(x,A0,x,A1,LOW)
    for(const [a,b] of [[-2.88,-1.44],[1.44,2.88]])rail(a,A1,b,A1,LOW)
    at(0,0,(A0+A1)/2+.24,PI/2,()=>tiers(A1-A0+1.56,3.24,3.36,[40,52],[false,true]))
    for(let k=0;k<14;k++){
      const h=LOW-k*.12
      box(0,h/2-.6,A1+.11+k*.23,2.76,h+1.2,.23,PLANK)
    }
    for(const x of [-1.44,1.44]){
      line([x,LOW+.54,A1],[x,.54,A1+2.34],.04,gold)
      for(const [z,y] of [[A1,LOW],[A1+2.34,0]]){
        cyl(x,y+.28,z,.05,.57,dark,'oak',8)
        oval(x,y+.62,z,.08,.12,.08,gold)
      }
    }
    const wl=HALF-MID+.72
    for(const s of [-1,1])at(s*((MID+HALF)/2+.36),0,0,0,()=>tiers(wl,HD,EW,[32,44],s<0?[true,false]:[false,true]))
    crown(tiers(2*MID+1.2,HD,EM,[40,50,58],[true,true],{gap:.66})-.18,1)
    block(0,0,2*HALF+.24,2*HD+.24,FLOOR-.15,FLOOR)
    throne(-HD+.8,FLOOR,2*MID)
    block(0,-HD+1.5,3.6,1.4,FLOOR,FLOOR+.3)
    block(0,-HD+.8,2.4,1.2,FLOOR,FLOOR+.54)
    for(const sx of [-1,1])block(sx*2.6,-HD+3.4,1.8,5.2,FLOOR,FLOOR+.24)
    block(0,(SZ+HD)/2+.06,2*HALF+.24,SZ-HD+.12,LOW-.12,LOW)
    block(0,(A0+A1)/2,6.24,A1-A0+.24,LOW-.12,LOW)
    for(let k=0;k<14;k++)block(0,A1+.11+k*.23,2.76,.23,-3,LOW-k*.12)
    wallBlocks(-HALF,HALF,HD,FLOOR,EM,[[0,1.08]],false)
    wallBlocks(-HALF,HALF,-HD,FLOOR,EM,[],false)
    for(const s of [-1,1])wallBlocks(-HD,HD,s*HALF,FLOOR,EW,[],true)
    for(const [a,b] of [[-HALF,-3],[3,HALF]])block((a+b)/2,SZ,b-a,.12,LOW,LOW+.5)
    for(const x of [-2.88,2.88])block(x,(A0+A1)/2,.12,A1-A0,LOW,LOW+.5)
    for(const [a,b] of [[-2.88,-1.44],[1.44,2.88]])block((a+b)/2,A1,b-a,.12,LOW,LOW+.5)
  })
}

function hip(cx,cz,ax,az,bx,bz,ye,yt,color=SIRAP){
  const lo=[[-ax,-az],[ax,-az],[ax,az],[-ax,az]],hi=[[-bx,-bz],[bx,-bz],[bx,bz],[-bx,bz]]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    face('oak',[[cx+lo[i][0],ye,cz+lo[i][1]],[cx+lo[j][0],ye,cz+lo[j][1]],[cx+hi[j][0],yt,cz+hi[j][1]],[cx+hi[i][0],yt,cz+hi[i][1]]],color)
    line([cx+lo[i][0],ye,cz+lo[i][1]],[cx+hi[i][0],yt,cz+hi[i][1]],.07,TRIM)
    line([cx+lo[i][0],ye-.03,cz+lo[i][1]],[cx+lo[j][0],ye-.03,cz+lo[j][1]],.06,TRIM)
  }
}
function wallRun(a0,a1,fixed,kinds,alongZ,y0,y1){
  const w=(a1-a0)/kinds.length
  kinds.forEach((k,i)=>{
    const m=a0+w*(i+.5),put=(along,y,width,h,depth,c,off=0)=>alongZ?box(fixed+off,y,along,depth,h,width,c):box(along,y,fixed+off,width,h,depth,c)
    put(m,(y0+y1)/2,w-.02,y1-y0,.1,PLANK)
    if(k==='solid')return
    const ow={window:.98,door:1.26}[k],lo=y0+(k==='window'?.42:0),hi=y0+(k==='window'?1.54:1.82),out=fixed>0?1:-1
    put(m,(lo+hi)/2,ow,hi-lo,.04,VOID,out*.06)
    put(m,hi+.17,ow,.3,.05,TRIM,out*.07)
    if(k==='window')for(let q=0;q<5;q++)put(m-ow/2+ow*(q+.5)/5,(lo+hi)/2,.035,hi-lo,.05,TRIM,out*.08)
  })
}

function masjid(){
  const S=.7,H=9*S,FZ=.7,WT=FZ+3.8*S
  at(SHRINE[0],PADS[0].level,SHRINE[1],PI/2,()=>{
    box(0,FZ/2,2.75*S,2*H+2.8,FZ,2*H+7.35,LATERITE,'stone')
    box(0,FZ-.04,2.75*S,2*H+2.94,.08,2*H+7.49,STONE,'stone')
    for(let k=0;k<4;k++){
      const h=FZ-k*.175
      box(0,h/2,12.04+.28*k,3.5,h,.28,LATERITE,'stone')
    }
    wallRun(-H,H,H,['window','door','door','door','window'],false,FZ,WT)
    wallRun(-H,H,-H,['window','window','solid','window','window'],false,FZ,WT)
    for(const s of [-1,1])wallRun(-H,H,s*H,['window','window','door','window','window'],true,FZ,WT)
    const SZ=10.5
    for(let i=0;i<6;i++)cyl(-H+2.52*i,FZ+.8,SZ+.21,.11,1.61,dark,'oak',8)
    box(0,FZ+.035,H+2.1,2*H,.07,4.2,FLOORING)
    face('oak',[[-H-.56,WT+.2,H-.2],[H+.56,WT+.2,H-.2],[H+.56,FZ+1.6,SZ+.9],[-H-.56,FZ+1.6,SZ+.9]],SIRAP)
    line([-H-.56,FZ+1.6,SZ+.9],[H+.56,FZ+1.6,SZ+.9],.055,TRIM)
    for(const [a,b] of [[-H,-1.75],[1.75,H]])box((a+b)/2,FZ+.28,SZ+.21,b-a,.42,.04,TRIM)
    let prev=null,yt=0
    for(const [a,b,pitch] of [[10.6,5,30],[6.6,2.8,38],[4,.06,50]].map(([a,b,p])=>[a*S,b*S,p])){
      const tn=Math.tan(rad(pitch))
      let ye=4*S
      if(prev){
        const [pa,pb,py,ptn]=prev
        ye=py+(pa-a)*ptn+.84
        const lo=py+(pa-pb)*ptn-.28,hi=ye+(a-pb)*tn
        for(const s of [-1,1]){
          box(0,(lo+hi)/2,s*pb,2*pb,hi-lo,.08,TRIM)
          box(s*pb,(lo+hi)/2,0,.08,hi-lo,2*pb,TRIM)
        }
      }
      yt=ye+(a-b)*tn
      hip(0,0,a,a,b,b,ye,yt)
      prev=[a,b,ye,tn]
    }
    cyl(0,yt+.05,0,.3,.2,CLAY,'plain',12)
    oval(0,yt+.38,0,.22,.3,.22,CLAY,10,6)
    pole([0,yt+.6,0],[0,yt+1.3,0],.1,CLAY,'plain',8,.02)
    box(0,FZ+1.33,-(H+1.26),2.24,2.66,.1,PLANK)
    for(const s of [-1,1])box(s*1.08,FZ+1.33,-(H+.63),.1,2.66,1.26,PLANK)
    box(0,FZ/2,-(H+.63),1.68,FZ,1.12,LATERITE,'stone')
    hip(0,-(H+.7),1.47,.91,.7,.04,FZ+2.52,FZ+3.5)
    const [bx,bz]=[10.15,8.4]
    box(bx,.18,bz,2.94,.35,2.94,LATERITE,'stone')
    for(const sx of [-1,1])for(const sz of [-1,1])cyl(bx+sx*1.12,1.4,bz+sz*1.12,.08,2.1,dark,'oak',8)
    hip(bx,bz,1.82,1.82,.04,.04,2.31,3.78)
    pole([bx-.56,1.12,bz],[bx+.56,1.12,bz],.42,TRIM,'plain',16)
    for(const s of [-1,1])pole([bx+s*.56,1.12,bz],[bx+s*.58,1.12,bz],.41,'#d8c39a','plain',16)
    const [kx,kz]=[-10.15,8.4]
    box(kx,.32,kz,3.08,.63,2.24,LATERITE,'stone')
    box(kx,.58,kz,2.66,.07,1.82,'#4d7f86','plain')
    cyl(kx,.28,4.2,.63,.56,LATERITE,'stone',16)
    cyl(kx,.53,4.2,.48,.04,'#4d7f86','plain',16)
    for(const s of [-1,1])line([kx+s*.56,.56,4.2],[kx+s*.56,1.54,4.2],.04,dark)
    line([kx-.63,1.54,4.2],[kx+.63,1.54,4.2],.035,dark)
    const WX=21*S,WF=25*S,WB=-17*S
    for(const [a,b] of [[-WX,-1.82],[1.82,WX]]){box((a+b)/2,.49,WF,b-a,.98,.35,LATERITE,'stone');block((a+b)/2,WF,b-a,.35,0,.98)}
    box(0,.49,WB,2*WX,.98,.35,LATERITE,'stone');block(0,WB,2*WX,.35,0,.98)
    for(const s of [-1,1]){
      box(s*WX,.49,(WF+WB)/2,.35,.98,WF-WB,LATERITE,'stone');block(s*WX,(WF+WB)/2,.35,WF-WB,0,.98)
      box(s*1.68,.91,WF,.56,1.82,.56,LATERITE,'stone');block(s*1.68,WF,.56,.56,0,1.82)
    }
    hip(0,WF,2.38,.84,1.26,.04,1.82,2.59)
    for(let i=0;i<6;i++){
      const gx=(-17+(i%2)*2.4)*S,gz=-(4+Math.floor(i/2)*3.4)*S
      box(gx,.1,gz,1.4,.2,.63,LATERITE,'stone')
      for(const s of [-1,1])oval(gx+s*.56,.42,gz,.12,.3,.06,STONE,8,5)
      block(gx,gz,1.4,.63,0,.2)
      for(const s of [-1,1])block(gx+s*.56,gz,.24,.14,0,.72)
    }
    const [mx,mz]=[16*S,-7.5*S]
    box(mx,.21,mz,4.9,.42,5.6,LATERITE,'stone');block(mx,mz,4.9,5.6,0,.42)
    for(const dz of [-1.54,0,1.54]){
      box(mx,.55,mz+dz,1.96,.25,.91,LATERITE,'stone')
      box(mx,.77,mz+dz,1.6,.21,.66,STONE,'stone')
      for(const s of [-1,1])oval(mx+s*.7,1.2,mz+dz,.16,.42,.08,STONE,8,5)
    }
    for(const sx of [-1,1])for(const sz of [-1,1])cyl(mx+sx*1.89,1.47,mz+sz*2.31,.1,2.1,dark,'oak',8)
    hip(mx,mz,2.52,2.94,.42,.77,2.52,3.92)
    for(const [tx,tz] of [[-13*S,-7*S],[-18.5*S,-13*S]]){
      cyl(tx,1,tz,.1,2,'#6b5442','oak',6)
      for(let a=0;a<3;a++)oval(tx+cos(a*2.1)*.6,2+R(0,.3),tz+sin(a*2.1)*.6,.9,.5,.9,a?'#3f6a33':'#f1efe2',6,4)
    }
    block(0,2.75*S,2*H+2.8,2*H+7.35,0,FZ)
    for(let k=0;k<4;k++)block(0,12.04+.28*k,3.5,.28,0,FZ-k*.175)
    const bay=2*H/5
    wallBlocks(-H,H,H,FZ,WT,[[-bay,1.26],[0,1.26],[bay,1.26]],false)
    wallBlocks(-H,H,-H,FZ,WT,[],false)
    for(const s of [-1,1])wallBlocks(-H,H,s*H,FZ,WT,[[0,1.26]],true)
    for(const [a,b] of [[-H,-1.75],[1.75,H]])block((a+b)/2,SZ+.21,b-a,.08,FZ,FZ+.5)
    block(0,-(H+.63),2.24,1.26,0,FZ+2.66)
    block(bx,bz,2.94,2.94,0,.35)
    block(bx,bz,1.4,1,.35,1.6)
    for(const sx of [-1,1])for(const sz of [-1,1])block(bx+sx*1.12,bz+sz*1.12,.16,.16,.35,2.4)
    block(kx,kz,3.08,2.24,0,.63);block(kx,4.2,1.3,1.3,0,.56)
    for(const dz of [-1.54,0,1.54])block(mx,mz+dz,1.96,.91,.42,1.6)
    for(const sx of [-1,1])for(const sz of [-1,1])block(mx+sx*1.89,mz+sz*2.31,.2,.2,.42,2.5)
  })
}

const CLEAR=30
function trees(){
  const avoid=[...HOUSES.map(h=>[h.x,h.z,10]),...[SITES.surauPantai,SITES.surauHulu,SITES.ulama,SITES.pandai,SITES.kedai,SITES.makam,...SITES.gudang,...SITES.gerai].map(([x,z])=>[x,z,9]),[SITES.bendahara[0],SITES.bendahara[1],16],[...SITES.keramat,5],[...YARD,24],[...PADDOCK,13],[HILL[0]+3,HILL[1],22]]
  const cell=6.5,chunks=new Map()
  for(let x=WEST+2;x<SEA;x+=cell)for(let z=NORTH+2;z<SOUTH-2;z+=cell){
    const tx=x+R(0,cell),tz=z+R(0,cell),h=ground(tx,tz),s=inland(tx,tz)
    if(h<.3||town(tx,tz)||tx>-30&&abs(tz)<48||toRoads(tx,tz)<3.2||abs(tz-riverZ(tx))<5.5*width(tx))continue
    if(tx>=SAWAH.x0-3&&tx<=SAWAH.x1+6&&tz>=SAWAH.z0-3&&tz<=SAWAH.z1+3)continue
    if(avoid.some(([ax,az,r])=>Math.hypot(tx-ax,tz-az)<r))continue
    const wild=max(smooth(-185,-215,tx),smooth(105,130,abs(tz)),smooth(5,11,h)*.8,...KNOLLS.map(([kx,kz,,kr])=>1-smooth(kr*.6,kr*1.3,Math.hypot(tx-kx,tz-kz))))
    const beach=s<16
    if(R()>(beach?.55:.14+.8*wild))continue
    const key=Math.floor(tx/60)+','+Math.floor(tz/60)
    if(!chunks.has(key))chunks.set(key,[])
    chunks.get(key).push([tx,tz,h,beach])
  }
  for(const list of chunks.values()){
    for(const [x,z,h,beach] of list){
      const view=Math.hypot(x-SITES.menara[0],z-SITES.menara[1])<CLEAR
      if(view)flush()
      if(beach)palm(x,h-.05,z,R(6,10),R(-2.5,2.5),false)
      else{
        const tall=R(4.5,9.5),colour=pick(['#2f5128','#3d6030','#4a6a2e','#36502a','#43602c'])
        tree(x,h,z,tall,colour,Array.from({length:18},()=>R()))
      }
      if(view){discard();continue}
      rect(x,z,.5,.5)
    }
    flush()
  }
}

export function land(){
  terrain()
  boardwalk()
  bridges()
  sawah()
  paddock()
  flush()
  istana()
  flush()
  masjid()
  flush()
  kampung({ground,block,wallBlocks,rect})
  buildings({ground,block,wallBlocks,rect},HOUSES)
  trees()
  for(const path of Object.values(ROUTES)){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[dx,dz]=[path[i][0]-a,path[i][1]-b],len=Math.hypot(dx,dz)
      for(let j=0;j<len;j+=.57){
        const t=j/len,k=sin(j*73.17+a)*17.6,d=(k>0?1:-1)*(1.68+1.53*abs(sin(k*4)))
        const x=a+t*dx-d*dz/len,z=b+t*dz+d*dx/len,h=ground(x,z)
        if(h<.06||toRoads(x,z)<1.48||deck(x,z)!=null||HOUSES.some(q=>Math.hypot(q.x-x,q.z-z)<5))continue
        if(abs(k)>15)fronds(x,h,z,.36+.28*sin(k*5),k)
      }
    }
    flush(undefined,false)
  }
  for(let x=-194;x<-30;x+=16){
    for(let j=0;j<80;j++){
      const a=j*2.4+x,z=riverZ(x)+sin(a)*(6+1.5*sin(j*7)),tx=x+8*cos(a*.34)
      const y=ground(tx,z)
      if(y<-.38||y>1.7||toRoads(tx,z)<2.7||JETTIES.some(b=>tx>b.x0-1&&tx<b.x1+1))continue
      fronds(tx,y,z,.47+.32*cos(a),a)
    }
    flush(undefined,false)
  }
}
