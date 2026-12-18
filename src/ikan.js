export const SPECIES=[
  {id:'keli',name:'Catfish',water:'river',kg:[.3,1.8],big:1.2,pull:.45,w:4},
  {id:'baung',name:'Baung catfish',water:'river',kg:[.5,3.5],big:1.5,pull:.6,w:2},
  {id:'udang',name:'Giant river prawn',water:'river',kg:[.1,.45],big:9,pull:.25,w:2},
  {id:'kembung',name:'Mackerel',water:'sea',kg:[.1,.45],big:9,pull:.35,w:5},
  {id:'selar',name:'Scad',water:'sea',kg:[.1,.4],big:9,pull:.3,w:4},
  {id:'siakap',name:'Sea bass',water:'sea',kg:[.6,4.5],big:1.5,pull:.65,w:2},
  {id:'pari',name:'Stingray',water:'sea',kg:[2,15],big:2,pull:.95,w:.6},
  {id:'kerapu',name:'Grouper',water:'deep',kg:[1,9],big:1.5,pull:.8,w:3},
  {id:'jenahak',name:'Golden snapper',water:'deep',kg:[1,6],big:1.5,pull:.75,w:2},
  {id:'merah',name:'Red snapper',water:'deep',kg:[1.5,9],big:2,pull:.9,w:1.4},
  {id:'tenggiri',name:'Spanish mackerel',water:'deep',kg:[2,13],big:2,pull:1,w:1}
]
export const REEL={start:.3,gain:.34,drag:.18,strain:1.1,ease:.25,slack:.9,slip:.12}

export function waterAt(sea,depth){return !sea?'river':depth<-5.5?'deep':'sea'}
export function hook(water,random){
  const pool=SPECIES.filter(s=>s.water===water||water==='deep'&&s.water==='sea').map(s=>[s,s.water===water?s.w:s.w*.4])
  let r=random()*pool.reduce((n,[,w])=>n+w,0)
  const [s]=pool.find(([,w])=>(r-=w)<=0)??pool[0]
  const kg=Math.round((s.kg[0]+(s.kg[1]-s.kg[0])*random()**2)*100)/100
  return {id:s.id,name:s.name,kg,big:kg>=s.big,pull:s.pull*(.75+.5*(kg-s.kg[0])/(s.kg[1]-s.kg[0]))}
}
export function newReel(fish,random){return {fish,p:REEL.start,tension:0,t:0,seed:random()*6}}
export function surge(r){return r.fish.pull*(.55+.45*Math.sin(r.t*2.3+r.seed)+(Math.sin(r.t*6.7+r.seed*2)>.86?.6:0))}
export function reel(r,dt,holding){
  r.t+=dt
  const s=surge(r)
  if(holding){r.p+=(REEL.gain-REEL.drag*s)*dt;r.tension=Math.max(0,r.tension+(s*REEL.strain-REEL.ease)*dt)}
  else{r.p-=s*REEL.slip*dt;r.tension=Math.max(0,r.tension-REEL.slack*dt)}
  if(r.tension>=1)return 'snap'
  if(r.p>=1)return 'landed'
  if(r.p<=0)return 'lost'
  return null
}
export function record(book,fish){
  const first=!(fish.id in book)
  book[fish.id]=Math.max(book[fish.id]??0,fish.kg)
  return first
}
