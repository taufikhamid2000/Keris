import * as T from 'three'
import {scene,time,R} from './craft.js'

export const HOUR=120
const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function phases(hour){
  const h=((hour%24)+24)%24
  return {late:h<12?1-ease(5.5,7.5,h):ease(15.5,17.5,h),night:h<12?1-ease(4.6,6,h):ease(18.3,19.8,h)}
}
export const PHASES=[['Morning',7.5],['Daylight',11],['Golden hour',17.5],['Night',21]]

export function nextPhase(hour){
  const h=((hour%24)+24)%24
  const i=PHASES.findIndex(([,at])=>at>h+.01)
  return PHASES[i<0?0:i]
}
export function phaseName(hour){
  const h=((hour%24)+24)%24
  return h<5||h>=19.5?'Night':h<9?'Morning':h<15.5?'Daylight':'Golden hour'
}

export function newWeather(){return {rain:0,target:0,left:0}}
export function stepWeather(w,hours,random){
  if(w.left>0){w.left-=hours;if(w.left<=0)w.target=0}
  else if(random()<hours*.14){w.target=.55+random()*.45;w.left=.4+random()*.9}
  w.rain+=(w.target-w.rain)*Math.min(1,hours*4)
  if(w.rain<.002&&!w.target)w.rain=0
  return w
}
export function restUntil(hour){
  const h=((hour%24)+24)%24
  return h>=16||h<5?7:17.5
}

export function rainfall(){
  const n=2200,box=36,pos=new Float32Array(n*6),end=new Float32Array(n*2)
  for(let i=0;i<n;i++){
    const x=R(0,box),y=R(0,box),z=R(0,box)
    pos.set([x,y,z,x,y,z],i*6);end.set([0,1],i*2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('tail',new T.BufferAttribute(end,1))
  const level={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{clock:time,level},transparent:true,depthWrite:false,
    vertexShader:`attribute float tail;uniform float clock;varying float a;
    void main(){
      vec3 p=mod(position-vec3(clock*2.,clock*17.,clock*.8)-cameraPosition+18.,36.)+cameraPosition-18.;
      p+=vec3(.06,.55,.02)*tail;
      a=1.-smoothstep(8.,18.,distance(p,cameraPosition));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform float level;varying float a;void main(){gl_FragColor=vec4(.8,.84,.9,.32*a*level);}`
  })
  const lines=new T.LineSegments(geo,mat)
  lines.frustumCulled=false;lines.visible=false
  scene.add(lines)
  return rain=>{level.value=rain;lines.visible=rain>.01}
}
