import * as T from 'three'
import {scene,oval,cyl,pole,line,box,flush,PI,sin,cos,abs,min,max} from './craft.js'
import {figure} from './life.js'
import {newGuard,sense,swing,PACE,SIGHT,BRAIN,GUARD_HP} from './guards.js'

export const BEATS=[
  [[-35,27],[-40,29],[-41,44],[-45,51]],
  [[-43,46],[-39,40],[-38,24]],
  [[-33,-90],[-36,-104],[-41,-130]],
  [[-148,11],[-140,-3],[-128,-18]],
  [[-151,33],[-160,47],[-176,48]]
]
const wrap=a=>Math.atan2(sin(a),cos(a))

function mark(text,color){
  const c=document.createElement('canvas');c.width=c.height=64
  const x=c.getContext('2d');x.font='bold 52px Georgia';x.textAlign='center';x.fillStyle=color;x.strokeStyle='#000';x.lineWidth=5
  x.strokeText(text,32,50);x.fillText(text,32,50)
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}))
  s.scale.setScalar(.45);s.visible=false;scene.add(s);return s
}
export function soldier(){
  const r=figure(0,0,0,0,'#b8b2a8','#7a2a22',1,0,1,false)
  const steel='#8f9396'
  const g1=new T.Group();r.head.add(g1)
  oval(0,.19,-.01,.17,.11,.2,steel,12,6);cyl(0,.15,-.01,.24,.02,steel,'plain',14);line([0,.24,-.17],[0,.33,.12],.03,steel)
  flush(g1,false)
  const g2=new T.Group();r.hips.add(g2)
  oval(0,.36,.04,.19,.2,.15,steel,10,6)
  flush(g2,false)
  const g3=new T.Group();r.arms[1].add(g3)
  pole([.03,-.53,.22],[.03,1.2,.22],.02,'#5a4535','oak',5);box(.03,1.15,.27,.03,.22,.14,steel,'plain');pole([.03,1.2,.22],[.03,1.45,.22],.015,steel,'plain',4,.002)
  flush(g3,false)
  return r
}

export function createPatrols({random}){
  const guards=BEATS.map((b,i)=>{const g=newGuard(b,random,i);g.rig=soldier();g.q=mark('?','#ffd34a');g.bang=mark('!','#ff4a2a');return g})
  function reset(){
    for(const g of guards){
      Object.assign(g,newGuard(g.route,random),{rig:g.rig,q:g.q,bang:g.bang})
      g.rig.body.rotation.set(0,0,0);g.rig.body.rotation.order='YXZ'
    }
  }
  function walk(g,tx,tz,v,dt,ok){
    const d=Math.hypot(tx-g.x,tz-g.z)
    if(d<.05)return 0
    g.yaw+=wrap(Math.atan2(tx-g.x,tz-g.z)-g.yaw)*min(1,dt*6)
    const s=min(d,v*dt),nx=g.x+sin(g.yaw)*s,nz=g.z+cos(g.yaw)*s
    if(ok(nx,nz)){g.x=nx;g.z=nz;return s}
    return 0
  }
  return {
    guards,reset,
    update({player,dt,range,clear,noise,ok,floor,t,active}){
      const out={landed:[],alerted:false}
      for(const g of guards){
        const r=g.rig
        if(g.down){
          r.body.position.set(g.x,floor(g.x,g.z)+.15,g.z);r.body.rotation.x=-PI/2+.05;g.q.visible=g.bang.visible=false;continue
        }
        const was=g.brain.state
        g.blind=max(0,(g.blind??0)-dt)
        if(active&&player)sense(g,g.blind>0?{...player,hidden:true}:player,dt,{range,clear,noise:g.blind>0?0:noise})
        else{g.meter=0;g.brain={state:'patrol',timer:0}}
        if(g.brain.state==='alert'&&was!=='alert'){
          out.alerted=true
          for(const o of guards)if(o!==g&&!o.down&&Math.hypot(o.x-g.x,o.z-g.z)<SIGHT.shout){o.brain={state:'alert',timer:0};o.meter=BRAIN.alertAt;o.seen=g.seen}
        }
        g.poise=max(0,g.poise-dt)
        let moved=0
        const st=g.brain.state,d=player?Math.hypot(player.x-g.x,player.z-g.z):Infinity
        if(st==='patrol'){
          const [tx,tz]=g.route[g.next]
          moved=walk(g,tx,tz,PACE.walk,dt,ok)
          if(Math.hypot(tx-g.x,tz-g.z)<.3||!moved){if(g.next+g.dir>=g.route.length||g.next+g.dir<0)g.dir*=-1;g.next+=g.dir}
        }else if(st==='suspicious'&&g.seen){
          g.yaw+=wrap(Math.atan2(g.seen.x-g.x,g.seen.z-g.z)-g.yaw)*min(1,dt*3)
          if(Math.hypot(g.seen.x-g.x,g.seen.z-g.z)>4)moved=walk(g,g.seen.x,g.seen.z,PACE.walk*.7,dt,ok)
        }else if(st==='alert'&&player){
          if(d>1.5&&g.stagger<=0&&g.atk.phase!=='windup')moved=walk(g,player.x,player.z,PACE.run,dt,ok)
          else g.yaw+=wrap(Math.atan2(player.x-g.x,player.z-g.z)-g.yaw)*min(1,dt*8)
          if(swing(g,dt,d,random)==='land')out.landed.push(g)
        }else if(st==='search'&&g.seen){
          if(Math.hypot(g.seen.x-g.x,g.seen.z-g.z)>1)moved=walk(g,g.seen.x,g.seen.z,PACE.walk,dt,ok)
          else g.yaw+=dt*1.4
        }
        g.phase+=moved*3.3
        const y=floor(g.x,g.z)
        r.body.position.set(g.x,y,g.z);r.body.rotation.set(0,g.yaw,0)
        const k=sin(g.phase)*(moved>0?1:0)*(st==='alert'?.8:.45)
        r.legs[0].rotation.x=k;r.legs[1].rotation.x=-k;r.arms[0].rotation.x=-.6*k
        const a=g.atk
        r.arms[1].rotation.x=g.stagger>0?.6:a.phase==='windup'?-2.4*min(1,a.t/.3):a.phase==='recover'?-.6:-.25
        r.hips.rotation.x=g.stagger>0?-.25:0
        g.q.visible=st==='suspicious'||st==='search';g.bang.visible=st==='alert'
        for(const m of [g.q,g.bang])m.position.set(g.x,y+2.35,g.z)
      }
      return out
    }
  }
}
