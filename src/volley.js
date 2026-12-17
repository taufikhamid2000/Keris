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
// The sister taps three times, pauses, then taps twice.
const rhythm=[0,.19,.38,.95,1.14]
const signal=start=>rhythm.map(offset=>[start+offset,'knock'])
const opening=[
  [VOLLEY.flash,'gun'],[VOLLEY.water,'splash'],...signal(1.85),
  [VOLLEY.second,'gun'],[VOLLEY.pier,'wood'],...signal(11.4)
]
const finalShot=[[LOCK,'gun'],[IMPACT,'splash']]
export const cues=[...opening,...finalShot]

// Leave time for the sampan to drift clear and the player to read the orders.
// A late rescue still counts. Never interrupt the warning with half a signal.
function answerAt(s){
  if(s.boat===null || s.orders===null)return Infinity
  const start=Math.max(14,s.boat+3.65,s.orders+4.5)
  return start<=LOCK-4?start:Infinity
}
export function advance(s,dt,emit){
  if(!s || !(dt>0))return
  const before=s.seconds
  s.seconds+=dt
  for(const [t,id] of opening){
    if(t>=before && t<s.seconds && !(id==='knock' && s.boat!==null))emit(id)
  }
  const start=answerAt(s)
  for(const offset of rhythm){
    const t=start+offset
    if(t>=before && t<s.seconds)emit('knock','quay')
  }
  for(const [t,id] of finalShot)if(t>=before && t<s.seconds)emit(id)
}
export function line(s){
  const t=s.seconds
  const freed=s.boat!==null,read=s.orders!==null
  if(t>=IMPACT)return ''
  if(t>=LOCK)return freed?'They fired at the empty mooring!':'They’ve fired at her boat.'
  if(freed && t-s.boat<1.65)return 'My sister’s drifting clear.'
  if(read && t-s.orders<2.5)return '“Third shot. Sink the covered sampan.”'
  if(freed && read){
    const start=answerAt(s),age=t-start
    if(age>=1.2)return age<5?'Our code. From the berth she just left.':''
    if(age>=0)return '[Knocking beneath the boards]'
    if(start===Infinity || age < -3)return 'Why would they target her boat?'
    return 'As kids we had a code. Three knocks, then two.'
  }
  if(t<3 && !freed)return 'Portuguese guns! My sister’s in that sampan.'
  if(t<6.2 && !freed)return 'Three, then two. That’s her in the covered boat.'
  if(t>=VOLLEY.pier && t<10.8 && !read)return 'The orders are on the pier. The fire’s spreading.'
  if(!freed && t>=11.4 && t<14.5)return 'She’s knocking again.'
  if(t>16)return freed?'The orders are about to burn.':'They’re aiming at her boat.'
  return ''
}
