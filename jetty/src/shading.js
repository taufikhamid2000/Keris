import * as THREE from "three";
import { HEAVE, ROLL, SLOPE } from "./swell.js";
const NL = 12;
const MOOR = 6;
const G = {
  uTime: { value: 0 },
  uNoise: { value: null },
  uMossT: { value: null },
  uWaterN: { value: null },
  uDetD: { value: null },
  uDetN: { value: null },
  uFogCamY: { value: 1.6 },
  uFogP: { value: new THREE.Vector4(0.05, 0.075, 1.5, -1.45) },
  uFogC: { value: new THREE.Color() },
  uFogE: { value: new THREE.Color() },
  uFogT: { value: new THREE.Color() },
  uFogL: { value: new THREE.Color() },
  uGlowDir: { value: new THREE.Vector3(0.1, 0.12, -1).normalize() },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 0.1)) },
  uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uBoxA: { value: [] },
  uBoxB: { value: [] },
  uReflOn: { value: 1 },
  uTL: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
  uLite: { value: 0 },
  uZero: { value: 0 },
  uClear: { value: 0 },
  uMist: { value: 0 },
  uWick: { value: 1 },
  uSky: { value: null },
  uSkyOn: { value: 0 },
  uSkyT: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.74, 0.54) },
  uSwell: { value: 0 },
  uDusk: { value: 0 },
  uFoam: { value: null },
  uWaterF: { value: null },
  uHull: { value: new THREE.Vector4(1e6, 0, 1, 0) },
  uMoor: { value: Array.from({ length: MOOR }, () => new THREE.Vector4(1e6, 0, 1, 0)) },
  uMoorS: { value: Array.from({ length: MOOR }, () => new THREE.Vector2(1, 1)) },
  uBedA: { value: null },
  uBedB: { value: null },
  uBedC: { value: null },
  uBedP: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uHeroA: { value: new THREE.Vector4(0, -50, 0, 0.17) },
  uHeroB: { value: new THREE.Vector4(0, -49, 0, 0) }
};
const NBOX = 5;
const COMMON = `
#ifndef FOG_K
#define FOG_K 1.
#endif
uniform float uTime, uFogCamY; uniform vec4 uFogP; uniform vec3 uFogC, uFogE, uFogT, uFogL, uGlowDir; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}];
float fogTau(float y0, float y1, float dist){
  float a=max((y0-uFogP.w)/uFogP.z,-.6), b=max((y1-uFogP.w)/uFogP.z,-.6), d=b-a, ea=exp(-a), eb=exp(-b);
  float m = abs(d)<.02 ? .5*(ea+eb) : (ea-eb)/d;
  return dist*(dist/(dist+6.))*(uFogP.x+uFogP.y*m);
}
vec3 fogTint(vec3 v){
  float g=max(dot(v,uGlowDir),0.); vec3 c=mix(uFogE,uFogC,.22*pow(g,2.)+.78*pow(g,9.));
  c=mix(c,uFogT*(.45+.55*g*g),smoothstep(.12,.75,v.y)); c+=uFogC*vec3(.375,.198,.101)*pow(g,46.); float bk=max(-dot(v.xz,uGlowDir.xz),0.); c+=uFogC*vec3(.24,.27,.30)*pow(bk,2.5); return mix(c,uFogL,smoothstep(.02,-.4,v.y)*.75);
}
vec3 airlight(vec3 ro, vec3 rd, float dist){
  vec3 s=vec3(0.); for(int i=0;i<${NL};i++){ vec3 q=ro-uLP[i].xyz; float b=dot(rd,q), h=1./sqrt(max(dot(q,q)-b*b,0.)+uLP[i].w); s+=uLC[i]*h*(atan((dist+b)*h)-atan(b*h))*exp(-.55/h); } return s;
}
vec3 airlight6(vec3 ro, vec3 rd, float dist){ vec3 s=vec3(0.); for(int i=0;i<6;i++){ vec3 q=ro-uLP[i].xyz; float b=dot(rd,q), h=1./sqrt(max(dot(q,q)-b*b,0.)+uLP[i].w); s+=uLC[i]*h*(atan((dist+b)*h)-atan(b*h))*exp(-.55/h); } return s; }
vec3 applyFog(vec3 col, vec3 P, vec3 ro, float lite){ vec3 d=P-ro; float l=length(d); vec3 rd=d/l; float T=exp(-fogTau(uFogCamY,P.y,l)*FOG_K); col=col*T+fogTint(rd)*(1.-T); if(lite>.5) col+=airlight6(ro,rd,l); return col; }
`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG
 varying vec3 vWPos;
#endif`;
C.fog_vertex = `#ifdef USE_FOG
 vec4 fw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 fw=instanceMatrix*fw;
 #endif
 vWPos=(modelMatrix*fw).xyz;
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vWPos;
 uniform sampler2D uNoise,uMossT,uWaterN,uDetD,uDetN; uniform float uReflOn,uLite,uClear,uWick; uniform int uZero; uniform vec4 uHeroA,uHeroB; uniform vec3 uTL[3]; uniform vec3 uBoxA[${NBOX}],uBoxB[${NBOX}];
${COMMON}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float shadeAt(vec3 p){ float o=1.; for(int i=0;i<${NBOX};i++){ vec3 d=max(uBoxA[i]-p,p-uBoxB[i]); float m=max(d.x,max(d.y,d.z)); o*=1.-(1.-SHADE_MIN)*(1.-smoothstep(-.7,.12,m)); } return o; }
float capShade(vec3 ro, vec3 rd, vec3 a, vec3 b, float r, float k, float tm){ vec3 ba=b-a, oa=ro-a; float od=dot(oa,rd), db=dot(rd,ba), bb=dot(ba,ba), ob=dot(oa,ba); vec2 t=vec2(-od*bb+db*ob,ob-od*db)/max(bb-db*db,1e-4); t.x=clamp(t.x,.0001,tm); t.y=clamp(t.y,0.,1.); float d=length(a+ba*t.y-ro-rd*t.x)-r; float s=clamp(k*d/t.x+.5,0.,1.); return s*s*(3.-2.*s); }
#endif`;
C.fog_fragment = `#ifdef USE_FOG
 gl_FragColor.rgb=applyFog(min(gl_FragColor.rgb,vec3(24.)),vWPos,cameraPosition,uLite);
#endif`;
C.lights_fragment_begin = C.lights_fragment_begin.replace("vec3 geometryPosition = - vViewPosition;", `vec3 geometryPosition = - vViewPosition;
#if defined( USE_FOG ) && ! defined( HERO )
	vec3 hA = ( viewMatrix * vec4( uHeroA.xyz, 1. ) ).xyz, hB = ( viewMatrix * vec4( uHeroB.xyz, 1. ) ).xyz; bool hOn = uHeroB.w > .5 && uLite < .5 && distance( vWPos.xz, uHeroA.xz ) < 6.;
#endif`).replace("getDirectionalLightInfo( directionalLight, directLight );", `getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_FOG ) && ! defined( HERO )
		if ( hOn ) directLight.color *= capShade( geometryPosition, directLight.direction, hA, hB, uHeroA.w, 3., 8. );
		#endif`);
const LAMP_START = C.lights_fragment_begin.indexOf("PointLight pointLight;"), LAMP_END = C.lights_fragment_begin.indexOf("#pragma unroll_loop_end", LAMP_START);
if (LAMP_START < 0 || LAMP_END < 0 || !C.shadowmap_pars_fragment.includes("float getPointShadow(")) throw new Error("three.js changed its light code");
C.lights_fragment_begin = C.lights_fragment_begin.slice(0, LAMP_START) + `PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	float lampS[ NUM_POINT_LIGHT_SHADOWS ];
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		lampS[ i ] = 1.;
		if ( uLite < .5 && receiveShadow && dot( geometryNormal, pointLights[ i ].position - geometryPosition ) > 0. ) lampS[ i ] = lampShadow( pointShadowMap[ i ], pointLightShadows[ i ], vPointShadowCoord[ i ].xyz );
	}
	#pragma unroll_loop_end
	#endif
	for ( int i = uZero; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0. ) {
			#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
			if ( i < NUM_POINT_LIGHT_SHADOWS ) directLight.color *= lampS[ i ];
			#endif
			#if defined( USE_FOG ) && ! defined( HERO )
			if ( hOn ) directLight.color *= capShade( geometryPosition, directLight.direction, hA, hB, uHeroA.w, 6., length( pointLight.position - geometryPosition ) );
			#endif
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}` + C.lights_fragment_begin.slice(LAMP_END + 23);
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace("float getPointShadow(", `#if NUM_POINT_LIGHT_SHADOWS > 0
	float lampShadow( sampler2D map, PointLightShadow s, vec3 v ) {
		float l = length( v );
		if ( l > s.shadowCameraFar || l < s.shadowCameraNear ) return 1.;
		float dp = ( l - s.shadowCameraNear ) / ( s.shadowCameraFar - s.shadowCameraNear ) + s.shadowBias, ty = 1. / ( s.shadowMapSize.y * 2. ), o = s.shadowRadius * ty, r = 0.;
		vec3 b = normalize( v );
		for ( int k = 0; k < 9; k ++ ) r += step( dp, unpackRGBAToDepth( textureLod( map, cubeToUV( b + ( k < 8 ? vec3( k & 1, ( k >> 1 ) & 1, k >> 2 ) * 2. - 1. : vec3( 0. ) ) * o, ty ), 0. ) ) );
		return mix( 1., r / 9., s.shadowIntensity );
	}
	#endif
	float getPointShadow(`);
const REFL_PARS = `
uniform sampler2D uReflT; uniform mat4 uReflM; uniform vec4 uReflP; uniform vec2 uReflR;
vec3 planar(vec3 wN, float rough){
  vec3 V=normalize(vWPos-cameraPosition); vec4 h=uReflM*vec4(vWPos.x,uReflP.w,vWPos.z,1.); vec2 uv=h.xy/h.w;
  vec2 F=normalize(V.xz), R=vec2(-F.y,F.x); float gz=abs(V.y);
  uv+=vec2(dot(wN.xz,R)*gz*uReflP.z, dot(wN.xz,F)*uReflP.y)*uReflP.x;
  float a=rough*rough, ry=a*uReflP.y, rx=a*uReflP.z*(gz+.05); float lod=clamp(log2(max(rx*uReflR.x*1.4,ry*uReflR.y*.22)),0.,6.);
  float j=ign(gl_FragCoord.xy); vec3 c=vec3(0.); float w=0.;
  for(int i=0;i<8;i++){ float t=(float(i)+j)*.25-1., g=exp(-1.6*t*t); vec2 q=uv+vec2(rx*sin(float(i)*2.4+j*6.28)*.6,ry*t); c+=textureLod(uReflT,clamp(q,.004,.996),lod).rgb*g; w+=g; }
  return c/w;
}`;
const SURF = {
  deck: `{
    vec3 gN=inverseTransformDirection(nonPerturbedNormal,viewMatrix); float up=smoothstep(.5,.9,gN.y); vec2 wp=vWPos.xz;
    vec4 a=texture2D(uNoise,wp*.13+.17), b=texture2D(uNoise,wp*vec2(.9,.33)), c=texture2D(uNoise,wp*.031);
    vec2 gp=wp.x<-1.3?wp.yx:wp; vec4 gr=texture2D(uNoise,gp*vec2(1.3,13.)); float gd=texture2D(uNoise,gp*vec2(1.3,13.)+vec2(0.,.018)).r-gr.r; float fine=gr.r*.55+gr.g*.45; vec2 duv=vec2(gp.y*1.25,gp.x*.95)+vColor.rg*vec2(17.3,9.1); float dl=dot(texture2D(uDetD,duv).rgb,vec3(.33))*8.; vec3 dn=texture2D(uDetN,duv).xyz*2.-1.; diffuseColor.rgb*=(.7+.6*fine)*mix(1.,clamp(dl*dl*1.05,.06,2.1),.9); float lum=dot(diffuseColor.rgb,vec3(.33)); cav=smoothstep(.012,.075,lum)*smoothstep(.35,1.0,dl); float ax=abs(wp.x), edge=smoothstep(.62,1.15,ax)*(1.-.7*smoothstep(1.2,1.5,ax));
    float pud=smoothstep(.49,.585,a.r*.55+b.g*.30+(1.-smoothstep(.02,.14,lum))*.15+.06*(1.-edge))*up;
    float moss=smoothstep(.42,.60,a.b*.45+b.r*.3+c.g*.25+edge*.16-.05)*(.25+.75*edge)*smoothstep(-.2,.4,gN.y);
    vec3 mc=texture2D(uMossT,wp*.8).rgb*vec3(.72,.66,.52); float mm=moss*(.35+.65*smoothstep(.12,.45,mc.g+lum));
    float wet=.55+.45*smoothstep(.3,.6,b.b);
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.05,.98,.90),diffuseColor.rgb*vec3(.64,.59,.55),wet);
    diffuseColor.rgb=mix(diffuseColor.rgb,mc,mm*.8); diffuseColor.rgb*=mix(1.,.62,pud);
    roughnessFactor=mix(roughnessFactor,roughnessFactor*.42+.06,wet*up); roughnessFactor=mix(roughnessFactor,.62,mm*.85); roughnessFactor=mix(roughnessFactor,.045,pud*(1.-mm*.6)); cav=mix(cav,1.,pud*.55);
    vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(normal+(viewMatrix*vec4(wp.x<-1.3?gd:0.,0.,wp.x<-1.3?0.:gd,0.)).xyz*.4*up+(viewMatrix*vec4(wp.x<-1.3?dn.x:dn.y,0.,wp.x<-1.3?dn.y:dn.x,0.)).xyz*1.35*up); roughnessFactor*=.72+.56*gr.b; normal=normalize(mix(normal,normalize(mix(nonPerturbedNormal,upV,.6)),pud*.95*(1.-mm*.6)));
    reflRough=roughnessFactor; roughnessFactor=max(roughnessFactor,.34); reflW=up*(1.-mm*.7);
  }`,
  prop: `{
    vec3 gN=inverseTransformDirection(nonPerturbedNormal,viewMatrix); vec4 a=texture2D(uNoise,vWPos.xz*.6+vWPos.y*.45); float base=vWPos.x<-1.3?.14:0.;
    float low=1.-smoothstep(0.,.26,vWPos.y-base); 
 if(uWood>0.){ vec2 duv=vMapUv*uWood; float dl=dot(texture2D(uDetD,duv).rgb,vec3(.33))*8.; vec3 dn=texture2D(uDetN,duv).xyz*2.-1.; diffuseColor.rgb*=mix(1.,clamp(dl,.2,1.8),.6); normal=normalize(normal+(tbn[0]*dn.x+tbn[1]*dn.y)*.6); }
 float pl=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb=mix(vec3(pl),diffuseColor.rgb,.72)*clamp(.45+pl*3.4,.45,1.35); diffuseColor.rgb*=mix(1.,.36,low*low)*mix(.5,1.1,a.g)*vec3(.78,.76,.74);
    float w=smoothstep(.35,.7,a.r)*(.35+.65*smoothstep(.3,.9,gN.y)); diffuseColor.rgb*=mix(1.,.68,w); roughnessFactor=mix(roughnessFactor,roughnessFactor*.5+.05,w);
  }`,
  pole: `{
    vec3 gN=inverseTransformDirection(nonPerturbedNormal,viewMatrix); vec4 a=texture2D(uNoise,vWPos.xy*.35+vWPos.z*.21), b=texture2D(uNoise,vWPos.zy*.8+vWPos.x*.3);
    float tide=1.-smoothstep(-1.1,-.35,vWPos.y); float moss=smoothstep(.55,.75,a.r*.6+b.g*.4+tide*.25)*(.35+.65*smoothstep(-.2,.6,gN.y+tide));
    vec3 mc=texture2D(uMossT,vWPos.xy*.9+vWPos.z*.7).rgb*vec3(.40,.38,.30); diffuseColor.rgb*=vec3(.66,.62,.58)*mix(1.,.45,tide)*mix(.75,1.1,b.r); diffuseColor.rgb=mix(diffuseColor.rgb,mc,moss*.75);
    roughnessFactor=mix(roughnessFactor*.72,.3,tide); roughnessFactor=mix(roughnessFactor,.7,moss*.7);
  }`,
  ship: `{ float l=dot(diffuseColor.rgb,vec3(.33)); float k=clamp(pow(l/.055,1.7),.10,4.5); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.5)/max(l,.004)*.034*k*vec3(1.,.93,.84); roughnessFactor=max(roughnessFactor,.72); }`,
  sail: `{ float l=dot(diffuseColor.rgb,vec3(.33)); vec4 a=texture2D(uNoise,vWPos.xy*.09); diffuseColor.rgb=vec3(l)*mix(vec3(.12,.10,.08),vec3(.26,.22,.17),a.r); }`,
  cloth: `{ vec4 a=texture2D(uNoise,vWPos.xz*1.3+vWPos.y*.8), b=texture2D(uNoise,vWPos.xz*.45+.3); float low=1.-smoothstep(0.,.10,vWPos.y-(vWPos.x<-1.3?.14:0.)); float cl=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb=mix(vec3(cl),diffuseColor.rgb,.22)*vec3(.66,.61,.54); diffuseColor.rgb*=mix(.62,1.12,a.g)*mix(vec3(1.),vec3(.52,.48,.42),smoothstep(.45,.75,b.r)*.7+low*.4); roughnessFactor=.93; }`,
  hero: `{ vec4 a=texture2D(uNoise,vWPos.xz*.7+vWPos.y*.9); diffuseColor.rgb*=mix(.72,1.1,a.g); }`,
  leaf: `{ vec4 a=texture2D(uNoise,vWPos.xz*.9); diffuseColor.rgb*=mix(vec3(.75,.80,.55),vec3(1.25,1.2,.8),a.g); roughnessFactor=.42; }`,
  thatch: `{ vec4 a=texture2D(uNoise,vWPos.xz*.35); diffuseColor.rgb*=mix(vec3(.60,.54,.45),vec3(1.15,1.02,.82),a.g); roughnessFactor=.5+.35*a.b; }`,
  wall: `{ vec4 a=texture2D(uNoise,vWPos.zy*.22+vWPos.x*.27), b=texture2D(uNoise,vWPos.xy*.7+vWPos.z*.6); float low=1.-smoothstep(.1,1.1,vWPos.y); float d=clamp(smoothstep(.35,.7,a.r*.6+b.g*.4)*.55+low*.55,0.,.9); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.55,.46),diffuseColor.rgb*vec3(.17,.17,.14),d); roughnessFactor=mix(roughnessFactor,.45,d*.6); }`,
  pamor: `{ vec2 q=vPam; vec4 w=texture2D(uNoise,q*vec2(.30,.16)+.4); vec2 k=q*vec2(.42,.17)+(w.rg-.5)*.16; float f=texture2D(uNoise,k).r*.8+texture2D(uNoise,q*vec2(1.7,.6)+.3).g*.2, r=abs(fract(f*17.)*2.-1.), edge=vColor.r, m=smoothstep(.46,.74,r)*(1.-edge);
    float e=.01, fx=texture2D(uNoise,k+vec2(e,0.)).r, fy=texture2D(uNoise,k+vec2(0.,e)).r, f0=texture2D(uNoise,k).r; vec2 g=vec2(fx-f0,fy-f0)*sign(fract(f*17.)-.5)*smoothstep(.3,.6,r)*(1.-smoothstep(.6,.9,r)); normal=normalize(normal+(viewMatrix*vec4(g,0.,0.)).xyz*5.*(1.-edge));
    diffuseColor.rgb=mix(mix(vec3(.17,.17,.185),vec3(.66,.65,.62),m),vec3(.60,.60,.60),edge); roughnessFactor=mix(mix(.5,.3,m),.26,edge); }`,
  plant: `{
    float veil=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))); if(distance(vWPos,cameraPosition)<.75+.8*veil) discard; float kind=floor(vUv.y*.1),
    away=0.; { vec3 ca=uHeroB.xyz-vec3(0.,.55,0.)-cameraPosition; float t=clamp(dot(vWPos-cameraPosition,ca)/max(dot(ca,ca),.01),0.,1.); away=t<.88&&uHeroB.w>.5&&dot(ca,ca)<60.?length(vWPos-cameraPosition-ca*t):9.; } if(kind!=2.&&away<.28+.42*veil) discard; float along=vUv.y-kind*10., ac=abs(vUv.x); vec4 a=texture2D(uNoise,vWPos.xz*.17+vWPos.y*.11);
    diffuseColor.rgb*=mix(vec3(.82,.86,.72),vec3(1.2,1.12,.95),a.g);
    if(kind==1.){ float q=along*uVein+ac*.9, w=fwidth(q), v=abs(fract(q)-.5)*2., soft=1.-smoothstep(.3,.9,w), rib=1.-smoothstep(.035,.075,ac); diffuseColor.rgb*=1.+(v-.5)*.2*soft; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.42,.13),rib*.7); normal=normalize(normal+(viewMatrix*vec4(0.,(fract(q)-.5)*.5*soft,0.,0.)).xyz); roughnessFactor=.4; }
    else if(kind==2.){ normal=normalize(vNormal); roughnessFactor=.85; }
    else if(kind==3.){ roughnessFactor=.85; diffuseColor.rgb*=.52+.62*texture2D(uNoise,vec2(vUv.x*2.+along*.3,vWPos.y*.42)).r+.34*texture2D(uNoise,vec2(vUv.x*6.,vWPos.y*1.1)).g; }
    else roughnessFactor=.5;
    if(kind!=2.&&kind!=3.&&!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.05,1.15,.72),.2);
  }`,
  rope: `{ vec4 a=texture2D(uNoise,vWPos.xz*.7+vWPos.y*.6); diffuseColor.rgb*=mix(vec3(.30,.27,.23),vec3(.62,.56,.46),a.g); }`,
  water: `{
    vec2 p=vWPos.xz; float t=uTime, dist=length(vWPos-cameraPosition); vec2 n=(texture2D(uWaterN,p*.11+vec2(.006,.011)*t).xy-.502)*1.3+(texture2D(uWaterN,p.yx*.31+vec2(-.013,.009)*t).xy-.502)*.9+(texture2D(uWaterN,p*.035-vec2(.003,.002)*t).xy-.502)*1.4;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.062,.072),uClear); n*=1.0/(1.+dist*.03); vec3 wN=normalize(vec3(-n.x,1.,-n.y)); normal=normalize((viewMatrix*vec4(wN,0.)).xyz); reflRough=.14; roughnessFactor=.6; reflW=1.;
  }`
};
SURF.sea = `{
  vec2 p=vWPos.xz; if(inHull(p)) discard; float t=uTime, dist=length(vWPos-cameraPosition), low=uSwell; vec2 n=(texture2D(uWaterF,p*.11+vec2(.006,.011)*t).xy-.502)*1.3+(texture2D(uWaterF,p.yx*.31+vec2(-.013,.009)*t).xy-.502)*.9+(texture2D(uWaterF,p*.035-vec2(.003,.002)*t).xy-.502)*1.4;
  vec2 bed=bedAt(p); float mud=bed.y, foam=0., thin=1., web=0.; vec3 deep=mix(mix(vec3(.010,.017,.019),vec3(.010,.062,.072),uClear),mix(vec3(.015,.016,.010),vec3(.052,.054,.026),uClear),mud), body=deep; vec2 fine=n; n*=1./(1.+dist*.03);
  if(low>0.){
    float D=-1.45-bed.x, d=vWPos.y-bed.x; n+=slope(p)*calmAt(p,D)*(1.-mud)+vCrest; deep=mix(deep,mix(vec3(.010,.017,.019),vec3(.008,.056,.072),uClear),low*(1.-mud)); body=deep;
    if(D<3.2){
      float see=max(d,0.)+max(D-1.6,0.)*3.5; vec3 a=exp(-see*mix(vec3(2.5,.60,.70),vec3(3.,2.7,3.6),mud)), sand=mix(vec3(.070,.060,.048),mix(vec3(.42,.36,.255),vec3(.23,.18,.115),mud),uClear); vec2 q=p*.27+n*.05;
      float ca=min(texture2D(uFoam,q+vec2(.019,.012)*t).r,texture2D(uFoam,q.yx*1.31-vec2(.016,.021)*t).r); sand*=.92+2.2*ca*uClear*(1.-mud*.8)*exp(-d*.9)*smoothstep(.04,.35,d)*(1.-smoothstep(18.,60.,dist));
      body=mix(deep,sand*a+deep*(1.-a.g)*1.1,low); thin=smoothstep(-.01,.16,d);
      if(D<1.9){
        vec3 r=roll(p,D); float f=r.x; vec4 z=texture2D(uNoise,p*.57); vec2 w=p+(texture2D(uNoise,p*.16).rg-.5)*2.2+(z.rg-.5)*.7;
        vec4 L=texture2D(uFoam,w*.21+n*.05+vec2(.004,.007)*t), M=texture2D(uFoam,w*.63+.4); web=clamp(L.r*.5+M.g*.45+M.b*.25+(z.b-.5)*.9,0.,1.); float age=f*1.05;
        foam=r.y*max(smoothstep(.13,.02,f)*(.62+.6*web),smoothstep(age-.05,age+.42,web+.1)*(1.-f)*1.05);
        foam=max(foam,smoothstep(.10,.015,d+(web-.5)*.09)*(.5+.5*r.z));
        foam=max(foam,smoothstep(.55,1.,web)*smoothstep(1.3,.2,D)*.3)*smoothstep(-.03,.012,d)*low*(1.-mud*.85); foam=min(foam,1.);
      }
    }
  }
  if(uDusk>0.) body=mix(body,vec3(dot(body,vec3(.3,.5,.2)))*vec3(.92,.96,1.05),.6*uDusk)*(1.-.35*uDusk);
  diffuseColor.rgb=mix(body,mix(vec3(.26,.28,.29),vec3(.70,.72,.70),uClear)*(.72+.36*web),foam); vec3 wN=normalize(vec3(-n.x,1.,-n.y)); normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
  seaN=normalize((viewMatrix*vec4(normalize(vec3(-n.x-fine.y*.16,1.,-n.y-fine.x*.16)),0.)).xyz); seaU=normalize((viewMatrix*vec4(normalize(mix(vec3(0.,1.,0.),wN,1.-low*.72)),0.)).xyz); seaK=low*(1.-foam)*(1.-mud*.6); seaW=mix(230.,34.,smoothstep(6.,240.,dist));
  reflRough=.14+foam*.5; roughnessFactor=mix(.6,1.,foam); reflW=(1.-foam*.9)*mix(1.,mix(.4,1.,thin),low);
}`;
SURF.wake = `{
  vec2 p=vWPos.xz; if(inHull(p)) discard; float x=abs(vFoam.x), wd=vWide, a=vFoam.z, t=vFoam.w; vec4 z=texture2D(uNoise,p*.57); vec2 w=p+(texture2D(uNoise,p*.21).rg-.5)*1.4+(z.rg-.5)*.5;
  vec4 L=texture2D(uFoam,w*.37), M=texture2D(uFoam,w*1.07+.4); float web=clamp(L.r*.45+M.g*.5+M.b*.3+(z.b-.5)*1.1,0.,1.);
  float side=sign(vFoam.x), gap=smoothstep(.42,.60,texture2D(uNoise,vec2(vFoam.y*.19+side*.23,side*.31)).g*.65+texture2D(uNoise,p*.41).r*.35);
  float off=wd*.9-x+(z.g-.5)*.3, arm=smoothstep(-.05,.02,off)*smoothstep(.16+wd*.10,.02,off)*gap*exp(-t*.30), core=smoothstep(.36+t*.10,.04,x)*exp(-t*.48);
  float foam=a*max(arm*smoothstep(.18,.72,web+arm*.3)*.85,core*smoothstep(.62-core*.35,1.05-core*.35,web+core*.2))*smoothstep(0.,.25,t+.08);
  diffuseColor=vec4(vec3(mix(.30,.72,uClear))*(.75+.3*web),clamp(foam,0.,.9)*uSwell); roughnessFactor=1.;
}`;
SURF.river = SURF.water.replace("diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.062,.072),uClear);", "diffuseColor.rgb=mix(mix(vec3(.015,.016,.010),vec3(.052,.054,.026),uClear),mix(vec3(.01,.017,.019),vec3(.010,.062,.072),uClear),vColor.r);");
const THROUGH = `uniform float uVein;
void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  float g=saturate(-dot(geometryNormal,directLight.direction)); vec3 c=material.diffuseColor; reflectedLight.directDiffuse+=directLight.color*g*c*vec3(.92,1.12,.32)*.2;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
const INHULL = `uniform vec4 uHull, uMoor[${MOOR}]; uniform vec2 uMoorS[${MOOR}]; bool moored(vec2 p){ for(int i=0;i<${MOOR};i++){ vec2 d=p-uMoor[i].xy; if(abs(d.x)+abs(d.y)>9.) continue; vec2 q=vec2(d.x*uMoor[i].z-d.y*uMoor[i].w,d.x*uMoor[i].w+d.y*uMoor[i].z); float s=abs(q.y)/uMoorS[i].y; if(s<1.&&abs(q.x)<uMoorS[i].x*(1.-pow(s,2.4))) return true; } return false; }
bool inHull(vec2 p){ if(moored(p)) return true; vec2 d=p-uHull.xy, q=vec2(d.x*uHull.z-d.y*uHull.w,d.x*uHull.w+d.y*uHull.z); float s=abs(q.y)/2.14; return s<1.&&abs(q.x)<.53*(1.-pow(s,2.35)); }`;
const DUSK = `
vec3 senja(vec3 d, vec3 t){ float s=max(dot(d,uSunDir),0.), L=dot(t,vec3(.3,.6,.1)); vec2 u=vec2(atan(d.x,-d.z)/6.28318+uSkyT,acos(clamp(max(d.y,.004),-1.,1.))/3.14159/.5195); vec3 m=vec3(0.);
 for(int i=0;i<8;i++){ float a=float(i)*.7854, r=i%2==0?.0022:.0046; m+=textureLod(uSky,u+vec2(cos(a)*.6,sin(a)*1.4)*r,0.).rgb; } m=pow(m*.125,vec3(2.2)); m=m/(1.-m*.985);
 float k=smoothstep(.56,1.,m.r/max(m.b,.001))*smoothstep(.015,.11,d.y); L=mix(L,dot(m,vec3(.3,.6,.1)),.55);
 vec3 c=fogTint(normalize(vec3(d.x,max(d.y,0.),d.z))); c=mix(c,vec3(.115,.15,.33)+uFogC*vec3(.16,.10,.10)*s,smoothstep(.07,.62,d.y)*.85); c+=uFogC*(vec3(.30,.20,.10)*pow(s,5.)+vec3(.75,.62,.42)*pow(s,48.)+vec3(2.4,2.2,1.9)*pow(s,800.));
 vec3 lit=mix(vec3(.84,.37,.31),vec3(3.3,1.42,.42),pow(s,2.2)), dark=mix(vec3(.17,.14,.25),vec3(.46,.19,.17),s);
 c=mix(c,mix(dark,lit,smoothstep(.2,1.5,L)),k*.9); return c+vec3(52.,25.,8.)*smoothstep(.99965,.99985,dot(d,uSunDir)); }
`;
const RIDGES = (n) => `
vec3 ridges(vec3 d, vec3 c){ float az=atan(d.x,-d.z), land=smoothstep(1.7,1.05,abs(az)); if(land<=0.||d.y>.2) return c;
 vec3 haze=fogTint(normalize(vec3(d.x,.02,d.z)))*vec3(.84,.8,.9), dim=haze*vec3(.36,.35,.58);
 for(int i=0;i<${n};i++){ float k=float(i), h=land*(.118-.026*k)*(.34+.9*textureLod(uNoise,vec2(az*(.3+.11*k)+.23*k,.17+.31*k),2.).r), e=.0012;
  c=mix(c,mix(haze,dim,(.24+.2*k)*(.5+.5*smoothstep(0.,h,d.y))),smoothstep(h+e,h-e,d.y)*(.8+.1*k)); } return c; }`;
const GLINT = `uniform sampler2D uFoam,uWaterF; varying vec2 vCrest; uniform float uDusk; vec3 seaN=vec3(0.), seaU=vec3(0.); float seaK=0., seaW=200.;${INHULL}${HEAVE}${SLOPE}${ROLL((uv) => `texture2D(uNoise,${uv})`)}
void RE_Direct_Sea(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,geometryPosition,seaU,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  if(seaK>0.){ vec3 h=normalize(directLight.direction+geometryViewDir); float c=saturate(dot(seaN,h)), f=.02+.98*pow(1.-saturate(dot(geometryViewDir,h)),5.), a=(seaW+2.)*.04*pow(c,seaW)+seaW*.5*pow(c,seaW*9.); reflectedLight.directSpecular+=directLight.color*min(f*a,6.)*seaK; }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Sea
`;
const SWAY = `vec3 pAt=(modelMatrix*
#ifdef USE_INSTANCING
 instanceMatrix*
#endif
 vec4(transformed,1.)).xyz; float pH=dot(pAt.xz,vec2(.31,.23)), pG=.35+.65*smoothstep(-.4,1.,sin(uTime*.37+pH*.4)+.5*sin(uTime*.23-pH*.7)), pF=color.a*color.a;
 vec3 pW=vec3(sin(uTime*1.25+pH)+.4*sin(uTime*2.7+pH*2.1),0.,cos(uTime*1.05+pH*1.3)*.7)*pG*.085*pF; pW.y=-.35*abs(pW.x)+sin(uTime*5.3+pAt.x*4.+pAt.z*5.+pAt.y*3.)*.006*pG*pF;
#ifdef USE_INSTANCING
 pW=transpose(mat3(instanceMatrix))*pW;
#endif
 transformed+=pW;`;
export function plant(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 });
  m.defines = { ...m.defines, USE_UV: "" };
  m.name = "plant";
  const p = patch(m, "plant", { shade: o.shade ?? 0.3, vertPars: "uniform float uTime;", vert: SWAY, extra: "reflectedLight.indirectSpecular*=.45;" }), f = p.onBeforeCompile, vein = { value: o.vein ?? 14 };
  p.onBeforeCompile = (s, r) => {
    f(s, r);
    s.uniforms.uVein = vein;
  };
  return p;
}
const SHARED = ["prop", "pole", "rope", "thatch", "wall", "cloth", "ship", "sail", "leaf"];
const ANY = SHARED.map((k, i) => `if(uKind==${i}) ${SURF[k]}`).join(" else ");
const GLOW = `if(uKind==${SHARED.indexOf("thatch")}){ vec3 tr=vec3(0.); for(int k=0;k<3;k++){ vec3 q=uTL[k]-vWPos; tr+=1./(dot(q,q)+.25); } totalEmissiveRadiance+=diffuseColor.rgb*tr*vec3(1.,.5,.17)*.42*uWick; } totalEmissiveRadiance+=diffuseColor.rgb*uGlow;`;
function patch(m, kind, o = {}) {
  m.fog = true;
  const refl = o.mirror, own = !SHARED.includes(kind) || !!o.vert;
  const mine = { uKind: { value: SHARED.indexOf(kind) }, uShade: { value: o.shade ?? 0.22 }, uFogK: { value: o.fogK ?? 1 }, uWood: { value: o.wood ?? 0 }, uGlow: { value: new THREE.Vector3(...o.glow ?? [0, 0, 0]) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, refl ? refl.uniforms : {}, mine);
    let f = s.fragmentShader;
    f = f.replace("#include <common>", `#include <common>
#define SHADE_MIN uShade
#define FOG_K uFogK
uniform int uKind; uniform float uShade,uFogK,uWood; uniform vec3 uGlow;
${o.hero ? "#define HERO" : ""}`);
    if (kind === "sea") f = f.replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + GLINT);
    if (kind === "plant") f = f.replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + THROUGH);
    f = f.replace("#include <fog_pars_fragment>", "#include <fog_pars_fragment>" + (refl ? REFL_PARS : ""));
    f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n float reflRough=roughnessFactor, reflW=0., cav=1.;\n" + (own ? SURF[kind] || "" : ANY));
    if (refl) f = f.replace("#include <lights_fragment_maps>", `#if defined(RE_IndirectDiffuse)
 iblIrradiance+=getIBLIrradiance(geometryNormal);
#endif
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
 { vec3 ir=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness); if(uReflOn>.5&&reflW>0.){ vec3 wN=inverseTransformDirection(normal,viewMatrix); ir=mix(ir,planar(wN,reflRough)*mix(.12,1.45,cav),reflW); } radiance+=ir; }
#endif${kind === "sea" ? "\n material.roughness=mix(material.roughness,mix(.40,.17,uDusk),seaK);" : ""}`);
    const amb = refl ? "float sh=shadeAt(vWPos)*(1.-.62*uHeroB.w*exp(-12.*dot(vWPos.xz-uHeroA.xz,vWPos.xz-uHeroA.xz))*smoothstep(.45,.05,abs(vWPos.y-uHeroA.y+.16))); reflectedLight.indirectDiffuse*=sh; reflectedLight.indirectSpecular*=mix(sh,1.,uReflOn*reflW); reflectedLight.directSpecular*=mix(.06,.62,cav*cav);" : "float sh=shadeAt(vWPos); reflectedLight.indirectDiffuse*=sh; reflectedLight.indirectSpecular*=sh;";
    f = f.replace("#include <aomap_fragment>", "#include <aomap_fragment>\n" + amb + (own ? o.extra || "" : GLOW));
    if (o.fragPars) f = f.replace("void main() {", o.fragPars + "\nvoid main() {");
    s.fragmentShader = f;
    if (o.vertPars) s.vertexShader = s.vertexShader.replace("void main() {", o.vertPars + "\nvoid main() {");
    if (o.vert) s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + o.vert);
  };
  m.customProgramCacheKey = () => own ? kind + (o.hero ? "H" : "") + (o.extra || "") + (o.vert || "") : "shared";
  return m;
}
class Mirror {
  constructor(y, wide) {
    this.y = y;
    this.wide = wide;
    this.cam = new THREE.PerspectiveCamera();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.uniforms = { uReflT: { value: this.rt.texture }, uReflM: { value: new THREE.Matrix4() }, uReflP: { value: new THREE.Vector4() }, uReflR: { value: new THREE.Vector2() } };
    this.bend = 0.6;
  }
  setSize(w, h) {
    this.rt.setSize(w, h);
    this.uniforms.uReflR.value.set(w, h);
  }
  render(r, scene, cam, hide) {
    const v = this.cam, y = this.y;
    const d = cam.getWorldDirection(new THREE.Vector3());
    v.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
    v.up.set(0, -1, 0);
    v.lookAt(v.position.x + d.x, v.position.y - d.y, v.position.z + d.z);
    v.near = cam.near;
    v.far = cam.far;
    v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix);
    const P = v.projectionMatrix.elements;
    P[0] *= this.wide;
    P[5] *= this.wide;
    const M = this.uniforms.uReflM.value;
    M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const tf = Math.tan(cam.fov * Math.PI / 360);
    this.uniforms.uReflP.value.set(this.bend, this.wide / tf, this.wide / (tf * cam.aspect), y);
    this.onCull?.(v, cam);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y + 0.012)).applyMatrix4(v.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    c.multiplyScalar(2 / c.dot(q));
    P[2] = c.x;
    P[6] = c.y;
    P[10] = c.z + 1;
    P[14] = c.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const shown = hide.map((o) => o.visible);
    hide.forEach((o) => o.visible = false);
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, v);
    hide.forEach((o, i) => o.visible = shown[i]);
    r.setRenderTarget(null);
  }
}
export {
  DUSK,
  RIDGES,
  INHULL,
  COMMON,
  G,
  Mirror,
  NBOX,
  NL,
  patch
};
