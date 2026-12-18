export const BOAT={speed:2.6,fast:4,accel:1.5,turn:1.25,board:2.8,length:2.3,y:-1.34,eye:1.5}
export const LAUNCH=[[-145,21.1,0],[-19,-120.8,-Math.PI/2],[-47,37.2,Math.PI/2]]
export const FISH={wait:[4,14],boat:.7,bite:1.3,reach:[3,6]}

export function row(b,turn,push,run,dt){
  b.hd-=turn*BOAT.turn*dt*(.4+.6*Math.min(1,Math.abs(b.speed)/1.5+.3))
  const target=push*(run?BOAT.fast:BOAT.speed)
  b.speed+=(target-b.speed)*Math.min(1,dt*BOAT.accel)
  return [-Math.sin(b.hd)*b.speed*dt,-Math.cos(b.hd)*b.speed*dt]
}
export function ends(b,x=b.x,z=b.z){
  const fx=-Math.sin(b.hd),fz=-Math.cos(b.hd),L=BOAT.length
  return [[x,z],[x+fx*L,z+fz*L],[x-fx*L,z-fz*L]]
}
export function newCast(random,inBoat){
  const [a,b]=FISH.wait
  return {t:0,bite:(a+random()*(b-a))*(inBoat?FISH.boat:1),done:false}
}
export function stepCast(c,dt){
  c.t+=dt
  if(c.t>=c.bite+FISH.bite)return 'gone'
  if(c.t>=c.bite&&c.t-dt<c.bite)return 'bite'
  return null
}
export const biting=c=>c.t>=c.bite&&c.t<c.bite+FISH.bite
