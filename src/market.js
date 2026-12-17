import {at,box,face,cyl,line,patch,rect,oval,pole,rope,flush,PI,sin,cos,abs,pick,R,tint} from './craft.js'
import {red,brown,gold,dark,pennant} from './town.js'
import {plant} from './grove.js'
const cream='#f6ddad',ochre='#e19b26',blue='#247573',crimson='#c33420',indigo='#315470'
function ring(x,y,z,r,thick,c,n=14){
 for(let j=0;j<n;j++){
  let p=i=>[x+r*cos(2*PI*i/n),y,z+r*sin(2*PI*i/n)]
  line(p(j),p(j+1),thick,c,'plain',5)
 }
}
function jar(x,y,z,size,color){
 at(x,y,z,0,()=>{
  const shape=[[0,.21],[.14,.26],[.46,.34],[.62,.303],[.73,.162],[.82,.14],[.88,.161]]
  for(let j=0;j<shape.length-1;j++){
   const [a,r]=shape[j],[b,s]=shape[j+1]
   pole([0,a,0],[0,b,0],r,color,'stone',14,s,false)
  }
  ring(0,.88,0,.154,.022,color)
  ring(0,.632,0,.285,.016,cream)
  ring(0,.654,0,.262,.009,cream)
  cyl(0,.817,0,.134,.003,'#241719')
 },size)
}
function basket(x,y,z,r,h,goods){
 at(x,y,z,0,()=>{
  pole([0,0,0],[0,h,0],r*.71,'#cc9c62','weave',14,r,false)
  ring(0,h,0,r,.022,'#d9ac74')
  for(let a of [.09,.84])ring(0,h*a,0,r*(.71+.29*a),.014,'#795130')
  cyl(0,h-.024,0,r*.976,.026,'#6e4623','weave',14)
  if(!goods)return
  if(goods[0]==='!'){
   const c=goods.slice(1)
   pole([0,h-.011,0],[.02,h+r*.66,-.02],r*.95,c,'grit',15,r*.134)
   for(let i=0;i<39;i++){
    let t=i*2.4,l=R(.11,.92)
    oval(r*l*sin(t),h+r*(.62-.62*l),r*l*cos(t),.026,.017,.021,tint(c,R(.71,1.2)),4,2)
   }
  }else{
   for(let i=0;i<32;i++){
    let t=i*2.4,l=Math.sqrt(i/32)*.84
    const a=r*l*sin(t),b=r*l*cos(t),d=h+r*(.46-.42*l+R(-.072,.072))
    oval(a,d,b,r*.162,r*.167,r*.161,tint(goods,R(.72,1.24)),6,4)
    if(i%3===1)face('plain',[[a,d+.044,b],[a+r*.21,d+.071,b],[a,d+.082,b+.03]],'#5c822e')
   }
  }
 })
}
function crate(x,y,z,w=.68){
 at(x,y,z,0,()=>{
  box(0,.45,0,.98,.91,.98,brown)
  for(let s of [-1,1]){
   for(let i=0;i<4;i++)box(0,.121+i*.222,s*.5,.989,.205,.044,'#b77d46')
   for(let j of [-1,1])box(.48*j,.45,s*.5,.09,.93,.12,dark)
   box(0,.91,s*.46,1,.05,.06,dark)
   line([-.4,.11,.54*s],[.43,.81,.54*s],.061,'#d2a06a','oak',4)
  }
 },w)
}
function fabric(x,y,z,L,H,color){
 const pos=(u,v)=>[x+(u-.5)*L+.018*sin(v*8.2),y-v*H+.062*sin(4*u)*v,z+.044*cos(27*u)+.032*sin(5*v)]
 patch('~songket',color,18,4,pos,[1.2,2],(u,v)=>v*.103)
 for(let i of [.09,.83,.91])patch('~sail',gold,18,1,(u,v)=>{
  const a=pos(u,i+v*.035);a[2]+=.006;return a
 },[1,1],(u,v)=>(i+v*.035)*.103)
}
function awning(w,c,b){
 const h=2.54
 for(let s of [-1,1]){
  const x=s*w*.48
  pole([x,0,.68],[x,h+.24,.68],.047,brown,'oak')
  line([x,h,.68],[x,3.29,-2.44],.041,dark,'oak')
  line([x,1.88,.68],[x,h,-.21],.03,brown,'oak')
  for(let i=0;i<4;i++)cyl(x,h-.11+i*.055,.68,.06,.048,cream,'reed')
 }
 line([-w*.515,h,.68],[w*.515,h,.68],.05,dark,'oak')
 const shade=(u,v)=>[(u-.5)*w,3.34-v*.78-.34*sin(v*PI)-.145*sin(u*PI)+.046*cos(14*PI*u),-2.46+3.33*v]
 patch('~sail',i=>i%4<2?c:b,28,9,shade,[2,2],(u,v)=>sin(v*PI)*.081)
 for(let i=0;i<14;i++){
  let flap=(u,v)=>{
   const p=shade((i+u)/14,1)
   p[1]-=(.22+.094*sin(PI*u))*v;p[2]+=v*.059;return p
  }
  patch('~sail',i%2?b:c,4,2,flap,[.15,.22],(u,v)=>v*.094)
  patch('~plain',gold,4,1,(u,v)=>{
   const p=flap(u,.76+.09*v);p[2]+=.006;return p
  },[1,1],(u,v)=>(.76+.09*v)*.094)
 }
}
function stall(w,type,color,second){
 rect(0,-.75,w,3.1)
 awning(w+.17,color,second)
 box(0,.417,-.04,w-.1,.809,1.01,brown)
 box(0,.842,-.04,w+.06,.102,1.16,'#b88557')
 for(let i=0;i<7;i++)box(0,.07+i*.11,.474,w-.14,.102,.049,pick([brown,'#9f6543','#b57851']))
 for(let s of [-1,1])box(s*w*.47,.43,.48,.093,.87,.076,dark)
 fabric(-w*.2,.895,.57,w*.4,.79,color)
 box(-w*.2,.901,.015,w*.4,.023,1.11,color,'songket')
 if(type===0||type===1){
  let goods=type?['!#da4b23','!#f3af25','!#64442c','!#dc7623','!#f3dc97','!#a32314']:['#95bb36','#eb7316','#df3a1a','#f5ab21','#8cac31','#ba2223']
  for(let i=0;i<6;i++){
   const x=(i-2.5)*w/6
   basket(x,.914,.17,w*.078,.197,goods[i])
   if(i%2)basket(x-.23,.9,-.26,w*.068,.32,goods[5-i])
  }
  for(let i=-2;i<=2;i++){
   let x=i*.191-w*.269
   const len=R(.13,.39)
   line([x,2.5,.13],[x,2.18-len,.13],.007,brown)
   for(let j=0;j<10;j++){
    const c=type?cream:pick([ochre,'#fbab21','#eb8125'])
    const a=[x,2.18-len-j*.034,.13]
    pole(a,[x+.139*sin(3.71*j),a[1]+.047,.13+.109*cos(3.71*j)],.033,c,'plain',5,.016)
   }
  }
 }else if(type===2){
  for(let i=0;i<5;i++){
   let x=(i-2)*w/5
   for(let j=0;j<4;j++)box(x,.98+j*.14,.04,w*.182,.137,.91,pick([ochre,indigo,blue,crimson,cream]),'songket')
   fabric(x,2.54,-1.71,w*.186,1.93,pick([blue,crimson,ochre,indigo]))
  }
 }else{
  for(let i=0;i<6;i++)jar((i-2.5)*w/6,.92,0,R(.51,.98),pick(['#b25432','#694638','#aac4b3','#3b6960']))
 }
}
function bunting(a,b,d){
 const pt=rope(a,b,d,.013,dark)
 for(let i=0;i<15;i++){
  let t=(i+.21)/15,s=.042
  const c=[crimson,cream,ochre,crimson,blue][i%5]
  const p=pt(t+s*.5);p[1]-=R(.23,.54);p[2]+=.17
  face('~sail',[pt(t),pt(t+s),p],c,null,[.012,.012,.26])
 }
}
export function market(){
 for(const [z,w,x,t,c,b] of [[5.63,4.3,-1.56,0,crimson,'#e05831'],[-1.44,5.05,-1.87,1,ochre,cream],[-7.69,4.28,-1.52,2,blue,'#2f8a86'],[-16.34,4.69,-1.68,3,crimson,cream],[13.86,4.9,-1.44,2,indigo,blue],[21.11,4.86,-1.58,1,'#cd542a',ochre]]){
  at(x,0,z,PI/2,()=>stall(w,t,c,b))
  flush()
 }
 for(let i=0;i<5;i++){
  const z=[-22,-11.5,1.79,10.34,18.65][i]
  at(-2.96,0,z,PI/2,()=>{
   rect(0,0,1.92,1.62)
   if(i%2){
    jar(0,0,.35,1.18,'#bf7041');plant(0,.95,.35,1.24)
    basket(-.6,0,.419,.31,.51,'#97b335')
    jar(.61,0,.23,.81,'#885035')
   }else{
    crate(-.44,0,-.21,.91);crate(.44,0,-.25,.77);crate(-.46,.83,-.16,.66)
    jar(.28,0,.56,.82,'#44685e')
    basket(-.52,0,.6,.34,.441,'#f3ac24')
   }
  })
 }
 for(const [x,z] of [[2.22,11.37],[2.12,-8.66],[1.76,13.68],[2.02,-17],[11.15,-3.07],[6.36,-5.14],[14.33,-19.46],[9.47,17.26]]){
  rect(x,z,1.03,1.24)
  at(x,0,z,0,()=>{
   crate(.08,0,-.23,.77)
   jar(.04,.705,-.2,.67,pick(['#347673','#bc6235','#855030']))
   jar(.3,0,.461,.848,'#ab5131')
   basket(-.28,0,.42,.269,.459,null)
  })
 }
 for(const [x,z,h] of [[2.68,2.57,4.68],[2.55,-6.36,5.38],[2.53,-14.41,4.05],[2.48,15.28,4.6]]){
  const a=[x,h,z]
  pole([x,0,z],a,.077,brown,'oak',8,.046)
  for(let i=0;i<4;i++)cyl(x,1.04+i*.042,z,.089,.039,cream)
  const end=[-3.83,h+.56,z-1.38]
  bunting(a,end,.83)
  pennant(x,h,z,1.57)
 }
 for(let z of [-23,-16.36,-7.6,7.8,14.44,23.2]){
  const c=pick([crimson,blue,ochre,indigo,red])
  at(-3.71,0,z,PI/2,()=>{fabric(0,4.05,.03,1.06,1.13,c);fabric(1.14,4.02,.04,.85,1.21,cream)})
 }
 for(let z=-18;z<=18;z+=9){
  at(-16.9,0,z,PI/2,()=>{
   awning(3.7,blue,cream)
   rect(0,0,3.8,1.72)
   for(let i=-2;i<=2;i++)crate(i*.72,0,.06,.69)
   jar(0,.646,0,.72,'#94482f')
   plant(1.29,.62,.062,.89)
  })
 }
 flush()
}
