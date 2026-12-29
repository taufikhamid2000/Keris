const { cos, PI, sin, sqrt } = Math;
export const WAVES = [[0.42, 23, 0.17], [-0.38, 13.5, 0.095], [0.95, 7.7, 0.045], [-1.05, 4.6, 0.022]].map(([a, l, h]) => ({ x: sin(a), z: -cos(a), k: 2 * PI / l, w: sqrt(9.81 * 2 * PI / l), h }));
const n = (v) => v.toFixed(5), each = (f) => WAVES.map(f).join("\n ");
export const HEAVE = `
uniform float uSwell; uniform highp sampler2D uBedA,uBedB,uBedC; uniform vec4 uBedP[3];
vec2 bedAt(vec2 p){
 vec2 h=vec2(-4.8,0.), a=(p-uBedP[0].xy)*uBedP[0].z+uBedP[0].w, b=(p-uBedP[1].xy)*uBedP[1].z+uBedP[1].w; vec2 ea=abs(a-.5), eb=abs(b-.5);
 float wa=1.-smoothstep(.44,.49,max(ea.x,ea.y)), wb=1.-smoothstep(.45,.49,max(eb.x,eb.y));
 if(wa<1.){ if(wb<1.){ vec2 c=(p-uBedP[2].xy)*uBedP[2].z+uBedP[2].w, ec=abs(c-.5); if(max(ec.x,ec.y)<.495) h=textureLod(uBedC,c,0.).rg; } if(wb>0.) h=mix(h,textureLod(uBedB,b,0.).rg,wb); }
 return wa>0.?mix(h,textureLod(uBedA,a,0.).rg,wa):h;
}
float calmAt(vec2 p, float deep){ return uSwell*smoothstep(-64.,14.,p.y)*smoothstep(.1,2.4,deep); }
float swash(vec2 p, float deep){ return uSwell*(.35+.65*smoothstep(-110.,-20.,p.y))*.085*sin(uTime*.93+p.x*.043+1.7*sin(p.x*.021+p.y*.017))*smoothstep(1.1,.15,deep)*smoothstep(-.7,-.25,deep); }
vec3 heave(vec2 p){ vec3 o=vec3(0.); float f;
 ${each(({ x, z, k, w, h }) => `f=dot(p,vec2(${n(x)},${n(z)}))*${n(k)}-uTime*${n(w)}; o+=vec3(${n(x * 0.8)}*cos(f),sin(f),${n(z * 0.8)}*cos(f))*${n(h)};`)}
 return o; }`;
export const ROLL = (tex) => `
vec3 roll(vec2 p, float deep){
 float al=(${tex("p*.017+.3")}.r-.5)*2.8+(${tex("p*.071")}.g-.5)*.8, ph=deep/.7+uTime*.25+al, id=floor(ph);
 float gap=smoothstep(.40,.60,${tex("p*.011+id*.173")}.b*.7+${tex("p*.043+id*.31")}.g*.3);
 return vec3(fract(ph),smoothstep(1.75,.8,deep)*gap,gap); }`;
export const SLOPE = `
vec2 slope(vec2 p){ vec2 o=vec2(0.); float f;
 ${each(({ x, z, k, w, h }) => `f=dot(p,vec2(${n(x)},${n(z)}))*${n(k)}-uTime*${n(w)}; o+=vec2(${n(x)},${n(z)})*cos(f)*${n(h * k)}*(1.-smoothstep(.7,2.2,fwidth(f)));`)}
 return o; }`;
export const CHOP = {
  vertPars: "uniform float uTime; uniform sampler2D uNoise; varying vec2 vCrest;" + HEAVE + ROLL((uv) => `textureLod(uNoise,${uv},0.)`) + `
float crest(vec2 p){ vec2 b=bedAt(p); float deep=-1.45-b.x; if(deep>1.8||deep<-.1||b.y>.9) return 0.; vec3 r=roll(p,deep); float g=min(r.x,(1.-r.x)*.62); return uSwell*(1.-b.y)*r.y*exp(-g*g*26.)*smoothstep(-.05,.3,deep)*.17; }`,
  vert: `vCrest=vec2(0.); if(uSwell>0.){ vec2 wP=(modelMatrix*vec4(transformed,1.)).xz; vec2 bed=bedAt(wP); float far=length(transformed.xz), deep=-1.45-bed.x, a=calmAt(wP,deep)*(1.-bed.y)*(1.-smoothstep(260.,420.,far)); if(a>0.) transformed+=heave(wP)*a; transformed.y+=swash(wP,deep)*(1.-bed.y*.8);
 if(far<90.&&deep<2.&&deep>-.5){ float near=1.-smoothstep(50.,90.,far), c=crest(wP)*near; transformed.y+=c; vCrest=vec2(crest(wP+vec2(.3,0.))*near-c,crest(wP+vec2(0.,.3))*near-c)/.3; } }`
};
