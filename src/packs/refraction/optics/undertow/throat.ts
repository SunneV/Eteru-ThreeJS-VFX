import {surface} from '../../../../core/formKit/index.js'
import {optics} from '../light.js'

// Local units are radii at the mouth. Inward is -Z. The wall, its foam,
// the lens at the far end and the sand use the same moving cross sections.
export const motion=`
const vec3 ORIGIN=vec3(0.,2.62,0.);
float drain(){return smoothstep(5.85,7.36,uT);}
float clockAngle(){return uPlan.z*(uT*.74+uFlow.x+burst(uT-uHit,2.1)*1.78+drain()*1.45);}
float flood(){return smoothstep(0.,.39,uT)*.14+.61*smoothstep(.03,2.65,uT)-.18*smoothstep(2.62,uHit,uT)+.43*burst(uT-uHit,29.);}
float radius(){return 1.96*uPlan.w*flood()*(1.-drain());}
vec3 gate(vec3 v){
  v.xy*=vec2(1.-uPlan.y*.102,1.);
  v.xy=spun((uFlow.y-1.)*1.52)*v.xy;
  return v+ORIGIN-vec3(0.,1.98*(1.-smoothstep(.0,1.84,uT))+2.32*drain(),0.);
}

float winding(float d){
  return uPlan.z*(2.86*d+2.37*d*d)*uFlow.y;
}
float advance(float d){
  return d-uT*.41-.77*burst(uT-uHit,2.);
}
float neck(float d){
  return 1.-smoothstep(6.39-.79*d,7.36-.89*d,uT);
}
float surge(float d){
  float t=uT-uHit;
  return peak((d-1.6*max(0.,t))*10.)*bell(t,1.67);
}
float reach(){
  return (1.86+.64*uFlow.y)*smoothstep(.05,1.95,uT)*(1.-smoothstep(5.78,7.22,uT));
}
vec3 bend(float d){
  float w=clockAngle()*.48+uFlow.x;
  vec2 k=vec2(.31*uPlan.z,.24*cos(w))*(d*d);
  k+=.159*sin(d*PI)*polar(w+uPlan.z*d*3.71);
  return vec3(k*uFlow.y*neck(d),-d*reach());
}
float breadth(float d){
  return .153+.799*pow(max(0.,1.-d),1.41);
}
float course(float a,float d){
  float twist=a+clockAngle()-winding(d);
  float v=advance(d);
  float heave=.056*sin(uPlan.x*twist-2.1*d)+.031*sin(3.*twist+v*14.34);
  heave+=.043*sin(v*28.+uFlow.x+.63*sin(4.*twist))+.087*surge(d);
  return breadth(d)*(1.+heave)*neck(d);
}
vec3 throat(float a,float d,float scale){
  vec3 p=bend(d);
  p.xy+=polar(a)*course(a,d)*scale;
  return gate(p*radius());
}
`

const tide=optics+motion

// The outside is seen at a grazing angle or from behind. Facing normals
// on the inner surface are shaded as submerged water. The opaque wall and
// curled lip write depth before translucent currents and grains are drawn.
const wall=tide+`
vec4 paint(Hit h){
  float a=TAU*h.uv.x,d=h.uv.y,r=breadth(d),age=uT-uHit;
  float wave=surge(d),phase=a+clockAngle()-winding(d);
  vec2 axis=polar(phase);
  float advect=advance(d)*1.78;
  float n=strata(vec3(axis*2.,advect*3.2+uFlow.x));
  float thread=sin(uPlan.x*phase+5.4*n+.68*advect+sin(d*13.+phase)*.34);
  float comb=1.-abs(thread*.49+n*.77-.63);
  float foam=strata(vec3(axis*vec2(4.,5.),advect*9.+n*3.5));
  float hair=lattice(vec3(axis*13.,advect*33.+n*7.+foam*2.));
  float fray=lattice(vec3(axis*21.,advect*38.+8.*foam+18.*n));
  float curl=pow(max(0.,comb),4.)*(.03+foam*.81+hair*.39+fray*.16);
  float line=peak((foam+.24*thread+.11*hair-.77)*19.);
  float vein=abs(thread+.54+.27*n-.22*hair);
  float caustic=peak(vein*10.)*foam*foam*(.65+.35*fray);
  float salt=peak((vein-.155)*40.)*smoothstep(.41,.81,hair);
  float shelf=sin(28.*advance(d)+uFlow.x+.63*sin(4.*phase));
  float rim=fresnel(h.normal,h.view,2.4);
  float inner=step(0.,h.side);
  float hit=gloss(h.normal,h.view,33.);
  float edge=smoothstep(.35,1.,shelf+.34*foam);
  float nearEdge=1.-smoothstep(.03,.16,d);
  float tideLight=.36+.64*smoothstep(-1.3,0.,age);
  float flare=wave+nearEdge*(.36+.44*n);
  vec3 dark=uDeep*(.034+foam*foam*.53+r*.09)+uBody*pow(fray,3.)*.28;
  vec3 color=mix(dark,uBody*(1.3+.64*hair),sat(curl*.93+.17*thread+.28*flare));
  color+=uGlow*(.18*line+smoothstep(.79,1.27,curl)*(.66+hair));
  color+=wave*(uGlow*(.22+.58*foam)+uBody*(.11+.42*hair))*uPower;
  color+=mix(uGlow,uBody,.37)*caustic+.85*salt*uGlow;
  color+=uGlow*smoothstep(.86,.99,fray)*1.62*hair;
  float lit=.32+.68*keyed(h.normal)+.36*rim;
  float blue=(.12+.84*r)*(.31+.51*edge+.49*lit);
  float shade=mix(lit*(.48+.38*r),blue,inner);
  color=mix(uDeep*.016,color,tideLight*shade)+uBody*flare*.21;
  color+=uGlow*(hit*.74+.42*rim*rim)*(.26+foam)*(.23+.52*r);
  color+=uBody*edge*edge*(.054+.11*foam)*(.24+.67*r);
  color+=uGlow*peak((d-.974+.015*n)*94.)*(.08+.18*foam);
  color*=mix(.71+.34*r,1.-.84*smoothstep(.21,.89,d),inner);
  color+=uBody*.19*rim*rim*(1.-inner)*(.35+hair);
  return vec4(color*(.8+.28*uPower),1.);
}
`

const roll=tide+`
vec3 surface(vec2 v){
  float a=TAU*v.x,b=TAU*v.y;
  float twist=a+clockAngle(),lip=course(a,0.);
  float crest=sin(twist*uPlan.x-1.36*uT+uFlow.x);
  float swell=.094+.023*crest+.014*sin(twist*13.+.73*uT)+.044*surge(0.);
  float w=swell*(1.+.11*sin(twist*5.+b*2.+uFlow.x));
  float z=.056*sin(twist*3.+1.46*uT)+w*sin(b)*1.32;
  return gate(vec3(polar(a)*(lip+w*cos(b)),z)*radius());
}
`
const breaker=tide+`
vec4 paint(Hit h){
  float a=h.uv.x*TAU+clockAngle();
  float b=h.uv.y*TAU+uT*1.82;
  vec2 d=polar(a);
  float swirl=strata(vec3(d*4.1+.88*polar(b),uFlow.x+sin(b)));
  float dust=lattice(vec3(d*12.+polar(b+swirl)*2.1,swirl*4.));
  float fold=abs(sin(b*2.+4.21*swirl+1.33*dust+uPlan.x*a));
  float line=peak((fold-.12)*8.);
  float froth=smoothstep(.51,.89,dust*.51+.49*swirl);
  float rim=fresnel(h.normal,h.view,2.2);
  float light=keyed(h.normal)+.57*rim;
  float fleck=gloss(h.normal,h.view,43.)+line*(.21+.89*froth)+froth*froth;
  vec3 c=mix(uDeep*.19,uBody*1.03,sat(.16*light+.26*swirl+.21*fold+.42*froth));
  c+=uGlow*(.18*rim+fleck*1.06+surge(0.)*.41)*uPower;
  return vec4(c,1.);
}
`

// A smaller, recessed, moving meniscus catches the travelling pulse.
const pupil=tide+`
vec3 surface(vec2 v){
  float a=v.x*TAU,x=v.y;
  vec3 p=bend(1.);
  p.xy+=polar(a)*x*course(a,1.);
  p.z-=.16*(1.-x*x)*neck(1.);
  return gate(p*radius());
}
`
const glint=tide+`
vec4 paint(Hit h){
  float r=h.uv.y;
  vec2 p=polar(TAU*h.uv.x+clockAngle())*r;
  float n=lattice(vec3(p*5.,uT*1.32+uFlow.x));
  float glow=peak((r-.78+.12*n)*9.);
  float back=.093+surge(1.)*1.52+.08*sin(uT*3.2+uFlow.x);
  vec3 c=uDeep*.039+uBody*(.027+.14*n)*r*r;
  c+=uGlow*(glow*(.124+.29*n)+back*peak(4.*r))*uPower;
  return vec4(c,1.);
}
`

// Thin sheets torn away from the back by the spin. The standing lip
// hides their roots head-on; they reveal the turns at an oblique angle.
const spindrift=tide+`
vec3 surface(vec2 v){
  float t=v.x,x=v.y*2.-1.,d=t*(.61+.39*trait.y);
  float a=seat.x-clockAngle()+winding(d)+seat.z*.15;
  float roll=seat.z+uT*1.86-d*8.;
  float sweep=sin(PI*t);
  float w=x*seat.w*sweep;
  float r=1.04+sweep*(.046+.32*trait.x+.12*sin(roll))+w*1.47*cos(roll);
  return throat(a+w*1.72*sin(roll),d,r);
}
`
const ripples=tide+`
vec4 paint(Hit h){
  float t=h.uv.x,x=abs(h.uv.y*2.-1.);
  vec3 p=vec3(advance(t)*7.26,h.uv.y*1.9,h.seat.z);
  float n=strata(p);
  float foam=lattice(p*vec3(3.88,2.1,1.)+n*2.7);
  float edge=smoothstep(.25,.68,1.-x+.85*(n-.5)+.57*(foam-.5));
  float rim=fresnel(h.normal,h.view,2.47);
  vec3 c=mix(uDeep*.37,uBody,.54*foam+.41*rim);
  c+=mix(uBody,uGlow,.86)*(.76*rim*foam+peak((n+.28*foam-.91)*12.))*uPower;
  float fade=(1.-smoothstep(5.77,6.83,uT))*smoothstep(.13,1.64,uT);
  return vec4(c,fade*edge*pow(max(0.,sin(PI*t)),.69)*(.43+.49*foam));
}
`

export function bore(s,copies){
  const {group,detail,uniforms}=s
  surface(group,{name:'Tidal throat',detail,uniforms,columns:detail.pick(128,80,48),rows:detail.pick(84,46,26),
    closed:true,shape:tide+`vec3 surface(vec2 v){return throat(v.x*TAU,v.y,1.);}`,paint:wall})
  surface(group,{name:'Folded lip',detail,uniforms,columns:detail.pick(142,91,54),rows:detail.pick(20,14,9),
    closed:true,shape:roll,paint:breaker})
  surface(group,{name:'Distant outlet',detail,uniforms,columns:detail.pick(128,80,48),rows:detail.pick(10,6,3),
    closed:true,flat:true,shape:pupil,paint:glint})
  surface(group,{name:'Spray behind the breakers',detail,uniforms,columns:detail.pick(68,42,24),rows:detail.pick(6,4,2),
    copies,shape:spindrift,paint:ripples,transparent:true,order:4})
}
