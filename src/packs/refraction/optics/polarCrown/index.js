import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/index.js'
import {optics,points,prepare,structure} from '../light.js'
import {fieldLines} from './flux.js'

export const plan=seed=>structure(seed,5,9)

const field=`
const vec3 focus=vec3(0.,3.5,0.);
float pinch(float t){
  float age=t-uHit;
  return smoothstep(-.74,-.023,age)*(1.-burst(age,5.));
}
float jet(float t,float v){
  float age=t-uHit-.31*v;
  return burst(age,21.)*(1.-smoothstep(.59,2.38,age));
}
float coreAt(float t){
  float build=smoothstep(.02,1.81,t);
  float shrink=1.-.44*pinch(t)-.44*burst(t-uHit,2.);
  return build*shrink*(1.-smoothstep(6.11,7.88,t))*uPlan.w;
}
vec3 world(vec3 q,float t){
  float precess=.067*sin(t*1.41+uFlow.x);
  q.yz=spun(-.18+precess)*q.yz;
  q.xy=spun(uPlan.z*(.14+.26*uPlan.y+precess))*q.xy;
  return q+focus;
}
float crossing(vec4 node){return .38+.34*node.z;}
vec3 threadLocal(float t,float v,float w,float id,float rise){
  float age=t-uHit,draw=smoothstep(.06,1.67,t);
  float rain=smoothstep(.81,3.54,age);
  float pulse=burst(age-.25*v,9.)*bell(age-.25*v,1.87);
  float a=id+uPlan.z*(uFlow.y*(.69*t+.82*burst(age,3.))+(1.-v)*(3.4+sin(.83*t+id)));
  float r=mix(.94,2.95,v)*(1.-.38*pinch(t)+.38*pulse);
  float sway=sin(3.*a+v*1.47+t+id);
  float h=(.1+.13*v)*sway+.048*sin(id*3.+t);
  float hem=sin(PI*v);
  a+=w*PI/uPlan.x*(.49+.12*sway)*hem;
  r+=.18*sway+.07*rise+w*.16*hem;
  h+=w*.09*hem+.11*rise;
  float caustic=a+rain*1.3*uPlan.z;
  vec3 q=vec3(r*cos(caustic),h,r*sin(caustic))*draw*uPlan.w;
  float lane=sin(id)+.32*rise;
  float lift=.64*sin(caustic*2.+t*.67+.38*lane)+.31*sin(caustic*5.-uFlow.x+.63*lane);
  float thickness=1.-smoothstep(2.07,4.28,age);
  float rake=.77+.19*sin(6.7*v+id+t*.63);
  float high=.63*w+.84*pow(max(0.,w),2.)*rake;
  vec3 veil=vec3(2.53*cos(caustic),-.81+lift+rise+hem*(.67+high*thickness),1.68*sin(caustic));
  veil.xz*=1.+.129*lane;
  veil.y+=.59*smoothstep(2.43,4.37,age);
  return mix(q,veil,rain);
}
vec3 thread(float t,float v,float w,float id,float rise){
  return world(threadLocal(t,v,w,id,rise),t);
}
vec3 poleLocal(float t,float v,float w,float id,float side,float height){
  float live=jet(t,v),front=burst(t-uHit,12.);
  float a=id+uPlan.z*(v*7.7-t*5.2)*side;
  float radius=(.102+.31*v+.48*pow(v,5.))*live;
  vec2 q=polar(a+w*.89)*radius;
  float d=mix(.09,3.49*height,v)*front;
  return vec3(q.x,side*d,q.y);
}
vec3 pole(float t,float v,float w,float id,float side,float height){
  return world(poleLocal(t,v,w,id,side,height),t);
}
`
const tint=`
vec3 spectrum(float w){
  vec3 band=.5+.5*cos(TAU*(w-vec3(.01,.37,.67)));
  vec3 tint=mix(uDeep,uBody,.5+.5*sin(w*TAU))*1.57;
  return mix(tint,band*band*1.12,.76);
}`
const hues=optics+field+tint
const star=hues+`
vec4 paint(Hit h){
  float age=uT-uHit;
  float rim=fresnel(h.normal,h.view,.64);
  float lat=h.rest.y,phase=pinch(uT),launch=jet(uT,0.);
  vec3 point=h.rest*4.6;
  point.xz=spun(-uPlan.z*(uT+abs(lat)*(.6+phase)))*point.xz;
  float n=strata(point+1.79*strata(point*.86+uT*.33));
  float whorl=strata(point*vec3(2.,3.7,2.)+n*3.1-uT*.32);
  float early=1.-smoothstep(.15,1.63,uT);
  float pole=peak((1.-abs(lat))*4.3);
  float burstLine=peak((whorl+.36*n-.89)*21.);
  vec3 band=spectrum(.8+.24*lat+uT*.063);
  vec3 fire=mix(uBody,uGlow,pow(n,3.));
  vec3 dark=uDeep*.038+band*(pow(rim,7.)*3.22+pow(rim,3.)*n*.42);
  vec3 c=dark+fire*((.14+2.5*pow(n,3.))*early+(.5+.75*phase)*pow(whorl,4.));
  c+=mix(band,uGlow,n)*pole*(.14+phase*.54+launch*2.7);
  c+=mix(uBody,band,n)*burstLine*(.37+.65*phase+.61*pole);
  return vec4(c+uGlow*(.72+n)*bell(age,11.)*uPower,1.);
}`

const fibers=hues+`
vec4 paint(Hit h){
  float t=h.uv.x,w=h.uv.y*2.-1.,age=uT-uHit;
  float id=h.seat.w,fade=smoothstep(.71,3.33,age);
  float n=strata(vec3(t*7.+uT*1.54,w*5.,h.seat.x));
  float ripple=lattice(vec3(t*103.,h.seat.x+uT,3.*n+.12*w));
  float shear=w+.16*sin(t*9.+h.seat.x)+n*.16;
  float wire=peak((shear+.23)*14.)+.57*peak((shear-.44)*28.);
  float lines=peak(3.21*sin(w*11.+2.16*n));
  float sweep=smoothstep(.22,.91,ripple+.28*sin(191.*t+id+uT*2.1));
  float rays=lattice(vec3(t*137.-.13*w,id*11.+uT*1.63,h.seat.x));
  float plume=smoothstep(.43,.88,rays+.14*sweep)*smoothstep(-.47,.36,w);
  float veil=(.12+.48*sweep)*peak((w+.38)*2.34)+.34*plume;
  float dust=peak(w*1.83)*n*(.58+lines);
  float heat=bell(age-.22*t,4.1);
  float k=1.-smoothstep(.17,.93,t);
  vec3 c=spectrum(.42*id+.07*t+.26*(1.-t)+.38*h.seat.z+.32*w-.16*uT);
  c+=mix(uGlow,uBody,sat(n*1.26))*heat;
  vec3 aurora=mix(uGlow,uDeep,smoothstep(.08,.81,w));
  c=mix(c,aurora,.72*fade*smoothstep(-.35,.67,w));
  float arc=peak((t-crossing(h.seat))*16.)*peak(w*2.71);
  vec3 plasma=mix(c,uGlow,sat(k*wire*.56+.29*heat+.41*arc));
  float band=mix(.62*wire+.72*dust,.31*wire+veil*.92,fade);
  float light=(band*(.62+1.47*k+.69*heat)+arc*(.43+.94*pinch(uT))*(1.-fade))*uPower;
  float facing=smoothstep(-1.6,1.1,dot(h.view,h.pos-focus));
  float folds=peak((age-2.42)*1.31);
  float relief=.37+.63*smoothstep(.22,.7,facing+.27*h.seat.y);
  light*=mix(1.,relief,smoothstep(.9,2.4,age))*(1.-.39*folds);
  float visible=smoothstep(.04,1.18,uT)*(1.-smoothstep(3.41,4.28,age+.33*h.seat.z+.31*t+.3*n));
  float end=(1.-smoothstep(.6,1.,t))*(1.-smoothstep(.77,1.,abs(w)));
  float glow=sqrt(max(0.,light));
  return vec4(plasma*glow,visible*end*glow);
}`

const ejecta=hues+`
vec4 paint(Hit h){
  float t=h.uv.x,w=h.uv.y*2.-1.;
  float n=strata(vec3(h.seat.w+uT*1.9-t*5.2,w*4.2,h.seat.x));
  float streak=peak((w+.39*n)*5.31);
  float age=uT-uHit-.31*t;
  float hot=peak((t-.29)*2.8);
  vec3 c=spectrum(.55+.16*sin(2.*t+h.seat.x+uT*1.7)+h.seat.y*.18);
  float surge=peak(4.12*sin(PI*(age*2.42-t*1.24)));
  c=mix(c,uGlow,.19*hot+.11*streak+.38*surge);
  float end=1.-smoothstep(.68,1.,t+.22*(n-.5));
  float alpha=jet(uT,t)*end*(1.-smoothstep(.4,1.,abs(w)));
  return vec4(c*(.052+.88*streak+n*.67)*(.76+.87*hot+.86*surge+bell(age,3.1))*uPower,alpha);
}`

export default function polarCrown(s){
  const {group,uniforms,detail,roll,recipe}=s,p=plan(recipe.seed)
  prepare(s,p)
  const shape=optics+field
  const knots=Array.from({length:p.count},(_,i)=>[
    p.pattern+i*2*Math.PI/p.count,roll.range(-1,1),roll.next(),i/p.count])
  bodies(group,{name:'Condensing star',detail,uniforms,
    geometry:new SphereGeometry(1,detail.pick(64,39,19),detail.pick(44,23,13)),
    pose:shape+`void pose(inout vec3 p,inout vec3 n){p=world(p*coreAt(uT),uT);n=world(n,uT)-focus;}`,
    paint:star})
  surface(group,{name:'Belt and curtains',detail,uniforms,transparent:true,flat:true,blending:AdditiveBlending,
    columns:detail.pick(152,94,49),rows:detail.pick(15,8,4),
    copies:copiesOf(p.count,i=>[knots[i],[0,0,0,0]]),
    shape:shape+`
vec3 surface(vec2 v){return thread(uT,v.x,v.y*2.-1.,seat.x,seat.y);}`,
    paint:fibers})
  surface(group,{name:'Twin polar jets',detail,uniforms,transparent:true,flat:true,blending:AdditiveBlending,
    columns:detail.pick(98,66,34),rows:detail.pick(9,5,2),
    copies:copiesOf(10,i=>[[p.pattern+Math.floor(i/2)*1.2566,(i%2)*2-1,roll.range(.82,1.),roll.next()],[0,0,0,0]]),
    shape:shape+`
vec3 surface(vec2 v){return pole(uT,v.x,2.*v.y-1.,seat.x,seat.y,seat.z);}`,
    paint:ejecta})
  fieldLines(s,knots,hues,tint)
  points(s,'Charged grains',3060,field+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit-.37*trait.x;
  float v=seat.x,w=seat.y*2.-1.,id=uFlow.x+floor(seat.z*uPlan.x)*TAU/uPlan.x;
  vec3 q=thread(t,v,w,id,trait.w*2.-1.);
  vec3 dust=(trait.xyz-.5)*(.48+v*1.41);
  if(seat.w>.73){
    float outflow=sat((age+.023)*(.8+1.23*trait.z));
    q=pole(t,outflow,w,id,sign(trait.y-.5),.67+.45*trait.w);
    dust*=outflow;
  }
  float alive=smoothstep(.03,1.14,t)*(1.-smoothstep(3.21,4.27,t-uHit+.57*trait.y));
  if(seat.w>.73)alive=burst(age,9.)*(1.-smoothstep(.41,1.49,age+.33*trait.z));
  float r=(.003+.014*pow(trait.w,3.))*alive*smoothstep(.0,.13,q.y+dust.y);
  return vec4(q+dust,r);
}`,{stretch:6,speck:`
vec4 speck(vec2 f,float speed){
  vec3 c=mix(uBody,uGlow,vTrait.x);
  return vec4(c*(1.16+1.28*uPower),peak(length(f)*1.89)*(.39+.61*vSeat.x));
}`})
  return t=>{
    const f=t-s.hit
    s.picture.shaft*=.56
    s.light.intensity+=s.power*Math.exp(-2.31*Math.max(0,f))*Math.min(12,Math.max(0,f)*92)
  }
}
