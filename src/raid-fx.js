import * as T from 'three'
import {VOLLEY,SPLASH,PIER,LOCK,IMPACT,goals} from './volley.js'
import {drift} from './raid-props.js'
const {min,max,cos,sin,PI}=Math
const sat=x=>min(1,max(0,x))
const BERTH=[4.38,3.18],SURFACE=-1.05,REACH=2.7
// Direction the freed sampan travels, and the stamps its wake leaves behind.
const HEAD=Math.atan2(6,14),SIDE=[-Math.sin(HEAD),Math.cos(HEAD)],STAMP=.3,STAMPS=22
const hits=[
  {start:VOLLEY.flash,end:VOLLEY.water,x:SPLASH[0],y:-1,z:SPLASH[1]},
  {start:VOLLEY.second,end:VOLLEY.pier,x:PIER[0],y:.26,z:PIER[1]},
  // The third shot's spray clears faster so the result at the berth reads.
  {start:LOCK,end:IMPACT,x:4.38,y:-1,z:3.18,fade:1.7}
]

// Reuse three GPU buffers for the whole volley, including replays.
function clouds(parent,additive){
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const attr=(name,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(768*n),n)
    a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a
  }
  const center=attr('center',3),size=attr('sizeAngle',3),rgba=attr('tint',4)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`attribute vec3 center,sizeAngle;
      attribute vec4 tint;
      varying vec4 col;varying vec2 p;
      void main(){
        col=tint;p=uv-.5;
        float a=sizeAngle.z;
        vec4 m=modelViewMatrix*vec4(center,1.);
        m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*sizeAngle.xy);
        gl_Position=projectionMatrix*m;
      }`,
    fragmentShader:`varying vec4 col;varying vec2 p;
      float hash(vec2 a){return fract(sin(dot(a,vec2(12.989,78.233)))*43758.545);}
      float noise(vec2 a){
        vec2 i=floor(a),u=fract(a);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
          mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
      }
      void main(){
        float f=1.-length(p)*2.;
        if(f<=0.)discard;
        float cloud=.6*noise(7.*p+4.)+.27*noise(16.*p)+.13*noise(38.*p);
        gl_FragColor=vec4(col.rgb,col.a*smoothstep(.0,.65,f*(.56+cloud*.9)+.53*(cloud-.55)));
      }`
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.frustumCulled=false;mesh.renderOrder=additive?5:4;parent.add(mesh)
  let count=0
  function add(x,y,z,w,h,a,r,g,b,opacity){
    if(opacity<=0)return
    center.setXYZ(count,x,y,z);size.setXYZ(count,w,h,a);rgba.setXYZW(count,r,g,b,opacity)
    count++
  }
  add.finish=()=>{
    geometry.instanceCount=count
    center.needsUpdate=size.needsUpdate=rgba.needsUpdate=true
    count=0
  }
  return add
}

export function createEffects(parent){
  const fog=clouds(parent,false),glow=clouds(parent,true)
  const debris=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0xad7241}),64)
  debris.frustumCulled=false;parent.add(debris)
  const bit=new T.Object3D()
  const ball=new T.Mesh(new T.SphereGeometry(.183,12,8),new T.MeshLambertMaterial({color:0x211919}))
  parent.add(ball)
  const foam=new T.Mesh(new T.RingGeometry(.924,1,56),new T.MeshBasicMaterial({color:0xfff0bf,transparent:true,depthWrite:false,side:T.DoubleSide}))
  foam.rotation.x=-PI/2;parent.add(foam)
  // Foam marks for the wake: one buffer, faded by colour under additive blending.
  const wake=new T.InstancedMesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),STAMPS*2)
  wake.frustumCulled=false;wake.renderOrder=3;wake.count=0;parent.add(wake)
  const shade=new T.Color()
  for(let i=0;i<STAMPS*2;i++)wake.setColorAt(i,shade.setRGB(0,0,0))
  // Particle budget, 1 at High. Lower quality draws a fixed subset of the same particles.
  let detail=1
  const n=count=>Math.max(1,Math.round(count*detail))
  let seed=17
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const seeds=Array.from({length:360},()=>[r(),r(),r(),r(),r(),r()])
  function splash(hit,t){
    const {x,z}=hit,fade=hit.fade??1
    foam.visible=true;foam.scale.setScalar(.31+t*2.8)
    foam.position.set(x,-1.012,z);foam.material.opacity=.81*sat(1-t/2.3)
    for(let i=0;i<n(seeds.length);i++){
      const [a,b,c,d,e]=seeds[i]
      const age=t-e*.24
      if(age<=0)continue
      const v=2+10*b,rad=.15+age*(1.3+5*c)*(1.22-b*.7)
      const y=v*age-4.905*age*age
      if(y<0)continue
      const w=(a>.45?.072:.38)*(1+c*.94)
      fog(x+cos(d*6.28)*rad,y-1,z+sin(d*6.28)*rad,w,w*(1+Math.abs(v-9.81*age)*.24),
        -.6*cos(d*6.28),.73+a,.99+a,1.11+a,.96*sat(1-age*fade/2.36))
    }
    for(let i=0;i<n(32);i++){
      const [a,b,c,d]=seeds[i]
      fog(x+(a-.5)*4*t,t*(b*4+.8)-.85,z+(c-.5)*t*3,1.2+t,1+t*1.6,d+t,.74,.88,.91,.49*sat(1-t*fade/2.6))
    }
  }
  function burn(x,z,t,scale){
    for(let i=0;i<n(58);i++){
      const [a,b,c,d,e]=seeds[i]
      const life=(a+t*(.12+b*.032))%1
      if(t<life*6)continue
      const size=(1.37+life*4.5)*scale
      const value=.041+.19*life+.085*d
      fog(x+scale*((b-.5)*1.98-life*life*3.1),.71+scale*life*10,z+scale*((c-.5)*2.07+.65*life),size,size,e*6+life*2,
        value*1.04,value*.78,value*.69,.88*(1-life))
    }
    for(let i=0;i<n(61);i++){
      const [a,b,c,d,e]=seeds[i+45]
      const life=(a+t*(.71+b*.35))%1
      const size=(.52+c*.59)*(1-life*.65)*scale
      const y=.13+scale*life*(1.55+d)
      glow(x+scale*((b-.5)*1.4-.41*life+.12*sin(t*9+e*6)),y,z+scale*(c-.5),size,size*1.78,e-.26,2.7,.13+.87*(1-life)**3,.019,.94*(1-life))
    }
    for(let i=0;i<n(86);i++){
      const [a,b,c,d,e]=seeds[i+160]
      const life=(a+t*(.28+b*.25))%1
      const w=scale*(.023+.037*e)
      glow(x+scale*((b-.5)*1.7-life*(1+.72*c)+.14*sin(t*4+e*46)),.34+scale*life*5,z+scale*(d-.5)*2,w,w*2.8,.5,4,.8,.08,1-life)
    }
    glow(x,.66,z,5*scale,5*scale,t,1.8,.28,.02,.45)
  }
  // Fixed stamps along the path, so the wake stays where the boat has been.
  function trail(cut){
    const newest=Math.floor(cut/STAMP)
    for(let i=0;i<STAMPS;i++){
      const at=(newest-i)*STAMP
      if(at<0)break
      const age=cut-at,{dx,dz,speed}=drift(at)
      const strength=speed/2.2*sat(age/.25)*sat(1-age/(STAMP*STAMPS))
      if(strength<.02)continue
      for(const side of [-1,1]){
        const spread=.42+age*.34
        bit.position.set(BERTH[0]+dx+SIDE[0]*side*spread,SURFACE+.012,BERTH[1]+dz+SIDE[1]*side*spread)
        bit.rotation.set(-PI/2,0,-HEAD+side*.5)
        bit.scale.set(.55+age*.22,.09+age*.045,1)
        bit.updateMatrix();wake.setMatrixAt(wake.count,bit.matrix)
        wake.setColorAt(wake.count++,shade.setRGB(.62,.58,.5).multiplyScalar(.7*strength))
      }
    }
    wake.instanceMatrix.needsUpdate=true;wake.instanceColor.needsUpdate=true
  }
  // Planks and matting thrown from the moored sampan. They land close by and float.
  function wreck(a){
    for(let i=0;i<26;i++){
      const [u,v,w,q,e]=seeds[i+200]
      const dir=u*6.283,out=.7+1.8*v,up=2.2+3.2*w
      const air=up/9.81+Math.sqrt(up*up/96.2+(-.65-SURFACE)/4.905)
      const flight=min(a,air)
      const r=min(REACH,.35+out*flight+.05*max(0,a-air))
      let y=-.65+up*flight-4.905*flight*flight
      if(a>=air)y=SURFACE+.03+.03*sin(a*1.7+e*9)
      bit.position.set(BERTH[0]+cos(dir)*r,y,BERTH[1]+sin(dir)*r)
      if(a<air)bit.rotation.set(q*6+a*(5+6*u),e*6+a*4,a*7)
      else bit.rotation.set(.07*sin(a*1.3+u*8),e*6+.04*a,.06*cos(a*1.1+v*7))
      // Every fourth piece is a torn panel of the reed cover, the rest are planks.
      if(i%4===0)bit.scale.set(.42+q*.3,.03,.4+e*.32)
      else bit.scale.set(.08+q*.09,.05,.38+e*.8)
      bit.updateMatrix();debris.setMatrixAt(debris.count++,bit.matrix)
    }
    debris.instanceMatrix.needsUpdate=true
    for(let i=0;i<n(26);i++){
      const [u,v,w,q]=seeds[i+240]
      const life=(u+a*(.16+.06*v))%1
      if(a<life*4)continue
      const size=(.8+life*2.6)*(1-.4*sat((a-8)/6))
      fog(BERTH[0]+(v-.5)*.9-life*1.4,-.55+life*4.2,BERTH[1]+(w-.5)*1.2,size,size,q*6+life,.09+.12*life,.08+.1*life,.075+.09*life,.62*(1-life)*sat(a*2))
    }
  }
  function effects(s){
    const t=s.seconds
    ball.visible=foam.visible=false;debris.count=0;wake.count=0
    if(s.boat!==null)trail(t-s.boat)
    else if(t>=IMPACT)wreck(t-IMPACT)
    for(const hit of hits){
      const a=t-hit.start,b=t-hit.end
      if(a<0)continue
      if(a<4){
        for(let i=0;i<n(13);i++){
          const [u,v,w]=seeds[i]
          fog(34+(u-.5)*5-a*1.25,.62+v*(1.3+a),-5+(w-.5)*4+a,2+a,2+a,.8+a+u,.71,.65,.59,.83*sat(1-a/4))
        }
        glow(34,.77,-5,11,6,0,7,3,.48,sat(1-a*2.6))
      }
      if(b<0){
        const f=a/(hit.end-hit.start)
        ball.visible=true
        ball.position.set(34+(hit.x-34)*f,.68+(hit.y-.68)*f+5.1*f*(1-f),-5+(hit.z+5)*f)
      }else if(b<2.65 && hit.y<0)splash(hit,b)
    }
    const dt=t-VOLLEY.pier
    if(dt>=0){
      if(dt<2.4){
        for(let i=0;i<64;i++){
          const [a,b,c,d,e]=seeds[i]
          const y=.28+(3+7*a)*dt-4.905*dt*dt
          if(y<-.96)continue
          bit.position.set(PIER[0]+(b-.66)*dt*6,y,PIER[1]+(c-.51)*dt*6)
          bit.scale.set(.046+d*.087,.052,.17+e*.54)
          bit.rotation.set(d+8*dt,e*7+dt*(4+7*a),5*dt)
          bit.updateMatrix();debris.setMatrixAt(debris.count++,bit.matrix)
        }
        debris.instanceMatrix.needsUpdate=true
        glow(PIER[0],1.14,PIER[1],7,6,.41,4,1.46,.39,sat(1-dt*1.46))
        for(let i=0;i<n(25);i++){
          const [a,b,c]=seeds[i]
          fog(PIER[0]+(a-.5)*dt*5,dt*(1+b*3),PIER[1]+(c-.5)*3*dt,1+dt,1.2+dt,a+dt,.28,.17,.1,sat(1-dt*.55))
        }
      }
      burn(PIER[0],PIER[1],dt,1.29)
      if(dt>4)burn(9.68,-2.9,dt-4,.77*sat((dt-4)/2))
      if(s.orders===null&&t>=LOCK)burn(goals[1].x,goals[1].z,t-LOCK,.72)
    }
    fog.finish();glow.finish()
  }
  effects.setDetail=d=>{detail=Math.max(.2,Math.min(1,d))}
  return effects
}
