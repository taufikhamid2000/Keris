let ac,out,hiss,surf,market,enabled=true
const rnd=(a,b)=>a+Math.random()*(b-a)
function pan(node,x,dest=out){
 const stereo=ac.createStereoPanner()
 stereo.pan.value=x
 node.connect(stereo);stereo.connect(dest)
}
function wash(freq,q,gain,position,rate,mod,dest){
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain()
 src.buffer=hiss;src.loop=true;src.playbackRate.value=rnd(.8,1.2)
 filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;vol.gain.value=gain
 src.connect(filter);filter.connect(vol);pan(vol,position,dest)
 const lfo=ac.createOscillator(),amp=ac.createGain()
 lfo.frequency.value=rate;amp.gain.value=mod
 lfo.connect(amp);amp.connect(vol.gain);lfo.start();src.start(0,rnd(0,4))
}
function chime(f0,f1,duration,v,position,delay,type='sine',dest=out){
 const start=ac.currentTime+delay,osc=ac.createOscillator(),vol=ac.createGain()
 osc.type=type;osc.frequency.setValueAtTime(f0,start);osc.frequency.exponentialRampToValueAtTime(f1,start+duration)
 vol.gain.setValueAtTime(0,start)
 vol.gain.linearRampToValueAtTime(v,start+Math.min(.026,duration*.15))
 vol.gain.exponentialRampToValueAtTime(.00001,start+duration)
 osc.connect(vol);pan(vol,position,dest);osc.start(start);osc.stop(start+duration)
}
function gull(){
 if(enabled&&!document.hidden){
  const p=rnd(-.89,.89),k=rnd(.77,1.25)
  for(let i=0;i<3;i++){
   let d=i*.24
   chime(1200*k,1750*k,.145,.015,p,d)
   chime(1680*k,1060*k,.264,.011,p,d+.085)
   chime(3290*k,2240*k,.15,.0023,p,d+.09)
  }
 }
 setTimeout(gull,rnd(4500,14300))
}
function port(){
 if(enabled&&!document.hidden){
  const p=rnd(-.65,.63)
  const f=[220,293.66,329.63,440,493.88][Math.floor(Math.random()*5)]
  for(let i=0;i<2;i++){
   chime(f,f*.995,2.18,.021,p,.33*i,'sine',market)
   chime(f*2.68,f*2.69,1.4,.009,p,.33*i,'sine',market)
   chime(f*4.14,f*4.13,.63,.004,p,.33*i,'sine',market)
  }
 }
 setTimeout(port,rnd(4200,9200))
}
export function sound(on=true){
 enabled=on
 if(!ac&&enabled){
  if(!window.AudioContext)return
  ac=new AudioContext()
  out=ac.createGain();out.connect(ac.destination);out.gain.value=0
  surf=ac.createGain();surf.connect(out)
  market=ac.createGain();market.connect(out)
  hiss=ac.createBuffer(1,ac.sampleRate*8,ac.sampleRate)
  let data=hiss.getChannelData(0)
  for(let j=0;j<data.length;j++)data[j]=rnd(-1,1)
  wash(164,.59,.182,.34,.127,.085,surf);wash(660,.66,.093,.87,.183,.051,surf)
  wash(1920,.41,.036,.65,.252,.026,surf);wash(3340,.62,.013,-.67,.27,.009,surf)
  wash(342,1.88,.084,-.72,.147,.036,market);wash(590,2.7,.046,.23,.233,.016,market)
  setTimeout(gull,1400);setTimeout(port,3400)
 }
 if(ac){
  if(enabled&&ac.state==='suspended')ac.resume().catch(()=>{})
  out.gain.setTargetAtTime(enabled&&!document.hidden?.69:0,ac.currentTime,.11)
 }
}
export function space(x){
 if(!ac||!enabled)return
 surf.gain.setTargetAtTime(Math.min(1.55,Math.max(.29,.78+x*.09)),ac.currentTime,.21)
 market.gain.setTargetAtTime(Math.min(1,Math.max(.16,.95-x*.071)),ac.currentTime,.25)
}
export function foot(side){
 if(!ac||!enabled)return
 const t=ac.currentTime,f=rnd(78,106)
 chime(f*1.8,f,.176,.124,side,0)
 chime(f*2.8,f*2.12,.12,.032,side,.024)
 const src=ac.createBufferSource(),v=ac.createGain(),filter=ac.createBiquadFilter()
 src.buffer=hiss;filter.type='lowpass';filter.frequency.value=rnd(480,1080)
 src.connect(filter);filter.connect(v);pan(v,side)
 v.gain.setValueAtTime(.23,t);v.gain.exponentialRampToValueAtTime(.0001,t+.14)
 src.start(t,rnd(0,6),.15)
}
document.addEventListener('visibilitychange',()=>{if(ac)sound(enabled)})
function noise(duration,volume,hz,end,position,delay=0){
 const start=ac.currentTime+delay,src=ac.createBufferSource(),v=ac.createGain(),filter=ac.createBiquadFilter()
 src.buffer=hiss;filter.type='lowpass'
 filter.frequency.setValueAtTime(hz,start);filter.frequency.exponentialRampToValueAtTime(end,start+duration)
 src.connect(filter);filter.connect(v);pan(v,position)
 v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime(volume,start+.012);v.gain.exponentialRampToValueAtTime(.0001,start+duration)
 src.start(start,rnd(0,4),duration)
}
export function plunge(){
 if(!ac||!enabled)return
 noise(.9,.32,5200,400,0);noise(.5,.18,1400,200,0,.08)
}
export function cluck(side=0){
 if(!ac||!enabled)return
 const p=Math.max(-.8,Math.min(.8,side*.2))
 for(let i=0;i<3;i++)chime(rnd(620,760),rnd(380,460),.11,.05,p,i*.13+rnd(0,.04),'triangle')
}

let raidBus
export function hushVolley(){
  if(raidBus){raidBus.disconnect();raidBus=null}
}
export function raidSound(id,variant){
  if(!ac||!enabled||document.hidden)return
  if(!raidBus){raidBus=ac.createGain();raidBus.connect(out)}
  const tone=(a,b,d,v,p,delay=0)=>chime(a,b,d,v,p,delay,'sine',raidBus)
  function burst(duration,volume,hz,end,position,delay=0){
    const src=ac.createBufferSource(),v=ac.createGain(),filter=ac.createBiquadFilter()
    const start=ac.currentTime+delay
    src.buffer=hiss;filter.type='lowpass'
    filter.frequency.setValueAtTime(hz,start)
    filter.frequency.exponentialRampToValueAtTime(end,start+duration)
    src.connect(filter);filter.connect(v);pan(v,position,raidBus)
    v.gain.setValueAtTime(0,start)
    v.gain.linearRampToValueAtTime(volume,start+.014)
    v.gain.exponentialRampToValueAtTime(.0001,start+duration)
    src.start(start,rnd(0,4),duration)
  }
  switch(id){
    case 'gun':
      tone(122,34,1.84,.37,.43)
      burst(2.7,.92,1100,78,.53)
      burst(1.7,.48,540,78,-.37,.31)
      break
    case 'splash':
      burst(2.8,.48,7200,600,.21)
      burst(1.9,.29,3400,800,-.25,.41)
      tone(135,48,.65,.19,.26)
      break
    case 'wood':
      burst(1.45,.86,4000,300,.12)
      tone(191,41,1.43,.39,-.17)
      for(let i=0;i<8;i++)burst(.36,.41,2000,720,rnd(-.8,.8),rnd(.12,.62))
      break
    case 'knock':
      if(variant==='quay'){
        tone(118,74,.24,.3,-.18)
        tone(236,150,.09,.1,-.18)
        burst(.11,.2,900,180,-.18)
        break
      }
      tone(329,201,.19,.23,.52)
      tone(611,443,.103,.14,.52)
      break
    case 'boat':
      burst(.48,.28,9700,1240,.32)
      tone(1560,970,.64,.091,.17)
      break
    case 'orders':
      burst(.54,.22,5400,1700,-.4)
      tone(482,482,.68,.18,0)
      break
  }
}
let rainGain
export function shower(level){
 if(!ac||!hiss)return
 if(!rainGain){
  rainGain=ac.createGain();rainGain.gain.value=0
  const src=ac.createBufferSource(),f=ac.createBiquadFilter()
  src.buffer=hiss;src.loop=true;f.type='highpass';f.frequency.value=900
  src.connect(f);f.connect(rainGain);rainGain.connect(out);src.start()
 }
 rainGain.gain.setTargetAtTime(enabled?level*.16:0,ac.currentTime,.4)
}
export function beduk(v=1){
 if(!ac||!enabled)return
 for(let i=0;i<6;i++){const d=i*(i<3?.62:.38);chime(86,48,.6,.3*v,0,d,'sine');chime(150,70,.18,.08*v,0,d,'triangle')}
}
export function azan(v=1){
 if(!ac||!enabled)return
 const tune=[392,440,392,349,392,466,440,392,349,392]
 tune.forEach((f,i)=>chime(f,f*(i%3?1:.985),1.1,.035*v,0,3+i*.95,'triangle'))
}
