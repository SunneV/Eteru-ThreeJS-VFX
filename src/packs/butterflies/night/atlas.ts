import {AdditiveBlending} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {turned} from '../../../core/formKit/solids.js'
import {frame} from '../habitat.js'
import {dust} from './dust.js'

export const landing=`
vec3 landing(float slot){
  float a=turn*slot/uCount+.13*uPattern;
  float r=3.12+.34*sin(slot*2.7+uPattern);
  vec2 p=unitAt(a)*r;
  float y=.87+.23*sin(slot*3.1+uPattern)+(.43+.15*uLayout)*(1.-sin(a));
  return vec3(p.x,y,p.y*.84);
}
`

const wick=frame+landing+`
float downwash(float t){
  float lag=t-uLaunch;
  return smoothstep(.0,.18,lag)*outAt(.18,.79,lag);
}
float scaleOf(float slot){
  return slot<0.?1.:.43+.12*(.5+.5*cos(slot+uPattern));
}
float ignition(float slot){
  return uReturn-.071*cos(2.4*slot+uPattern);
}
float lampLight(float t,float slot){
  if(slot<0.)return grow(t,4.6)*(1.+.34*bell((t-uBirth)*4.))*outAt(uHit+.44,uShed+.2,t);
  float age=t-ignition(slot);
  return grow(age+.04,15.)*outAt(.42,.91,age);
}
float lampLife(float t,float slot){
  if(slot<0.)return smoothstep(.02,.71,t)-smoothstep(uHit+.22,uShed+.62,t);
  float rise=t-uHit-.26-.085*slot;
  return smoothstep(.0,.93,rise)-smoothstep(uReturn+.25,uDuration-.085,t);
}
vec3 lantern(float t,float slot){
  if(slot<0.){
    float released=smoothstep(-.1,1.46,t-uBirth);
    return vec3(0.,uOrigin-.61*released-.091*downwash(t),0.);
  }
  vec3 p=landing(slot);
  float rise=t-uHit-.26-.085*slot;
  float rest=outAt(uShed,uReturn-.26,t);
  float escape=grow(t-uReturn-.15,2.4);
  p.y=mix(.19,p.y,smoothstep(.0,1.1,rise))+.11*sin(t*3.52+slot)*rest+escape*1.25;
  p.xz+=unitAt(slot*4.+uPattern)*.17*sin(t*1.47+slot)*rest+breeze*.026*escape;
  return p;
}
vec3 shutter(float t,float slot,float side,float w,float v){
  float a=turn*side/8.+uDirection*(.54+.12*sin(slot+t*uPath));
  float unfold=slot<0.?smoothstep(-.56,.39,t-uBirth):0.;
  float sway=slot<0.?grow(t-uHit,15.)*exp(-max(.0,t-uHit)*2.):0.;
  float h=2.*v-1.,rolls=cos(v*turn*13.),flutter=sin(2.36*side+2.*t);
  float r=.41+.32*cos(h*1.56)+.012*rolls;
  float split=1.32*unfold+.19*sway+.12*unfold*flutter;
  if(slot<0.){
    // The hinges stay pressed open until the trailing wings clear the cords.
    float hold=smoothstep(.0,.21,t-uLaunch-.038*v)*outAt(uHit-.67,uHit-.09,t);
    split=mix(split+.146*downwash(t-.038*v),1.67+.02*flutter,hold);
  }
  float fan=w*turn/16.*(1.-.19*unfold*v);
  vec2 local=vec2(r*cos(fan)-.41,1.62*v);
  local=spun(-split)*local;
  vec2 p=spun(a)*vec2(.41+local.x,r*sin(fan));
  vec3 q=vec3(p.x,local.y-.81,p.y);
  if(slot<0.)q.y+=unfold*(.15+.22*v);
  return lantern(t,slot)+scaleOf(slot)*q;
}
`

const screens=wick+`
vec3 surface(vec2 q){
  return shutter(uT,seat.x,seat.y,q.x*2.-1.,q.y);
}
`
const rice=wick+`
vec4 paint(Hit h){
  if(h.pos.y<.023)discard;
  float slot=h.seat.x,v=h.uv.y,w=h.uv.x*2.-1.;
  vec3 p=vec3(w,v*4.,h.seat.y+uPattern);
  float fibre=lattice(p*vec3(73.,14.,1.));
  float n=strata(p*2.8);
  float live=lampLife(uT,slot);
  float edge=live-.43*n-.27*v-.13*fibre;
  if(edge<=.0)discard;
  float lit=lampLight(uT,slot);
  float flash=bell((uT-uHit-.2)*4.3);
  float ribs=ink(abs(w)-.97,.027)+.27*ink(sin(turn*13.*v),.25);
  float lip=outAt(.03,.094,min(v,1.-v));
  float gold=ink(abs(v-.5)-.412,.013)+ink(abs(w)-.86,.016);
  float paper=.86+.19*(n-.5)+.2*(fibre-.5);
  float flame=bell((v-.39+.061*sin(uT*9.+n*3.))*2.7);
  float mottled=bell((n-.46)*13.)*.23;
  vec3 ricePaper=mix(uDeep*.31,uBody,.12+.53*lit)*paper;
  ricePaper+=uBody*(.11+.23*flash)*keyed(h.normal);
  ricePaper+=mix(uBody,uGlow,.061+.28*flame)*lit*(.18+flame*.93);
  vec3 brass=mix(uDeep*.17,uBody,.15*n)+uGlow*gloss(h.normal,h.view,13.);
  vec3 c=mix(ricePaper,brass,clamp(ribs+lip+mottled,.0,1.));
  float angle=atan((v-.49)*4.,w+.001);
  float petal=length(vec2(w,(v-.49)*4.))-.37-.19*cos(5.*angle+.18*h.seat.y);
  float printEdge=ink(petal,.033)+.57*ink(petal+.13,.023);
  c=mix(c,uDeep*.23,smoothstep(.22,.91,printEdge)*.93);
  c+=mix(uBody,uGlow,.51)*gold*(.17+.28*lit);
  c+=mix(uBody,uGlow,.27)*outAt(.0,.071,edge)*(1.+flash)*uPower;
  return vec4(c,.76+.24*min(1.,lip+ribs));
}
`
const bowl=wick+`
void pose(inout vec3 p,inout vec3 n){
  p.y-=.81;
  p=lantern(uT,seat.x)+p*scaleOf(seat.x);
}
`
const enamel=wick+`
vec4 paint(Hit h){
  float n=strata(h.rest*14.);
  float cut=lampLife(uT,h.seat.x)-.53*n;
  if(cut<.027||h.pos.y<.024)discard;
  float lit=lampLight(uT,h.seat.x);
  float bevel=bell(sin(h.rest.y*64.)*3.);
  vec3 c=mix(uDeep*.1,uBody,.38*n+.23*lit);
  c+=uGlow*(gloss(h.normal,h.view,29.)+bevel*.23+.32*lit);
  return vec4(c+uBody*outAt(.0,.08,cut),1.);
}
`
const flames=wick+`
vec3 surface(vec2 q){
  float slot=seat.x,v=q.y;
  float a=turn*q.x+seat.y+uT*1.6;
  float lit=lampLight(uT,slot);
  float tip=sin(uT*6.8+slot+v*1.3);
  float r=.26*sin(v*3.14159)*(1.17-v)*(.82+.21*sin(4.*a+v*11.));
  vec2 p=unitAt(a)*r+v*v*unitAt(seat.y+uT*2.1)*.19;
  float y=-.69+v*(.98+.31*tip+seat.z*.35)*lit;
  // The wick ducks below the thorax before it rises. The downstroke
  // flattens the flame once more and pushes its two tips apart.
  if(slot<0.){
    float clear=smoothstep(-.28,.01,uT-uBirth)*outAt(.24,.93,uT-uLaunch);
    y=mix(y,-.69,.77*clear+.12*downwash(uT));
    p+=unitAt(seat.y+uPattern)*.17*v*downwash(uT);
  }
  return lantern(uT,slot)+scaleOf(slot)*vec3(p.x,y,p.y);
}
`
const fire=wick+`
vec4 paint(Hit h){
  float v=h.uv.y;
  float lit=lampLight(uT,h.seat.x);
  float f=strata(vec3(unitAt(h.uv.x*turn)*2.,v*4.-uT*3.6));
  float edge=outAt(.31,.98,v+.63*(f-.5));
  vec3 c=mix(uGlow,uBody,smoothstep(.09,.75,v));
  return vec4(c*(.61+f)*uPower,.56*lit*edge*smoothstep(.0,.13,v));
}
`
const pool=wick+`
vec3 surface(vec2 q){
  vec3 p=lantern(uT,seat.x);
  p.xz+=(2.*q-1.)*(seat.x<0.?2.56:1.55);
  p.y=.025;
  return p;
}
`
const glow=wick+`
vec4 paint(Hit h){
  vec2 p=h.uv*2.-1.;
  float n=lattice(vec3(h.pos.xz*4.1,uT*.48));
  float flame=lampLight(uT,h.seat.x);
  float light=bell(length(p)*2.1)*(.43+.39*n);
  return vec4(uBody*(.64+.59*n),light*flame*outAt(.72,.99,length(p)));
}
`
const embers=wick+`
vec4 mote(float q){
  float t=q*uDuration;
  float slot=seat.y<.54?-1.:seat.x;
  float start=slot<0.?mix(.16,uShed,seat.z):ignition(slot)+.45*seat.z;
  float age=t-start;
  if(age<0.||age>1.92)return vec4(0.);
  vec3 p=shutter(start,slot,floor(8.*seat.w),trait.z*2.-1.,trait.y);
  float surge=bell((start-uHit)*3.1);
  p.xz+=unitAt(seat.w*turn)*grow(age,2.3)*(.32+.73*trait.x+.74*surge);
  if(slot<0.)p+=vec3(cos(seat.w*turn),-.49,sin(seat.w*turn))*.62*downwash(t)*grow(age,6.);
  p+=wander(q*1.57,trait.x)*.31*age;
  p.y+=age*(1.73+.82*trait.w-.64*age);
  float live=outAt(.38,1.74,age)*outAt(uDuration-.27,uDuration-.045,t);
  return vec4(p,(.007+.018*trait.x)*live*smoothstep(.0,.16,p.y));
}
`

// The silk cords stay attached to the tops of the shutters until the knot
// parts. The cut ends drag behind the brass as each shutter swings out.
const cords=wick+`
vec3 surface(vec2 q){
  float v=q.x,a=q.y*turn,slot=seat.x;
  vec3 centre=lantern(uT,slot);
  float k=scaleOf(slot);
  float loose=slot<0.?smoothstep(-.55,-.03,uT-uBirth-.095*v):0.;
  float radius=k*.013;
  vec3 p;
  if(seat.y<8.){
    vec3 tip=shutter(uT,slot,seat.y,0.,1.);
    vec3 knot=centre+vec3(0.,1.43*k,0.);
    vec3 drop=tip+vec3(sin(seat.y),-.61,cos(seat.y))*.43;
    p=mix(tip,mix(knot,drop,loose),v);
    p.y+=k*.082*sin(3.14159*v);
    radius+=k*.069*bell((v-.87)*15.);
  }else{
    float angle=seat.y*2.09+v*1.57;
    p=centre-vec3(0.,.97*k,0.);
    p.y-=v*min(.56*k,max(.0,p.y-.04));
    p.xz+=unitAt(angle)*k*(.019+.077*v*v)+v*breeze*.017;
    p.x+=.094*sin(4.37*uT-3.1*v+slot)*v*k;
    radius=k*(.026+.047*bell((v-.17)*15.)+.028*v);
  }
  p.xz+=unitAt(a)*radius;
  return p;
}
`
const tassel=wick+`
vec4 paint(Hit h){
  float slot=h.seat.x,v=h.uv.x;
  float grain=sin(24.*v+3.*turn*h.uv.y);
  float burn=lampLife(uT,slot)-.42*v-.12*(.5+.5*grain);
  if(burn<.11||h.pos.y<.03)discard;
  float gold=bell((v-(h.seat.y<8.?.87:.17))*13.);
  vec3 c=mix(uDeep*.74+uBody*.19,uGlow*.72,gold);
  c+=uBody*(.17+.1*grain+.36*lampLight(uT,slot));
  return vec4(c+uGlow*(gloss(h.normal,h.view,14.)+.25*fresnel(h.normal,h.view,2.)),1.);
}
`

export default function build(s){
  const {group,detail,own,uniforms}=s,base={detail,uniforms}
  const lit={...base,flat:true,transparent:true,blending:AdditiveBlending}
  const n=own.count+1,copies=copiesOf(n,i=>[[i-1,0,0,0],[0,0,0,0]])
  surface(group,{...base,name:'Ribbed paper shutters',columns:detail.pick(11,7,4),rows:detail.pick(48,28,12),
    copies:copiesOf(8*n,i=>[[Math.floor(i/8)-1,i%8,0,0],[0,0,0,0]]),
    shape:screens,paint:rice,transparent:true,order:4})
  bodies(group,{...base,name:'Lacquered oil bowls',copies,geometry:turned([
    [0,-.17],[.17,-.17],[.21,-.12],[.34,-.1],[.39,-.06],[.44,-.06],[.45,.02],[.41,.03],[.36,.0],[0,.0]
  ],detail.pick(36,21,12)),pose:bowl,paint:enamel})
  surface(group,{...lit,name:'Living wicks',columns:detail.pick(23,16,9),rows:detail.pick(22,16,8),
    copies:copiesOf(n*2,i=>[[Math.floor(i/2)-1,i%2*3.14,i%2,0],[0,0,0,0]]),shape:flames,paint:fire,order:5})
  surface(group,{...lit,name:'Lantern pools',columns:1,rows:1,copies,shape:pool,paint:glow,order:1})
  surface(group,{...base,name:'Silk cords and tassels',columns:detail.pick(22,15,8),rows:detail.pick(6,4,3),
    copies:copiesOf(11*n,i=>[[Math.floor(i/11)-1,i%11,0,0],[0,0,0,0]]),shape:cords,paint:tassel})
  dust(s,'Smouldering fibres',952,2910,embers)
}
