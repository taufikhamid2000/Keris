import * as T from 'three'
import {scene,time,vec,R,min,max,PI} from './craft.js'
import {phases} from './weather.js'
export const camera=new T.PerspectiveCamera(65,1,.055,420)
const surface=-1.05, sun=vec([.91,.61,-.42]).normalize()
const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false})
export const canvas=renderer.domElement
document.body.prepend(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const light=new T.DirectionalLight(0xffe2af,4.84)
light.target.position.set(-2,0,-4)
light.position.copy(sun).multiplyScalar(69).add(light.target.position)
light.castShadow=true
light.shadow.mapSize.set(3072,3072)
Object.assign(light.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:5,far:126})
light.shadow.camera.updateProjectionMatrix()
light.shadow.normalBias=.025;light.shadow.bias=-.00017
const hemi=new T.HemisphereLight(0xdcecfe,0xcac1bf,1.05)
scene.add(light,light.target,hemi)
const fill=new T.DirectionalLight(0x9cd6fc,.55)
fill.position.set(-.5,1,0)
scene.add(fill)
scene.fog=new T.FogExp2(0xdfd9c8,.0091)
const noise=new T.DataTexture(new Uint8Array(256*256*4).map(()=>R(0,256)),256,256)
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
const late={value:0},night={value:0},wet={value:0},sunUV={value:new T.Vector3()}
const common={late,night,wet,sun:{value:sun},clock:time,noiseTex:{value:noise}}
const clouds=`
uniform vec3 sun;
uniform float late;
uniform float night;
uniform float wet;
uniform float clock;
uniform sampler2D noiseTex;
float n(vec2 p){vec2 t=fract(p);return texture2D(noiseTex,(floor(p)+t*t*(3.-2.*t)+.5)/256.).r;}
float fb(vec2 p){return .48*n(p)+.27*n(p*2.2)+.14*n(p*4.5)+.07*n(p*9.2)+.04*n(p*21.);}
`
const sky=new T.Mesh(new T.SphereGeometry(335,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:common,
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
 gl_Position.z=gl_Position.w;}`,
 fragmentShader:clouds+`
 varying vec3 ray;
 void main(){
  vec3 d=normalize(ray);
  float h=max(0.,d.y);
  float l=max(dot(d,sun),0.);
  vec3 col=mix(vec3(.9,.802,.669),mix(vec3(.12,.39,.64),vec3(.048,.22,.44),smoothstep(.17,.92,h)),1.-exp(-6.3*h));
  vec2 uv=d.xz/(h+.085)*3.3+vec2(clock*.014,12.);
  float f=fb(uv+fb(uv*.7));
  float cover=smoothstep(.47,.63,f)*smoothstep(0.,.17,h);
  vec3 cl=mix(vec3(.42,.55,.64),vec3(1.8,1.65,1.35),clamp(.64+2.5*(f-fb(uv-.32)),0.,1.));
  col=mix(col,cl,cover*.91);
  col+=vec3(1.,.73,.42)*(.28*pow(l,5.)+.8*pow(l,22.)+2.2*pow(l,240.)+8.*smoothstep(.99962,.99985,l));
  vec3 gold=mix(vec3(1.,.41,.13),mix(vec3(.58,.27,.23),vec3(.04,.09,.24),smoothstep(.08,.85,h)),1.-exp(-5.*h));
  gold=mix(gold,vec3(.08,.052,.102)+cl*vec3(.49,.175,.042),cover*.93);
  gold+=vec3(1.,.46,.16)*(.23*pow(l,6.)+.41*pow(l,14.)+1.06*pow(l,86.)+6.*pow(l,1220.));
  gold+=12.*vec3(1.,.82,.47)*smoothstep(.99950,.99966,l);
  vec3 sky=mix(col,gold,late);
  float star=step(.93,texture2D(noiseTex,d.xz/(h+.35)*1.7).r)*step(.9,texture2D(noiseTex,d.xz/(h+.35)*.83+.5).g)*smoothstep(.05,.4,h)*(1.-cover);
  vec3 moon=vec3(.75,.82,1.)*(.12*pow(l,8.)+3.*smoothstep(.9994,.9997,l));
  vec3 dark=mix(vec3(.05,.07,.13),vec3(.008,.014,.035),smoothstep(0.,.6,h))+cl*cover*.05+vec3(.9,.92,1.)*star+moon;
  sky=mix(sky,dark,night);
  sky=mix(sky,mix(vec3(.46,.48,.5),vec3(.04,.05,.07),night),wet*.8);
  gl_FragColor=vec4(sky,1.);
 }`
}))
sky.frustumCulled=false;sky.renderOrder=-5;scene.add(sky)
const hdr=renderer.extensions.has('EXT_color_buffer_float')
const options={type:hdr?T.HalfFloatType:T.UnsignedByteType}
const reflect=new T.WebGLRenderTarget(600,400,options)
const mirror=new T.PerspectiveCamera(),refMat=new T.Matrix4()
const ocean=new T.Mesh(new T.PlaneGeometry(520,520),new T.ShaderMaterial({
 uniforms:{...common,mirrorTex:{value:reflect.texture},rmat:{value:refMat}},
 vertexShader:`varying vec3 pos;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:clouds+`
 varying vec3 pos;
 uniform sampler2D mirrorTex;
 uniform mat4 rmat;
 vec2 wave(vec2 p){
  vec2 x=texture2D(noiseTex,p*vec2(.007,.016)+clock*vec2(.002,.004)).rg;
  vec2 y=texture2D(noiseTex,p*vec2(.019,.03)-clock*vec2(.0019,.009)).gb;
  vec2 z=texture2D(noiseTex,p*vec2(.051,.075)+clock*vec2(-.008,.011)).ba;
  return (x-.5)*.17+(y-.5)*.094+(z-.5)*.045;
 }
 void main(){
  vec3 d=pos-cameraPosition;
  float dist=length(d);d/=dist;
  vec2 p=pos.xz;
  vec2 w=wave(p+vec2(.38*sin(p.y*2.+clock),.09*cos(p.x*3.+clock)));
  vec3 N=normalize(vec3(w.x*1.22,1.,w.y*1.55));
  vec4 sc=rmat*vec4(pos,1.);
  vec2 uv=sc.xy/sc.w*.5+.5;
  uv+=w*vec2(.11,.32)*clamp(16./dist,.25,1.);
  vec3 view=texture2D(mirrorTex,clamp(uv,.002,.998)).rgb;
  float depth=clamp(dot(-d,N),0.,1.);
  float fr=.24+.71*pow(1.-depth,2.7);
  float surf=fb(p*.39+clock*.055);
  vec3 base=mix(vec3(.013,.105,.107),vec3(.026,.38,.32),surf+w.y*1.65);
  float shore=smoothstep(2.2,5.,p.x+surf*.7);
  float pier=smoothstep(.0,2.,abs(p.y+4.)-1.7+surf*.73)+step(13.,p.x);
  base*=(.26+.74*min(shore,pier))*(1.-late*.67);
  float spec=max(0.,dot(reflect(d,N),sun))*(1.-wet);
  vec3 water=mix(base,view,fr)+vec3(1.,.8,.45)*(2.*pow(spec,180.)+7.*pow(spec,1200.));
  water+=vec3(.37,.61,.53)*smoothstep(.74,.88,surf+w.x)*.35;
  vec3 haze=mix(mix(vec3(.55,.677,.663),vec3(.69,.33,.18),late),vec3(.03,.04,.07),night);
  water*=1.-.72*night;
  haze=mix(haze,mix(vec3(.4,.42,.44),vec3(.03,.04,.06),night),wet*.8);
  gl_FragColor=vec4(mix(water,haze,1.-exp(-.00009*dist*dist)),1.);
 }`
}))
ocean.rotation.x=-PI/2;ocean.position.y=surface;scene.add(ocean)
const underside=new T.Mesh(new T.PlaneGeometry(520,520),new T.MeshBasicMaterial({color:0x5fb4b4,side:T.BackSide}))
underside.rotation.x=-PI/2;underside.position.y=surface;underside.visible=false;scene.add(underside)
const deepFog=new T.Color(0x0c4650),keptFog=new T.Color(),deepBack=new T.Color()
function reflection(){
 mirror.copy(camera)
 mirror.layers.set(0)
 mirror.position.y=2*surface-camera.position.y
 mirror.rotation.x*=-1;mirror.rotation.z*=-1
 mirror.updateMatrixWorld()
 const plane=new T.Plane(vec([0,1,0]),-surface+.02).applyMatrix4(mirror.matrixWorldInverse)
 const clip=new T.Vector4(...plane.normal.toArray(),plane.constant)
 const m=mirror.projectionMatrix.elements
 const corner=new T.Vector4(Math.sign(clip.x)/m[0],Math.sign(clip.y)/m[5],-1,(1+m[10])/m[14])
 clip.multiplyScalar(2/clip.dot(corner))
 m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
 refMat.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 ocean.visible=false;renderer.setRenderTarget(reflect);renderer.render(scene,mirror);ocean.visible=true
}
const maxSamples=matchMedia("(pointer:coarse)").matches?0:Math.min(4,renderer.capabilities.maxSamples)
const target=new T.WebGLRenderTarget(1,1,{...options,samples:maxSamples,depthTexture:new T.DepthTexture(1,1)})
const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const pixel={value:new T.Vector2()}
const post=new T.ShaderMaterial({
 uniforms:{late,night,sunUV,colorTex:{value:target.texture},zbuf:{value:target.depthTexture},pixel},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D colorTex,zbuf;
 uniform vec2 pixel;uniform float late;uniform float night;uniform vec3 sunUV;
 varying vec2 v;
 float readZ(vec2 uv){return .055/(1.000131-texture2D(zbuf,uv).r);}
 vec3 sampleAt(vec2 uv){return texture2D(colorTex,uv).rgb;}
 vec3 film(vec3 c){
   c=max(c,vec3(0.));
   return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);
 }
 void main(){
   vec3 col=sampleAt(v);
   float z=readZ(v);
   float occ=0.;
   vec3 glow=vec3(0.);
   float radius=clamp(.22/z,.001,.075);
   vec2 dir=vec2(.86,.5);
   for(int i=0;i<8;i++){
     float f=(float(i)+1.)/8.;
     vec2 d=dir*vec2(pixel.x/pixel.y,1.);
     vec2 off=d*(radius*f*f+pixel.y*1.4);
     float a=z-readZ(v+off),b=z-readZ(v-off);
     float r=z*length(off);
     occ+=max(0.,clamp(a/(r+.0001),-1.,1.)+clamp(b/(r+.0001),-1.,1.)-.13)
      *(1.-smoothstep(.15,1.3,max(a,b)));
     vec3 l=sampleAt(v+d*f*.045);
     glow+=max(vec3(0.),l-.79);
     dir=mat2(-.737,.676,-.676,-.737)*dir;
   }
   col*=max(.43,1.-.075*occ*(1.-smoothstep(25.,66.,z)));
   if(late>.01&&night<.5&&sunUV.z>0.){
    vec2 delta=sunUV.xy-v;
    float radius=length(delta*vec2(pixel.y/pixel.x,1.));
    float rays=0.;
    for(int j=0;j<19;j++){
      vec2 s=v+delta*(float(j)+.35)*.047;
      rays+=smoothstep(.9994,1.,texture2D(zbuf,clamp(s,.0,1.)).r);
    }
    col+=late*(1.-night)*vec3(1.,.47,.12)*(.035*rays+.078)*exp(-2.9*radius);
   }
   col+=glow*(.017+.012*late);
   col=mix(col,col*vec3(.78,.9,1.2),night);
   col=film(col*.84);
   col=mix(col,vec3(.018,.034,.047),.29*pow(max(0.,1.-dot(col,vec3(.3,.6,.1))),4.));
   col*=1.-.49*dot(v-.5,v-.5);
   float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
   gl_FragColor=vec4(pow(col,vec3(.4545))+.011*(grain-.5),1.);
 }`
})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),post))
let scale=1, lastReflection=-Infinity
const lastView=new T.Matrix4()
export function resize(s=scale){
 scale=s
 lastReflection=-Infinity
 target.samples=s<.9?0:maxSamples
 const a=innerWidth/innerHeight, r=min(1.6,devicePixelRatio,Math.sqrt(2140000/(innerWidth*innerHeight)))*scale
 const w=Math.max(2,Math.floor(innerWidth*r)),h=Math.max(2,Math.floor(innerHeight*r))
 camera.aspect=a;camera.fov=a<1?78:65;camera.updateProjectionMatrix()
 renderer.setSize(w,h,false);target.setSize(w,h)
 reflect.setSize(Math.ceil(w*.53),Math.ceil(h*.53));pixel.value.set(1/w,1/h)
}
const DAY={sun:[.91,.61,-.42],light:0xffe2af,li:4.84,hemi:0xdcecfe,hi:1.05,fill:.55,fog:0xdfd9c8,fd:.0091}
const GOLD={sun:[.89,.284,-.685],light:0xffb465,li:4.37,hemi:0xadb6f1,hi:.94,fill:.37,fog:0xf19a64,fd:.0105}
const NIGHT={sun:[-.45,.72,.5],light:0x8aa2e0,li:.95,hemi:0x3a4878,hi:.5,fill:.1,fog:0x182030,fd:.0115}
const RAIN={light:0x9aa4b0,hemi:0x8a929c,fog:0x7c838a}
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const ca=new T.Color(),cb=new T.Color(),cc=new T.Color()
const shade=(k,f,n,r)=>ca.set(DAY[k]).lerp(cb.set(GOLD[k]),f).lerp(cc.set(NIGHT[k]),n)
const tone=(k,f,n)=>DAY[k]+(GOLD[k]-DAY[k])*f+(NIGHT[k]-(DAY[k]+(GOLD[k]-DAY[k])*f))*n
const lastSun=new T.Vector3()
let lastHour=NaN,lastRain=NaN
export function daylight(hour,rain=0){
 if(Math.abs(hour-lastHour)<.005&&Math.abs(rain-lastRain)<.005)return
 lastHour=hour;lastRain=rain
 const {late:f,night:n}=phases(hour)
 late.value=f;night.value=n;wet.value=rain
 const day=new T.Vector3(...DAY.sun).normalize().lerp(new T.Vector3(...GOLD.sun).normalize(),f).normalize()
 sun.copy(day.lerp(new T.Vector3(...NIGHT.sun).normalize(),ease(.35,.65,n))).normalize()
 light.position.copy(sun).multiplyScalar(69).add(light.target.position)
 light.color.copy(shade('light',f,n)).lerp(cb.set(RAIN.light),rain*.6);light.intensity=tone('li',f,n)*(1-.62*rain)
 hemi.color.copy(shade('hemi',f,n)).lerp(cb.set(RAIN.hemi),rain*.5*(1-n));hemi.intensity=tone('hi',f,n)*(1-.2*rain)
 fill.intensity=tone('fill',f,n)
 scene.fog.color.copy(shade('fog',f,n)).lerp(cb.set(RAIN.fog).multiplyScalar(1-.85*n),rain*.75)
 scene.fog.density=tone('fd',f,n)+.007*rain
 lastReflection=-Infinity
 if(lastSun.distanceTo(sun)>.015||!lastSun.lengthSq()){lastSun.copy(sun);renderer.shadowMap.needsUpdate=true}
}
export function evening(on){daylight(on?17.5:11)}
export function follow(x,z){
 const near=Math.hypot(x+2,z+4)<26,tx=near?-2:Math.round(x/18)*18,tz=near?-4:Math.round(z/18)*18
 if(tx===light.target.position.x&&tz===light.target.position.z)return
 light.target.position.set(tx,0,tz)
 light.position.copy(sun).multiplyScalar(69).add(light.target.position)
 light.target.updateMatrixWorld()
 renderer.shadowMap.needsUpdate=true
}
export function invalidateReflection(){lastReflection=-Infinity}
export function draw(){
 camera.updateMatrixWorld()
 const s=sunUV.value.copy(sun).multiplyScalar(180).add(camera.position).project(camera)
 s.set(s.x*.5+.5,s.y*.5+.5,s.z<1?1:-1)
 const below=camera.position.y<surface-.02
 if(!below&&(!camera.matrixWorld.equals(lastView)||time.value-lastReflection>=1/15)){
  reflection()
  lastView.copy(camera.matrixWorld)
  lastReflection=time.value
 }
 const keptDensity=scene.fog.density
 if(below){
  keptFog.copy(scene.fog.color)
  scene.fog.color.copy(deepFog).multiplyScalar(1-.75*night.value);scene.fog.density=.1
  sky.visible=false;scene.background=deepBack.copy(scene.fog.color)
  light.intensity*=.3;hemi.intensity*=.7;light.castShadow=false
  underside.material.color.setHex(0x5fb4b4).multiplyScalar(1-.8*night.value)
  underside.visible=true
 }
 renderer.setRenderTarget(target);renderer.render(scene,camera)
 if(below){scene.fog.color.copy(keptFog);scene.fog.density=keptDensity;underside.visible=false;sky.visible=true;scene.background=null;light.intensity/=.3;hemi.intensity/=.7;light.castShadow=true}
 renderer.setRenderTarget(null);renderer.render(screen,ortho)
}
addEventListener('resize',()=>resize())
resize()
