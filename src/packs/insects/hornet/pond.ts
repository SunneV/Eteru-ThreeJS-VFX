import {Vector3,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pondFrame} from './mirror.js'
import {waterPass} from './score.js'

const samples=12,crestLife=1.67
const wake=(near,far)=>frame+pondFrame+`
uniform vec4 uTrace[${samples}];
uniform vec4 uChest;
float ring(vec2 p,float t){
  float radius=length(p);
  float q=radius-1.391*t;
  float wall=bell(q*8.)-.336*bell((q+.141)*7.23);
  float trail=sin(q*22.)*bell((q+.112)*4.791);
  return (.014*wall+.0043*trail)*exp(-1.29*t)*smoothstep(0.,.068,t)*(1.-smoothstep(1.13,2.38,t));
}
float surfaceHeight(vec2 p){
  float wind=lattice(vec3(2.42*p,uPattern+uT*.663));
  float a=sin(dot(vec2(4.23,8.72),p)+uT*1.63+uPattern+6.6*wind);
  float b=sin(dot(vec2(15.13,-11.31),p)-uT*2.48+uPattern+7.13*wind);
  float height=.00231*a+.00178*b+.0131*wind;
  float elapsed=uT-uHit;
  if(elapsed>0.&&elapsed<3.41){
    for(int i=0;i<${samples};i++){
      float tNear=elapsed-float(i)*${near.duration/(samples-1)};
      if(tNear<0.)break;
      float tFar=elapsed-${far.start-near.start}-float(i)*${far.duration/(samples-1)};
      vec4 pair=uTrace[i];
      height+=ring(p-pair.zw,tNear)*uPower;
      if(tFar>0.)height+=ring(p-pair.xy,tFar)*uPower;
    }
  }
  float d=length(p-uChest.xz);
  float downdraft=(1.-smoothstep(.76,2.74,uChest.y-water))*uChest.w;
  height+=.0081*sin(19.2*d-uT*14.63)*bell(1.66*(d-.921))*downdraft;
  height-=.021*bell(1.457*d)*downdraft;
  return height;
}
vec3 surface(vec2 q){
  vec2 p=(q*2.-1.)*vec2(3.69,2.526)*uPond.x;
  return vec3(p.x,water+surfaceHeight(p)*uPond.x,p.y);
}
`
const glass=(tint='')=>frame+pondFrame+`
uniform vec4 uChest;
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float r=shore(p);
  if(r>1.)discard;
  vec3 n=h.normal,v=h.view;
  vec3 ray=reflect(-v,n);
  float drift=.16*uT+.17*breeze.x;
  float stain=strata(vec3(.77*p+vec2(drift,.19),uPattern));
  float ripple=lattice(vec3(5.4*p-.63*n.xz,.56*uT+uPattern));
  float shoreLine=r+.137*(stain-.56)+.051*(ripple-.5);
  float opacity=1.-smoothstep(.732,.977,shoreLine);
  opacity*=1.-smoothstep(.897,.999,r);
  vec3 inkBlue=vec3(.001,.01,.025),sky=vec3(.031,.158,.24);
  ${tint}vec3 c=mix(inkBlue,sky,.638*stain+.09*ripple+.154*ray.y);
  float lip=fresnel(n,v,2.19);
  float caustic=pow(.5+.5*cos(32.4*stain+2.88*ripple+5.88*n.z),11.);
  float streak=gloss(n,v,167.)+.671*gloss(n,v,54.);
  float point=pow(max(0.,dot(normalize(vec3(.34,.59,-.591)),ray)),126.);
  float reflection=1.-smoothstep(.23,1.66,length(p-uChest.xz));
  c*=.81+.16*ripple-.27*reflection;
  c+=mix(vec3(.007,.081,.127),vec3(.071,.353,.579),stain)*(.336*lip+.196*caustic);
  c+=vec3(.158,.423,.671)*streak+vec3(.536,.379,.261)*point*(.1+.73*ripple);
  float ridge=smoothstep(.02,.076,h.pos.y-water);
  c+=vec3(.426,.793,.931)*ridge*(.61+.84*stain);
  float skyward=smoothstep(.14,.66,ray.y);
  c+=skyward*vec3(.012,.029,.045);
  float alpha=mix(.683,.281,lip+.271*reflection)+.341*ridge+.132*point;
  return vec4(c,clamp(alpha,.27,.917)*opacity*uPond.x);
}
`

// A pair of narrow, diverging capillary crests follow the claw paths.
const crest=frame+pondFrame+`
uniform vec4 uTrace[${samples}];
vec3 surface(vec2 q){
  float t=q.x*${samples-1}.0;
  int i=min(${samples-2},int(t));
  vec4 pair=mix(uTrace[i],uTrace[i+1],t-float(i));
  vec2 root=seat.x<0.?pair.xy:pair.zw;
  float age=max(0.,uT-seat.y-q.x*seat.z);
  float width=(.011+.074*age+.035*sin(q.x*3.141593))*(2.*q.y-1.);
  float opening=(width+age*(.572-.288*q.x))*seat.x;
  vec2 p=root+vec2(-.128*age*uDirection,opening);
  float y=(.063+.022*sin(43.*q.x-8.2*uT))*sin(q.y*3.141593)*exp(-1.37*age);
  return vec3(p.x,water+.011+y*uPower,p.y);
}
`
const foam=frame+pondFrame+`
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y;
  float t=uT-h.seat.y-u*h.seat.z;
  if(t<0.||t>1.91)discard;
  float afloat=smoothstep(.0,.046,t)*(1.-smoothstep(.373,${crestLife},t));
  float grain=lattice(vec3(h.uv*vec2(57.,4.),uPattern+.83*uT));
  float beam=sin(v*3.141593);
  vec3 c=mix(vec3(.029,.244,.391),vec3(.701,.913,.964),beam*(.47+.61*grain));
  return vec4(c,afloat*beam*(.46+.497*grain));
}
`

// A trace pair records equal fractions of two different contact windows.
// Always solve at each claw's own time, including entry and release.
export function contactTrace(actor,window=waterPass){
  const point=new Vector3(),near=window(1),far=window(-1)
  return Array.from({length:samples},(_,i)=>{
    const u=i/(samples-1)
    actor.pose(far.start+u*far.duration)
    actor.foot(-1,point)
    const pair=new Vector4(point.x,point.z,0,0)
    actor.pose(near.start+u*near.duration)
    actor.foot(1,point)
    pair.z=point.x;pair.w=point.z
    return pair
  })
}
export function pond({group,detail,uniforms},actor,window=waterPass,bank){
  uniforms.uTrace={value:contactTrace(actor,window)}
  surface(group,{name:'Water · two travelling wakes driven by the tarsi',detail,uniforms,
    columns:detail.pick(162,93,42),rows:detail.pick(106,63,29),shape:wake(window(1),window(-1)),paint:glass(bank?.tint),
    transparent:true,order:4})
  const ridges=surface(group,{name:'Water · two capillary ridges',detail,uniforms,
    shape:crest,paint:foam,columns:detail.pick(101,65,33),rows:detail.pick(12,7,5),
    copies:copiesOf(2,i=>{
      const side=i?1:-1,pass=window(side)
      return [[side,pass.start,pass.duration,0],[0,0,0,0]]
    }),transparent:true,order:5})
  const start=window(1).start,end=window(-1).end+crestLife
  return t=>{ridges.visible=t>=start&&t<end}
}
