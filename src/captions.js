// Sound captions for the volley, so the story reads with sound off.
// Pure: timing uses the story clock, so pauses and replays behave the same.
import {IMPACT, LOCK} from './volley.js'

const HOLD=2.6
// freed: the sampan has been cut loose, so the last shot lands in empty water.
export function describe(id,variant,seconds,freed=false){
  switch(id){
    case 'gun':return seconds>=LOCK?'[The guns fire again]':'[Cannon fire offshore]'
    case 'splash':return seconds<IMPACT?'[A shot hits the water]':freed?'[The shot hits empty water]':'[The shot smashes the covered sampan]'
    case 'wood':return '[A shot smashes into the pier]'
    case 'knock':return variant==='quay'?'[Knocks under the quay: three, then two]':'[Three knocks, then two]'
    case 'boat':return '[The rope parts]'
    default:return ''
  }
}
export function newCaptions(){return {text:'',until:-1}}
// Called for every sound cue. Repeated knocks in one signal keep the same caption up.
export function hear(c,id,variant,seconds,freed=false){
  const text=describe(id,variant,seconds,freed)
  if(!text)return
  c.text=text;c.until=seconds+HOLD
}
export function caption(c,seconds,on=true){
  return on&&c&&seconds<c.until?c.text:''
}
