import {outcomes} from './volley.js'

const KEY='keris.endings'
const clean=list=>[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<outcomes.length))].sort((a,b)=>a-b)
export function loadEndings(storage){
  try{
    const v=JSON.parse(storage?.getItem(KEY)??'[]')
    return Array.isArray(v)?clean(v):[]
  }catch{return []}
}
export function recordEnding(storage,found,index){
  const next=clean([...found,index])
  try{storage?.setItem(KEY,JSON.stringify(next))}catch{}
  return next
}
export const hints=[
  'Stand back. Watch the mooring.',
  'Cut the rope. Keep your eyes on the sampan.',
  'Leave the rope tied. Read the orders.',
  'Two things before the third shot. A rope to cut. Orders to steal.'
]
const order=[3,1,2,0]
export function nextHint(found){
  const i=order.find(i=>!found.includes(i))
  return i===undefined?'You have found every ending.':hints[i]
}
export function marks(found){
  return outcomes.map((_,i)=>found.includes(i)?'◆':'◇').join(' ')
}
