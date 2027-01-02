import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/index.js'
import {lastStream} from './stream.js'
import {optics,points,prepare,structure} from '../light.js'

export const plan=seed=>structure(seed,3,7)

const plane=`
const vec3 centre=vec3(0.,2.92,0.);
float sizeAt(float t){
  float age=t-uHit;
  float build=smoothstep(.03,1.58,t),after=burst(age,14.)*bell(age,1.54);
  return .734*uPlan.w*(.03+.97*build+.16*after)*(1.-.997*smoothstep(6.65,8.24,t));
}
vec3 toWorld(vec3 p){
  p.yz=spun(-.16-.17*(uFlow.y-.74))*p.yz;
  p.xy=spun((.02+.26*uPlan.y)*uPlan.z+.083*sin(uT*1.1+uFlow.x))*p.xy;
  return p;
}
vec3 streamAt(float t,float key,float r,float spread,float drag){
  float twist=uPlan.z*(uFlow.y*t*1.05+4.3/(r+.32)-.42*r);
  float a=key+twist;
  float pitch=sin(key+uFlow.x)*.29+spread;
  vec2 q=polar(a)*r;
  return centre+toWorld(vec3(q.x,pitch*(r-1.1)+drag,q.y))*sizeAt(t);
}
`

const orbit=optics+plane

// A ray lives in the plane through the eye and the origin. Each half orbit
// crosses the tilted disc once. Stretch the orbit near the capture radius
// to trace both the direct image and its inverted return without a march.
const lens=orbit+`
vec4 lightAt(float r,vec3 p,float speed){
  float age=uT-uHit;
  vec3 east=toWorld(vec3(1.,0.,0.)),north=toWorld(vec3(0.,0.,1.));
  float a=atan(dot(p,north),dot(p,east));
  float u=a-uPlan.z*uT*5.7/(.41+r*sqrt(r));
  vec2 q=polar(u+r*.37+uFlow.x);
  float shear=strata(vec3(q*3.3,r*4.12+uFlow.x));
  float lane=r+.127*(shear-.5)+.04*sin(3.*u);
  float fog=strata(vec3(q*5.,lane*18.-uT*.71));
  float rings=lattice(vec3(q*4.2,lane*72.+.58*sin(u*5.)+uT*1.1));
  float threads=peak(sin(lane*41.+shear*5.)*2.7);
  float d=lane-1.42-.26*smoothstep(1.7,3.8,age);
  float edge=smoothstep(.03,.24,d)*(1.-smoothstep(1.34,2.88,d+.36*(.5-shear)));
  float storm=peak((d-.04)*34.)+.52*peak((d-.36)*42.);
  float heat=exp(-max(0.,d)*1.47);
  float wake=peak((d-.02-max(age,0.)*2.44)*8.)*bell(age,1.42);
  float energy=.29+1.23*smoothstep(.3,4.,uT)+.71*bell(age,1.2);
  float knots=peak(3.2*sin((u*uPlan.x+uFlow.x)*.5))*peak((d-.4)*2.8);
  float brush=shear*(.19+fog*1.94)*(rings+.34)+.18*threads;
  float hot=heat*(.34+brush*1.1+knots*.49)+.39*storm;
  vec3 low=mix(uDeep*.71,uBody,sat(.73*hot+.31*fog));
  vec3 high=mix(uGlow,vec3(.32,.68,1.26),smoothstep(.37,1.,speed)*.92);
  vec3 plasma=mix(low,high,sat((hot-.42)*.88));
  float boost=exp(speed*.67);
  float luminous=(edge*(hot*1.75+brush*.77)+storm*.69+edge*wake*3.7)*boost;
  float cover=sat(edge*(brush+.72)+storm);
  return vec4(plasma*luminous*energy*uPower/max(.02,cover),cover);
}
vec4 imageAt(float a,vec3 e,vec3 side,float b,float phase,float bend,vec3 axis){
  float bendWeight=smoothstep(.35,2.4,a);
  float reach=sin((a+phase)/(1.+bend*bendWeight));
  if(reach<=.02 || (b<1. && a>PI*.45))return vec4(0.);
  float r=b*(1.-.21*bendWeight*exp(-2.*abs(b-1.)))/reach;
  if(r>4.8 || r<1.22)return vec4(0.);
  vec3 p=cos(a)*e+sin(a)*side;
  return lightAt(r,p,dot(e,cross(axis,p))*uPlan.z);
}
vec4 paint(Hit h){
  float size=sizeAt(uT);
  vec3 eye=vEye-centre,dir=-normalize(h.view);
  vec3 e=normalize(eye),axis=toWorld(vec3(0.,1.,0.));
  vec3 across=dir-e*dot(dir,e);
  float b=length(across)*length(eye)/size;
  if(b>4.8)return vec4(0.);
  vec3 side=across/max(1e-6,length(across));
  float bend=min(1.24,-.26*log(max(.006,1.-1./max(1.,b))));
  float delta=asin(min(1.,length(across)));
  float ne=dot(axis,e),ns=dot(axis,side);
  float a=atan(abs(ne)+.0001,-ns*sign(ne));
  vec4 direct=imageAt(a,e,side,b,delta,bend,axis);
  vec4 back=imageAt(a+PI,e,side,b,delta,bend,axis)*step(1.,b);
  float horizon=1.-smoothstep(.994,1.01,b);
  float edge=peak((b-1.018)*62.);
  float age=uT-uHit;
  float flare=bell(age,4.7)*uPower;
  float seen=smoothstep(.08,.81,uT)*(1.-smoothstep(7.46,8.19,uT));
  vec3 emission=direct.rgb*direct.a+back.rgb*back.a*(1.-direct.a)*.74;
  float air=peak((b-1.06)*4.3)+.19*peak((b-1.14)*1.4);
  vec3 c=emission+(uGlow*edge*(1.27+1.92*flare)+uBody*air*(.111+.27*flare));
  c+=mix(vec3(.029,.074,.16),uBody,.32)*peak((b-2.27)*.73)*(.14+.96*flare);
  float opacity=max(max(direct.a,back.a),max(horizon,edge));
  opacity=sat(opacity+.44*air+.23*peak((b-2.27)*.73));
  return vec4(c/max(.01,opacity),opacity*seen);
}
`

const thread=orbit+`
vec3 surface(vec2 v){
  float f=uT-uHit-.1*seat.w;
  float band=v.x,side=v.y*2.-1.;
  float end=1.-smoothstep(.26,2.1,f);
  float r=mix(1.17,4.78,band*end);
  float w=side*.09*sin(PI*band)*end;
  return streamAt(uT,seat.x+w,r,seat.z,0.);
}`

export default function periapsis(s){
  const {group,uniforms,detail,roll,recipe}=s,p=plan(recipe.seed)
  prepare(s,p)
  // The proxy encloses the disc. Its surface has no influence on the ray.
  bodies(group,{name:'Double image',detail,uniforms,transparent:true,order:2,
    geometry:new SphereGeometry(5.2,detail.pick(48,32,20),detail.pick(32,24,16)),
    pose:orbit+`
void pose(inout vec3 p,inout vec3 n){p=p*sizeAt(uT)+centre;}`,paint:lens})
  surface(group,{name:'Infall',detail,uniforms,flat:true,transparent:true,blending:AdditiveBlending,order:1,
    columns:detail.pick(120,74,40),rows:detail.pick(8,4,2),
    copies:copiesOf(p.count,(i,n)=>[[p.pattern+6.283*i/n,roll.range(.75,1.),roll.range(-.23,.23),roll.next()],[0,0,0,0]]),
    shape:thread,paint:orbit+`
vec4 paint(Hit h){
  float t=h.uv.x,w=h.uv.y*2.-1.,age=uT-uHit;
  float n=strata(vec3(t*7.+uT*3.42,w*3.68,h.seat.x));
  float k=peak((w+.19*sin(18.*t+h.seat.x))*5.)+n*peak(w*2.);
  float fall=(1.-smoothstep(.59,1.,t))*smoothstep(.04,.64,t);
  float l=fall*(1.-smoothstep(.09,1.65,age))*smoothstep(.12,1.77,uT);
  vec3 c=mix(uGlow,vec3(.13,.5,1.24),smoothstep(.19,.62,t));
  return vec4(c*(.36+1.29*n),k*l*h.seat.y);
}`})
  points(s,'Infalls of ice',3672,plane+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit-.3*trait.z;
  float travel=fract(seat.x+t*(.21+.075*seat.y));
  float end=1.-smoothstep(.2,2.4,age);
  float r=mix(1.13,5.3,(1.-travel*travel)*end);
  float stream=floor(seat.z*uPlan.x);
  float key=uFlow.x+stream*(TAU/uPlan.x);
  float vapor=pow(trait.y,3.);
  vec3 q=streamAt(t,key+(seat.w-.5)*(.12+1.24*vapor),r,.45*(trait.x-.5),.3*vapor*(trait.z-.5));
  float strength=smoothstep(.03,.24,travel)*(1.-smoothstep(.8,1.,travel));
  float size=(.0048+.015*pow(trait.w,4.))*strength*end*smoothstep(.05,1.21,t);
  return vec4(q,size);
}`,{order:0,stretch:4.7,speck:`
vec4 speck(vec2 f,float speed){
  vec3 dust=mix(vec3(.16,.55,1.),uGlow,vTrait.x*vTrait.x);
  return vec4(dust*(1.14+uPower*1.21),peak(length(f)*1.84)*(.25+.75*vSeat.y));
}`})
  lastStream(s,plane)
  return t=>{
    const f=t-s.hit
    s.picture.shaft*=.56
    s.light.intensity+=s.power*4*Math.sin(Math.PI*t/s.duration)**2*(1+.34*Math.cos(4*f))
  }
}
