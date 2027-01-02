import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,mark,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {dust} from './dust.js'

// Odd counts put one extra ember on the first arm. The two outer stars
// still mark the ends of the same sweep.
export const landing=`
float armStep(float slot){
  return (floor(slot*.5)+1.)/floor((uCount+1.-mod(slot,2.))*.5);
}
vec3 amberSpiral(float v,float arm){
  float a=.19*uPattern+arm*turn*.5+uDirection*(.79+.14*uLayout)*turn*v;
  float r=(.17+3.16*sqrt(max(.0,v)))*uSize;
  float height=1.96+.83*v;
  return vec3(r*cos(a),height+r*.62*sin(a),-1.49+.41*r*sin(a+.74));
}
vec3 landing(float slot){return amberSpiral(armStep(slot),mod(slot,2.));}
`

const currents=landing+`
vec3 flashPoint(){return vec3(0.,uOrigin,0.);}
vec3 head(float t,float arm){
  float side=1.-2.*arm,age=t-uBirth;
  float f=1.-pow(max(0.,t/uBirth),1.87);
  if(age>0.)f=-.49*grow(age,1.87/(.49*uBirth));
  float sweep=sin(3.14159*f);
  vec3 p=vec3(3.45*side*f,f*(1.71+side*.61),f*(.92*side-1.2));
  p.y+=sweep*(.31+.13*side+.07*uLayout);
  p.z+=sweep*side*1.24*uPath;
  p.xz=spun(uDirection*.18+.13*sin(uPattern))*p.xz;
  p.z-=smoothstep(.0,.13,age)*(.49+max(0.,p.z));
  return flashPoint()+p;
}
vec3 flight(float t,float v,float arm){
  float age=t-uBirth,spin=t-uHit-.31*v,lag=t-uLaunch-.11*v;
  float side=(1.-2.*arm)*uDirection,takeoff=grow(age,3.3+1.24*v);
  float a=turn*.5*arm+side*(1.72*v+.78*uPath*age);
  float radius=(.57+2.67*v)*takeoff,lift=.51+.86*sin(a+.42*age);
  vec3 p=vec3(radius*cos(a),uOrigin+lift*takeoff-.76*v*takeoff,radius*.73*sin(a));
  p.z-=.94*takeoff;
  // The downstroke spreads the cooling stars below the trailing wings.
  float clear=smoothstep(.0,.23,age)*outAt(.68,1.58,lag);
  float wash=smoothstep(.0,.18,lag)*outAt(.18,.84,lag);
  p.y=mix(p.y,uOrigin-.37-.56*v+.17*sin(a),clear)-.18*wash;
  p.z-=clear*(.56+.64*max(0.,p.z));
  p.xz*=1.+.26*wash;
  float push=grow(spin,11.)*exp(-max(0.,spin)*1.79);
  p+=push*vec3(1.21*cos(a),-.77,.92*sin(a))*uSize;
  float pull=smoothstep(-.55,1.28,t-uShed-.54*v);
  vec3 spiral=amberSpiral(v,arm);
  vec3 tail=vec3(sin(a)*.32,.37,-.31*cos(a))*sin(3.14159*pull);
  vec3 q=mix(p,spiral,pull)+tail;
  float release=grow(t-uReturn-.19-.19*v,3.8);
  q.y+=release*(.21+.53*v);
  q.xz+=release*unitAt(3.*v+side)*.37;
  return q;
}
`

const orbit=frame+currents,crossing=orbit+`
vec3 surface(vec2 q){
  float v=q.x,w=q.y*2.-1.,lag=v*(.63+.13*seat.z);
  float t=uT-lag;
  vec3 p=head(t,seat.x),v1=head(t-.006,seat.x)-p;
  vec3 edge=normalize(cross(eyePoint()-p,v1)+vec3(1e-7));
  float a=seat.y+uDirection*(v*5.87+uT*4.1);
  vec3 n=vec3(sin(a),cos(a),sin(a+1.63));
  float twist=(.05+.19*v)*seat.w,wide=.045+.095*(1.-seat.w);
  p.z-=2.*lag*smoothstep(.0,.21,uT-uBirth);
  return p+n*twist+edge*w*wide;
}
`
const tails=frame+`
vec4 paint(Hit h){
  float v=h.uv.x,w=h.uv.y*2.-1.,t=uT-v*(.63+.13*h.seat.z);
  float n=strata(vec3(v*14.-t*3.1,h.seat.y,w*1.76));
  float strand=bell((w+.51*(n-.5))*3.4);
  float hot=outAt(.0,.71,v);
  vec3 c=mix(uDeep,uBody,n*.77+.37*hot);
  c=mix(c,uGlow,hot*strand*.91);
  float burn=smoothstep(.01,.21,t)*outAt(uBirth+.085,uBirth+.39,t)*outAt(.08,.51,uT-uBirth);
  float cut=outAt(.23,1.,v+.41*(n-.5))*outAt(.68,1.,abs(w));
  return vec4(c*(.31+.93*n)*uPower,(.14+.67*strand)*burn*cut);
}
`

// The hot fibres follow the two trailing tips. Each section remembers a
// different wing pose before the older light curls into the amber arms.
const pulled=`float drag=followTail(v,seat.y);
  if(drag>.0){
    float k=.612+.023*(seat.y-1.);
    vec3 tip=wingAt(vec2(.997,k),1.,1.-2.*arm,uT-v*(.46+.16*seat.z));
    float lift=sin(3.14159*v)*(.81+.91*seat.z),phase=3.1*uT+6.91*v+arm;
    tip+=lift*vec3((1.-2.*arm)*(.49+.38*sin(phase)),.57+.56*cos(phase),-.88+.23*arm);
    p=mix(p,tip,drag);
  }
`
const follow=`float followTail(float v,float fibre){
  float live=smoothstep(-.35,.17,uT-uLaunch-.42*v)*outAt(.0,.48,uT-uShed-.41*v);
  return fibre<2.1?live*outAt(.17,.95,v):0.;
}
`
const trains=motion=>(motion?.code??frame)+currents+follow+`
vec3 stream(float v,float arm){
  vec3 p=flight(uT,v,arm);
  ${motion?pulled:''}
  return p;
}
vec3 surface(vec2 q){
  float v=q.x,arm=seat.x;
  vec3 p=stream(v,arm),q1=stream(v+.003,arm);
  vec3 side=normalize(cross(eyePoint()-p,q1-p)+vec3(1e-6));
  float whip=seat.z*sin(4.3*v+seat.y+uT*3.18);
  float collapse=.31+.69*outAt(uReturn-.87,uReturn-.18,uT);
  vec3 curl=vec3(.11*whip,.1*cos(seat.y+4.*v+uT*2.),.15*whip);
  float separation=.29*whip*(.32+collapse),spread=1.-followTail(v,seat.y)*outAt(.0,.34,v);
  return p+(curl*collapse+side*separation)*spread+side*(q.y*2.-1.)*seat.w;
}
`
const amber=frame+follow+`
vec4 paint(Hit h){
  float v=h.uv.x,w=h.uv.y*2.-1.;
  float n=strata(vec3(v*11.-uT*1.74,h.seat.y,w*2.7));
  float bow=bell((uT-uHit-.37*v)*5.);
  float settle=bell((uT-uReturn-.54*(1.-v))*6.);
  float pulse=bell(3.71*sin(v*7.1-uT*2.8));
  float core=.23*bell(w*1.6)+bell((w+.43*n-.27)*4.3);
  vec3 c=mix(uBody,uGlow,.07+.54*n+.37*settle);
  vec3 copper=mix(vec3(.79,.069,.023),c,.33+.5*n);
  float life=smoothstep(.12,1.42,uT-uBirth-.36*v);
  float gap=.29+.71*smoothstep(.22,.79,n+.14*sin(23.*v+uT*1.63));
  float force=(.12+.31*bow+.26*smoothstep(-.11,1.58,uT-uShed)+.39*settle)*gap;
  force+=followTail(v,h.seat.y)*(.18+.71*gap)*smoothstep(.0,.22,h.pos.y);
  float cool=outAt(uDuration-1.19,uDuration-.52,uT-.19*v-.21*n);
  cool*=.41+.59*outAt(.16,.84,abs(sin(h.seat.y+uT*1.31)-n));
  return vec4(copper*force*(.74+.68*pulse)*uPower,life*core*cool*outAt(.77,1.,abs(w)));
}
`

const ember=orbit+`void pose(inout vec3 p,inout vec3 n){
  float slot=seat.x,arm=mod(slot,2.),age=uT-uBirth;
  bool core=seat.y>.5;
  vec3 q=core?head(uT,arm):flight(uT,armStep(slot),arm);
  float heat=core?smoothstep(.015,.23,uT)*outAt(.0,.17,age):smoothstep(.0,.37,age);
  float radius=seat.z*heat*(1.+.34*bell(age*7.)+.39*bell((uT-uReturn)*8.));
  vec3 k=vec3(1.31,.84,1.)*radius;
  p*=k;
  n/=max(k,vec3(.001));
  float a=core?(arm<.5?.7:-.53):uT*1.18+seat.w;
  p.xy=spun(a)*p.xy;n.xy=spun(a)*n.xy;
  p+=q;
}
`
const resin=frame+`
vec4 paint(Hit h){
  float r=fresnel(h.normal,h.view,.83),n=strata(h.rest*3.1+h.seat.w);
  float core=h.seat.y,age=uT-uHit;
  float fire=.26+.38*core+.33*bell(age*3.)+.59*bell((uT-uReturn)*6.);
  float cut=outAt(uDuration-1.02,uDuration-.52,uT-.44*n);
  if(cut<.09)discard;
  vec3 c=mix(uDeep,uBody,.59*n+.16*r);
  c+=mix(uBody,uGlow,n)*fire*(.57+.89*r+gloss(h.normal,h.view,12.))*uPower;
  return vec4(c*cut,1.);
}
`
const shards=orbit+`
vec4 mote(float q){
  float t=q*uDuration,age=t-uBirth,slot=seat.x,arm=mod(slot,2.);
  float v=mix(seat.y,armStep(slot),.46*smoothstep(uHit,uReturn,t));
  vec3 p=flight(t,v,arm);
  float wake=grow(age,2.37)*outAt(.17,1.44,age);
  float pulse=grow(t-uHit,7.)*outAt(.16,1.73,t-uHit);
  float close=outAt(uShed-.13,uReturn-.17,t);
  p+=wander(q*1.46,trait.z)*(.16+.51*close+1.74*wake+.89*pulse);
  vec3 tail=head(t-seat.w*.55,arm)+wander(q,trait.x)*seat.w*.54;
  p=mix(tail,p,smoothstep(.0,.63,age+trait.w*.19));
  p.yz-=vec2(.34,.75)*smoothstep(.0,.24,age)*outAt(.34,1.29,age);
  float fire=smoothstep(.01,.36,t-seat.w*.55)*outAt(uDuration-.96,uDuration-.37,t-.28*trait.y);
  p.y+=grow(t-uReturn-.18,3.)*trait.z*.53;
  return vec4(p,(.004+.015*trait.x*trait.x)*fire*smoothstep(.08,.27,p.y)*outAt(5.03,5.29,p.y));
}
`
const reflection=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.,uPattern)+uT*.16);
  float age=uT-uBirth;
  float sweep=bell((r-3.95*grow(age,4.7)+.4*n)*5.)*smoothstep(.0,.11,age);
  sweep*=.17+.59*n*n+.29*bell(1.43*sin(3.*a+uPattern));
  float front=bell((r-3.86*grow(uT-uHit,3.7)-.37*n)*6.);
  float crosscut=bell((abs(p.y)-abs(p.x)*.46+.33*n)*3.2);
  float heat=bell(r*.83)*bell(age*3.)+sweep*outAt(.22,1.,age);
  heat+=crosscut*bell((age-.15-r*.06)*2.87)*.41;
  heat+=front*smoothstep(.0,.16,uT-uHit)*outAt(.1,1.26,uT-uHit);
  return vec4(mix(uDeep,uBody,n),.61*n*heat*outAt(3.72,4.49,r)*smoothstep(.0,uBirth,uT));
}
`

// The crossing scatters two opposed plumes along the incoming tangents.
// Their cooling edges curl into the same flow as the longer-lived embers.
const plume=orbit+`
vec3 surface(vec2 q){
  float age=uT-uBirth,v=q.x,w=q.y*2.-1.,k=seat.x;
  vec3 dir=normalize(head(uBirth,k)-head(uBirth-.031,k));
  vec3 up=vec3(-dir.y,dir.x,.21);
  float sweep=seat.y+.39*uDirection*sin(v*4.8+.41*age);
  vec3 p=dir*seat.z+up*sweep+vec3(0.,0.,seat.w);
  p*=grow(age,7.3)*(.24+.76*v);
  p.y+=age*(1.42-1.82*age);
  p.z-=.75*smoothstep(.0,.2,age);
  p+=w*up*(.032+.13*v);
  return flashPoint()+p;
}
`
const ashes=frame+`
vec4 paint(Hit h){
  float age=uT-uBirth,v=h.uv.x,w=h.uv.y*2.-1.;
  float n=strata(vec3(v*6.71-uT*2.7,w*3.71,h.seat.y*17.));
  float hot=outAt(.0,1.34,v+.39*n);
  float tip=outAt(.21,.89,abs(w)+.21*n)*sin(v*turn*.5);
  vec3 c=mix(vec3(.84,.079,.014),uBody,.45+.54*n);
  c=mix(c,uGlow,hot*hot);
  float life=grow(age,36.)*outAt(.07,.86,age+.29*n);
  return vec4(c*uPower,tip*life*smoothstep(.0,.32,h.pos.y));
}
`

export default function build(s,motion){
  const {group,detail,own,uniforms,roll}=s,base={detail,uniforms}
  const lit={...base,transparent:true,flat:true,blending:AdditiveBlending}
  bodies(group,{...base,name:'Amber nuclei',geometry:new SphereGeometry(1,detail.pick(27,16,9),detail.pick(19,11,6)),
    copies:copiesOf(own.count+2,i=>[[i<2?i:i-2,i<2?1:0,i<2?.21:roll.range(.064,.112),roll.next()*6.28],[0,0,0,0]]),
    pose:ember,paint:resin})
  const tailsOf=n=>copiesOf(2*n,i=>[[i%2,(i>>1)*6.283/n,roll.next(),.11+.87*(i>>1)/n],[0,0,0,0]])
  surface(group,{...lit,name:'Crossing comets',copies:tailsOf(8),columns:detail.pick(104,65,32),
    rows:detail.pick(8,5,3),shape:crossing,paint:tails})
  surface(group,{...lit,name:'Twin currents',columns:detail.pick(152,97,46),rows:detail.pick(6,4,2),
    copies:copiesOf(18,i=>[[i%2,(i>>1)*.698,roll.range(.14,1),roll.range(.039,.104)],[0,0,0,0]]),
    uniforms:motion?.uniforms??uniforms,shape:trains(motion),paint:amber})
  surface(group,{...lit,name:'Crossing wakes',columns:detail.pick(45,28,14),rows:detail.pick(6,4,2),
    copies:copiesOf(32,i=>[[i%2,roll.range(-1.41,1.41),roll.range(1.09,2.81),roll.range(-1.03,1.03)],[0,0,0,0]]),
    shape:plume,paint:ashes})
  dust(s,'Amber fragments',940,3840,shards,{stretch:5.7})
  mark(group,{...base,name:'Heat on the ground',radius:4.54,paint:reflection,blending:AdditiveBlending})
  return t=>{
    const meet=Math.exp(-((t-s.record.birth)**2)*57)
    s.light.intensity+=s.power*12*meet
    s.light.position[1]+=(s.record.origin-s.light.position[1])*meet
  }
}
