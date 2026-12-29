import {copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {beads,droplets,intervals,sheet,spray} from './water.js'
import {reef} from './swordtail/reef.js'

export const landing=`
vec3 landing(float slot){
  float tier=floor(slot*.5);
  float side=(2.*mod(slot,2.)-1.)*uDirection;
  vec3 p=vec3(1.91,1.31,-.27);
  if(tier>.5)p=vec3(2.74,1.68,-1.23);
  if(tier>1.5)p=vec3(2.68,.74,.93);
  if(tier>2.5)p=vec3(1.17,1.13,-2.14);
  p.x=side*(p.x*uSize+.14*sin(4.72*slot+uPattern));
  p.y+=.21*cos(slot*5.18+uPattern)+.13*(uLayout-1.);
  p.z=p.z*uPath+.23*cos(3.69*slot+uPattern);
  return p;
}
`

// The wake samples the same hinge history as the wing mesh. Spindrift
// keeps its release velocity when the sword reverses direction.
const current=`
// The jet beneath the first bank runs low along the reef. Both the
// sheet and its detached foam feel the same outward push at takeoff.
vec3 stream(float side,float v,float t){
  float sweep=sin(3.14159*v);
  vec3 source=vec3(.09*side,uOrigin-.34,-.16);
  float bank=.5-.5*side*uDirection;
  float fall=bank*smoothstep(.14,.51,t-uBirth);
  float wash=smoothstep(.0,.37,t-uLaunch);
  float bow=side*(2.68*v*v+(1.54+.33*bank)*sweep*uPath+.43*wash);
  float crest=(2.01-1.11*bank)*sweep*uSize-.75*v-.42*fall-.53*wash;
  return source+vec3(bow,crest,-1.42*v-.58*sweep);
}
vec3 sword(float side,float t){return wingAt(vec2(1.,8./12.),1.,side,t);}
vec3 impulse(float side,float t,vec3 p){return (p-sword(side,t-.028))*.69;}
`
const surf=current+`
vec3 surface(vec2 q){
  float side=seat.x,pulse=seat.y;
  float t=uT-uBirth+.041;
  float v=q.y,w=q.x*2.-1.;
  if(pulse>.5){
    float age=.43*v,b=uT-age;
    if(b<uBirth+.98||b>uShed+.09)return vec3(0.);
    vec3 tip=sword(side,b);
    vec3 drift=impulse(side,b,tip);
    vec3 width=normalize(vec3(-drift.y,drift.x,.077));
    float power=clamp(2.74*length(drift)+.44*bell((b-uHit)*5.8),.13,1.);
    float sheetWidth=w*seat.z*power+seat.w*v*.21;
    vec3 p=tip+drift*grow(age,7.3)*2.1;
    p.y-=3.9*age*age;
    p.xz+=unitAt(4.*age+seat.w)*.14*v;
    return p+width*sheetWidth*sqrt(1.-v);
  }
  if(t>2.)return vec3(0.);
  float n=lattice(vec3(v*11.-2.4*t,uPattern,seat.w));
  vec3 p=stream(side,v,uT);
  float flare=sin(v*3.14159);
  float spread=(w*seat.z+.18*seat.w*flare)*(.55+.55*n);
  p.x+=spread+.071*flare*sin(21.*v+seat.w*4.);
  p.z+=w*seat.z*.61+seat.w*flare*.21;
  p.y+=.15*flare*n+.18*flare*seat.w;
  float age=max(.0,t-v*.73);
  p.y-=age*age*1.94;
  return p;
}
`
const wake=frame+`
vec4 paint(Hit h){
  float v=h.uv.y,x=2.*h.uv.x-1.;
  float pulse=h.seat.y,t=uT-uBirth+.041;
  float age=t-v*.73;
  vec3 p=vec3(x*1.7,11.*v-5.7*t,uPattern+h.seat.w);
  float grain=strata(p);
  float lace=lattice(4.1*p+1.29*grain);
  float bubbles=bell((lace-.59)*13.);
  float rim=smoothstep(.33,.86,abs(x));
  float lead=bell(age*13.);
  vec3 c=mix(uBody*.61,uGlow,.11+.41*grain+.24*rim);
  c+=mix(uBody,uGlow,.74)*(.42*bubbles+.21*lead);
  float thread=outAt(.17,.95,abs(x)+.48*(grain-.5));
  float alpha=smoothstep(.0,.109,age)*outAt(.27,.97,age+.56*(.5-grain));
  if(pulse>.5){
    float release=uT-v*.43;
    float window=smoothstep(uBirth+1.14,uBirth+1.81,release)*outAt(uShed-.17,uShed,release);
    alpha=window*(.34+.66*bell((release-uHit-.029)*3.81))*(1.-v);
    c+=uGlow*.16*bell((uT-uHit-.09)*4.1);
  }
  alpha*=thread*(.31+.68*lace)*outAt(.78,1.,v)*smoothstep(.015,.083,v);
  return vec4(c,alpha*smoothstep(.04,.31,h.pos.y));
}
`

const foam=current+`
vec4 mote(float q){
  float side=trait.x>.5?1.:-1.;
  if(trait.y>.49){
    float birth=mix(uBirth+1.32,uShed-.02,seat.y);
    if(trait.z<.48)birth=uHit-.074+.53*seat.y;
    float t=q*uDuration-birth;
    if(t<0.||t>.97)return vec4(.0);
    vec3 p=sword(side,birth);
    vec3 drift=impulse(side,birth,p);
    p+=drift*grow(t,4.2)*(1.27+1.36*trait.z);
    p.xz+=unitAt(turn*seat.z)*t*.83;
    p.y+=t*(.96*trait.w-4.1*t);
    float r=(.008+.025*seat.w)*smoothstep(.0,.037,t)*outAt(.43,.92,t);
    return vec4(p,r*smoothstep(.08,.26,p.y));
  }
  float v=.084+.87*seat.y;
  float age=q*uDuration-uBirth+.041-v*.73-.26*seat.w;
  if(age<0.||age>1.51)return vec4(0.);
  vec3 p=stream(side,v,q*uDuration);
  vec3 tangent=normalize(stream(side,v+.021,q*uDuration)-p);
  p+=tangent*grow(age,3.8)*(.21+.74*trait.z);
  p.xz+=unitAt(turn*seat.z)*age*(.49+.71*trait.w);
  p.y+=age*(1.64*trait.w-4.1*age);
  float r=(.009+.03*trait.z*trait.z)*smoothstep(.0,.041,age)*outAt(.61,1.46,age);
  return vec4(p,r*smoothstep(.06,.27,p.y));
}
`
const pearls=frame+landing+`
void pose(inout vec3 p,inout vec3 n){
  float age=uT-uReturn+.081*cos(3.32*seat.x+uPattern);
  vec3 stop=landing(seat.x);
  float free=grow(age-.32-.17*seat.y,2.1);
  stop.y+=free*(1.13+.83*trait.z);
  stop.xz+=unitAt(seat.x+uPattern+free)*.41*free;
  float r=uSize*(.111+.061*trait.x)*grow(age,17.)*outAt(.67,1.08,age);
  p=stop+p*r;
}
`
const bubbles=frame+landing+`
vec4 mote(float q){
  float t=q*uDuration;
  float opening=step(.42,trait.z);
  float birth=mix(uBirth+.27,uReturn,opening)+seat.y*mix(6.41,.4,opening);
  float age=t-birth;
  if(age<0.||age>1.91)return vec4(0.);
  vec3 p=landing(seat.x);
  p.y+=age*(.52+.87*seat.w+.27*age);
  p.xz+=unitAt(turn*seat.z+1.41*age)*age*(.16+.33*trait.x);
  float fade=outAt(uDuration-.26,uDuration-.039,t)*outAt(.73,1.88,age);
  float r=(.014+.064*trait.w*trait.w)*smoothstep(.0,.16,age);
  return vec4(p,r*fade*outAt(4.12,5.08,p.y));
}
`
const shell=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),rim=bell((r-.7)*7.9);
  float gleam=bell(length(f-vec2(-.37,.37))*5.71);
  vec3 c=mix(uBody,uGlow,.23+.56*rim)+1.4*gleam;
  return vec4(c,(.13+.53*rim+.52*gleam)*outAt(.74,.97,r));
}
`

export default function swordtail(s,motion){
  const {record:{birth,shed,home},own}=s
  const tips={...s,uniforms:motion.uniforms}
  const lines=copiesOf(12,i=>[[i%2?1:-1,i<6?0:1,i%6<2?.37:.11,Math.floor(i%6/2)-1],[0,0,0,0]])
  const foamLines=sheet(tips,'Paired jets and swordtail wakes',[7,5,3],[82,44,31],motion.code+surf,wake,
    {copies:lines,order:4,flat:true})
  const dropletsOut=spray(tips,'Foam shearing off the downstroke',1690,841,motion.code+foam)
  const pearlsIn=beads(s,'Glowing pearls on the staghorn tips',droplets(s,own.count,842),pearls)
  const up=spray(s,'Air escaping from the reef',456,843,bubbles,.36,shell)
  return intervals(s,...reef(s,landing),[foamLines,birth-.05,shed+.48],[dropletsOut,birth-.05,shed+.98],
    [pearlsIn,home-.083],[up,birth+.24])
}
