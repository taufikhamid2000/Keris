export const HOMES={near:42,people:12,occupied:.75,open:1.7,force:2.6,forceHear:14,forceBeat:.7,wake:.4,noise:1.6,shout:20,lights:3,lit:6.5}
export const SHOP={x:-51,z:-1.5,half:6,front:-4.02,depth:4.6,open:7,shut:19}
export const shopShut=(hour,forced)=>{const t=((hour%24)+24)%24;return (t>=SHOP.shut||t<SHOP.open)&&!forced}
export const LOOT={kedai:[[12,30],['tembikar','kain','rempah'],.85],bujang:[[2,9],['beras','sirih','buah'],.6],serambi:[[6,18],['kain','tembikar','nasi'],.8],besar:[[10,24],['kain','tembikar','emas'],.9],teratak:[[0,4],['buah','ikan_kering'],.4]}

export function hash(x,z){
  const v=Math.sin(x*12.9898+z*78.233)*43758.5453
  return v-Math.floor(v)
}
export function household(h){
  const r=hash(h.x,h.z)
  const occupied=r<HOMES.occupied
  return {occupied,size:occupied?1+Math.floor(hash(h.z,h.x)*3):0}
}
export function routine(hour){
  const t=((hour%24)+24)%24
  return t>=6.5&&t<18?'day':t>=18&&t<21.5?'home':'sleep'
}
export const barred=(home,hour,forced)=>home.occupied&&routine(hour)==='sleep'&&!forced
export const lamplit=(home,hour)=>{const t=((hour%24)+24)%24;return home.occupied&&t>=18.3&&t<23}

export function local(h,x,z){
  const dx=x-h.x,dz=z-h.z,c=Math.cos(h.a),s=Math.sin(h.a)
  return [c*dx-s*dz,s*dx+c*dz]
}
export function world(h,lx,lz){
  const c=Math.cos(h.a),s=Math.sin(h.a)
  return [h.x+c*lx+s*lz,h.z-s*lx+c*lz]
}
export function inside(h,x,z,feet){
  const [lx,lz]=local(h,x,z)
  return Math.abs(lx)<h.W/2-.1&&Math.abs(lz)<h.D/2-.05&&Math.abs(feet-(h.base+h.F))<.5
}
export function door(h){
  const [x,z]=world(h,0,h.D/2)
  return {x,z,y:h.base+h.F,w:.9}
}
export function spots(h,state){
  const f=h.base+h.F,W=h.W,D=h.D
  if(state==='day')return [[0,h.D/2+1.4,f-.6,'stand',0],[W/2+1.2,1,h.base+.05,'sit',Math.PI/2]]
  if(state==='home')return [[-W/4,-.3,f,'sit',.4],[W/4,.2,f,'sit',-.6],[0,-D/4,f,'sit',Math.PI]]
  return [[-W/4,-D/4+.2,f,'lie',0],[.1,-D/4+.1,f,'lie',0],[W/4,-D/4+.2,f,'lie',0]]
}
export function loot(kind,r){
  const [[lo,hi],items,chance]=LOOT[kind]
  const pitis=lo+Math.floor(r()*(hi-lo+1))
  return {pitis,item:r()<chance?items[Math.floor(r()*items.length)]:null}
}
export function stir(state,hour,awake,dt,crouch){
  if(routine(hour)!=='sleep')return awake?'seen':null
  state.noise=(state.noise??0)+(crouch?0:dt)
  return state.noise>=HOMES.noise?'woke':null
}
