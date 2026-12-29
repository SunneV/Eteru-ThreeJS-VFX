import {copiesOf,mark,surface} from '../../../../core/formKit/index.js'
import {optics,points,prepare,structure} from '../light.js'
import {bore,motion} from './throat.js'

export const plan=seed=>structure(seed,3,7)

const tide=optics+motion
const sweep=tide+`
vec3 surface(vec2 v){
  float t=v.x,w=v.y*2.-1.,a=seat.x-clockAngle()+t*seat.y*uPlan.z;
  float crest=sin(t*PI),wake=burst(uT-uHit-.022*trait.x,16.)*exp(-max(0.,uT-uHit)*1.8);
  float flare=.06+.24*uFlow.y*trait.y+wake*.21;
  float r=1.-.027*t+(.055+flare)*pow(1.-t,2.);
  r+=.032*crest*sin(6.*a+trait.y*8.-uT*1.2);
  float roll=t*TAU+seat.z+uT*1.25,edge=w*seat.w*crest;
  float z=.19*crest*sin(roll)+(.33+wake*.36)*(1.-t)*trait.z;
  return gate(vec3(polar(a)*(r+edge*cos(roll)),z+edge*sin(roll))*radius());
}
`

const crest=tide+`
vec4 paint(Hit h){
  vec2 v=h.uv;
  float s=sin(PI*v.x),x=v.x-uT*.54;
  float n=strata(vec3(x*4.5,v.y*3.,h.seat.z)),foam=lattice(vec3(x*19.,v.y*9.+n*4.,h.seat.z));
  float fold=abs(2.*v.y-1.),rim=fresnel(h.normal,h.view,2.),frost=peak((fold-.81+.29*n)*14.);
  float lit=gloss(h.normal,h.view,46.)*1.76+frost*n+rim*.33;
  vec3 col=mix(uDeep*.48,uBody*1.14,.42*keyed(h.normal)+.48*foam);
  col+=uGlow*(.09+1.6*lit+1.9*smoothstep(.76,.994,foam))*uPower;
  float wash=smoothstep(.0,.38,uT)*smoothstep(.02,.53,s)*smoothstep(.1,.64,n+.3*foam-.19*fold);
  return vec4(col,wash);
}
`

function runoff(s){
  const {group,detail,uniforms}=s
  mark(group,{name:'Salt rings on the floor',detail,uniforms,radius:5.2,paint:tide+`
vec4 mark(vec2 p,float r,float a){
  float age=uT-uHit,late=uT-6.35;
  float streak=strata(vec3(p*vec2(1.65,7.),uT*.71));
  float wet=exp(-abs(p.y)*2.8-abs(p.x)*.83)*smoothstep(0.,.65,uT)*(1.-drain());
  float ring=peak((r-3.78*burst(age,4.)+streak*.32)*6.)*bell(age,1.4);
  float pool=burst(late,4.)*(1.-smoothstep(.86,1.45,late))*smoothstep(-.4,.15,3.8*burst(late,2.1)-r);
  float run=length(p*vec2(.84,1.42))+.32*(streak-.5)+.076*sin(7.*a-.38*late);
  float crest=3.12*burst(late,2.8);
  float roll=peak((run-crest)*7.)+.64*peak((run-crest*.73)*14.)+.28*peak((run-crest*.49)*23.);
  float k=wet*(.21+streak*.48)+pool*(.16+.74*roll)*smoothstep(.19,.62,streak)+ring;
  return vec4(mix(uDeep,uBody*.86,streak)+uGlow*pow(streak,6.)*4.,sat(k));
}`})
  points(s,'Sand riding the current',2110,motion+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit;
  float q=fract(seat.x+t*(.23+.24*trait.y)+.23*burst(age,2.4));
  float front=burst(age,20.)*exp(-max(0.,age)*2.);
  float d=sat((q-.43)/.57),outside=1.-sat(q/.43);
  float theta=TAU*(floor(trait.x*uPlan.x)+.31*seat.w)/uPlan.x-clockAngle()+winding(d);
  theta-=uPlan.z*outside*(1.71+seat.y*.93);
  float r=.87-.36*trait.z+outside*outside*(1.84+seat.y*1.41+front*.48);
  float veil=step(.82,trait.w);
  r=mix(r,1.08+trait.z*.48+outside*outside*1.14,veil);
  vec3 v=throat(theta,d,r);
  v.z+=radius()*outside*(.81+.84*seat.z);
  float k=sin(q*PI)*smoothstep(0.,.72,uT)*(1.-drain())*neck(d);
  k*=(.73+.22*veil)*(1.-(.82-.36*veil)*smoothstep(.0,.68,d));
  float letGo=smoothstep(5.8,6.45,uT);
  float fall=burst(t-6.32-.33*seat.w,3.);
  vec2 near=polar(seat.y*TAU)*(3.3*fall+.4)*trait.y;
  float spray=sin(PI*fall)*(1.9*trait.z)+.047;
  v=mix(v,vec3(near.x,spray,near.y),letGo*fall);
  k+=fall*(1.-smoothstep(7.,uDuration,uT))*.65;
  return vec4(v,(.006+.031*pow(trait.z,4.))*k);
}`)
}

export default function undertow(s){
  const {group,detail,uniforms,recipe,roll}=s,p=plan(recipe.seed)
  prepare(s,p)
  const copies=copiesOf(p.count*4,i=>[
    [i%p.count*2*Math.PI/p.count+roll.range(-.13,.13),roll.range(1.7,3.8),roll.range(-3,3),roll.range(.033,.102)],
    [roll.next(),roll.next(),roll.sign(),roll.next()]])
  bore(s,copies)
  surface(group,{name:'Turning breakers',detail,uniforms,columns:detail.pick(100,62,32),rows:detail.pick(9,6,3),copies,shape:sweep,
    transparent:true,paint:crest})
  runoff(s)
  return t=>{
    s.light.position[1]=.58+2.04*Math.min(1,t/1.82)-2.36*Math.min(1,Math.max(0,(t-5.85)/1.51))
    s.light.intensity+=12*Math.sin(Math.PI*t/s.duration)**2
  }
}
