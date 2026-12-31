import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { G, COMMON, NL } from "./shading.js";
import { P } from "./profile.js";
import { noise3 } from "./noise.js";
const VS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
const DEPTH = `uniform sampler2D tD; uniform vec2 uNF; uniform vec2 uV; float lin(vec2 u){ float d=textureLod(tD,u,0.).x; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } vec3 vpos(vec2 u){ float z=lin(u); return vec3((u*2.-1.)*uV*z,-z); } float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const mk = (fs, u) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: "varying vec2 vUv;\n" + fs, uniforms: u, depthTest: false, depthWrite: false }));
const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
class Post {
  constructor(r) {
    this.r = r;
    this.eye = new THREE.PerspectiveCamera();
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false });
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: P.msaa, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.ao = rt();
    this.ao2 = rt();
    this.mist = rt();
    this.mist2 = rt();
    this.hdr = rt();
    this.ldr = rt({ type: THREE.UnsignedByteType });
    this.blm = Array.from({ length: 6 }, () => rt());
    this.up = Array.from({ length: 5 }, () => rt());
    this.S = { tD: { value: this.main.depthTexture }, uNF: { value: new THREE.Vector2() }, uV: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uFull: { value: new THREE.Vector2() }, uIV: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uN3: { value: noise3() }, uNoise: G.uNoise };
    const S = this.S;
    this.pAO = mk(DEPTH + `uniform vec2 uRes; const float PI=3.14159265;
      void main(){ vec3 p=vpos(vUv); if(-p.z>60.){ gl_FragColor=vec4(1.,-p.z,0.,1.); return; } vec2 e=1./uRes;
        vec3 l=vpos(vUv-vec2(e.x,0.)),r=vpos(vUv+vec2(e.x,0.)),b=vpos(vUv-vec2(0.,e.y)),t=vpos(vUv+vec2(0.,e.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p; vec3 n=normalize(cross(dx,dy)), v=normalize(-p); p*=.997;
        float R=.85, sr=clamp(R*.5/(uV.y*-p.z),.004,.2), j=ign(gl_FragCoord.xy), j2=ign(gl_FragCoord.yx+17.3), vis=0.; float asp=uV.y/uV.x;
        for(int s=0;s<2;s++){ float ph=(float(s)+j)*PI*.5; vec2 d=vec2(cos(ph),sin(ph)); vec3 dv=vec3(d,0.), o=dv-v*dot(dv,v), ax=normalize(cross(o,v)), pn=n-ax*dot(n,ax); float pl=length(pn), sg=sign(dot(o,pn)), cn=clamp(dot(pn,v)/pl,0.,1.), na=sg*acos(cn);
          float h0=-1.,h1=-1.; for(int k=0;k<5;k++){ float q=(float(k)+j2)/5.; q=q*q+.02; vec2 f=d*q*sr*vec2(asp,1.); vec3 a=vpos(vUv+f)-p,c=vpos(vUv-f)-p; float la=length(a),lc=length(c); h0=max(h0,mix(-1.,dot(a/la,v),clamp(1.3-la*la/(R*R),0.,1.))); h1=max(h1,mix(-1.,dot(c/lc,v),clamp(1.3-lc*lc/(R*R),0.,1.))); }
          float a1=na+min(acos(clamp(h0,-1.,1.))-na,PI*.5), a0=na+max(-acos(clamp(h1,-1.,1.))-na,-PI*.5); vis+=pl*.25*((cn+2.*a0*sin(na)-cos(2.*a0-na))+(cn+2.*a1*sin(na)-cos(2.*a1-na))); }
        vis=clamp(vis*.5,0.,1.); gl_FragColor=vec4(pow(vis,1.35),-p.z,0.,1.); }`, S);
    const blur = (T, hdr) => mk(`uniform sampler2D tI,tZ; uniform vec2 uRes; float lin(vec2 u){ return textureLod(tZ,u,0.).g; } void main(){ float z=lin(vUv); vec4 s=vec4(0.); float w=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 u=vUv+vec2(x,y)/uRes; float d=lin(u); float k=exp(-float(x*x+y*y)*.16)*max(1.-abs(d-z)/(.04*z+.03),.0008); s+=textureLod(tI,u,0.)*k; w+=k; } gl_FragColor=s/w; }`, { ...S, tI: { value: T.texture }, tZ: { value: this.ao.texture } });
    this.bAO = blur(this.ao);
    this.bMist = blur(this.mist);
    this.pMist = mk("uniform mat4 uIV; uniform vec3 uCam; uniform highp sampler3D uN3; precision highp sampler3D; uniform float uClear,uMist;" + DEPTH + COMMON + `
      float dens(vec3 p, float far){ float h=max(p.y+1.45,0.); vec3 q=p*vec3(.055,.17,.055)+vec3(uTime*.008,0.,uTime*.013); float n=textureLod(uN3,q,0.).r*.55+textureLod(uN3,q*2.9+.3,0.).r*.45; float away=smoothstep(3.,13.,far); float side=smoothstep(1.2,3.,abs(p.x));
        float low=exp(-h/1.05)*(.35+.65*max(side,away))*smoothstep(.40,.72,n)*.40*(.18+.82*smoothstep(4.,14.,far)); float bank=smoothstep(.50,.78,n)*exp(-abs(p.y-1.8)/3.4)*away*.022; float base=(smoothstep(-5.8,-20.8,p.z)+.7*smoothstep(8.,20.,p.z))*smoothstep(1.5,8.,far)*exp(-max(p.y+.6-(n-.5)*7.,0.)/1.9)*smoothstep(.22,.70,n)*.15; return (low*(1.+1.6*uMist)+bank+base)*(1.-uClear*.97); }
      void main(){ float z=lin(vUv); vec3 vd=vec3((vUv*2.-1.)*uV,-1.); float len=length(vd), mx=min(z*len,46.); vec3 rd=(uIV*vec4(vd/len,0.)).xyz; float j=ign(gl_FragCoord.xy), T=1., pt=.6; vec3 L=vec3(0.); vec3 amb=fogTint(rd)*1.22+uFogT*.16;
        for(int i=0;i<${P.mist};i++){ float a=(float(i)+j+.5)/${P.mist}.; float t=.6+a*a*45.4; if(t>mx) t=mx; float dt=t-pt; vec3 p=uCam+rd*(pt+dt*.5); pt=t; if(dt<=0.) break; float d=dens(p,t)*dt; if(d>.0004){ vec3 s=amb; for(int k=0;k<${NL};k++){ vec3 q=uLP[k].xyz-p; s+=uLC[k]*13./(dot(q,q)+.35); } float o=1.-exp(-d); L+=T*o*mix(s,amb,1.-exp(-t*.02)); T*=1.-o; } if(t>=mx) break; }
        L+=airlight(uCam,rd,min(z*len,90.)); gl_FragColor=vec4(L,T); }`, { ...S, ...G });
    this.pComp = mk(DEPTH + COMMON + `uniform sampler2D tC,tA,tM; uniform vec2 uRes; uniform mat4 uIV; uniform vec3 uCam; uniform float uDbg;
      void main(){ vec3 c=textureLod(tC,vUv,0.).rgb; float z=lin(vUv); vec2 g=vUv*uRes-.5, f=fract(g), b=(floor(g)+.5)/uRes; float w=0.,ao=0.; vec4 m=vec4(0.);
        for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1), u=b+o/uRes; float k=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)+.01; float d=lin(u); k*=max(1.-abs(d-z)/(.06*z+.03),.002); ao+=textureLod(tA,u,0.).r*k; m+=textureLod(tM,u,0.)*k; w+=k; } ao/=w; m/=w;
        vec3 vd=vec3((vUv*2.-1.)*uV,-1.); float dist=z*length(vd); vec3 P=uCam+(uIV*vec4(vd*z,0.)).xyz; float T=z>150.?0.:exp(-fogTau(uCam.y,P.y,dist)); float lum=dot(c,vec3(.3,.6,.1)); float k=T*(1.-smoothstep(1.2,3.,lum)); vec3 aoc=mix(vec3(1.),mix(vec3(ao),vec3(ao*.96,ao*.99,min(ao*1.04,1.)),.6),k); c*=aoc; c=c*m.a+m.rgb;
        if(uDbg>1.5) c=m.rgb; else if(uDbg>.5) c=vec3(ao*ao); gl_FragColor=vec4(max(c,0.),1.); }`, { ...S, ...G, tC: { value: this.main.texture }, tA: { value: this.ao2.texture }, tM: { value: this.mist2.texture }, uDbg: { value: 0 } });
    this.pRush = mk(DEPTH + `uniform sampler2D tI; uniform mat4 uIV,uPrev; uniform vec3 uCam; uniform vec4 uKeep; uniform vec2 uRush;
      float kept(vec2 u){ vec2 q=(u-uKeep.xy)/uKeep.zw; return smoothstep(1.,.86,dot(q,q))*step(lin(u),uRush.y); }
      void main(){ float z=lin(vUv); vec3 P=uCam+(uIV*vec4(vec3((vUv*2.-1.)*uV,-1.)*z,0.)).xyz; vec4 h=uPrev*vec4(P,1.); vec2 v=(vUv-(h.xy/h.w*.5+.5))*uRush.x; float l=length(v); v*=min(1.,.05/max(l,1e-5))*(1.-kept(vUv)); vec3 s=textureLod(tI,vUv,0.).rgb; float w=1., j=ign(gl_FragCoord.xy);
        if(l>.0008) for(int i=0;i<10;i++){ vec2 u=vUv+v*((float(i)+j)/10.-.5); float k=1.-kept(u); s+=min(textureLod(tI,clamp(u,.001,.999),0.).rgb,vec3(20.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { ...S, tI: { value: this.hdr.texture }, uPrev: { value: new THREE.Matrix4() }, uKeep: { value: new THREE.Vector4(0.5, 0.45, 0.2, 0.4) }, uRush: { value: new THREE.Vector2(0, 6) } });
    this.rush = null;
    this.pDown = mk(`uniform sampler2D tI; uniform vec2 uE; uniform float uFirst; vec3 S(float x,float y){ vec3 c=textureLod(tI,vUv+vec2(x,y)*uE,0.).rgb; return min(c,vec3(30.)); } vec3 K(vec3 a,vec3 b,vec3 c,vec3 d){ vec3 m=(a+b+c+d)*.25; return uFirst>.5?m/(1.+dot(m,vec3(.2,.7,.1))*.25):m; }
      void main(){ vec3 a=S(-2.,2.),b=S(0.,2.),c=S(2.,2.),d=S(-2.,0.),e=S(0.,0.),f=S(2.,0.),g=S(-2.,-2.),h=S(0.,-2.),i=S(2.,-2.),j=S(-1.,1.),k=S(1.,1.),l=S(-1.,-1.),m=S(1.,-1.); gl_FragColor=vec4(K(j,k,l,m)*.5+(K(a,b,d,e)+K(b,c,e,f)+K(d,e,g,h)+K(e,f,h,i))*.125,1.); }`, { tI: { value: null }, uE: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.pUp = mk(`uniform sampler2D tI,tB; uniform vec2 uE; uniform float uK; void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=textureLod(tI,vUv+vec2(x,y)*uE,0.).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(mix(textureLod(tB,vUv,0.).rgb,s/16.,uK),1.); }`, { tI: { value: null }, tB: { value: null }, uE: { value: new THREE.Vector2() }, uK: { value: 0.62 } });
    this.pTone = mk(`uniform sampler2D tI,tB; uniform float uExp,uTime,uBloom,uClear; uniform vec2 uFull;
      const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
      const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859), O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
      vec3 film(vec3 c){ c=I*(R*c); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 a=c*c,b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232; float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.28)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*1.32; c=O*c; c=pow(max(c,0.),vec3(2.2)); return clamp(Q*c,0.,1.); }
      void main(){ vec2 q=vUv-.5; vec3 c=textureLod(tI,vUv,0.).rgb, b=textureLod(tB,vUv,0.).rgb; c=mix(c,b,uBloom); c*=uExp*mix(1.,mix(.42,.78,uClear),smoothstep(.22,.86,length(q*vec2(1.12,1.0)))); c=film(c); float l=dot(c,vec3(.3,.6,.1)); c*=mix(mix(vec3(.90,1.0,1.07),vec3(1.),uClear*.6),vec3(1.05,1.,.95),smoothstep(.02,.45,l)); c=pow(c,vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*.016; gl_FragColor=vec4(c,1.); }`, { tI: { value: this.hdr.texture }, tB: { value: this.up[0].texture }, uExp: { value: 1.25 }, uBloom: { value: 0.15 }, uClear: G.uClear, uTime: G.uTime, uFull: S.uFull });
    this.pSharp = mk(`uniform sampler2D tI; uniform vec2 uFull; void main(){ vec2 e=1./uFull; vec3 c=textureLod(tI,vUv,0.).rgb,a=textureLod(tI,vUv+vec2(e.x,0.),0.).rgb,b=textureLod(tI,vUv-vec2(e.x,0.),0.).rgb,d=textureLod(tI,vUv+vec2(0.,e.y),0.).rgb,f=textureLod(tI,vUv-vec2(0.,e.y),0.).rgb; vec3 mn=min(c,min(min(a,b),min(d,f))),mx=max(c,max(max(a,b),max(d,f))); vec3 k=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-4),0.,1.))*-.135; gl_FragColor=vec4(clamp((c+(a+b+d+f)*k)/(1.+4.*k),0.,1.),1.); }`, { tI: { value: this.ldr.texture }, uFull: S.uFull });
  }
  setSize(w, h) {
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.main.setSize(w, h);
    this.hdr.setSize(w, h);
    this.ldr.setSize(w, h);
    for (const t of [this.ao, this.ao2, this.mist, this.mist2]) t.setSize(hw, hh);
    this.S.uRes.value.set(hw, hh);
    this.S.uFull.value.set(w, h);
    this.blm.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
    this.up.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
  }
  stage(objects, like, target) {
    const s = Object.assign(new THREE.Scene(), like);
    for (let i = 0; i <= this.lit && like; i++) {
      const l = i ? new THREE.PointLight() : new THREE.DirectionalLight();
      l.castShadow = i <= this.shaded;
      s.add(l);
    }
    s.add(...objects);
    this.compile(s, target);
    s.remove(...objects);
  }
  warm(many, single, lit, shaded) {
    Object.assign(this, { lit, shaded, flat: new THREE.PlaneGeometry() });
    const white = new THREE.Color(1, 1, 1), sky = new THREE.Texture({ width: 768, height: 1024 }), fog = new THREE.Fog(0), two = { side: THREE.DoubleSide, map: many[0].map };
    const one = (m) => new THREE.Mesh(this.flat, m), row = (m) => {
      const o = new THREE.InstancedMesh(this.flat, m, 1);
      o.setColorAt(0, white);
      return o;
    };
    this.flat.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    sky.mapping = THREE.CubeUVReflectionMapping;
    this.air = { fog, environment: sky };
    this.stage([...many.map(row), ...single.map(one)], this.air);
    this.stage([row(this.depthOnly), one(this.depthOnly), new THREE.SkinnedMesh(this.flat, this.depthOnly)], { fog });
    for (const m of [new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, ...two }), new THREE.MeshDistanceMaterial(two)]) this.stage([row(m), new THREE.SkinnedMesh(this.flat, m)], {});
    this.stage([this.pAO, this.bAO, this.bMist, this.pMist, this.pComp, this.pRush, this.pDown, this.pUp, this.pTone].map((q) => one(q.material)));
    this.stage([one(this.pSharp.material)], void 0, null);
  }
  meet(body) {
    this.stage([body], this.air);
  }
  compile(scene, target = this.main) {
    this.r.setRenderTarget(target);
    this.r.compile(scene, this.eye);
    this.r.setRenderTarget(null);
  }
  async ready() {
    for (const p of [...this.r.info.programs]) {
      while (!p.isReady()) await new Promise((f) => setTimeout(f, 5));
      p.getUniforms();
    }
  }
  go(q, t) {
    this.r.setRenderTarget(t);
    q.render(this.r);
  }
  render(scene, cam) {
    const r = this.r, S = this.S;
    r.setRenderTarget(this.main);
    r.clear();
    if (P.pre && this.noPre && !(this.off && this.off.has("pre"))) {
      const shown = this.noPre.map((o) => o.visible);
      this.noPre.forEach((o) => o.visible = false);
      scene.overrideMaterial = this.depthOnly;
      r.render(scene, cam);
      scene.overrideMaterial = null;
      this.noPre.forEach((o, i) => o.visible = shown[i]);
    }
    r.render(scene, cam);
    S.uNF.value.set(cam.near, cam.far);
    const tf = Math.tan(cam.fov * Math.PI / 360);
    S.uV.value.set(tf * cam.aspect, tf);
    S.uIV.value.copy(cam.matrixWorld);
    S.uCam.value.copy(cam.position);
    const off = this.off || new Set();
    if (!off.has("ao")) {
      this.go(this.pAO, this.ao);
      this.go(this.bAO, this.ao2);
    }
    if (!off.has("mist")) {
      this.go(this.pMist, this.mist);
      this.go(this.bMist, this.mist2);
    }
    this.go(this.pComp, this.hdr);
    let src = this.hdr;
    if (this.rush && !off.has("rush")) {
      if (!this.fast) this.fast = rt();
      if (this.fast.width !== this.hdr.width || this.fast.height !== this.hdr.height) this.fast.setSize(this.hdr.width, this.hdr.height);
      const R = this.pRush.material.uniforms;
      R.uPrev.value.copy(this.rush.prev);
      R.uKeep.value.fromArray(this.rush.keep);
      R.uRush.value.set(this.rush.k, this.rush.near);
      this.go(this.pRush, this.fast);
      src = this.fast;
    }
    this.pTone.material.uniforms.tI.value = src.texture;
    const D = this.pDown.material.uniforms, U = this.pUp.material.uniforms;
    this.blm.forEach((t, i) => {
      D.tI.value = src.texture;
      D.uE.value.set(1 / src.width, 1 / src.height);
      D.uFirst.value = i ? 0 : 1;
      this.go(this.pDown, t);
      src = t;
    });
    for (let i = 4; i >= 0; i--) {
      U.tI.value = src.texture;
      U.uE.value.set(1 / src.width, 1 / src.height);
      U.tB.value = this.blm[i].texture;
      this.go(this.pUp, this.up[i]);
      src = this.up[i];
    }
    this.go(this.pTone, this.ldr);
    this.go(this.pSharp, null);
  }
}
export {
  Post
};
