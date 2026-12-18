import * as T from 'three'
import {at,scene,face,patch,box,cyl,pole,line,R,pick,tint,rope,mix,flush,sin,cos,abs,PI} from './craft.js'
import {red,brown,dark,gold,pennant} from './town.js'
export const boats=[]
function hull(L,W,H,col,large){
 const rim=(u,v,sign)=>{
  const s=u*2-1
  return [s*L*(.43+.07*v),H*(v+.45*(s**4)+.12*s),sign*W*.5*(1-abs(s)**2.35)*(.52+.48*v)]
 }
 const n=large?20:13
 for(const s of [-1,1]){
  const p=(u,v)=>rim(u,v,s)
  patch('oak',(i,j)=>tint(j===0?'#372922':col,.83+((j*7)%4)*.071),n,large?7:3,p,[L/3,1.2])
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n
   line(p(a,1),p(b,1),large?.081:.041,large?'#c48b4e':gold,'oak',6)
   if(large){
    line(p(a,.78),p(b,.78),.076,red,'oak')
    line(p(a,.59),p(b,.59),.058,'#281f1c')
    const q=p(a,1),r=p(b,1)
    const up=t=>[t[0],t[1]+.58,t[2]]
    line(q,up(q),.051,brown);line(up(q),up(r),.066,dark,'oak')
    if(i%2===0)line(p(a,.1),q,.092,dark,'oak')
   }
  }
 }
 patch('oak',large?'#a37046':'#715036',n,1,(u,v)=>rim(u,large?.986:.45,v*2-1),[L/2,2])
 if(!large)for(let x of [-.3,-.13,.13,.3])box(x*L,H*.87,0,.22,.06,W*(1-abs(x*2)**2.35),brown)
}
function sail(x,h,sz,color,angle){
 const foot=[x,0,0],tip=[x-.33,h+.36,0]
 pole(foot,tip,.163,dark,'oak',9,.066)
 for(const s of [-1,1])for(let i of [-1,1])rope([x+2.24*i,0,s*1.72],[x-.31,h-.47,0],.21,.023,'#462f24')
 pennant(x-.33,h+.36,0,sz*.39,red)
 at(x-.24,h-.78,.06,angle,()=>{
  function cloth(u,v){
   const t=(u-.5)
   return [sz*(t*(1-.09*v)-.18*v),sz*(.29*t-.95*v+.07*sin(u*PI)*v),.32+sz*(.16*sin(PI*u)*(.68+.32*sin(v*PI))+.121*v+.009*sin(PI*v*16))]
  }
  patch('~sail',color,16,16,cloth,[2,2],(u,v)=>sin(PI*u)*.093)
  for(let j=0;j<=8;j++){
   const v=j/8
   for(let i=0;i<12;i++)line(cloth(i/12,v),cloth((i+1)/12,v),j%8?.024:.064,j%8?'#83502c':dark,'oak')
  }
  for(let u of [0,1]){
   for(let i=0;i<8;i++)line(cloth(u,i/8),cloth(u,(i+1)/8),.035,'#97552b')
   rope(cloth(u,0),[0,1,0],.11,.022,dark)
   rope(cloth(u,1),[(u-.5)*sz,-h+.8,-.68],.31,.021,dark)
  }
  for(let j of [.04,.92])patch('sail','#9f4830',16,1,(u,v)=>{let a=cloth(u,j+.023*v);a[2]+=.047;return a})
 })
}
function jong(){
 hull(16,4.25,2.35,'#84482c',true)
 at(0,2.35,0,0,()=>{
  box(-4.47,.69,0,3.6,1.21,2.84,'#8e4830')
  box(-4.49,1.36,0,4.2,.18,3.2,dark)
  for(let i=-6;i<-2.8;i+=.54)for(let s of [-1,1]){
   box(i,.89,s*1.44,.32,.39,.072,'#221e1a')
   line([i,1.42,s*1.31],[i,2.54,s*1.31],.048,dark)
  }
  patch('reed','#cd9651',1,9,(u,v)=>[-6.49+4.1*u,2.42+.43*sin(v*PI),3.45*(v-.5)],[2,2])
  pole([5,.38,0],[10.13,2.83,0],.129,dark,'oak',8,.067)
  for(let s of [-1,1])rope([10.13,2.83,0],[4.23,.1,s*1.24],.38,.033)
  sail(-1.21,11.9,7.85,'#e0b271',-.21)
  sail(4.05,8.32,4.93,'#e8ca90',-.58)
  rope([-1.54,12.1,0],[3.72,8.56,0],.58,.027,dark)
  rope([-1.54,11.71,0],[-7.1,1,0],.43,.027,dark)
  rope([3.72,8.22,0],[10.13,2.83,0],.45,.035,dark)
  line([-6,.99,0],[-6,6.79,0],.051,dark)
  pennant(-6,6.79,0,2.98)
  for(let i=0;i<6;i++){
   const a=i/6
   rope([-1.51,9.83,0],[-2.5+2*a,0,2],.12,.018,dark)
  }
  for(let y=1;y<8.9;y+=.42)line([-2.5+y*.098,y,2-y*.205],[-.82-y*.065,y,2-y*.205],.017,dark)
 })
}
function sampan(roof){
 hull(5.44,1.39,.68,pick([red,'#7a412d','#386460']),false)
 if(roof){
  patch('reed','#bc8e53',2,9,(u,v)=>[-1.97+u*2.16,.58+.96*sin(v*PI),.705*cos(PI*v)],[1,1])
  for(let x of [-1.98,-1.21,-.55,.21])for(let j=0;j<10;j++){
   const p=i=>[x,.58+.97*sin(i*PI/10),.713*cos(PI*i/10)]
   line(p(j),p(j+1),.026,dark)
  }
 }
 for(let i=0;i<3;i++)cyl(.61+i*.36,.58,.18,.15,.43,'#ba8251','weave',9,.18)
 line([1.38,.67,-.53],[-.97,1,.52],.036,brown,'oak')
}
function boat(x,z,a,s,kind){
 const group=new T.Group()
 if(kind===2)jong()
 else sampan(kind===1)
 flush(group,false);scene.add(group)
 group.position.set(x,-1.34,z);group.rotation.order='YXZ';group.rotation.y=a;group.scale.setScalar(s)
 boats.push([group,R(0,6),kind===2?.008:.033,kind===2?-2.15:-1.34])
 crafts.push({g:group,x,z,a,s,kind})
 return group
}
export const crafts=[]
export function deckTiles({x,z,a,s}){
 const out=[],c=cos(a),n=sin(a),top=-2.15+2.35*s
 for(let lx=-7;lx<=7;lx++){
  const half=2*Math.sqrt(Math.max(0,1-(lx/8.2)**2))
  for(let lz=-half+.5;lz<=half-.4;lz+=1){
   const cabin=lx<=-3&&lx>=-6
   out.push({x:x+(c*lx+n*lz)*s,z:z+(-n*lx+c*lz)*s,w:1.12*s,top:cabin?top+1.45:top})
  }
 }
 return out
}
export function dinghy(){
 const group=new T.Group()
 sampan(false)
 flush(group,false);scene.add(group)
 group.rotation.order='YXZ'
 return group
}
export function fleet(){
 boat(20,-13.3,.19,1.01,2)
 boat(40,-33.6,-.4,.74,2)
 boat(49,13,-1.32,1.32,2)
 boat(80,-6,-.19,.87,2)
 boat(27,33,.15,.68,2)
 const sampan=boat(4.38,3.18,1.42,1,1)
 boat(5.1,-9.32,1.83,1.17,0)
 boat(10.02,-6.92,-.011,1.05,1)
 boat(10.08,-.76,.18,.97,0)
 boat(18,14,.12,.95,1)
 boat(7.42,-23.1,.3,1.3,1)
 for(let i=0;i<7;i++)boat(R(24,45),R(-34,34),R(0,PI),R(.84,1.35),i%2)
 return sampan
}
export function rock(t){
 for(const [g,p,r,y] of boats){
  g.position.y=y+.053*sin(t*1.22+p);g.rotation.x=r*cos(t+p);g.rotation.z=.61*r*sin(t*.86+p)
 }
}
export function trader(roof,size,cargo=false){
 const g=new T.Group()
 sampan(roof)
 if(cargo){box(.55,.42,0,.7,.38,.55,'#8a6a4a');box(-.25,.4,.05,.55,.32,.5,'#c9a46a');cyl(.05,.5,-.3,.16,.4,'#a8b8c0','plain',10)}
 flush(g,false);g.scale.setScalar(size);scene.add(g)
 g.rotation.order='YXZ'
 return g
}
export function hulk(x,y,z,a,tilt){
 const g=new T.Group()
 hull(16,4.25,2.35,'#4a3a2e',true)
 at(0,2.35,0,0,()=>{
  box(-4.47,.5,0,3.6,.9,2.84,'#3e3026')
  pole([-1.2,0,0],[3.5,-.4,4.2],.13,'#2c241e','oak',8,.1)
  for(let i=0;i<5;i++)box(-2+i*1.3,.05,(i%2?1:-1)*.6,1.1,.06,.25,'#5a4634')
 })
 flush(g,false);scene.add(g)
 g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.set(.05,a,tilt)
 return g
}
