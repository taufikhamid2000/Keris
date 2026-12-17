import * as T from 'three'
import {scene,R,pick,at,box,cyl,line,oval,face,pole,rect,flush,world,sin,cos,abs,max,min,PI} from './craft.js'
import {solid} from './body.js'
import {kampung,LANE} from './kampung.js'
import {post,dark,brown,gold} from './town.js'

export const WEST=-98,EAST=-22,NORTH=-48,SOUTH=48
export const HILL=[-66,-26],SHRINE=[-60,16],BRIDGE=-40
const YARD=[-57.2,16]
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const riverZ=x=>36+2*sin(x*.08)
const route=[[-25,-5.5],[-31,-7],[-38,-12],[-46,-20],[-53,-26]]
const lanes=[[[-36,-9.5],[-38,6],[-41.5,16]],[[-41.5,16],[-41,26],[-40,31]],LANE]
function toSegment(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a-t*dx,z-b-t*dz)
}
const toPath=(x,z,points)=>points.slice(1).reduce((m,p,i)=>min(m,toSegment(x,z,points[i],p)),Infinity)
export const onPath=(x,z)=>min(toPath(x,z,route),...lanes.map(l=>toPath(x,z,l)))<1.3

function natural(x,z){
  const e=Math.hypot((x-HILL[0])/15,(z-HILL[1])/26)
  const hill=min(9,12*Math.exp(-e*e/2))
  const roll=.35*sin(x*.13)*cos(z*.11)*smooth(-30,-40,x)
  const ridge=7*smooth(-80,-98,x)
  return -2.2+2.45*smooth(-22,-30,x)+roll+hill+ridge
}
const level=max(.4,natural(...YARD))
export function ground(x,z){
  let h=natural(x,z)
  h+=(level-h)*(1-smooth(15.5,22.5,max(abs(x-YARD[0]),abs(z-YARD[1]))))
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
  at(SHRINE[0],level,SHRINE[1],PI/2,()=>{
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

function trees(){
  const spots=[]
  for(let i=0;i<220&&spots.length<70;i++){
    const x=R(WEST+4,-34),z=R(NORTH+3,SOUTH-3),h=ground(x,z)
    if(h<.3||onPath(x,z)||abs(z-riverZ(x))<6)continue
    if(abs(x-HILL[0])<13&&abs(z-HILL[1])<20||abs(x-YARD[0])<17&&abs(z-YARD[1])<17||x>-58&&x<-34&&z<-19)continue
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
  kampung({ground,block,wallBlocks,rect})
  trees()
}
