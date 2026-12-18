import {PEPPER,TORCH} from './tools.js'
import {t} from './words.js'
const PI=Math.PI
const yard=([x,z,a],side=0)=>[x+Math.sin(a)*5.5+Math.cos(a)*side,z+Math.cos(a)*5.5-Math.sin(a)*side,a]
const SMITH=[-58,-112,PI/2],FISHER=[-120,61,PI],BETEL=[-134,63,PI]

export const PEOPLE={
  awang:{name:'Pak Awang, smith',kind:0,shirt:'#5a4a3a',skirt:'#353540',home:yard(SMITH,-1),work:[-71.6,-85,PI/2],idle:['The forge never cools these days. Everyone wants a blade.','Mind the coals. They spit.'],sells:log=>log.bag.obor<TORCH.max?{item:'obor',price:TORCH.price,label:'Buy a torch · 2 pitis'}:null},
  budin:{name:'Budin, errand boy',kind:2,size:.72,shirt:'#c79858',skirt:'#245666',home:yard(SMITH,1),work:[-72.7,-81.6,PI/2],idle:['Pak Awang says I work the bellows better than anyone.','Have you seen the big ships? I have.']},
  dara:{name:'Mak Dara, dried-fish seller',kind:1,shirt:'#a22e1f',skirt:'#245666',home:yard(FISHER,-1),work:[-44.5,-9.9,0],idle:['Salt fish keeps for months. That matters now.','Fresh, dried or salted. What will it be?']},
  jusuh:{name:'Jusuh, fisherman',kind:2,shirt:'#487581',skirt:'#353540',home:yard(FISHER,1),work:[-17,-118,PI/2],idle:['The tide turns soon. Good for mullet.','I am glad to be back on the water.']},
  melur:{name:'Melur, betel seller',kind:1,shirt:'#3d6a3a',skirt:'#c99a43',home:yard(BETEL,-1),work:[-53.5,-9.9,0],idle:['Betel leaf, areca nut, lime. Fresh this morning.','A tepak tells you who a family is.']},
  suri:{name:'Mak Suri',kind:1,shirt:'#f1dab0',skirt:'#6a3a24',home:yard(BETEL,1),work:[-52.6,-10.3,0],idle:['My daughter folds the leaves too tight.','Sit, sit. You look tired.']},
  rempah:{name:'Spice seller',kind:0,shirt:'#c8783a',skirt:'#3a2a20',home:null,work:[-58,-9.9,0],idle:['Pepper from the coast, cloves and nutmeg from Maluku.','Smell that. Nothing like it anywhere else.'],sells:log=>log.bag.lada<PEPPER.max?{item:'lada',price:PEPPER.price,label:'Buy a handful of pepper · 2 pitis'}:null},
  beras:{name:'Rice seller',kind:2,shirt:'#d8c8a0',skirt:'#245666',home:null,work:[-49,-9.9,0],idle:['Rice from Java and from Pegu.'],sells:{item:'beras',price:2,label:'Buy rice · 2 pitis'}},
  steward:{name:'Datuk Seri, the Bendahara’s steward',kind:0,shirt:'#f1efe2',skirt:'#2f3f66',home:null,work:[-72.5,9.5,PI/2],night:true,idle:['The Bendahara’s house keeps its own counsel.','Speak softly in this yard.']}
}

export const SELLERS={fisher:log=>log.bag.kail?{item:'ikan',price:3,label:'Buy a fish · 3 pitis'}:{item:'kail',price:5,label:'Buy hook and line · 5 pitis'}}
export const FIND={tepak:[-98.5,67.2],kotak:[-116,27]}
export const START_PITIS=10

export const JOBS=[
  {id:'bilah',giver:'awang',pay:35,name:'Blades for the hill',
    ask:'These blades are finished, but Budin is afraid of the patrols. Would you take them to Hulubalang Kasim at the istana, then the rest to the Bendahara’s steward?',
    wait:'The blades are not all delivered yet. The istana first, then the Bendahara’s house.',
    steps:[{talk:'guard',goal:'Take the blades to Hulubalang Kasim at the istana stair.',give:'From Awang’s forge? Fine work. The rest go to the Bendahara’s house, below the hill.'},
      {talk:'steward',goal:'Take the rest of the blades to the Bendahara’s steward.',give:'Here at last. Your pay. Not many walk this road gladly now.'}]},
  {id:'ikan',giver:'dara',pay:30,name:'Fish for the drying rack',
    ask:'My drying rack is bare. My husband will not put to sea since the ships came. Could you find me three fresh fish? Tok Mat on the beach sells them.',
    wait:'Three fresh fish, please. Not the big ones, they dry too slowly.',
    steps:[{bring:'dara',item:'ikan',n:3,goal:'Bring 3 fresh fish to Mak Dara at the market stalls.',give:'Still fresh! I will have them salted by this evening. Here is your pay.'}]},
  {id:'tepak',giver:'melur',pay:45,name:'The betel box left behind',
    ask:'I stopped to drink at the scholar’s well, across the river, and left my mother’s betel box there. I cannot leave the stall. Would you look for it?',
    wait:'Have you found my mother’s box? Beside the well at the scholar’s house.',
    steps:[{find:'tepak',goal:'Look for the betel box beside the well at the scholar’s house.',found:'You found the betel box. Take it back to Melur.'},
      {talk:'melur',goal:'Take the betel box back to Melur at the market stalls.',give:'This is it! My grandmother gave it to my mother. I will not forget your kindness.'}]},
  {id:'budin',giver:'awang',after:['bilah'],pay:35,name:'The frightened errand boy',
    ask:'A patrol chased Budin by the bridge. He will not leave the house since, and our rice is gone. Would you take him two measures? He would listen to you.',
    wait:'Budin is still at the house. Take him two measures of rice.',
    steps:[{bring:'budin',item:'beras',n:2,goal:'Bring 2 measures of rice to Budin at Pak Awang’s house by the beach.',give:'For me? Pak Awang is not angry? Then I will go back to work tomorrow. Will you tell him?'},
      {talk:'awang',goal:'Tell Pak Awang that Budin is coming back to work.',give:'A brave one after all. Thank you. I will have him on the bellows, away from the road.'}]},
  {id:'jusuh',giver:'dara',after:['ikan'],pay:35,name:'The fisherman ashore',
    ask:'My husband ran from the ships’ boats, and since then he only sits in the doorway. He will not talk to me about it. Would you ask him what is wrong?',
    wait:'Have you seen Jusuh? He is at home, in the river village.',
    steps:[{talk:'jusuh',goal:'Speak to Jusuh at his house in the river village.',give:'Dara sent you, did she not? ...I ran. I dropped my father’s tackle box on the river bank, and I am ashamed to go back for it.'},
      {find:'kotak',goal:'Look for Jusuh’s tackle box on the river bank below his house.',found:'You found the tackle box. Take it back to Jusuh.'},
      {talk:'jusuh',goal:'Take the tackle box back to Jusuh.',give:'My father’s hooks... all still here. Tomorrow I go out before dawn. Take this, and do not tell Dara I wept.'}]},
  {id:'suri',giver:'melur',after:['tepak'],pay:35,name:'Mak Suri’s cough',
    ask:'Mother’s cough will not mend. The spice seller promised me ginger and cloves, but I cannot leave the stall. Would you fetch them and take them to her?',
    wait:'Has Mother had her ginger water yet?',
    steps:[{talk:'rempah',goal:'Fetch ginger and cloves from the spice seller at the market stalls.',give:'For Melur’s mother? Take them, no charge. She was the first in this town to smile at me.'},
      {talk:'suri',goal:'Take the ginger and cloves to Mak Suri in the river village.',give:'How good it smells... Sit a while, child. Tomorrow I want to be at the stall again.'}]},
  {id:'kenduri',giver:'awang',after:['budin','jusuh','suri'],pay:60,name:'A meal at Pak Awang’s',
    ask:'Budin works, Jusuh is at sea, Mak Suri is well. In times like these, that calls for thanks. Would you ask Mak Dara and Melur to a meal at my house?',
    wait:'Have you asked them all?',
    steps:[{talk:'dara',goal:'Ask Mak Dara to the meal.',give:'A meal? Of course we will come! Jusuh shall bring the biggest of his catch.'},
      {talk:'melur',goal:'Ask Melur to the meal.',give:'Mother will love it! I will bring betel for everyone.'},
      {talk:'awang',goal:'Tell Pak Awang they are all coming.',give:'All of them? Praise God. From today we eat together every evening, and there is always a place for you.'}]}
]
const byId=Object.fromEntries(JOBS.map(j=>[j.id,j]))

export function newLog(){return {jobs:{},pitis:START_PITIS,bag:{beras:0,ikan:0,kail:0,lada:2,obor:2}}}
export const done=(log,id)=>log.jobs[id]!==undefined&&log.jobs[id]>=byId[id].steps.length
const open=log=>JOBS.filter(j=>log.jobs[j.id]!==undefined&&!done(log,j.id))
export function part(hour){
  const h=((hour%24)+24)%24
  return h>=7&&h<18?'day':h>=18&&h<21.5?'evening':'night'
}

export function whereIs(id,log,hour){
  const p=PEOPLE[id],when=part(hour)
  if(when==='night')return p.night?{at:p.work,shown:true}:null
  if(when==='evening'||!p.work){
    if(!p.home)return null
    if(done(log,'kenduri')&&['awang','budin','dara','jusuh','melur','suri'].includes(id)){
      const k=['awang','budin','dara','jusuh','melur','suri'].indexOf(id),t=k/6*2*PI,[cx,cz]=yard(SMITH,0)
      return {at:[cx+1.8*Math.sin(t),cz+1.8*Math.cos(t),t+PI],shown:true}
    }
    return {at:p.home,shown:true}
  }
  if(id==='budin'&&!done(log,'budin'))return {at:p.home,shown:true}
  if(id==='jusuh'&&!done(log,'jusuh'))return {at:p.home,shown:true}
  if(id==='suri'&&!done(log,'suri'))return {at:p.home,shown:true}
  return {at:p.work,shown:true}
}

export function offered(log,id){
  return JOBS.find(j=>j.giver===id&&log.jobs[j.id]===undefined&&(j.after??[]).every(a=>done(log,a)))
}
const stepOf=(log,j)=>j.steps[log.jobs[j.id]]

export function dialogue(log,id,idle=PEOPLE[id]?.idle??[]){
  for(const j of open(log)){
    const s=stepOf(log,j)
    if(s.talk===id)return {lines:[s.give],apply:{kind:'step',job:j.id}}
    if(s.bring===id){
      if(log.bag[s.item]>=s.n)return {lines:[s.give],apply:{kind:'step',job:j.id}}
      return {lines:[j.wait]}
    }
  }
  const j=offered(log,id)
  if(j)return {lines:[j.ask],end:{kind:'accept',job:j.id,label:'I’ll do it'}}
  const waiting=open(log).find(j=>j.giver===id)
  if(waiting)return {lines:[waiting.wait]}
  const own=PEOPLE[id]?.sells,sells=(typeof own==='function'?own(log):own)??SELLERS[id]?.(log)
  if(sells&&log.pitis>=sells.price)return {lines:idle.slice(0,1),end:{kind:'buy',item:sells.item,price:sells.price,label:sells.label}}
  return {lines:idle.length?idle:['…']}
}

export function apply(log,act){
  if(act.kind==='accept'){log.jobs[act.job]=0;return t('Job taken: {job}',{job:t(byId[act.job].name)})}
  if(act.kind==='buy'){
    if(log.pitis<act.price)return t('Not enough pitis')
    log.pitis-=act.price;log.bag[act.item]=(log.bag[act.item]??0)+1
    return t('Bought {what} · {n} pitis left',{what:t({beras:'a measure of rice',ikan:'a fresh fish',kail:'a hook and line',lada:'a handful of pepper',obor:'a torch'}[act.item]),n:log.pitis})
  }
  if(act.kind==='step'){
    const j=byId[act.job],s=stepOf(log,j)
    if(!s)return ''
    if(s.bring)log.bag[s.item]-=s.n
    log.jobs[j.id]++
    if(done(log,j.id)){log.pitis+=j.pay;return t('{job} done · +{n} pitis',{job:t(j.name),n:j.pay})}
    return s.found?t(s.found):''
  }
  return ''
}

export function seek(log,x,z,reach=2.5){
  for(const j of open(log)){
    const s=stepOf(log,j)
    if(s.find&&Math.hypot(FIND[s.find][0]-x,FIND[s.find][1]-z)<reach)return {kind:'step',job:j.id}
  }
  return null
}
export const wanted=(log,thing)=>open(log).some(j=>stepOf(log,j).find===thing)

export function current(log){
  const j=open(log)[0]
  return j?{job:j,step:stepOf(log,j)}:null
}
export function goal(log){
  const j=open(log)[0]
  if(!j)return null
  const s=stepOf(log,j)
  let text=t(s.goal)
  if(s.bring)text+=' '+t('You have {n}.',{n:log.bag[s.item]??0})
  return {name:t(j.name),text}
}
