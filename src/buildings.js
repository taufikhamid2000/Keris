import {at,box,cyl,line,oval,face,pole,world,flush,pick,R,PI,sin,cos,max,min} from './craft.js'
import {gable,hipped,rumah} from './kampung.js'
import {jar,C} from './perabot.js'

const ATAP='#7a5a38',PLANK='#7d5233',POST='#47301f',FLOORING='#6e4a2e',TRIM='#a8794a',VOID='#1d1410',LATERITE='#8e5338',TILE='#8a4a32',SIRAP='#4b2c1e',WHITE='#f1efe2'

export const SITES={
  surauPantai:[-67,-121,PI/2],surauHulu:[-190,66,PI],ulama:[-100,60,PI],
  gudang:[[-52,10,PI/2,'kayu'],[-52,21.5,PI/2,'batu']],pandai:[-72,-84,PI/2],
  kedai:[-51,-1.5,PI],gerai:[[-44.5,-9.5,0,'ikan'],[-49,-9.5,0,'beras'],[-53.5,-9.5,0,'sirih'],[-58,-9.5,0,'rempah']],
  keramat:[-118,97],makam:[-92,78,0],bendahara:[-80,6,PI/2],menara:[-66,86.5]
}
export const JETTIES=[{x0:-140.8,x1:-139.2,z0:21.5,z1:30,y:.35},{x0:-37,x1:-15,z0:-118.8,z1:-117.2,y:.45}]

let T
const base=(x,z,w,d,a)=>{
  const c=cos(a),s=sin(a),h=[]
  for(const sx of [-1,0,1])for(const sz of [-1,0,1])h.push(T.ground(x+sx*w/2*c+sz*d/2*s,z-sx*w/2*s+sz*d/2*c))
  return max(.05,...h)
}
const low=(x,z,w,d,a)=>{
  const c=cos(a),s=sin(a),h=[]
  for(const sx of [-1,0,1])for(const sz of [-1,0,1])h.push(T.ground(x+sx*w/2*c+sz*d/2*s,z-sx*w/2*s+sz*d/2*c))
  return Math.min(...h)
}
const local=(px,pz,b)=>{const [wx,,wz]=world([px,0,pz]);return T.ground(wx,wz)-b}
function stilts(x0,x1,z0,z1,top,b,step=2,r=.1){
  const nx=max(1,Math.round((x1-x0)/step)),nz=max(1,Math.round((z1-z0)/step))
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const px=x0+(x1-x0)*i/nx,pz=z0+(z1-z0)*j/nz,g=local(px,pz,b)-.3
    cyl(px,(g+top)/2,pz,r,top-g,POST,'oak',7)
  }
}
function deckAt(x0,x1,z0,z1,f,c=FLOORING){box((x0+x1)/2,f-.05,(z0+z1)/2,x1-x0,.1,z1-z0,c);T.block((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,f-.14,f)}
function stair(sx,z0,f,b,w=1){
  let n=max(2,Math.ceil(f/.27)),foot=local(sx,z0+.25*n,b)
  n=max(1,Math.ceil((f-foot)/.27));foot=local(sx,z0+.25*n,b)
  const rise=(f-foot)/n
  for(let k=0;k<n;k++){
    const top=f-rise*(k+1),zz=z0+.25*(k+.5)
    box(sx,top-.03,zz,w,.06,.24,FLOORING);T.block(sx,zz,w,.25,top-3,top)
  }
  for(const s of [-1,1])line([sx+s*w/2,f,z0],[sx+s*w/2,foot+.02,z0+.25*n],.05,POST)
}
function pyramid(hw,hd,y0,h,c=ATAP){
  const lo=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]]
  for(let i=0;i<4;i++){const j=(i+1)%4;face('reed',[[lo[i][0],y0,lo[i][1]],[lo[j][0],y0,lo[j][1]],[0,y0+h,0]],c)}
  oval(0,y0+h+.1,0,.14,.25,.14,C.clay,8,5)
}
function barWall(a0,a1,fixed,f,alongZ,gap=0){
  const put=(m,w,lo,hi,c,d)=>alongZ?box(fixed,(lo+hi)/2,m,d,hi-lo,w,c):box(m,(lo+hi)/2,fixed,w,hi-lo,d,c)
  const half=(a1-a0-gap)/2
  for(const s of [-1,1]){
    const m=(a0+a1)/2+s*(gap/2+half/2)
    put(m,half,f,f+.9,PLANK,.1);put(m,half,f+2.2,f+2.5,PLANK,.1)
    const n=Math.floor(half/.28)
    for(let k=0;k<n;k++)put((a0+a1)/2+s*(gap/2+(k+.5)*half/n),.06,f+.9,f+2.2,TRIM,.06)
  }
  if(gap)put((a0+a1)/2,gap,f+2.2,f+2.5,PLANK,.1)
}

function surau([x,z,a],kind){
  const W=kind==='kecil'?5.6:6,D=kind==='kecil'?5.6:7.2,F=kind==='kecil'?1.2:1.6,b=base(x,z,W,D+3,a)
  at(x,b,z,a,()=>{
    stilts(-W/2,W/2,-D/2,D/2,F,b,2.2,.11)
    deckAt(-W/2,W/2,-D/2,D/2,F)
    barWall(-W/2,W/2,D/2,F,false,1)
    barWall(-W/2,W/2,-D/2,F,false,1.4)
    for(const s of [-1,1])barWall(-D/2,D/2,s*W/2,F,true)
    T.wallBlocks(-W/2,W/2,D/2,F,F+2.5,[[0,1]],false,.14)
    T.wallBlocks(-W/2,W/2,-D/2,F,F+2.5,[],false,.14)
    for(const s of [-1,1])T.wallBlocks(-D/2,D/2,s*W/2,F,F+2.5,[],true,.14)
    box(0,F+1.15,-D/2-.45,1.5,2.3,.9,PLANK)
    for(let r=0;r<3;r++)box(0,F+.01,D/2-1.2-r*1.2,W-1.2,.02,.7,C.rattan,'reed')
    for(const s of [-1,1]){box(s*.8,F+.2,-D/2+1.1,.35,.03,.3,C.trim);line([s*.8-.15,F,-D/2+1.1],[s*.8+.15,F+.2,-D/2+1.1],.015,C.trim)}
    if(kind==='kecil')pyramid(W/2+.8,D/2+.8,F+2.6,(D/2+.8)*.9)
    else at(0,0,0,PI/2,()=>gable(D+1.6,W/2,F+2.6,40,.8))
    stair(0,D/2,F,b,1)
    cyl(W/2+.9,F+.2,D/2+.3,.28,.6,C.trim,'oak',10)
  })
}

function gudang([x,z,a,kind]){
  const W=9,D=5.5,F=kind==='batu'?.4:.6,H=3,b=base(x,z,W,D+3,a),sink=b-low(x,z,W,D,a)
  at(x,b,z,a,()=>{
    if(kind==='batu'){
      box(0,(F-sink)/2,0,W+.4,F+sink,D+.4,LATERITE,'stone')
      for(const s of [-1,1]){box(0,F+H/2,s*D/2,W,H,.35,LATERITE,'stone');box(s*W/2,F+H/2,0,.35,H,D,LATERITE,'stone')}
      for(const vx of [-3,0,3])for(let k=0;k<4;k++)box(vx-.18+k*.12,F+2.4,-D/2-.18,.04,.5,.04,C.iron,'plain')
      T.block(0,0,W+.4,D+.4,0,F)
    }else{
      stilts(-W/2,W/2,-D/2,D/2,F,b,2.2,.11)
      deckAt(-W/2,W/2,-D/2,D/2,F)
      for(const s of [-1,1]){box(0,F+H/2,s*D/2,W,H,.08,PLANK);box(s*W/2,F+H/2,0,.08,H,D,PLANK)}
      for(let k=0;k<=12;k++)box(-W/2+k*W/12,F+H/2,-D/2-.06,.06,H,.04,TRIM)
    }
    box(0,F+1.1,D/2+.06,1.9,2.2,.04,VOID)
    for(const s of [-1,1])box(s*1.3,F+1.1,D/2+.25,.9,2.1,.06,kind==='batu'?'#5a3324':PLANK)
    T.wallBlocks(-W/2,W/2,D/2,F,F+H,[[0,1.8]],false,.25)
    T.wallBlocks(-W/2,W/2,-D/2,F,F+H,[],false,.25)
    for(const s of [-1,1])T.wallBlocks(-D/2,D/2,s*W/2,F,F+H,[],true,.25)
    at(0,0,0,0,()=>gable(W+1.2,D/2,F+H,kind==='batu'?32:48,.6,false))
    if(kind==='batu')for(const s of [-1,1])line([s*(W/2+.6),F+H+D/2*Math.tan(32*PI/180),0],[s*(W/2+1),F+H+D/2*Math.tan(32*PI/180)+.4,0],.07,TILE)
    deckAt(-2.2,2.2,D/2,D/2+1.6,F,'#8a6a4a')
    const n=Math.max(4,Math.ceil((F+sink)/.22))
    for(let k=0;k<n;k++){const y=F-(k+1)*(F+sink)/n;box(0,y-.03,D/2+1.6+.3*(k+.5),2,.06,.3,FLOORING);T.block(0,D/2+1.6+.3*(k+.5),2,.3,y-2,y)}
    for(let i=0;i<6;i++){
      const px=-W/2+.8+i*1.25,pz=-D/2+.8
      if(i%2)oval(px,F+.35,pz,.4,.35,.32,'#c2a46a',8,5)
      else{box(px,F+.35,pz,.8,.7,.7,'#6b4a2c');T.block(px,pz,.8,.7,F,F+.7)}
      oval(px,F+.3,pz+1.1,.35,.3,.3,pick(['#c2a46a','#b59a63']),8,5)
    }
    jar(W/2-.7,F,D/2-.8,1.4,C.clay)
  })
}

function pandai([x,z,a]){
  const b=base(x,z,7,5,a)
  at(x,b,z,a,()=>{
    for(const px of [-3,0,3])for(const pz of [-2,2]){cyl(px,1.3,pz,.1,2.6,POST,'oak',7);T.block(px,pz,.2,.2,0,2.6)}
    hipped(3.8,2.8,2.6,.9)
    at(0,.6,0,0,()=>hipped(1.8,1.3,3.2,.9))
    box(0,1.2,-2.05,6,2.4,.05,C.rattan,'reed');box(-3.05,1.2,0,.05,2.4,4,C.rattan,'reed')
    box(-1.2,.35,-.8,1.6,.7,1.3,'#7a4a32','stone');T.block(-1.2,-.8,1.6,1.3,0,.7)
    oval(-1.2,.72,-.8,.5,.08,.4,'#ff7a2a',8,5)
    for(let k=0;k<6;k++)oval(-1.2+R(-.5,.5),.75,-.8+R(-.4,.4),.08,.04,.08,'#ffd27a',5,4)
    for(const s of [-1,1]){cyl(-2.4+s*.18,.7,-1.4,.14,1.4,'#6b4a2c','oak',8);line([-2.4+s*.18,1.4,-1.4],[-2.4+s*.18,1.9,-1.4],.025,POST)}
    line([-2.4,.15,-1.4],[-1.6,.3,-.9],.04,C.clay)
    cyl(1,.3,-.3,.22,.6,'#4a3527','oak',8);box(1,.66,-.3,.45,.14,.22,C.iron,'plain');T.block(1,-.3,.5,.5,0,.72)
    box(2.2,.25,.6,1.2,.4,.5,'#5a4a3a');box(2.2,.44,.6,1.1,.02,.4,'#3a5a62','plain')
    for(let k=0;k<5;k++)line([2.7-k*.3,.9,-1.95],[2.7-k*.3,1.9,-1.95],.02,C.iron)
    for(let k=0;k<3;k++)box(-.2+k*.3,.62,1.3,.05,.02,.5,'#9a9a9a','plain')
    box(.2,.3,1.3,1.4,.6,.6,'#6b4a2c');T.block(.2,1.3,1.4,.6,0,.6)
  })
}

function kedai([x,z,a]){
  const W=12,D=5,F=.4,H=2.6,b=base(x,z,W,D+2,a)
  at(x,b,z,a,()=>{
    stilts(-W/2,W/2,-D/2,D/2,F,b,2,.1)
    deckAt(-W/2,W/2,-D/2,D/2+1.4,F)
    box(0,F+H/2,-D/2,W,H,.08,PLANK);for(const s of [-1,1])box(s*W/2,F+H/2,0,.08,H,D,PLANK)
    for(const px of [-W/2,-2,2,W/2])cyl(px,F+H/2,D/2,.09,H,POST,'oak',7)
    for(const px of [-2,2])box(px,F+H/2,0,.06,H,D,PLANK)
    T.wallBlocks(-W/2,W/2,-D/2,F,F+H,[],false,.16)
    for(const px of [-W/2,-2,2,W/2])T.wallBlocks(-D/2,D/2,px,F,F+H,[],true,.12)
    at(0,0,.7,0,()=>gable(W+1,D/2+1,F+H,36,.4,false))
    const bays=[-4,0,4]
    bays.forEach((m,i)=>{
      if(i===0)face('oak',[[m-1.9,F+H-.1,D/2],[m+1.9,F+H-.1,D/2],[m+1.9,F+H-.4,D/2+1.3],[m-1.9,F+H-.4,D/2+1.3]],PLANK)
      if(i===2)box(m,F+1.1,D/2,3.8,2.2,.05,PLANK)
      if(i===1)for(let k=0;k<4;k++)box(m-1.5+k*.1,F+.5+k*.08,-D/2+.5,.06,1,1.4,PLANK)
      box(m,F+.45,D/2+.6,3.2,.08,.9,'#8a6a4a')
      for(let k=0;k<5;k++){
        const gx=m-1.3+k*.65
        if(i===0)oval(gx,F+.6,D/2+.6,.22,.12,.22,pick(['#e8c24a','#d45a2a','#7a9a3a']),8,5)
        if(i===1){cyl(gx,F+.6,D/2+.6,.16,.16,pick([C.porcelain,C.blue,C.glaze]),'plain',10,.1)}
      }
      box(m,F+1.6,-D/2+.2,3.2,.04,.3,PLANK)
      for(let k=0;k<5;k++)cyl(m-1.2+k*.6,F+1.75,-D/2+.2,.1,.22,pick([C.clay,C.glaze,C.porcelain]),'plain',8)
    })
    for(let k=0;k<6;k++)line([-5.5+k*.4,F+H-.15,D/2+.9],[-5.5+k*.4,F+H-.8,D/2+.9],.03,'#a67a3a')
    for(const lx of [-1.4,1.4])oval(lx+4,F+H-.4,D/2+.5,.16,.22,.16,'#c23a2a',8,5)
    for(let k=0;k<2;k++){const y=F-(k+1)*F/2;box(0,y-.03,D/2+1.4+.25*(k+.5),W-1,.06,.25,FLOORING);T.block(0,D/2+1.4+.25*(k+.5),W-1,.25,y-2,y)}
  })
}

function gerai([x,z,a,trade]){
  const b=base(x,z,3,2.4,a)
  at(x,b,z,a,()=>{
    for(const px of [-1.3,1.3])for(const pz of [-1,1])cyl(px,1.1,pz,.07,2.2,POST,'oak',6)
    hipped(1.8,1.5,2.2,.8)
    box(0,.75,.55,2.6,.08,.9,C.rattan,'reed');for(const px of [-1.2,1.2])box(px,.37,.55,.08,.75,.8,POST)
    T.block(0,.55,2.6,.9,0,.8)
    box(0,.02,-.4,2.2,.02,1.2,C.rattan,'reed')
    const goods={ikan:()=>{for(let k=0;k<8;k++)oval(-1+k*.28,.83,.55+R(-.2,.2),.12,.03,.05,'#b8a98a',6,4);for(let k=0;k<5;k++)line([-1+k*.5,2.1,.95],[-1+k*.5,1.5,.95],.02,'#8a7a5a')},
      beras:()=>{for(let k=0;k<3;k++){cyl(-.8+k*.8,.95,.5,.3,.35,'#d8c8a0','weave',10,.26);oval(-.8+k*.8,1.15,.5,.27,.12,.27,'#f2eee2',8,5)}},
      sirih:()=>{for(let k=0;k<4;k++){box(-.9+k*.6,.85,.5,.4,.08+k*.02,.28,'#4f7a2a','plain')};box(.9,.86,.75,.36,.16,.26,C.brass,'plain')},
      rempah:()=>{for(let k=0;k<5;k++){cyl(-1+k*.5,.88,.5,.2,.18,'#a6844a','weave',10,.22);oval(-1+k*.5,.98,.5,.18,.06,.18,['#3a2a20','#6a3a24','#a0522d','#c8783a','#e0b04a'][k],8,4)}}}
    goods[trade]()
  })
}

function keramat([x,z]){
  const h=T.ground(x,z)
  cyl(x,h+3.5,z,.6,7,'#5a4535','oak',10,.4)
  for(let j=0;j<6;j++)oval(x+R(-3,3),h+R(7,9.5),z+R(-3,3),R(2.6,3.8),R(1.8,2.6),R(2.6,3.8),pick(['#2f5128','#3d6030','#36502a']),7,5)
  for(const r of [3,7])pole([x,h+.9+r*.05,z],[x,h+1.3+r*.05,z],.63,'#e8c43a','plain',12)
  for(let k=0;k<5;k++){const t=k*1.3;oval(x+1.2*cos(t),h+.2,z+1.2*sin(t),.25,.2,.22,'#d8d0b8',6,4)}
  for(let k=0;k<4;k++){const t=k*1.6+.4;line([x+1.8*cos(t),h,z+1.8*sin(t)],[x+1.8*cos(t),h+2.2,z+1.8*sin(t)],.025,POST);face('plain',[[x+1.8*cos(t),h+2.2,z+1.8*sin(t)],[x+1.8*cos(t),h+1.7,z+1.8*sin(t)],[x+1.8*cos(t)+.6,h+1.95,z+1.8*sin(t)]],k%2?'#f1efe2':'#e8c43a')}
  box(x+1.6,h+.05,z,.5,.06,.4,C.brass,'plain');cyl(x+1.6,h+.15,z+.35,.08,.12,C.clay,'plain',8)
  T.rect(x,z,1.3,1.3)
}

function makam([x,z,a]){
  const b=base(x,z,3,3,a),sink=b-low(x,z,3,3,a)
  at(x,b,z,a,()=>{
    box(0,(.3-sink)/2,0,2.2,.3+sink,1.2,LATERITE,'stone');T.block(0,0,2.2,1.2,0,.3)
    for(const s of [-1,1]){box(s*.75,.6,0,.18,.6,.3,'#d8d0b8','stone');oval(s*.75,.95,0,.1,.08,.16,'#d8d0b8',6,4)}
    for(const sx of [-1,1])for(const sz of [-1,1])cyl(sx*1.3,1.1,sz*.9,.06,2.2,POST,'oak',6)
    hipped(1.7,1.3,2.2,.9,SIRAP)
  })
}

function balai(W,D,F,tiers=2,sink=0){
  for(const px of [-W/2,0,W/2])for(const pz of [-D/2,D/2]){cyl(px,(F+2.4)/2,pz,.09,F+2.4,POST,'oak',7);T.block(px,pz,.18,.18,0,F+2.4)}
  box(0,(F-sink)/2,0,W+.3,F+sink,D+.3,'#6b4a2e');T.block(0,0,W+.3,D+.3,-sink,F)
  box(0,F+.02,0,W-.2,.02,D-.2,C.rattan,'reed')
  hipped(W/2+.7,D/2+.7,F+2.4,1)
  if(tiers>1)at(0,.5,0,0,()=>hipped(W/3,D/3,F+2.9,1))
}

function palisade(cx,cz,hx,hz,gate){
  const run=(x0,z0,x1,z1)=>{
    const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/.22)
    for(let i=0;i<=n;i++){const px=x0+(x1-x0)*i/n,pz=z0+(z1-z0)*i/n,g=T.ground(px,pz);cyl(px,g+.9,pz,.08,1.8,'#5a4535','oak',5,.04)}
    const y=T.ground((x0+x1)/2,(z0+z1)/2)
    T.block((x0+x1)/2,(z0+z1)/2,max(.2,abs(x1-x0)),max(.2,abs(z1-z0)),y-1,y+1.9)
  }
  const blocks=[[cx-hx,cz-hz,cx+hx,cz-hz],[cx-hx,cz+hz,cx+hx,cz+hz],[cx-hx,cz-hz,cx-hx,cz+hz],[cx+hx,cz-hz,cx+hx,cz-gate],[cx+hx,cz+gate,cx+hx,cz+hz]]
  for(const r of blocks)run(...r)
  const y=T.ground(cx+hx,cz)
  for(const s of [-1,1]){cyl(cx+hx,y+1.3,cz+s*gate,.12,2.6,POST,'oak',7);line([cx+hx+.3,y,cz+s*(gate+.3)],[cx+hx+.3,y+2.6,cz+s*(gate+.3)],.02,POST);oval(cx+hx+.3,y+2.75,cz+s*(gate+.3),.03,.1,.03,C.iron,4,3)}
  at(cx+hx,y,cz,0,()=>hipped(.7,gate+.6,2.6,.7,SIRAP))
  for(const s of [-1,1]){line([cx+hx+.8,y,cz+s*(gate+.9)],[cx+hx+.8,y+2.3,cz+s*(gate+.9)],.025,C.gold);cyl(cx+hx+.8,y+2.25,cz+s*(gate+.9),.45,.3,WHITE,'plain',10,.04)}
}
const abs=Math.abs

function bendahara([x,z,a]){
  rumah({kind:'besar',x:x-3,z,a},T)
  palisade(x,z,10,9,1.3)
  const by=base(x+5,z-5.5,4,3,a)
  at(x+5,by,z-5.5,a,()=>balai(4,3,.5,2,by-low(x+5,z-5.5,4,3,a)))
  for(let k=0;k<3;k++)line([x+9.6,T.ground(x+9.6,z+2.2+k*.3),z+2.2+k*.3],[x+9.7,T.ground(x+9.6,z+2.2)+2.6,z+2.2+k*.3],.02,POST)
}

function ulama([x,z,a]){
  rumah({kind:'serambi',x,z,a},T)
  const px=x+sin(a+PI/2)*9,pz=z+cos(a+PI/2)*9
  const py=base(px,pz,5,4,a)
  at(px,py,pz,a,()=>{
    balai(5,4,.6,1,py-low(px,pz,5,4,a))
    for(let k=0;k<4;k++){const bx=-1.6+k*1.05;box(bx,.85,.6,.35,.03,.28,C.trim);line([bx-.15,.6,.6],[bx+.15,.85,.6],.015,C.trim);box(bx,.68,.3,.3,.02,.22,'#e8e0c8','plain')}
    box(0,.9,-1.3,.8,.25,.6,C.red,'songket')
  })
  const wx=x-sin(a)*6,wz=z-cos(a)*6,wg=T.ground(wx,wz)
  cyl(wx,wg+.35,wz,.7,.7,LATERITE,'stone',12);cyl(wx,wg+.71,wz,.55,.02,'#2a4a52','plain',12)
  for(const s of [-1,1])line([wx+s*.6,wg+.7,wz],[wx+s*.6,wg+1.9,wz],.04,POST)
  line([wx-.7,wg+1.9,wz],[wx+.7,wg+1.9,wz],.035,POST)
  T.block(wx,wz,1.4,1.4,wg,wg+.7)
}

function jetty({x0,x1,z0,z1,y}){
  const alongX=x1-x0>z1-z0
  const L=alongX?x1-x0:z1-z0
  for(let t=0;t<L;t+=.3){
    const px=alongX?x0+t+.15:(x0+x1)/2,pz=alongX?(z0+z1)/2:z0+t+.15
    box(px,y-.05,pz,alongX?.27:x1-x0,.1,alongX?z1-z0:.27,pick(['#9c6b47','#8f6142','#a5764f']))
  }
  for(let t=0;t<=L;t+=2)for(const s of [-1,1]){
    const px=alongX?x0+t:(s<0?x0:x1),pz=alongX?(s<0?z0:z1):z0+t
    cyl(px,y-1.6,pz,.1,3.4,POST,'oak',6)
    if(t>L-2.1)cyl(px,y+.4,pz,.09,.8,POST,'oak',6)
  }
}

function fruit(x,z,kind){
  const h=T.ground(x,z)
  if(kind==='mempelam'){
    cyl(x,h+1.4,z,.25,2.8,'#4a3527','oak',7)
    oval(x,h+4.2,z,3,2.3,3,'#2a4a24',8,6)
    for(let k=0;k<8;k++){const t=k*.8;oval(x+2.4*cos(t),h+3+R(0,.8),z+2.4*sin(t),.1,.14,.1,'#9aa83a',5,4)}
  }else if(kind==='durian'){
    cyl(x,h+6,z,.3,12,'#5a4535','oak',7,.2)
    for(let k=0;k<4;k++){const t=k*1.6,y=h+6+k*1.6;line([x,y,z],[x+3*cos(t),y+.4,z+3*sin(t)],.09,'#5a4535');oval(x+2.6*cos(t),y+.9,z+2.6*sin(t),1.6,.9,1.6,'#3d5a2a',7,5);oval(x+1.8*cos(t),y,z+1.8*sin(t),.18,.2,.18,'#7a8a3a',6,4)}
    oval(x,h+12.5,z,2,1.4,2,'#3d5a2a',7,5)
  }else{
    for(const s of [-1,1])line([x,h,z],[x+s*.6,h+2,z+.3*s],.15,'#5a4535')
    oval(x,h+3,z,2.6,1.6,2.6,'#3f6a2c',8,5)
    for(let k=0;k<10;k++){const t=k*.63;oval(x+2.2*cos(t),h+2.4+R(0,.9),z+2.2*sin(t),.12,.12,.12,'#c8322a',5,4)}
  }
  T.rect(x,z,.6,.6)
}

export function buildings(tools,houses){
  T=tools
  surau(SITES.surauPantai,'kecil');surau(SITES.surauHulu,'sungai')
  for(const g of SITES.gudang)gudang(g)
  pandai(SITES.pandai);kedai(SITES.kedai)
  for(const g of SITES.gerai)gerai(g)
  flush()
  keramat(SITES.keramat);makam(SITES.makam)
  bendahara(SITES.bendahara);ulama(SITES.ulama)
  for(const j of JETTIES)jetty(j)
  flush()
  const kinds=['mempelam','rambutan','durian']
  houses.forEach((h,i)=>{
    const bx=-sin(h.a),bz=-cos(h.a),sx=cos(h.a),sz=-sin(h.a),side=i%2?1:-1
    fruit(h.x+bx*7+sx*side*3,h.z+bz*7+sz*side*3,kinds[i%3])
    fruit(h.x+sx*side*7.5,h.z+sz*side*7.5,kinds[(i+1)%3])
  })
  flush()
  menara(SITES.menara)
  flush()
}

export const TOWER={hold:2.4,half:2.2,lane:1.55,width:.9,core:1.05,rise:.27,run:9,flights:7}
export function towerSteps(){
  const {lane,rise,run,flights}=TOWER,c=[[-lane,-lane],[lane,-lane],[lane,lane],[-lane,lane]],out=[]
  let y=0
  for(let f=0;f<flights;f++){
    const [ax,az]=c[f%4],[bx,bz]=c[(f+1)%4]
    for(let k=0;k<run;k++){
      y+=rise
      const u=(k+.5)/run
      out.push({x:ax+(bx-ax)*u,z:az+(bz-az)*u,y,along:ax===bx?'z':'x',f})
    }
    out.push({x:bx,z:bz,y,along:'corner',f})
  }
  return out
}
function menara([x,z]){
  const {half,lane,width,core,flights}=TOWER,steps=towerSteps(),top=steps.at(-1).y,b=base(x,z,2*half+1,2*half+1,0)
  at(x,b,z,0,()=>{
    box(0,-.2,0,2*half+.6,.5,2*half+.6,LATERITE,'stone')
    T.block(0,0,2*half+.6,2*half+.6,-1,.05)
    for(const sx of [-1,1])for(const sz of [-1,1])cyl(sx*half,top/2+1.4,sz*half,.16,top+2.8,POST,'oak',8)
    for(let y=2.4;y<top;y+=2.4)for(const s of [-1,1]){
      box(0,y,s*half,2*half,.12,.12,TRIM);box(s*half,y,0,.12,.12,2*half,TRIM)
      line([-half,y-2.4,s*half],[half,y,s*half],.04,POST);line([s*half,y-2.4,-half],[s*half,y,half],.04,POST)
    }
    box(0,top/2,0,2*core,top,2*core,POST)
    T.block(0,0,2*core,2*core,0,top-.15)
    for(const q of steps){
      const w=q.along==='corner'?width:q.along==='x'?2*lane/TOWER.run+.02:width,d=q.along==='corner'?width:q.along==='z'?2*lane/TOWER.run+.02:width
      box(q.x,q.y-.04,q.z,w,.08,d,FLOORING)
      T.block(q.x,q.z,w,d,q.y-.3,q.y)
    }
    const doorSide=-half
    T.wallBlocks(-half,half,doorSide,.05,top,[[-lane+.2,1.1]],true,.15)
    for(const s of [-1,1])T.wallBlocks(-half,half,s*half,.05,top,[],false,.15)
    T.wallBlocks(-half,half,half,.05,top,[],true,.15)
    const last=steps.at(-1).f%4,hatch=([x,z])=>[z<-1.05&&x<1.1,x>1.05&&z<1.1,z>1.05&&x>-1.1,x<-1.05&&z>-1.1][last]
    for(let px=-1.98;px<2;px+=.44)for(let pz=-1.98;pz<2;pz+=.44){
      if(hatch([px,pz]))continue
      box(px,top-.05,pz,.46,.1,.46,FLOORING)
      T.block(px,pz,.46,.46,top-.2,top)
    }
    for(const s of [-1,1]){
      box(0,top+.55,s*half,2*half,.08,.08,TRIM);box(s*half,top+.55,0,.08,.08,2*half,TRIM)
      T.block(0,s*half,2*half,.2,top,top+1.1);T.block(s*half,0,.2,2*half,top,top+1.1)
    }
    for(let k=1,y=TOWER.hold;y<top;k++,y+=TOWER.hold){
      const along=k%2?.85:-.85,out=half+.375
      for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const cx=nx*out+(nx?0:along),cz=nz*out+(nz?0:along),w=nx?.6:1.5,d=nx?1.5:.6
        box(cx,y-.07,cz,w,.14,d,POST)
        T.block(cx,cz,w,d,y-.14,y)
      }
    }
    pyramid(half+.7,half+.7,top+2.8,2.2)
    cyl(0,top+.45,-half+.5,.32,.7,'#8a5a3a','plain',12);T.block(0,-half+.5,.7,.7,top,top+.8)
  })
}
