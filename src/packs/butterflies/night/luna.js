import {AdditiveBlending,SphereGeometry} from 'three'
import {bodies,copiesOf,mark,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {dust} from './dust.js'
import {bough,willow} from './willow.js'

export const landing=`
vec3 landing(float slot){
  float f=slot*2./(uCount-1.)-1.;
  float arch=.89+.23*uLayout;
  float y=.73+arch*f*f+.14*sin(2.4*slot+uPattern);
  return vec3(3.21*f*uSize,y,-1.69+f*f*1.41+.36*sin(uPattern+f*3.));
}
`

const silk=frame+landing+willow+`
float tear(float t,float v){
  // Moonlit fibres unwind from the crown. The last turns cradle the
  // folded wings, then fall behind as the moth straightens.
  return smoothstep(-.39,.51,t-uBirth-.46*(v-.5)-.11*v*v);
}
float unravel(float t,float v,float slot){
  float cut=t-uDuration+.94-.28*v-.22*fract(slot*.618);
  return smoothstep(0.,.39,cut);
}
vec3 bud(float t,float v,float a){
  float k=sin(turn*.5*v);
  float r=.63*pow(max(0.,k),.73)*(.81+.29*v)*uSize;
  float angle=a+.26*uDirection*sin(t*2.7+v*1.92);
  vec2 p=unitAt(angle)*r;
  return vec3(p.x+.066*k*sin(t*3.4),uOrigin+(.5-v)*1.71,p.y);
}
// The same centreline carries the silk and the wet pearls that form on it.
vec3 dropLine(float t,float v,float slot){
  vec3 from=anchor(slot),to=landing(slot);
  float age=t-uHit-.22*(1.-v);
  float snap=grow(age,21.)*exp(-max(0.,age)*1.67)*cos(age*8.);
  float flutter=.35*sin(t*1.84+slot+v*3.6)+.15*sin(t*2.6-v*6.+slot);
  float tension=.35+.26*uLayout;
  vec3 shift=vec3(flutter+tension*snap*uDirection,-.37,.49*flutter-.53*snap);
  // Tension travels from the middle threads out to the sides. Both
  // ends remain tied to their branch and future pearl socket.
  float side=slot*2./(uCount-1.)-1.;
  float lag=t-uLaunch-.14*abs(side);
  float gust=smoothstep(.0,.2,lag)*outAt(.2,.96,lag);
  float part=smoothstep(-.23,.17,t-uBirth)*outAt(.53,1.47,lag);
  shift.xz+=vec2(.72*side*gust,-.64*part-.43*gust);
  vec3 q=mix(from,to,v)+sin(3.14159*v)*shift;
  q.xz+=sin(3.14159*v)*breeze*.043;
  return q;
}
vec3 spindle(float t,float v,float slot,float ply){
  float w=clamp((v-.39)/.61,0.,1.);
  float k=turn*slot/uCount+uPattern;
  float a=k+turn*(2.47*uPath*w+ply*.092)*uDirection;
  vec3 p=bud(t,w,a);
  if(v<.39){
    vec3 guide=branch((slot/(uCount-1.)-.5)*.24+.16*uDirection);
    p=mix(guide,p,v/.39);
  }
  float loose=tear(t,w);
  p=mix(p,dropLine(t,v,slot),loose);
  p.xz+=unitAt(k+7.*v)*sin(v*3.14159)*(.053*ply+.47*sin(loose*3.14159));
  p.z-=1.87*loose*(1.-loose)*sin(v*3.14159);
  p.y-=.91*unravel(t,v,slot);
  return p;
}
vec3 swag(float t,float v,float slot,float ply){
  vec3 a=landing(slot),b=landing(slot+1.);
  float lag=t-uHit-.2*abs(.5-v);
  float strike=.17*grow(lag,21.)*sin(lag*9.)*exp(-1.86*max(0.,lag));
  float bow=.21+.13*ply+.06*sin(1.63*t+slot)+strike;
  vec3 p=mix(a,b,v);
  return p+sin(3.14159*v)*vec3(.04*sin(slot+t),-bow,.11*ply+.14*strike);
}
`

const husk=silk+`
vec3 surface(vec2 q){
  float v=q.y,a=q.x*turn;
  vec3 p=bud(uT,v,a);
  p.xz*=.98+.041*lattice(vec3(p*8.));
  float gap=tear(uT,v);
  p.xz+=unitAt(a)*gap*.42;
  p.y-=gap*.51;
  p.z-=1.38*smoothstep(-.33,.115,uT-uBirth);
  return p;
}
`
const gauze=silk+`
vec4 paint(Hit h){
  float v=h.uv.y,a=h.uv.x*turn;
  vec3 p=vec3(unitAt(a),v*2.);
  float grain=strata(p*4.3+uPattern);
  float spool=strata(vec3(unitAt(a+v*12.)*2.,v*93.+grain*3.));
  float braid=.5+.5*cos(9.*a+v*37.+.19*uT+grain*1.93);
  float open=tear(uT,v);
  float knots=smoothstep(.03,.81,uT-v*.38)-open*1.45-.53*grain-.24*spool;
  float spunOff=smoothstep(-.41,.023,uT-uBirth);
  float veil=1.-spunOff*bell((v-.48)*2.34)*.6;
  if(knots<.01)discard;
  float edge=fresnel(h.normal,h.view,1.66);
  float thread=bell((spool-.57)*11.);
  vec3 satin=mix(uDeep,uBody,(.22+.47*spool)*(.32+.68*keyed(h.normal)));
  vec3 heart=mix(uBody,uGlow,spool)*.61*bell((v-.47)*4.1)*bell((uT-uBirth+.1)*3.64);
  return vec4((satin+heart+uGlow*(.17*thread+.36*edge+bell(knots*9.)*open))*veil,(.24+.61*braid)*smoothstep(.0,.19,knots));
}
`

const wind=silk+`
vec3 lineAt(float v){
  if(seat.z>.5)return swag(uT,v,seat.x,seat.y);
  return spindle(uT,v,seat.x,seat.y);
}
vec3 surface(vec2 q){
  vec3 p=lineAt(q.x);
  vec3 side=normalize(cross(eyePoint()-p,lineAt(q.x+.001)-p)+vec3(1e-7));
  return p+(q.y*2.-1.)*side*seat.w;
}
`
const gleam=silk+`
vec4 paint(Hit h){
  float v=h.uv.x,w=h.uv.y*2.-1.,slot=h.seat.x;
  float arc=h.seat.z,age=uT-uHit;
  float pulse=bell((age-.4*(1.-v))*6.)+.78*bell((uT-uReturn-.33*(1.-v))*8.);
  float stitch=lattice(vec3(v*34.,slot,h.seat.y+uT*.74));
  float beam=bell((v-.91*uT+.11*h.seat.y)*11.);
  float life=arc>.5?smoothstep(.3,1.81,uT-uBirth-.41*v):smoothstep(.0,.36,uT-.58*v);
  float spunOut=smoothstep(.71,1.,v);
  float light=mix(.083+.14*spunOut,.48,arc)+.23*pulse+.26*beam;
  float start=.37+.63*smoothstep(1.63,2.44,uT);
  light*=mix(start,1.,arc)*(.52+.48*smoothstep(-.11,.63,uT-uBirth));
  float cut=outAt(.0,1.,unravel(uT,v,slot)+.2*stitch);
  float core=ink(w,.18)+.21*bell(w*1.8);
  vec3 hue=mix(uBody,uGlow,.08+.58*stitch);
  return vec4(hue*light*(.43+.75*stitch)*uPower,life*cut*core);
}
`

const beads=silk+`
void pose(inout vec3 p,inout vec3 n){
  float along=seat.y;
  vec3 q=seat.z>.5?swag(uT,along,seat.x,0.):dropLine(uT,along,seat.x);
  float age=uT-uReturn-.27*(1.-along);
  float fall=max(0.,age-.37-.17*trait.x);
  q.y-=4.9*fall*fall;
  float live=smoothstep(-.19,.13,age)*outAt(uDuration-.31,uDuration-.061,uT);
  p=q+p*seat.w*live;
}
`
const nacre=frame+`
vec4 paint(Hit h){
  if(h.pos.y<.03)discard;
  float rim=fresnel(h.normal,h.view,1.6),shine=gloss(h.normal,h.view,23.);
  float bands=dot(h.normal,h.view)*11.+h.normal.y*3.;
  vec3 film=.5+.5*cos(vec3(.0,2.,4.)+bands);
  vec3 c=mix(uBody,uGlow,.41+.37*keyed(h.normal))*(.36+.56*keyed(h.normal));
  c+=film*rim*.69+uGlow*(1.71*shine+rim*.29);
  return vec4(c+uGlow*bell((uT-uReturn-.04)*9.)*uPower,1.);
}
`
const floss=silk+`
vec4 mote(float q){
  float t=q*uDuration;
  float age=t-uBirth-.72*seat.y+.31;
  float fan=grow(age,2.1)*outAt(1.,2.2,age);
  vec3 p=spindle(t,seat.y,seat.x,seat.z*3.-1.);
  vec3 drift=wander(q*.81,trait.y)*(.24+.87*fan);
  float clap=grow(t-uHit,6.)*outAt(.31,1.53,t-uHit);
  drift+=clap*(p-vec3(0.,uHeight,0.))*.26*trait.w;
  float live=smoothstep(.0,.64,t-.45*seat.y)*outAt(uReturn+.17,uDuration-.11,t);
  float burst=grow(t-uReturn,4.);
  p=mix(p+drift,landing(seat.x)+wander(q,trait.z)*burst,burst);
  return vec4(p,live*(.004+.015*trait.x*trait.x)*smoothstep(.02,.19,p.y));
}
`
const reflected=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.91,uPattern+uT*.23));
  float moon=bell(length(p*vec2(.73,.97))*.78)*outAt(.2,1.3,uT-uBirth);
  float arc=bell((r-4.1*grow(uT-uHit,3.8)-n*.27)*6.)*outAt(.24,1.11,uT-uHit)*step(uHit,uT);
  float light=smoothstep(.0,.78,uT)*outAt(uDuration-.84,uDuration-.11,uT);
  return vec4(mix(uDeep,uBody,n),(.39*moon+.53*arc)*light*n*outAt(3.2,4.49,r));
}
`

export default function build(s){
  const {group,detail,own,uniforms}=s,n=own.count,base={detail,uniforms}
  surface(group,{...base,name:'Braided moon silk',columns:detail.pick(93,56,26),rows:detail.pick(61,32,14),
    shape:husk,paint:gauze,closed:true,transparent:true})
  const lines=copiesOf(4*n+3*(n-1),i=>{
    const swag=i>=4*n,j=swag?i-4*n:i
    return [[Math.floor(j/(swag?3:4)),swag?j%3:j%4-1.5,swag?1:0,swag?.026:.034],[0,0,0,0]]
  })
  surface(group,{...base,name:'Unwinding silver filaments',copies:lines,transparent:true,flat:true,
    blending:AdditiveBlending,columns:detail.pick(139,87,48),rows:detail.pick(4,2,1),shape:wind,paint:gleam})
  bodies(group,{...base,name:'Moon pearls',geometry:new SphereGeometry(1,detail.pick(17,12,8),detail.pick(12,9,6)),
    copies:copiesOf(5*n+3*(n-1),i=>{
      const arc=i>=5*n,j=arc?i-5*n:i,k=arc?j%3:j%5
      return [[Math.floor(j/(arc?3:5)),arc?(k+1)/4:1.-k*.083,arc?1:0,arc?.056:k?.083-.009*k:.163],
        [s.roll.next(),0,0,0]]
    }),pose:beads,paint:nacre})
  bough(s)
  dust(s,'Silk dust',917,2370,floss)
  mark(group,{...base,name:'Scattered moonlight',radius:4.54,paint:reflected,blending:AdditiveBlending})
}
