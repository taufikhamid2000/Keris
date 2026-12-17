// Sound captions for the volley, so the story reads with sound off.
// Pure: timing uses the story clock, so pauses and replays behave the same.
import {LOCK} from './volley.js'

const HOLD=2.6
export function describe(id,variant,seconds){
  switch(id){
    case 'gun':return seconds>=LOCK?'[The guns fire again]':'[Cannon fire offshore]'
    case 'splash':return '[A shot hits the water]'
    case 'wood':return '[A shot smashes into the pier]'
    case 'knock':return variant==='quay'?'[Knocks under the quay: three, then two]':'[Three knocks, then two]'
    case 'boat':return '[The rope parts]'
    default:return ''
  }
}
export function newCaptions(){return {text:'',until:-1}}
// Called for every sound cue. Repeated knocks in one signal keep the same caption up.
export function hear(c,id,variant,seconds){
  const text=describe(id,variant,seconds)
  if(!text)return
  c.text=text;c.until=seconds+HOLD
}
export function caption(c,seconds,on=true){
  return on&&c&&seconds<c.until?c.text:''
}
