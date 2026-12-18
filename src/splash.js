import {Mesh,RingGeometry,SphereGeometry,MeshBasicMaterial} from 'three'

export function createSplash(scene,surface){
  const ringShape=new RingGeometry(.86,1,40),dropShape=new SphereGeometry(.045,6,4)
  const rings=Array.from({length:8},()=>{
    const m=new Mesh(ringShape,new MeshBasicMaterial({color:0xe8f4f4,transparent:true,opacity:0,depthWrite:false}))
    m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m)
    return {m,t:1,life:1,size:1}
  })
  const drops=Array.from({length:18},()=>{
    const m=new Mesh(dropShape,new MeshBasicMaterial({color:0xdff0f2,transparent:true,opacity:.85,depthWrite:false}))
    m.visible=false;scene.add(m)
    return {m,v:[0,0,0]}
  })
  let ri=0,di=0
  function ring(x,z,size,life){
    const r=rings[ri++%rings.length]
    r.t=0;r.life=life;r.size=size;r.m.position.set(x,surface+.02,z);r.m.visible=true
  }
  return {
    burst(x,z,k=1){
      ring(x,z,.5*k,.9);ring(x,z,.3*k,1.4)
      const n=Math.round(10*k)
      for(let i=0;i<n;i++){
        const d=drops[di++%drops.length],a=i*2.39996+di,r=.8+.9*((i*.618)%1)
        d.m.position.set(x+Math.cos(a)*.2,surface+.05,z+Math.sin(a)*.2)
        d.v=[Math.cos(a)*r*k,(2.4+1.6*((i*.382)%1))*k,Math.sin(a)*r*k]
        d.m.visible=true
      }
    },
    ripple(x,z,size=.35){ring(x,z,size,1.1)},
    step(dt){
      for(const r of rings){
        if(!r.m.visible)continue
        r.t+=dt
        const k=r.t/r.life
        if(k>=1){r.m.visible=false;continue}
        r.m.scale.setScalar(r.size*(1+2.4*k));r.m.material.opacity=.5*(1-k)
      }
      for(const d of drops){
        if(!d.m.visible)continue
        d.v[1]-=9.8*dt
        d.m.position.x+=d.v[0]*dt;d.m.position.y+=d.v[1]*dt;d.m.position.z+=d.v[2]*dt
        if(d.m.position.y<surface)d.m.visible=false
      }
    }
  }
}
