import {mix,at,face,box,line,cyl,oval,pole,patch,flush,discard,R,sin,cos,abs,PI,tau,pick,tint} from './craft.js'
export function palm(x,y,z,h,lean,lush){
 const trunk=t=>[x+lean*(t*.5+t*t*.5),y+t*h,z+sin(t*3)*.41]
 for(let j=0;j<12;j++){
  const size=(1.43-j*.049)*h*.019
  pole(trunk(j/12),trunk((j+1)/12),size,pick(['#88735a','#74624f','#856343']),'oak',7,size*.91,false)
  if(lush)line(trunk((j+.91)/12),trunk((j+1)/12),size*.996,'#473e30','oak')
 }
 at(...trunk(1),0,()=>{
  const n=lush?16:11
  for(let i=0;i<n;i++)at(0,0,0,i*2.395,()=>{
   const t=i/(n-1),length=R(.38,.61)*h*(1-.36*t**3),rise=-.67+1.76*t
   const base=u=>[length*u,length*(u*rise+1.32*u*(1-u)),0]
   const c=pick(['#627528','#537632','#627932','#577732','#3b5d26','#808829'])
   if(lush){
    for(let j=0;j<8;j++)line(base(j/8),base((j+1)/8),.032*(1-j*.078),'#827035')
   }
   for(let s of [-1,1]){
    const N=lush?35:9
    const tip=(u,b)=>{let p=base(u);p[0]+=length*(1-u)*.156;p[1]-=b*.8;p[2]=s*b;return p}
    for(let j=0;j<N;j++){
     const a=j/N,d=(j+1)/N,b=(.18+.82*sin(PI*(a*.85+.08)))*length*(1-.71*a)*R(.16,.225)
     const v=R(.64,1.32)
     face('~plain',[base(a),base(d),tip(a+(d-a)*.89,b*.94),tip(a,b)],[tint(c,v*.86),tint(c,v*.95),tint(c,v*1.35),tint(c,v*1.6)],null,[a*.22,d*.22,d*.36,a*.36])
    }
   }
  })
  if(lush)for(let i=0;i<6;i++)oval(.23*cos(i*2),-.24-R(0,.32),.22*sin(i*2),.137,.18,.14,'#7a762f',6,4)
 })
}
export function plant(x,y,z,w){
 for(let i=0;i<14;i++)at(x,y,z,i*2.4,()=>{
  const r=R(.2,.8)*w,h=R(.52,1.25)*w,b=R(.093,.18)*w
  const color=pick(['#889432','#5b8537','#3a621f','#5b8233','#a0ae49'])
  for(let s of [-1,1])patch('~plain',s===1?color:tint(color,.85),4,1,(u,v)=>[r*u,h*(u+.34*sin(PI*u))-.042*v,b*v*s*sin(PI*u)],[1,1],u=>u*.11)
 })
}
const FAR=-100
export function islands(){
 for(let j=0;j<3;j++){
  const r=[108,132,161][j],h=[11,22,35][j]
  const col=['#364e37','#435950','#356472'][j]
  const height=a=>h*(.62+.18*sin(a*7+j)+.26*sin(a*4-j)+.12*cos(a*15)+.07*cos(a*31+j)+.057*sin(a*79)+.033*cos(137*a)+.019*sin(276*a))
  patch('plain',col,670,3,(u,v)=>{
   const a=u*tau,d=r+v*h
   return [FAR+sin(a)*(d-FAR),-2+height(a)*v,cos(a)*(d-FAR)]
  })
  if(!j)for(let i=0;i<380;i++){
   const a=i*tau/380
   const d=104+R(-1,6),top=height(a)*.35
   oval(FAR+sin(a)*(d-FAR),top-1,cos(a)*(d-FAR),R(.8,1.48),R(.63,1.42),1.6,pick(['#345034','#445b36','#32442d']),5,4)
  }
 }
 for(let s of [-1,1]){
  box(-4,-1,51*s,108,2.3,12,'#73533d','stone')
  for(let x=-36;x<49;x+=4.7){
   const z=s*R(46,52)
   if(x<-24)flush(undefined,false)
   oval(x,-1,z,4,R(2.2,6.1),5.4,'#696d43',7,5)
   palm(x,.13,z,R(5,11),R(-3,3),false)
   if(x<-24)discard()
  }
  flush(undefined,false)
 }
 const clear=(x,z)=>(z===39&&x<-20)||(x===-28&&abs(z+8)<6)
 for(let x=-37;x<40;x+=5.2)for(let z of [-41,39]){
  if(clear(x,z))flush(undefined,false)
  oval(x,1.2,z,6,R(3.3,11),5,pick(['#38642a','#53752f','#364623']),6,5)
  if(clear(x,z))discard()
 }
 for(let z=-38;z<40;z+=4){
  if(clear(-28,z))flush(undefined,false)
  oval(-28,2,z,5,R(5,12),5,'#465e31',6,5)
  if(clear(-28,z))discard()
 }
 flush(undefined,false)
 for(let [x,z,h,a] of [[-2.76,1.8,8.9,3.74],[-2.9,-11.56,9.4,3.37],[1.8,-22.85,8.2,1.1],[-8,-27,12,-1.8],[-10,15,10,-3],[-3.4,19.21,9.87,3.7],[-13,-7,9,2],[-16,6,8.2,-1],[-14,20,11,2]]){
  palm(x,0,z,h,a,true)
  plant(x,.3,z,1)
 }
 for(let i=0;i<26;i++)palm(R(-18,21),0,pick([-38,35]),R(8,15),R(-4,4),false)
 flush()
}
export function canopy(){
 for(let i=0;i<130;i++){
  const z=R(-35,34),x=R(-34,-26),h=R(5.8,12.9)
  const color=pick(['#243f25','#2a5131','#476932','#364823'])
  for(let j=0;j<3;j++)oval(x+R(-2.3,2.3),h+R(-1.7,.63),z+R(-1.28,1.28),R(1.47,2.94),R(1.1,2.43),R(1.3,2.46),color,6,4)
 }
 for(let i=0;i<10;i++)palm(R(-30,-25),0,R(-37,28),R(11.5,16),R(-3,1),false)
 flush(undefined,false)
}
