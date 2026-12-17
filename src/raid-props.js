import * as T from 'three'
import {scene, at, box, face, cyl, oval, line, rope, patch, flush, sin, cos, PI} from './craft.js'
import {goals, LOCK, IMPACT} from './volley.js'

const rust='#ad2618', gold='#edb758', ebony='#332228', twine='#dab781'
const clamp=t=>Math.max(0,Math.min(1,t))
// Path of the freed sampan, seconds after the cut. Shared with the wake in raid-fx.
export function drift(cut){
  const f=1-Math.exp(-cut*.146)
  return {dx:14*f,dz:6*f,turn:-1.61*(1-Math.exp(-cut*.58)),speed:2.2*Math.exp(-cut*.146)}
}
// How a moored sampan settles after the hit: swamped and listing, still afloat.
export function swamp(after){
  const k=clamp(after/1.4),e=1-(1-k)**3
  return {drop:.5*e+.06*clamp((after-1.4)/6),roll:.4*e,pitch:-.13*e}
}
function part(parent, build){
  const group=new T.Group()
  parent.add(group)
  build()
  flush(group,false)
  return group
}

// A separate square-rigged ship offshore keeps the trading jong neutral.
function carrack(){
  const hull=(u,v,side)=>{
    const x=2*u-1, rise=x**4
    return [x*(10+v),-1.52+v*3.04+rise*(1.37-x*.54),side*3*(1-Math.abs(x)**3)*(.53+.47*v)]
  }
  for(const side of [-1,1]){
    const p=(u,v)=>hull(u,v,side)
    patch('oak',(i,j)=>j<2?'#241f21':'#75432a',24,7,p,[6,2])
    for(let i=0;i<24;i++){
      for(let v of [.56,.93,1])line(p(i/24,v),p((i+1)/24,v),.078,v===1?gold:ebony)
      if(i>4&&i<20&&i%2===0){
        const [x,y,z]=p(i/24,.745)
        box(x,y,z,.61,.48,.16,'#211a16')
        line([x,y,z],[x,y,z+side*.8],.135,'#312e26')
      }
    }
  }
  patch('oak','#966040',22,1,(u,v)=>hull(u,1,2*v-1),[6,3])
  for(const x of [-7.3,7.7]){
    box(x,2,0,4,1.89,3.43,'#754024')
    box(x,3,0,4.3,.2,3.84,gold)
    for(let i=-1;i<=1;i++)box(x+i,2.51,1.72,.53,.57,.08,ebony)
  }
  for(const [x,H,w] of [[-6.6,11,5.7],[.13,16,8.76],[6.9,12.6,5.73]]){
    cyl(x,H/2,0,.18,H,'#553122','oak',8,.077)
    for(const s of [-1,1])rope([x,H-.36,0],[s*4+x,2.2,1.48],.41,.032,ebony)
    cyl(x,H-1,0,.61,.49,ebony,'oak',8,.83)
    for(let j=0;j<(x<0?1:2);j++){
      const width=j?w*.66:w, height=j?H*.208:H*.39, top=j?H-1.57:H*.68
      const cloth=(u,v)=>[x+(u-.5)*width,top-v*height+.33*sin(u*PI),.18+sin(v*PI)*.94+.17*sin(u*PI)]
      patch('sail','#edcc98',10,8,cloth,[1.4,1])
      for(let v of [0,1])line(cloth(0,v),cloth(1,v),.075,ebony)
      for(let u of [0,1])rope([x,H-.62,0],cloth(u,0),.18,.033,ebony)
      if(!j){
        const strip=(x1,x2,y1,y2)=>patch('plain',rust,3,9,(u,v)=>{
          const p=cloth(x1+(x2-x1)*u,y1+(y2-y1)*v)
          p[2]+=.052
          return p
        })
        strip(.454,.546,.16,.84);strip(.283,.717,.411,.548)
      }
    }
  }
  line([-6.6,11,0],[.13,16,0],.04,ebony)
  line([.13,16,0],[6.9,12.6,0],.04,ebony)
  line([7,2,0],[13.2,4,0],.18,ebony)
}

function blade(){
  // The raised central rib and two bevels catch different light along every bend.
  const edge=(t,side)=>{
    const taper=(1-.48*t)*(1-t**9)
    const spine=.011*sin(t*PI*7.8)*(1-t*t)
    const flare=(1-t)**24*(side>0?.029:.007)
    return [spine+side*(.029*taper+flare),.033+.415*t,.011*(1-Math.abs(side))*taper]
  }
  for(const side of [-1,1]){
    for(let [a,b,c] of [[0,.14,'#fce3aa'],[.14,.77,side>0?'#465e6b':'#92adad'],[.77,.9,'#526574'],[.9,1,'#efffff']]){
      patch('plain',c,1,68,(u,v)=>edge(v,side*(a+(b-a)*u)))
    }
    for(let i=0;i<3;i++){
      patch('plain',i===0?'#e1cd9b':'#abbaba',1,68,(u,v)=>{
        const p=edge(v,side*(.27+i*.138+.041*u+.048*sin(105*v+i)))
        p[2]+=.00053
        return p
      })
    }
  }
  cyl(0,-.053,0,.023,.16,'#532b1b','oak',11,.018)
  for(let j=0;j<5;j++)cyl(0,.007+j*.006,0,.025+j*.002,.005,j%2?'#9c6022':gold,'plain',12)
  oval(0,.033,0,.056,.014,.024,gold)
  oval(.014,.034,.022,.008,.009,.004,'#9e1920')
  // Curled fingers, thumb and cuff in the foreground.
  oval(.027,-.064,-.009,.057,.064,.043,'#a7613a',12,8)
  for(let i=0;i<4;i++){
    oval(-.012,-.028-i*.024,.014,.038-i*.002,.0148,.02,'#bc784d',12,7)
  }
  at(.021,-.028,.033,[0,0,.84],()=>oval(0,0,0,.018,.053,.016,'#c68658',10,6))
  line([.044,-.089,0],[.109,-.177,.036],.045,'#905536','plain',10)
  line([.066,-.113,.012],[.22,-.341,.12],.072,'#295754','songket',11)
  line([.064,-.112,.01],[.071,-.124,.016],.074,gold,'plain',11)
}

export function raidProps(sampan,camera){
  const root=new T.Group()
  root.visible=false;scene.add(root)
  const gunship=part(root,carrack)
  gunship.position.set(36,-.78,-9)
  gunship.rotation.y=.35
  const cord=part(root,()=>{
    for(let j=0;j<5;j++)cyl(2.79,.65+j*.06,5.8,.164,.056,'#ef3722','weave',12)
    rope([2.79,.85,5.8],[4.22,-.27,4.72],.154,.043,'#fa301d')
    for(let s of [0,.09])patch('~sail','#ee3e19',1,10,(u,v)=>[2.68+s+u*.099+.048*sin(v*7),.83-.66*v,5.9+.11*v],[1,1],(u,v)=>.17*v)
  })
  // After the cut: the coil stays on the post and a frayed end hangs over the water.
  const stub=part(root,()=>{
    for(let j=0;j<5;j++)cyl(0,-.2+j*.06,0,.164,.056,'#ef3722','weave',12)
    rope([0,0,0],[.38,-.62,-.22],.06,.043,'#fa301d')
    for(const [a,b] of [[.05,.1],[-.06,.04],[.02,-.08]])line([.38,-.62,-.22],[.42+a,-.75,-.22+b],.016,'#f6a27f')
  })
  stub.position.set(2.79,.85,5.8)
  const book=goals[1]
  part(root,()=>{
    at(book.x,0,book.z,0,()=>{
      box(0,.415,0,.84,.81,.72,'#975333')
      for(let side of [-1,1])for(let y of [.08,.78])box(0,y,side*.36,.87,.08,.055,'#492617')
      for(let x of [-.34,.34])box(x,.835,0,.088,.05,.735,'#56392d')
      cyl(.33,1,0,.024,.36,ebony)
      cyl(.33,1.13,0,.069,.08,gold)
    })
  })
  const papers=part(root,()=>{
    at(book.x,.855,book.z,-.19,()=>{
      box(0,0,0,.49,.04,.49,twine,'sail')
      box(0,.026,0,.084,.014,.48,rust,'songket')
      cyl(0,.049,0,.064,.023,rust,'plain',12)
      for(const z of [-.23,.23])line([-.25,.041,z],[.25,.041,z],.041,'#f9d383','sail',10)
    })
  })
  const hand=part(root,blade)
  camera.layers.enable(1)
  hand.traverse(o=>{o.layers.set(1);o.receiveShadow=false})
  const home=sampan.position.clone(),yaw=sampan.rotation.y
  const offset=new T.Vector3(),tilt=new T.Quaternion(),rot=new T.Euler()
  function update(s){
    root.visible=!!s
    sampan.position.x=home.x;sampan.position.z=home.z;sampan.rotation.y=yaw
    if(!s)return
    const t=s.seconds
    gunship.rotation.x=.018*cos(t*.83)
    cord.visible=s.boat===null
    papers.visible=s.orders===null && t<LOCK
    const cut=s.boat===null?-1:t-s.boat
    stub.visible=cut>=0
    if(cut>=0){
      const d=drift(cut)
      sampan.position.x+=d.dx
      sampan.position.z+=d.dz
      sampan.rotation.y+=d.turn
      // The cut end swings, then settles.
      stub.rotation.set(.5*Math.exp(-cut*1.6)*sin(cut*7),0,-.25*Math.exp(-cut*.9))
    }else if(t>=IMPACT){
      const w=swamp(t-IMPACT)
      sampan.position.y-=w.drop
      sampan.rotation.x+=w.roll
      sampan.rotation.z+=w.pitch
    }
    const slash=sin(PI*clamp(cut/.48))**2
    const grab=s.orders===null?0:sin(PI*clamp((t-s.orders)/.54))
    const w=Math.min(1,camera.aspect/1.48)
    offset.set((.351-.205*slash)*w,-.245+.007*cos(t*2.68)-.11*slash-.19*grab,-.53)
    hand.position.copy(offset.applyQuaternion(camera.quaternion)).add(camera.position)
    hand.scale.setScalar(Math.min(1,.54+.46*w))
    rot.set(-.66+.047*sin(t*2.19)-.8*slash,-.18,.363+.026*cos(t*1.97)+1.12*slash)
    hand.quaternion.copy(camera.quaternion).multiply(tilt.setFromEuler(rot))
  }
  return {update,root}
}
