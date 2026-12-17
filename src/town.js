import {R,pick,mix,tint,vec,at,box,cyl,line,face,patch,rect,pole,rope,PI,sin,cos,abs,max,flush,discard} from './craft.js'
export const GATE=-1
export const dark='#54362b',brown='#94603c',red='#913326',gold='#e6ae60'
const ebony='#38272a',planks=['#a37150','#976345','#99684b','#b57c53','#a46d48']
export function post(x,z,h=1.1,r=.11){
 cyl(x,(h-2)/2,z,r,h+2,pick(planks),'oak',9,r*.92)
 cyl(x,-.81,z,r*1.03,.57,'#493e31','oak')
 for(let i=0;i<4;i++)cyl(x,h-.14-.037*i,z,r+.009,.033,'#c39154','reed')
}
function planking(x,z,w,d,across=true){
 const num=Math.round((across?d:w)/.265),l=(across?d:w)/num
 box(x,-.21,z,w,.19,d,ebony)
 for(let i=0;i<num;i++){
  const pos=l*(i+.5-num/2),c=pick(['#ae8059','#b68c64','#b58864','#c3966f','#ab805d','#a87855'])
  box(x+(across?0:pos),R(-.074,-.064),z+(across?pos:0),across?w-.017:l-.012,.138,across?l-.012:d-.017,c)
 }
 rect(x,z,w+.004,d+.004,true)
}
export function harbour(){
 for(let j=0;j<10;j++){
  const z=21.5-5*j
  for(let x of [.92,-2.85,-6.62,-10.39])planking(x,z,3.77,5)
  for(let i=0;i<5;i++)for(let x of [-.76,2.59]){
   cyl(x,.005,z-2.105+i,.023,.014,'#4b3b2b','plain',6)
  }
 }
 for(let j=0;j<5;j++){
  const z=-23.5+j*10
  box(-.965,.01,z,.105,.04,10,dark)
  box(2.78,.02,z,.16,.12,10,brown)
  box(2.78,-.48,z,.15,.13,10,dark)
  box(-12.24,.04,z,.16,.16,10,dark)
 }
 for(let x of [4.56,8.08,11.6])planking(x,-4,3.52,3.5,false)
 box(8.03,-.27,-4,10.6,.29,3.46,dark)
 for(let z of [-5.8,-2.2]){
  box(8.08,-.04,z,10.72,.14,.11,brown)
  for(let x of [3.2,6.25,10.2,13.27])post(x,z,R(.43,1),.145)
 }
 for(const z of [-20,18]){
  for(let x of [4.56,8.08,11.6,15.12])planking(x,z,3.52,3.5,false)
  for(let x=3;x<18;x+=3.37)for(let s of [-1,1])post(x,z+1.73*s,R(.52,1.1),.133)
 }
 for(let i=-9;i<9;i++){
  const z=i*2.9
  if(abs(z+4)<2||abs(z-18)<1.8||abs(z+20)<1.8)continue
  post(2.79,z,R(.7,1.11),.135)
  if(i===1||i===2||i===3||i===-5||i===-4||i===4||i===-9)rope([2.78,.59,z],[2.78,.64,z+2.9],R(.24,.4),.037,'#b5854e')
 }
 for(let i=0;i<12;i++)planking(-15.25,21.75-i*4.5,6,4.5,false)
 for(let z=-26;z<26;z+=2.6)post(-12.27,z,.75)
 box(-18.3,.02,-3,.13,.1,54,brown)
 flush()
}
export function pennant(x,y,z,l,c=red){
 patch('~sail',c,11,2,(u,v)=>[x-u*l,y+sin(5*u)*l*.067-l*.19*v*(1-u*.98)-u*u*.41,z+sin(u*8)*.21],[1,1],u=>u*.53)
}
function pillar(x,h,z,y=0,r=.16){
 box(x,y+h/2,z,r,h,r,dark)
 for(let a of [.1,h-.22,h-.08])box(x,y+a,z,r*1.46,.102,r*1.46,brown)
 box(x,y+h-.38,z,r+.035,.045,r+.035,gold)
}
function railing(w,y,z,c,detail){
 box(0,y+.93,z,w,.1,.14,c)
 box(0,y+.13,z,w,.12,.12,c)
 let num=Math.ceil(w/.29)
 for(let i=0;i<num;i++){
  const x=(i+.5-num/2)*w/num
  box(x,y+.5,z,.059,.82,.062,c)
  if(detail){
   box(x,y+.51,z,.115,.24,.097,brown)
   for(let s of [-1,1])box(x,y+.51+s*.165,z,.093,.056,.089,gold)
  }
 }
}
export function carved(w,y,z,c,height=.28){
 const n=Math.round(w/.237)
 box(0,y,z,w,.07,.09,c)
 for(let i=0;i<n;i++){
  const x=(i+.5-n/2)*w/n
  face('oak',[[x-.125,y,z],[x+.125,y,z],[x+.062,y-height*.59,z],[x,y-height,z]],c)
  face('oak',[[x-.125,y,z],[x,y-height,z],[x-.065,y-height*.61,z]],c)
  face('plain',[[x-.036,y-.048,z+.003],[x+.036,y-.048,z+.003],[x,y-.122,z+.003]],dark)
 }
}
export function gable(w,d,y,h,color,detail){
 const peak=y+h
 for(const side of [-1,1]){
  const shape=(u,v)=>[side*u*w*.5,y+h*(1-u)**1.46+.28*(abs(v*2-1)**5)*(1-u),d*(v-.5)]
  patch('reed',color,6,1,shape,[4,5])
  for(let i=0;i<7;i++){
   const u=i/7
   line(shape(u,0),shape(u,1),.055,i?tint(color,.58):brown,'oak')
  }
  if(detail){
   for(let i=0;i<d*8;i++){
    const x=side*w*.5,z=i/8-d*.5
    line([x-side*.38,y+.084,z],[x+side*R(.01,.1),y-R(.04,.18),z],.036,tint(color,R(.83,1.3)),'reed',4)
   }
  }
  for(let s of [-1,1]){
   const v=(s+1)/2,z=s*d/2
   for(let i=0;i<6;i++)line(shape(i/6,v),shape((i+1)/6,v),.102,brown,'oak',7)
   line([0,peak+.28,z],[-side*.49,peak+.95,z],.077,dark,'oak')
   pole([-side*.49,peak+.95,z],[-side*.54,peak+1.14,z],.08,gold,'plain',5,.009)
  }
  box(side*w*.495,y-.04,0,.12,.136,d,dark)
 }
 for(let s of [-1,1]){
  const z=s*(d*.5-.39)
  face('weave',[[-w*.42,y-.09,z],[w*.42,y-.09,z],[0,peak+.13,z]],brown)
  if(detail&&s>0){
   for(let i=-10;i<=10;i++){
    const x=i*w/25,H=h*(1-abs(i)/11)**1.38
    box(x,y+H/2,z+.033,.053,H,.045,i%4?dark:gold)
   }
   for(let i=0;i<3;i++){
    const x=w*(.28-i*.085)
    line([-x,y+.09,z+.061],[0,peak-.34-i*.5,z+.061],.048,gold)
    line([x,y+.09,z+.061],[0,peak-.34-i*.5,z+.061],.048,gold)
   }
   carved(w*.89,y,z+.13,gold)
  }
 }
}
export function house(w,d,tall,detail=true){
 const h=tall?5.95:3.38,c=pick(planks)
 const wall=pick(['#855336','#874930','#b07a4e','#995435'])
 box(0,(h-2)*.5,-.48,w-.19,h+2,d-1.21,wall)
 box(0,-.04,0,w+.05,.25,d+.04,dark)
 for(const s of [-1,1]){
  box(w*.49*s,h/2,-.42,.14,h,d-.84,dark)
  for(let i=0;i<4;i++){
   const z=(i/3-.5)*(d-.14)
   box(w*.48*s,(h-2)*.5,z,.21,h+2,.21,dark)
  }
  box(w*.49*s,2.85,-.36,.18,.17,d-.67,c)
  if(tall)box(w*.49*s,3.24,-.36,.19,.26,d-.67,c)
 }
 const z=d/2-.99
 for(let j=0;j<(tall?2:1);j++){
  let y=j*3
  for(let x of [-.475,-.165,.165,.475]){
   pillar(w*x,3.02,d/2-.09,y,.155)
   for(let s of [-1,1])line([w*x,y+2.27,d/2-.1],[w*x+s*.52,y+2.92,d/2-.1],.06,c,'oak')
  }
  box(0,y+2.91,d/2-.17,w,.22,.32,c)
  for(let i of [-1,0,1]){
   const x=i*w*.315,W=w*.212
   box(x,y+(j||i?1.52:1.15),z,W,j||i?1.42:2.27,.11,'#241915')
   box(x,y+2.29,z+.02,W+.19,.11,.17,dark)
   if(detail){
    for(let s of [-1,1]){
     box(x+s*W*.52,y+1.43,z+.06,.08,1.81,.12,brown)
     if(i||j)box(x+s*W*.69,y+1.52,z+.03,W*.29,1.42,.17,c)
    }
    if(i||j)for(let t=-3;t<4;t++)box(x+t*W/7,y+1.16,z+.04,.05,.77,.09,c)
   }
  }
  if(j){
   box(0,y,d/2-.46,w+.17,.17,1.23,c)
   railing(w,y,d/2-.04,dark,detail)
  }
  if(detail)carved(w,y+2.84,d/2+.038,j?gold:c,.22)
 }
 if(tall){
  patch('reed','#9b6a3c',1,1,(u,v)=>[(v-.5)*(w+.65),3.55-u*.7,d/2-1+1.66*u],[2,3])
  box(0,2.87,d/2+.64,w+.67,.12,.13,dark)
 }
 gable(w+1.13,d+1.16,h+.01,R(2.22,3.29),pick(['#95623c','#ad7b4d','#855034','#85533c','#6f5345']),detail)
}
function palace(){
 const levels=[[13.2,4.4,3.8],[9.2,8.65,3],[5.9,12.03,3.35]]
 for(const [w,y,h] of levels){
  const half=w/2,q=w*.18
  box(0,y-1.71,0,w*.69,3.82,w*.69,red)
  for(let s=0;s<4;s++)at(0,0,0,s*PI/2,()=>{
   for(let i=-3;i<=3;i++){
    const x=i*w*.112
    box(x,y-.68,w*.35,w*.08,1.42,.09,ebony)
    box(x-w*.058,y-.75,w*.36,.1,1.65,.11,gold)
   }
   box(0,y-1.43,w*.36,w*.78,.17,.26,brown)
   const fn=(u,v)=>[(u-.5)*(w-2*v*(half-q)),y+h*v**1.5+.29*abs(2*u-1)**4,half-v*(half-q)]
   patch('reed',y<7?'#824332':'#653930',10,7,fn,[3,4])
   for(const u of [0,1])for(let i=0;i<7;i++)line(fn(u,i/7),fn(u,(i+1)/7),.083,gold,'oak')
   for(let i=0;i<10;i++)line(fn(i/10,0),fn((i+1)/10,0),.096,gold,'oak')
   box(0,y-.12,half-.21,w-.09,.23,.32,red)
   carved(w,y-.2,half-.11,gold,.33)
   pole(fn(1,0),[half+.15,y+1.03,half+.21],.135,gold,'plain',7,.013)
   if(y<7){
    for(let x=-5;x<=5;x+=2.5)pillar(x,y,half-.57,0,.33)
    railing(10,.46,half-.66,dark,true)
   }
  })
 }
 cyl(0,15.24,0,1.64,.79,red,'oak',8,.41)
 cyl(0,16.3,0,.42,2.5,gold,'plain',9,.02)
 cyl(0,17.8,0,.048,2.4,dark)
 pennant(0,19,0,4.76)
}
export function town(){
 for(const [i,z] of [-23,-15.3,-7.6,.1,7.8,15.5,23.2].entries()){
  const lane=i===1||i===5
  const centre=z-(lane?1.06:0),width=lane?5.1:7.33
  at(-7.34,0,centre,PI/2,()=>house(width,6.92,i!==3))
  rect(-7.34,centre,7.15,width)
  if(lane){
   for(let x of [-4.66,-9.43])rope([x,3.7,z+1.45],[x,4.15,z+4.03],.57,.027)
   rect(-7.34,z+2.75,7.21,2.3,true)
  }
  if(i%2===0)flush()
 }
 at(-1.62,0,-30,0,palace)
 rect(-1.62,-28,12.6,7.1)
 for(let i=-3;i<=3;i++){
  if(i===GATE){flush();at(-22.1,0,i*8,PI/2,()=>house(7.3,7,i%3!==0,false));discard();continue}
  at(-22.1,0,i*8,PI/2,()=>house(7.3,7,i%3!==0,false))
  if(i%2===0)flush()
 }
 for(let i=-4;i<=3;i++){
  if(i!==-1&&i!==0)at(i*8,-.25,-33-R(0,3),0,()=>house(7.6,8,i%2===0,false))
  at(i*8,-.08,29,PI,()=>house(7.7,8,i%2!==0,false))
  if(i%2===0)flush()
 }
 flush()
}
