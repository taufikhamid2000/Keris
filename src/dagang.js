import {PEPPER,TORCH} from './tools.js'

export const ITEMS={
  beras:{name:'Rice',price:2},
  ikan:{name:'Fresh fish',price:3},
  ikan_besar:{name:'Big fish',price:8},
  ikan_kering:{name:'Dried fish',price:3,heal:1},
  buah:{name:'Fruit',price:1,heal:1},
  nasi:{name:'Rice parcel',price:3,heal:2},
  sirih:{name:'Betel leaf',price:1},
  rempah:{name:'Spices',price:10},
  kain:{name:'Cloth',price:12},
  tembikar:{name:'Porcelain',price:18},
  emas:{name:'Gold',price:40},
  kail:{name:'Hook and line',price:5,max:1},
  lada:{name:'Pepper',price:2,max:PEPPER.max},
  obor:{name:'Torch',price:2,max:TORCH.max}
}
export const CARRY=20

export const SHOPS={
  dara:{sells:{ikan_kering:3,kail:5},buys:{ikan:2,ikan_besar:6}},
  beras:{sells:{beras:2},buys:{beras:1}},
  melur:{sells:{sirih:1},buys:{buah:1}},
  rempah:{sells:{lada:2,rempah:10},buys:{rempah:7}},
  awang:{sells:{obor:2},buys:{}},
  fisher:{sells:{kail:5,ikan:3},buys:{ikan_besar:5}},
  buah:{sells:{buah:1,nasi:3},buys:{sirih:1,ikan:2}},
  tembikar:{sells:{tembikar:18},buys:{tembikar:12,rempah:12,emas:30}},
  kain:{sells:{kain:12},buys:{kain:8,tembikar:17}},
  nelayan:{sells:{ikan:2,ikan_kering:2},buys:{beras:3,sirih:2}},
  tambang:{sells:{buah:1,sirih:1,nasi:3},buys:{ikan_besar:10,kain:14}},
  saudagar:{sells:{kain:10,tembikar:15,rempah:8},buys:{ikan_besar:11,beras:3,buah:2,emas:34}}
}

export const bulky=item=>!ITEMS[item].max
export const load=bag=>Object.entries(bag).reduce((n,[k,v])=>n+(ITEMS[k]&&bulky(k)?v:0),0)

export function rows(log,shop){
  const s=SHOPS[shop],ids=[...new Set([...Object.keys(s.sells),...Object.keys(s.buys)])]
  return ids.map(item=>({item,buy:s.sells[item]??null,sell:s.buys[item]??null,have:log.bag[item]??0}))
}

export function buy(log,shop,item){
  const price=SHOPS[shop]?.sells[item]
  if(price==null)return 'none'
  const have=log.bag[item]??0,max=ITEMS[item].max
  if(max&&have>=max)return 'full'
  if(!max&&load(log.bag)>=CARRY)return 'heavy'
  if(log.pitis<price)return 'poor'
  log.pitis-=price;log.bag[item]=have+1
  return 'ok'
}

export function sell(log,shop,item){
  const price=SHOPS[shop]?.buys[item]
  if(price==null)return 'none'
  if(!(log.bag[item]>0))return 'empty'
  log.pitis+=price;log.bag[item]--
  return 'ok'
}

export const FOOD=Object.keys(ITEMS).filter(k=>ITEMS[k].heal)
export function meal(bag,missing){
  const have=FOOD.filter(k=>bag[k]>0).sort((a,b)=>ITEMS[a].heal-ITEMS[b].heal||ITEMS[a].price-ITEMS[b].price)
  if(!have.length)return null
  return missing>=2?have.find(k=>ITEMS[k].heal>=2)??have.at(-1):have[0]
}

export const SADDLE=30
export function stow(log,item,into){
  log.pelana??={}
  const from=into?log.bag:log.pelana,to=into?log.pelana:log.bag
  if(!(from[item]>0))return 'empty'
  if(into&&(item==='kail'||load(log.pelana)>=SADDLE))return 'full'
  if(!into&&bulky(item)&&load(log.bag)>=CARRY)return 'heavy'
  if(!into&&ITEMS[item].max&&(log.bag[item]??0)>=ITEMS[item].max)return 'full'
  from[item]--;to[item]=(to[item]??0)+1
  return 'ok'
}
export function packed(log){
  return Object.keys(ITEMS).filter(k=>(log.bag[k]??0)>0||(log.pelana?.[k]??0)>0)
}
