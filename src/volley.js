// Fixed story clock. The renderer and audio layer consume the same timeline.
export const VOLLEY={flash:0,water:1.2,second:3.8,pier:5}
export const SPLASH=[5.7,.34],PIER=[10.24,-2.34]
export const LOCK = 21, IMPACT = 24, FINISH = 26.5
export const goals = [
  { key:'boat', x:2.5, y:.98, z:5.6, name:'Cut the red mooring', action:'Cut with keris', done:'Sampan freed' },
  { key:'orders', x:9.3, y:1.6, z:-4.72, name:'Take the firing orders', action:'Take orders', done:'Orders taken' }
]
export const outcomes = [
  ['No answer','The orders burn. You knock three times on the rail. Nothing comes back.'],
  ['A voice on the water','The sampan clears the shot. Your sister calls your name. The last page turns to ash.'],
  ['The third target','“Third shot. Covered sampan.” You know the handwriting. You can’t see your sister in the water.'],
  ['In her own hand','The sampan slips away. The order to sink it is in your sister’s handwriting.']
]
export function newVolley(){
  return {seconds:0,boat:null,orders:null}
}
export function outcome(s){
  return outcomes[Number(s.boat!==null) + 2*Number(s.orders!==null)]
}
export function nearby(s,x,z){
  if(!s || s.seconds>=LOCK) return
  return goals.find(g=>s[g.key]===null && Math.hypot(g.x-x,g.z-z)<=1.68)
}
export function act(s,x,z){
  const g=nearby(s,x,z)
  if(!g)return
  s[g.key]=s.seconds
  return g.key
}
export const cues=[
  [VOLLEY.flash,'gun'],[VOLLEY.water,'splash'],[1.85,'knock'],[2.04,'knock'],[2.23,'knock'],
  [2.8,'knock'],[2.99,'knock'],[VOLLEY.second,'gun'],[VOLLEY.pier,'wood'],
  [11.4,'knock'],[11.59,'knock'],[11.78,'knock'],[12.35,'knock'],[12.54,'knock'],
  [LOCK,'gun'],[IMPACT,'splash']
]
export function advance(s,dt,emit){
  if(!s || !(dt>0))return
  const before=s.seconds
  s.seconds+=dt
  for(const [t,id] of cues){
    if(t>=before && t<s.seconds && !(id==='knock' && s.boat!==null))emit(id)
  }
}
export function line(s){
  const t=s.seconds
  if(t>=IMPACT)return ''
  if(t>=LOCK)return s.boat!==null?'The guns have fired. Watch the empty berth.':'The third shot is coming.'
  if(s.boat!==null && t-s.boat<1.65)return 'My sister’s free. The current has her.'
  if(s.orders!==null && t-s.orders<2.5)return '“Third shot. Covered sampan.”'
  if(t<1.8)return 'Portuguese cannon. Out beyond the trading ships.'
  if(t<6.2 && s.boat===null)return 'Three knocks. Then two. My sister’s signal, under that mat.'
  if(t>=VOLLEY.pier && t<10.8 && s.orders===null)return 'The firing orders are on the pier. The flames are spreading.'
  if(s.boat!==null && s.orders!==null)return 'The sampan is clear. Who gave them her berth?'
  if(t>16)return s.boat===null?'They’re aiming at her boat.':'The ink is starting to curl.'
  return ''
}
