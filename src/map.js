import {ground,ROUTES,riverZ,BRIDGE,FORD,SAWAH,HILL,SHRINE,PADDOCK} from './land.js'
import {HOUSES} from './kampung.js'
import {SITES} from './buildings.js'

export const PLACES=[
 ['Pasar',-5,0,15,-13],['Istana',...HILL,-4,-13],['Masjid',...SHRINE,-12,-11],
 ['Kampung Hulu',-150,58,-12,19],['Kampung Pantai',-60,-118,-33,-12],
 ['Sawah',-162,-6,-8,-22],['Bendahara',...SITES.bendahara.slice(0,2),-24,13],
 ['Gudang',-52,21.5,18,10],['Pandai besi',...SITES.pandai.slice(0,2),-30,-6],
 ['Kandang kuda',...PADDOCK,29,6],['Menara',...SITES.menara,-13,16]
]
const W=340,S=3
export const toMap=(x,z)=>[x+260,z+170]
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
export function location(u,v){
 const x=W*u-260,z=W*v-170
 const place=PLACES.find(([,a,b,dx,dz])=>Math.hypot(x-a,z-b)<7||Math.abs(x-a-dx)<21&&Math.abs(z-b-dz)<6)
 if(place)return {label:place[0],x:place[1],z:place[2]}
 if(x< -238||x>44||Math.abs(z)>168)return null
 return {label:'Waypoint',x,z}
}
export function bearing(player,yaw,dest){
 const x=dest.x-player.x,z=dest.z-player.z
 return {angle:Math.atan2(x,-z)+yaw,distance:Math.ceil(Math.hypot(x,z))}
}
function stroke(c,p,ink,width){
 c.strokeStyle=ink;c.lineWidth=width;c.beginPath()
 for(const [x,y] of p)c.lineTo(x,y)
 c.stroke()
}
function dot(c,x,y,r,fill,edge,w=.6){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function relief(c,rand){
 const n=W*2,img=c.createImageData(n,n),d=img.data,field=new Float32Array(n*n)
 for(let i=0;i<field.length;i++)field[i]=ground(i%n/2-260,Math.floor(i/n)/2-170)
 const sat=x=>clamp(x,0,1)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,g=field[k],l=field[k-n-1]??g,diff=clamp((l-g)*36,-30,32)
  const grain=(rand()-.5)*14+Math.cos(i*.1+j*.19)*2
  let r,b,h
  if(g< -1.05){
   const shelf=sat((g+9)/8),surf=g> -1.9?35:0
   r=17+54*shelf+surf;h=59+63*shelf+surf;b=66+55*shelf+surf
  }else{
   const hill=sat(g/14),shore=g<.2?23:0
   const green=sat(.2+.14*Math.cos(i*.035)+.1*Math.sin(j*.069+i*.019)+hill*.5)
   const ink=g>2.8&&g%2<.13?-14:0
   r=223-74*green+shore+ink;h=192-38*green+shore+ink;b=136-24*green+shore+ink
  }
  d.set([r+grain+diff,h+grain+diff,b+grain+diff,255],k*4)
 }
 const tex=document.createElement('canvas');tex.width=tex.height=n
 tex.getContext('2d').putImageData(img,0,0)
 c.drawImage(tex,0,0,W,W)
 for(let j=0;j<3200;j++){
  const x=rand()*W,z=rand()*W,g=field[Math.floor(z*2)*n+Math.floor(x*2)]
  if(g< -2.8){
   stroke(c,[[x-1,z],[x,z-.32],[x+1.6,z],[x+3,z-.2]],'#bfeada42',.22)
  }else if(g>3.3&&Math.hypot(x-160,z-118)>21){
   const s=.8+rand()*1.7
   stroke(c,[[x-s,z],[x,z-s*1.6],[x+s,z]],'#46391f61',.3)
   stroke(c,[[x,z-s*1.6],[x+.3,z-.2]],'#46391f55',.5)
  }
 }
}
function rose(c,x,y){
 c.save();c.translate(x,y)
 for(let j=0;j<32;j++){
  c.rotate(Math.PI/16)
  stroke(c,[[0,12],[0,j%4?13:15]],'#efd39b',.36)
 }
 for(let i=0;i<8;i++){
  const r=i%2?10:16
  for(const s of [-1,1]){
   c.fillStyle=s>0?'#f2d092':'#876036'
   c.beginPath();c.moveTo(0,0);c.lineTo(s*2.7,-2.7);c.lineTo(0,-r);c.fill()
  }
  c.rotate(Math.PI/4)
 }
 dot(c,0,0,1.9,'#202f31','#eac488')
 c.fillStyle='#ffdf9b';c.font='bold 6px Georgia';c.textAlign='center';c.fillText('N',0,-18)
 c.restore()
}
function roof(c,x,z,w,d,angle=0){
 c.save();c.translate(...toMap(x,z));c.rotate(-angle)
 c.fillStyle='#472f20';c.fillRect(-w/2-.4,-d/2-.4,w+.8,d+1.3)
 c.fillStyle='#985134';c.fillRect(-w/2,-d/2,w,d)
 c.fillStyle='#cd8850';c.fillRect(-w/2,-d/2,w,.46*d)
 c.restore()
}
export function paint(canvas){
 canvas.width=canvas.height=W*S
 const base=document.createElement('canvas');base.width=base.height=canvas.width
 const c=base.getContext('2d')
 c.scale(S,S);c.lineJoin='round';c.lineCap='round'
 let seed=1511
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 relief(c,rand)
 for(let i=10;i<W;i+=20){
  stroke(c,[[i,0],[i,W]],'#4b32241c',.27)
  stroke(c,[[0,i],[W,i]],'#4b32241c',.27)
 }
 for(const route of Object.values(ROUTES)){
  const pts=route.map(p=>toMap(...p))
  stroke(c,pts,'#785733b0',2.4);stroke(c,pts,'#f4daa3',1.38)
 }
 for(const x of [BRIDGE,FORD]){
  const r=x===BRIDGE?5.2:7.4
  roof(c,x,riverZ(x),2.7,r*2)
 }
 for(const h of HOUSES)roof(c,h.x,h.z,6,4,h.a)
 for(const [x,z,a] of [...SITES.gudang,...SITES.gerai,SITES.kedai,SITES.pandai,SITES.surauHulu,SITES.surauPantai])roof(c,x,z,5,4,a)
 for(const [x,z] of [HILL,SHRINE,SITES.bendahara]){
  roof(c,x,z,19,13);roof(c,x,z-1,13,9);roof(c,x,z-2,8,5)
 }
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  c.fillStyle=['#949343','#b7a04a','#87905a'][(i+j)%3]
  c.fillRect(...toMap(SAWAH.x0+i*8.8,SAWAH.z0+j*10),8.2,9.4)
 }
 for(const z of [-20,-4,18])roof(c,7,z,18,2.5)
 roof(c,-12,0,24,48)
 for(let i=0;i<6;i++)for(const x of [-18,-10,-4])roof(c,x,-20+i*8,4.6,6)
 for(const z of [-80,58,108]){
  const [x,y]=toMap(21,z)
  stroke(c,[[x-4,y],[x,y+1.6],[x+4,y]],'#efd095',1)
  stroke(c,[[x,y],[x,y-9],[x+3,y-2],[x,y-2]],'#efd095',.65)
 }
 rose(c,300,43)
 c.font='italic 8px Georgia';c.textAlign='center'
 c.fillStyle='#e7d6ac';c.save();c.translate(311,168);c.rotate(Math.PI/2);c.fillText('Selat Melaka',0,0);c.restore()
 for(const [name,x,z,dx,dz] of PLACES){
  const [u,v]=toMap(x,z)
  dot(c,u,v,2.35,'#452819','#ffe4a9',.9)
  c.font='bold 8.2px Georgia';c.lineWidth=2.2;c.strokeStyle='#392817e8';c.fillStyle='#fff1ce'
  c.strokeText(name,u+dx,v+dz+2.6);c.fillText(name,u+dx,v+dz+2.6)
 }
 for(const w of [2,4]){
  c.lineWidth=w===2?1:.32;c.strokeStyle='#dfbc76';c.strokeRect(w,w,W-w*2,W-w*2)
 }
 return base
}
export function draw(canvas,base,{player,yaw,marks,pin}){
 const c=canvas.getContext('2d')
 c.drawImage(base,0,0)
 c.save();c.scale(S,S)
 for(const m of marks)dot(c,...toMap(m.x,m.z),m.r??1.55,m.color,'#271a12')
 if(pin){
  const [x,y]=toMap(pin.x,pin.z)
  dot(c,x,y,5,'#052d32','#fbe1a2',.9)
  dot(c,x,y,2.6,'#84f1de')
 }
 c.translate(...toMap(player.x,player.z));c.rotate(-yaw)
 c.lineWidth=1.2;c.fillStyle='#fff9e1';c.strokeStyle='#142a2b'
 c.beginPath();c.moveTo(0,-7);c.lineTo(4.8,5);c.lineTo(0,2.6);c.lineTo(-4.8,5);c.closePath();c.fill();c.stroke()
 c.restore()
}
