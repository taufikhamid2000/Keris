export const RADIUS=.19,STEP=.45,HEAD=1.7,REACH=3.7
export const solids=[]

export function solid(x0,z0,x1,z1,y0,y1){
  solids.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),y0,y1})
}
const inside=(b,x,z,m=0)=>x>=b.x0-m&&x<=b.x1+m&&z>=b.z0-m&&z<=b.z1+m

export function topAt(x,z,feet){
  let best=-Infinity
  for(const b of solids)if(b.y1<=feet+STEP&&b.y1>best&&inside(b,x,z))best=b.y1
  return best
}
export function blocked(x,z,feet,head=HEAD){
  return solids.some(b=>inside(b,x,z,RADIUS)&&b.y0<feet+head&&b.y1>feet+STEP)
}
export function solidAt(x,y,z){
  return solids.some(b=>inside(b,x,z)&&y>=b.y0&&y<=b.y1)
}
export function support(x,z,feet,base){
  return Math.max(base,topAt(x,z,feet))
}

export function ledge(x,z,yaw,feet,rise=REACH){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  for(const reach of [.15,.5,.85]){
    const px=x+dx*(RADIUS+reach),pz=z+dz*(RADIUS+reach)
    const tops=solids.filter(b=>inside(b,px,pz,.05)&&b.y1>feet+STEP&&b.y1<=feet+rise&&!(b.y0>feet&&inside(b,x,z)))
      .sort((a,b)=>a.y1-b.y1)
    for(const b of tops)for(const inset of [.5,.1]){
      const ix=Math.min(inset,(b.x1-b.x0)/2),iz=Math.min(inset,(b.z1-b.z0)/2)
      const t={x:Math.max(b.x0+ix,Math.min(b.x1-ix,x+dx*(RADIUS+.95))),y:b.y1,z:Math.max(b.z0+iz,Math.min(b.z1-iz,z+dz*(RADIUS+.95)))}
      if(topAt(t.x,t.z,t.y)<t.y-.1)continue
      if(blocked(t.x,t.z,t.y))continue
      if(solids.some(c=>c!==b&&inside(c,x,z)&&c.y0>feet&&c.y0<t.y))continue
      return t
    }
  }
  return null
}

export function climbTime(rise){return .35+rise*.13}
export function climbPose(from,to,t,dur){
  const k=Math.min(1,t/dur),up=Math.min(1,k/.6),over=Math.max(0,(k-.45)/.55)
  return {x:from.x+(to.x-from.x)*over,y:from.y+(to.y-from.y)*(1-(1-up)**2),z:from.z+(to.z-from.z)*over}
}

export const HANG={min:2.1,hands:1.95,out:.33,end:.15,speed:1.3,up:2.75,side:2.3,leap:.42,pull:.65,join:.15,level:.12}
const SIDES={x0:[-1,0],x1:[1,0],z0:[0,-1],z1:[0,1]}
export function sideOf(b,x,z){
  const out={x0:b.x0-x,x1:x-b.x1,z0:b.z0-z,z1:z-b.z1}
  let best=null
  for(const k in out)if(best===null||out[k]>out[best])best=k
  return best
}
export function grip(b,side,along){
  const [nx,nz]=SIDES[side],alongX=nx===0
  const lo=(alongX?b.x0:b.z0)+HANG.end,hi=(alongX?b.x1:b.z1)-HANG.end
  const a=Math.max(lo,Math.min(hi,along))
  const edge=nx>0?b.x1:nx<0?b.x0:nz>0?b.z1:b.z0
  const x=alongX?a:edge+nx*HANG.out,z=alongX?edge+nz*HANG.out:a
  return {b,side,along:a,x,z,y:b.y1,feet:b.y1-HANG.hands,yaw:Math.atan2(nx,nz),tan:alongX?[1,0]:[0,1],lo,hi}
}
const alongOf=(side,x,z)=>SIDES[side][0]===0?x:z
export function edgeAhead(x,z,yaw,feet,rise=REACH){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  for(const reach of [.3,.6,.9]){
    const px=x+dx*(RADIUS+reach),pz=z+dz*(RADIUS+reach)
    const b=solids.filter(b=>inside(b,px,pz,.05)&&b.y1>feet+STEP&&b.y1<=feet+rise&&!(b.y0>feet&&inside(b,x,z))).sort((a,b)=>a.y1-b.y1)[0]
    if(b){const side=sideOf(b,x,z);return grip(b,side,alongOf(side,x,z))}
  }
  return null
}
export function shimmy(h,step){
  const want=h.along+step
  if(want>=h.lo&&want<=h.hi)return grip(h.b,h.side,want)
  const [nx,nz]=SIDES[h.side],alongX=nx===0,edge=h.side==='x1'?h.b.x1:h.side==='x0'?h.b.x0:h.side==='z1'?h.b.z1:h.b.z0
  const next=solids.find(c=>c!==h.b&&Math.abs(c.y1-h.y)<HANG.level&&Math.abs((h.side==='x1'?c.x1:h.side==='x0'?c.x0:h.side==='z1'?c.z1:c.z0)-edge)<HANG.join&&
    (alongX?want+(step>0?HANG.end:-HANG.end)>=c.x0-HANG.join&&want+(step>0?HANG.end:-HANG.end)<=c.x1+HANG.join:want+(step>0?HANG.end:-HANG.end)>=c.z0-HANG.join&&want+(step>0?HANG.end:-HANG.end)<=c.z1+HANG.join))
  if(next)return grip(next,h.side,want)
  return grip(h.b,h.side,want)
}
export function leapTo(h,up,lateral){
  let best=null,score=Infinity
  for(const c of solids){
    const rise=c.y1-h.y
    if(c===h.b||(up?rise<.4||rise>HANG.up:Math.abs(rise)>.45))continue
    const side=h.side,[nx,nz]=SIDES[side]
    const edge=nx>0?c.x1:nx<0?c.x0:nz>0?c.z1:c.z0,mine=nx>0?h.b.x1:nx<0?h.b.x0:nz>0?h.b.z1:h.b.z0
    if(Math.abs(edge-mine)>.35)continue
    const g=grip(c,side,h.along+lateral*1.2)
    const d=g.along-h.along
    if(Math.abs(d)>HANG.side||lateral&&Math.sign(d)!==Math.sign(lateral)&&Math.abs(d)>.3)continue
    if(!up&&Math.abs(d)<.3)continue
    const s=Math.abs(d)+Math.abs(rise)*.5
    if(s<score){score=s;best=g}
  }
  return best
}
export function topRoom(h){
  const [nx,nz]=SIDES[h.side],depth=nx?(h.b.x1-h.b.x0)/2:(h.b.z1-h.b.z0)/2,inset=HANG.out+Math.min(.45,depth)
  const x=h.x-nx*inset,z=h.z-nz*inset
  return inside(h.b,x,z)&&!blocked(x,z,h.y)?{x,y:h.y,z}:null
}
export function dropGrip(x,z,feet,mx,mz){
  const b=solids.find(b=>inside(b,x,z)&&Math.abs(b.y1-feet)<.06)
  if(!b)return null
  const side=Math.abs(mx)>Math.abs(mz)?(mx>0?'x1':'x0'):(mz>0?'z1':'z0')
  return grip(b,side,alongOf(side,x,z))
}
