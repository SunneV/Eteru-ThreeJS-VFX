import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {frame} from '../scene.js'
import {swim} from './flight.js'

// Every section of the contrail uses the wing position at that precise
// moment. It remembers the banking turn even when the shoulders are level.
const streamer=swim+`
vec3 surface(vec2 q){
  float age=(1.-q.x)*seat.z;
  float t=uT-age,side=seat.x;
  vec3 p=ray(vec2(.5+side*.5,seat.y),t,1.);
  vec3 prior=ray(vec2(.5+side*.5,seat.y),t-.018,1.);
  vec3 fan=normalize(cross(p-prior,eyePoint()-p)+vec3(1e-6));
  float width=(.013+.061*age)*seat.w;
  float flow=sin(17.*age+4.5*t+trait.x);
  float span=(2.*q.y-1.)*width+age*(trait.y+.063*flow);
  p+=fan*span;
  p.xz+=age*(vec2(.31*side,-.66)+.24*breeze);
  p.y=max(.034,p.y-age*.25);
  return p;
}
`
const sheen=frame+`
vec4 paint(Hit h){
  float k=h.uv.x,t=uT-(1.-k)*h.seat.z;
  float fade=smoothstep(1.43,1.98,t)*outAt(4.31,4.59,t);
  float u=abs(2.*h.uv.y-1.);
  float n=strata(vec3(t*7.,h.trait.x,u));
  float line=bell(u*3.1)+.46*outAt(.0,1.,u);
  vec3 hue=mix(uBody,uGlow,h.trait.z);
  return vec4(hue*(.86+.92*n),fade*line*(.42+.53*n)*k*sqrt(k));
}
`

// The tips graze the surface on the last downstroke. Throw a sheet of
// water out from each contact, with a luminous fringe where it breaks.
const carve=swim+`
vec4 mote(float q){
  float t=seat.x,age=q*uDuration-t;
  if(age<0.||age>1.3)return vec4(0.);
  vec3 start=ray(vec2(.5+seat.y*seat.z,seat.w),t,1.);
  if(start.y>.10)return vec4(0.);
  float kick=grow(age,3.8);
  vec3 p=start;
  p.x+=seat.y*(.24+trait.z*1.75)*kick;
  p.y+=age*(1.43+3.34*trait.x-4.9*age);
  p.z-=kick*(.32+1.16*trait.y)+.41*age;
  p.xz+=.18*age*breeze;
  float foam=outAt(.38,1.28,age)*smoothstep(.007,.11,p.y);
  float size=(.011+.038*trait.w*trait.w);
  #if OCTAVES < 4
  size*=OCTAVES==1?1.77:1.26;
  #endif
  return vec4(p,size*foam);
}
`
const whitewater=frame+`
vec4 speck(vec2 f,float speed){
  float d=length(f),core=bell(d*3.);
  vec3 c=mix(uBody,uGlow,.59*vTrait.y*vTrait.y);
  c=mix(c,vec3(.69,.94,1.),core);
  return vec4(c*(.55+core*1.22)*uPower,.74*outAt(.09,1.,d));
}
`

export const tide=`
float breakRadius(float a,float age){
  float speed=4.83*grow(age,1.34);
  return speed*(1.+.037*sin(a*5.+uPattern)+.028*sin(a*9.+uDirection*age));
}
float high(float a,float age){
  float swell=1.09+.26*sin(a*7.+uPattern)+.16*sin(a*12.-age*3.95);
  return swell*grow(age,25.)*outAt(.11,1.83,age);
}
`
const surge=frame+tide+`
vec3 surface(vec2 q){
  float age=uT-uHit;
  if(age<0.||age>2.65)return vec3(0.);
  float a=q.x*turn,b=q.y;
  vec2 dir=unitAt(a);
  float n=lattice(vec3(dir*13.,uPattern+b*1.36-age*2.7));
  float h=high(a,age)*(1.+.61*(n-.5));
  float r=breakRadius(a,age);
  float crest=sin(b*2.82)*.46*b;
  vec2 p=dir*max(0.,r+(b-1.)*.84+h*(.07*crest+.29*b*b));
  return vec3(p.x,.03+h*(b*b*1.09+crest),p.y);
}
`
const lace=frame+tide+`
vec4 paint(Hit h){
  float age=uT-uHit,b=h.uv.y;
  vec3 p=vec3(unitAt(h.uv.x*turn)*7.,uPattern+b*2.61-age*1.08);
  float froth=strata(p);
  float grit=lattice(p*3.+froth*2.83);
  float thread=bell((froth-.44)*16.);
  float crest=bell((b-.77-.19*froth)*13.);
  float wave=smoothstep(.04,.77,b)*smoothstep(.34,.67,froth+.12*grit);
  float fade=grow(age,14.)*outAt(.31,2.24,age)*outAt(.94,1.,b);
  float cut=outAt(.54,.91,b+age*.16-.54*grit);
  vec3 glow=mix(uBody,uGlow,.11+.63*crest);
  vec3 c=uDeep*.17+glow*(.17+.59*crest+.38*thread);
  return vec4(c*uPower,fade*cut*(.31*wave+crest*.48+thread*.18));
}
`
const skirt=frame+tide+`
vec4 mote(float q){
  float t=q*uDuration-uHit,age=t-seat.y;
  if(age<0.||age>1.76)return vec4(0.);
  float a=seat.x+age*trait.x*.21*uDirection;
  float h=high(seat.x,seat.y);
  float r=breakRadius(seat.x,seat.y)+.25*h+age*(.91+.92*trait.w)*exp(-.51*age);
  vec2 p=unitAt(a)*r+.16*age*breeze;
  float lift=.14+h*(.46+.47*trait.z)+age*(seat.z-4.91*age);
  float bounce=max(.045,lift);
  float live=outAt(.23,1.58,age)*outAt(1.16,2.73,t);
  return vec4(p.x,bounce,p.y,seat.w*live);
}
`
const pearl=frame+`
vec4 speck(vec2 f,float speed){
  float d=length(f),core=bell(d*3.);
  vec3 c=mix(uBody,uGlow,smoothstep(.29,.83,vTrait.y));
  return vec4(c*(.67+1.7*core)*uPower,.8*outAt(.02,1.,d));
}
`

export function ocean({group,uniforms,detail,loose,recipe,hit}){
  const r=dice(recipe.seed,812),base={uniforms,detail,fit:true}
  const lit={...base,flat:true,transparent:true,blending:AdditiveBlending}
  const wakes=surface(group,{...lit,name:'Bioluminescent wakes',columns:detail.pick(74,49,26),rows:detail.pick(6,4,2),
    copies:copiesOf(8,i=>[
      [i%2?1:-1,r.next(),r.range(.49,.94),i<2?2.36:.66],
      [r.range(0,6.28),i<2?0:r.range(-.17,.17),i<2?.04:r.range(.35,.91),0]]),
    shape:streamer,paint:sheen,order:4})
  const fins=motes(group,{...base,name:'Spray off both fins',copies:copiesOf(loose(2310,325),i=>[
    [r.range(4.32,4.91),i%2?1:-1,r.range(.41,.5),r.next()],[r.next(),r.next(),r.next(),r.next()]]),
    mote:carve,speck:whitewater,stretch:3.47,order:7})
  const wave=surface(group,{...lit,name:'Breaking wave',columns:detail.pick(196,128,64),rows:detail.pick(22,16,8),
    shape:surge,paint:lace,order:5,closed:true})
  const crest=motes(group,{...base,name:'Gilt on the crest',copies:copiesOf(loose(3570,621),()=>[
    [r.range(0,6.283),r.range(.05,1.65),r.range(-.61,2.15),r.range(.009,.034)*detail.pick(1,1.29,1.82)],
    [r.next(),r.next(),r.next(),r.next()]]),mote:skirt,speck:pearl,stretch:2.68})
  return t=>{
    // The longest wake samples the wing .94 s before the current frame.
    wakes.visible=t>1.38&&t<5.58
    fins.visible=t>4.27&&t<6.26
    wave.visible=t>hit-.04&&t<hit+2.7
    crest.visible=t>hit-.04&&t<hit+2.78
  }
}
