const PI=Math.PI
export const FOLK=[
  {id:'harbour',name:'Tuan Ishak, harbourmaster',x:-30.5,z:-3.4,look:[-27,-5.5],kind:0,shirt:'#f1dab0',skirt:'#245666',lines:[
    'Ships from Gujarat, Pegu, China and Java. Every tongue in the world meets on this quay.',
    'Follow the boardwalk inland. The istana stands on the hill, the masjid across the bridge.',
    'Climb anything you like. Walk up to a wall and press Space.']},
  {id:'bridge',name:'Pak Long, ferryman',x:-37.5,z:28.6,look:[-40,28],kind:2,shirt:'#d3882e',skirt:'#353540',lines:[
    'The bridge is the heart of Melaka. Hold the bridge and you hold the river.',
    'Foreign ships have lain off the harbour for weeks. More lamps every night.',
    'Cross over to the masjid. When the beduk drum sounds, everyone comes.']},
  {id:'imam',name:'Imam Abdullah',x:-55.5,z:70,look:[-50,70],kind:0,shirt:'#f1efe2',skirt:'#f1dab0',lines:[
    'Assalamualaikum. You are welcome here.',
    'The beduk calls us to prayer. In hard times it calls us to the walls as well.',
    'Pray that the river stays ours.']},
  {id:'guard',name:'Hulubalang Kasim',x:-86.4,z:-55.2,look:[-80,-55],kind:0,shirt:'#a22e1f',skirt:'#353540',lines:[
    'The Sultan’s hall is not for wandering. Today the steps are open to you.',
    'The Bendahara counts every gun on this hill. There are not enough.',
    'If you want to be useful, the horses in the paddock need riding.']},
  {id:'stable',name:'Awang, stable boy',x:-46.5,z:-76.8,look:[-44,-79],kind:2,shirt:'#57837c',skirt:'#a22e1f',lines:[
    'These are the istana’s horses. Walk up to one and press E to mount.',
    'Hold Shift to gallop. Press E again to get down.',
    'They will not go into the water, so mind the river.']},
  {id:'fisher',name:'Tok Mat, fisherman',x:-38.5,z:-110,look:[-30,-110],kind:2,shirt:'#487581',skirt:'#353540',lines:[
    'The sea feeds anyone. The ships out there only give smoke.',
    'My boat stays on the sand until this ends. Your sister took hers to the harbour, didn’t she?',
    'Swim if you like. Hold Ctrl to dive, and watch your breath.',
    'Three wrecks lie on the bottom out past the shallows. Old ships, older than me. Divers say one still has its chest.']},
  {id:'hulu',name:'Mak Som',x:-127,z:41,look:[-127,46],kind:1,shirt:'#e79025',skirt:'#a22e1f',lines:[
    'Mind the hens. They are faster than they look.',
    'Upriver the water is sweet. Down at the harbour it tastes of tar.',
    'The men have gone to the bridge. We wait, and we cook.']},
  {id:'buah',name:'Mak Limah, fruit seller',x:-47,z:-3.4,look:[-47,-8],kind:1,shirt:'#3d6a3a',skirt:'#a22e1f',lines:[
    'Rambutan, mangosteen, langsat. Sweet as anything this week.',
    'Taste one first. Go on.']},
  {id:'tembikar',name:'Tan Ah Seng, porcelain dealer',x:-51,z:-3.4,look:[-51,-8],kind:0,shirt:'#2f3f66',skirt:'#353540',lines:[
    'Bowls from Fujian, glazed blue. Each one has crossed the sea.',
    'Handle it gently. It has come further than you have.']},
  {id:'kain',name:'Mohan, cloth merchant from Gujarat',x:-55,z:-3.4,look:[-55,-8],kind:0,shirt:'#f1efe2',skirt:'#c8783a',lines:[
    'Cotton from Cambay, and silk from further still.',
    'The monsoon brings us here, and the monsoon takes us home.']},
  {id:'sawah',name:'Mak Teh, rice farmer',x:-137.5,z:-2,look:[-150,-2],kind:1,shirt:'#245666',skirt:'#d3882e',lines:[
    'Rice does not care who owns the river. It wants water and patience.',
    'When the drums sound from the masjid, we leave the field.']}
]
export const TALK={reach:2.6,leave:4.5}

export function facing(x,z,yaw,tx,tz){
  const d=Math.hypot(tx-x,tz-z)
  return d<1e-6?1:(-Math.sin(yaw)*(tx-x)-Math.cos(yaw)*(tz-z))/d
}
export function listener(folk,x,z,yaw,reach=TALK.reach){
  let best=null,score=-Infinity
  for(const f of folk){
    const d=Math.hypot(f.x-x,f.z-z)
    if(d>reach)continue
    const s=facing(x,z,yaw,f.x,f.z)-d*.3
    if((d<1.3||facing(x,z,yaw,f.x,f.z)>.2)&&s>score){best=f;score=s}
  }
  return best
}
export function chat(f,lines=f.lines,end=null){return {who:f,line:0,lines,end}}
export function next(c){return c.line+1<c.lines.length?{...c,line:c.line+1}:null}
export function toward(f,x,z){return Math.atan2(x-f.x,z-f.z)}
