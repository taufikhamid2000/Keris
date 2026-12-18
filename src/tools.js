export const TOOLS=['batu','lada','obor']
export const PEPPER={reach:4.5,blind:3.5,max:5,price:2,puff:.9}
export const TORCH={max:4,burn:30,hear:16,lit:6,price:2,speed:11}
export const CALL={far:70,lead:30,stop:3.6,slow:10,hear:15,give:40,stuck:2.5}
export const WIND={you:{max:7,drain:1,rest:.45,still:.9,low:2},horse:{max:22,drain:1,rest:.6,still:1.2,low:6}}

export function nextTool(tool){return TOOLS[(TOOLS.indexOf(tool)+1)%TOOLS.length]}

export function blind(guards,x,z){
  let n=0
  for(const g of guards){
    if(g.down||Math.hypot(g.x-x,g.z-z)>PEPPER.reach)continue
    g.blind=PEPPER.blind;g.stagger=Math.max(g.stagger,PEPPER.blind);g.atk.phase='idle';g.meter=0
    n++
  }
  return n
}

export function newWind(kind='you'){return {kind,v:WIND[kind].max,spent:false}}
export function breathe(w,dt,running,moving){
  const K=WIND[w.kind]
  if(running&&!w.spent){w.v=Math.max(0,w.v-K.drain*dt);if(w.v===0)w.spent=true}
  else w.v=Math.min(K.max,w.v+(moving?K.rest:K.still)*dt)
  if(w.spent&&w.v>=K.low)w.spent=false
  return running&&!w.spent
}

export function burning(torches,x,z){return torches.some(t=>Math.hypot(t.x-x,t.z-z)<TORCH.lit)}
export function burn(torches,dt){
  for(const t of torches)t.t-=dt
  return torches.filter(t=>t.t>0)
}

export function approach(h,px,pz){
  const d=Math.hypot(px-h.x,pz-h.z)
  if(d<=CALL.stop)return null
  return {dx:(px-h.x)/d,dz:(pz-h.z)/d,run:d>CALL.slow}
}
