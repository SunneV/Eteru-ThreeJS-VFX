import {AdditiveBlending} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../core/formKit/parts.js'
import {crystal} from '../../../core/formKit/solids.js'
import {frame} from '../habitat.js'

export const landing=`
vec3 landing(float slot){
  float a=slot*turn/uCount+.13*uPattern;
  vec2 p=unitAt(a)*(2.97+.39*cos(uLayout+3.*a));
  return vec3(p.x,.69+.45*(1.-sin(a))+.16*cos(a*3.),p.y*.83);
}
`
const pylons=landing+`
float strikeAt(float slot){return uHit+.134+.069*cos(6.23*slot/uCount+uPattern);}
float contacted(float slot,float t){
  float elapsed=t-strikeAt(slot);
  return grow(elapsed,58.)*outAt(.13,.74,elapsed);
}
vec3 tip(float slot,float t){
  float j=slot/uCount;
  vec3 p=landing(slot);
  p.y*=smoothstep(.05,.79,t-.33*j)*outAt(uReturn+.29,uDuration-.08,t+.11*j);
  float gap=smoothstep(uBirth-.21,uLaunch-.21,t)*outAt(uShed+.68,uReturn-.16,t);
  p.y*=1.-.68*gap;
  p.y-=.21*contacted(slot,t);
  return p;
}
`
const column=frame+pylons+`
void pose(inout vec3 p,inout vec3 n){
  float slot=seat.x;
  vec3 top=tip(slot,uT);
  vec2 axis=normalize(top.xz);
  float inset=seat.z;
  p.y*=top.y*inset;
  p.xz*=.7+.39*inset;
  p.xz=spun(seat.y+uDirection*.76*outAt(.0,1.22,uT))*p.xz;
  p.xz+=top.xz+unitAt(seat.y)*seat.w+axis*.24*(top.y-p.y);
  p.y-=.027;
  n.xz=spun(seat.y)*n.xz;
}
`
const prism=frame+pylons+`
vec4 paint(Hit h){
  if(h.pos.y<.021)discard;
  float slot=h.seat.x,arrival=bell((uT-uReturn)*7.);
  float charge=bell((uT-uBirth+.16)*3.61)+contacted(slot,uT)+arrival;
  float flow=bell((h.rest.y-.51-.44*sin(4.2*uT+slot))*14.);
  float band=ink(fract(h.rest.y*5.2)-.5,.034)*h.edge;
  float n=strata(7.*h.rest+uPattern+slot);
  vec3 inner=mix(uDeep,uBody,n*.39)*(.32+.94*keyed(h.normal));
  inner+=uBody*(.39*h.edge+.28*flow+.21*band);
  inner+=uGlow*(.56*gloss(h.normal,h.view,21.)+charge*(.47*h.edge+.61*h.rest.y));
  return vec4(inner,1.);
}
`

// A growing leader stops at the tip of a conductor. At the clap each
// wing feeds the conductors on its own side, then the return current
// jumps along the ring. All jitter vanishes at the two points of contact.
const bolt=pylons+`
vec3 jagged(vec3 src,vec3 dst,float s,float id){
  vec3 p=mix(src,dst,s);
  float tick=floor(uT*17.);
  vec3 offset=vec3(0.);
  for(int j=0;j<4;j++){
    float band=exp2(float(j))*4.;
    float i=floor(s*band);
    vec3 a=cellular3(vec3(i,id+band,tick));
    vec3 b=cellular3(vec3(i+1.,id+band,tick));
    offset+=(mix(a,b,fract(s*band))-.5)*(2.74/band);
  }
  return p+sin(3.141593*s)*offset;
}
vec3 surface(vec2 q){
  float slot=seat.x,role=seat.y;
  bool forward=role<.5;
  float goal=forward?uBirth-.27*seat.z:strikeAt(slot);
  float age=uT-goal;
  if(age<-.59||age>.73)return vec3(0.);
  vec3 top=tip(slot,uT),centre=vec3(0.,uOrigin,0.);
  float side=top.x<0.?-1.:1.;
  vec3 from=forward?top:wingAt(vec2(.98,.34),0.,side,uT);
  vec3 to=forward?centre:top;
  float elapsed=age;
  if(role>1.5){
    from=top;
    to=tip(mod(slot+1.,uCount),uT);
    elapsed-=.13;
  }
  float advance=forward?smoothstep(-.51,.0,elapsed):smoothstep(-.10,.0,elapsed);
  float s=advance*q.x;
  vec3 p=jagged(from,to,s,seat.w);
  vec3 axis=normalize(to-from+vec3(.001));
  vec3 crossway=normalize(cross(axis,vec3(.14,1.,.04)));
  vec3 up=cross(axis,crossway);
  vec2 rim=unitAt(q.y*turn);
  float width=(.012+.023*bell(age*19.))*(role>1.5?.6:1.);
  return p+(crossway*rim.x+up*rim.y)*width*advance;
}
`
const discharge=frame+pylons+`
vec4 paint(Hit h){
  float slot=h.seat.x,role=h.seat.y;
  bool forward=role<.5;
  float goal=forward?uBirth-.27*h.seat.z:strikeAt(slot);
  float age=uT-goal;
  float flash=forward?outAt(.0,.105,age):outAt(.021,.34,age);
  if(role>1.5)flash=outAt(.24,.57,age);
  float snap=.38+.62*bell((age-.021)*18.);
  float flicker=.65+.35*cos(uT*96.+slot);
  vec3 c=mix(uBody,uGlow,.21+.74*bell((h.uv.x-.94)*12.));
  return vec4((2.72*c+vec3(.37,.45,.77))*snap,flash*flicker);
}
`
const seed=frame+`
vec3 surface(vec2 q){
  float age=uT-uBirth;
  vec2 d=unitAt(turn*q.x+seat.x);
  float flare=grow(uT-.54,2.4);
  float l=q.y*3.14159;
  vec3 p=vec3(d.x*sin(l),cos(l),d.y*sin(l));
  float field=lattice(p*3.+uT*2.);
  // The ionised kernel drains back down the conductors from its centre
  // as the insect lifts off. The bright rim follows behind the wings.
  float release=smoothstep(-.19,.33,age);
  vec3 kernel=p*(.21+.19*field+seat.y*.39);
  vec3 arc=vec3(d.x*1.18,.19*p.y-.37,-.81+.14*d.y);
  arc.xy+=d*(.19+.078*field);
  return vec3(0.,uOrigin,0.)+mix(kernel,arc,release)*flare;
}
`
const plasma=frame+`
vec4 paint(Hit h){
  float n=strata(vec3(h.uv*vec2(13.,6.),uT*3.6));
  float flash=bell((uT-uBirth+.11)*12.);
  float line=bell((n-.59)*19.);
  vec3 c=mix(uBody,uGlow,n);
  return vec4(c,((1.-h.seat.y)*.54+.34*line+.56*flash)*outAt(-.075,.38,uT-uBirth));
}
`

const spurt=frame+pylons+`
vec4 mote(float q){
  float t=q*uDuration;
  float age=t-seat.y;
  if(age<0.||age>seat.z)return vec4(0.);
  vec3 p=tip(seat.x,seat.y);
  vec3 v=vec3((trait.x-.5)*4.3,1.49+trait.y*2.7,(trait.z-.5)*3.4);
  p+=age*v;
  p.y=max(.034,p.y-5.8*age*age);
  float cut=outAt(.55,1.,age/seat.z)*outAt(uReturn+.37,uDuration-.075,t);
  return vec4(p,seat.w*cut);
}
`
const spark=frame+`
vec4 speck(vec2 f,float speed){
  return vec4(mix(uBody,uGlow,vTrait.w),outAt(.0,.93,length(f)));
}
`
const ground=frame+`
vec4 mark(vec2 p,float r,float a){
  float n=lattice(vec3(3.4*p,uPattern));
  float arcs=ink(sin(a*uCount+uPattern+r*1.52+n),.053);
  float ring=ink(r-3.07+.17*n,.026)+.46*ink(r-2.67,.022);
  float wave=bell((r-4.1*grow(uT-uHit,5.))*4.)*bell((uT-uHit-.31)*3.4);
  float ageOfGust=uT-uLaunch;
  wave+=bell((r-3.16*grow(ageOfGust,5.))*6.)*bell((ageOfGust-.21)*5.2)*smoothstep(.0,.04,ageOfGust);
  float hit=bell((uT-uReturn)*5.);
  float line=(arcs*.56+ring)*(.19+.62*hit)*smoothstep(.86,2.,r)+wave;
  float age=smoothstep(.04,1.09,uT)*outAt(uReturn+.28,uDuration-.04,uT);
  return vec4(mix(uBody,uGlow,hit),line*age*outAt(3.46,4.27,r));
}
`
export default function jay(s,motion){
  const {group,own,detail,uniforms,loose,roll,hit,record}=s
  const base={uniforms,detail},shine={...base,flat:true,transparent:true,blending:AdditiveBlending}
  bodies(group,{...base,name:'Charged fulgurites',geometry:crystal(roll,{sides:detail.pick(8,6,4),radius:.33,rings:2}),
    pose:column,paint:prism,copies:copiesOf(own.count*3,i=>[
      [i%own.count,roll.range(0,6.28),i<own.count?1:roll.range(.36,.79),i<own.count?0:.29],
      [roll.next(),0,0,0]])})
  surface(group,{...shine,uniforms:motion.uniforms,name:'Wing to stone',shape:motion.code+bolt,paint:discharge,
    columns:detail.pick(98,69,34),rows:detail.pick(6,4,3),
    copies:copiesOf(own.count*3,i=>[[i%own.count,Math.floor(i/own.count),roll.next(),roll.next()*33],[0,0,0,0]])})
  surface(group,{...shine,name:'Ionised kernel',shape:seed,paint:plasma,
    columns:detail.pick(76,51,28),rows:detail.pick(36,24,16),copies:copiesOf(2,i=>[[i,i,0,0],[0,0,0,0]])})
  motes(group,{...base,name:'Copper fire',fit:true,stretch:2.55,mote:spurt,speck:spark,
    copies:copiesOf(loose(2920,354),i=>[[Math.floor(i/3)%own.count,(i%3?hit+.18:record.home)+roll.range(.0,.24),
      roll.range(.26,.86),roll.range(.007,.032)*detail.pick(1,1.28,1.67)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])})
  mark(group,{...base,name:'Earthing ring',radius:4.5,paint:ground})
}
