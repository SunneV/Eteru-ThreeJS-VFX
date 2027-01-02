import {SphereGeometry} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../materials/satin.js'
import {life} from './larva.js'

const vault=frame+`
vec3 surface(vec2 uv){
  float x=(uv.x-.5)*18.37;
  float t=uv.y,e=smoothstep(.57,.786,t),arc=max(.0,t-.619);
  float z=2.14-7.89*min(1.,t/.687);
  float y=4.949-.024*x*x-14.146*arc;
  vec3 q=vec3(.69*x,.811*y,.71*z)+uPattern;
  float noise=lattice(q)+.46*lattice(3.41*q)+.21*lattice(q*7.7);
  float fluting=sin(5.184*x+1.394*y+.87*z+noise*5.31);
  float groove=noise-.67+.17*fluting+.085*cos(11.13*x-6.186*z);
  y+=groove*(1.-e);
  z+=groove*e;
  return vec3(x*uDirection,y,z);
}
`
const calcite=frame+`
vec3 surface(vec2 uv){
  float a=turn*uv.x,t=uv.y;
  vec2 bevel=unitAt(a);
  float tooth=sin(a*4.+seat.x+sin(t*3.48))+.49*sin(7.*a+seat.z);
  float ridge=1.+.113*tooth+.106*cos(19.*t+seat.x);
  float r=seat.w*(.947*pow(1.-t,1.93)+.087+.184*pow(1.-t,.37))*ridge;
  r*=sqrt(max(0.,1.-pow(t,14.)));
  vec2 xz=seat.xz+bevel*r+trait.xy*t*t;
  return vec3(xz.x*uDirection,seat.y-trait.z*t,xz.y);
}
`
const wet=light+life+`
vec4 paint(Hit h){
  curtain(h);
  vec3 n=h.normal,v=h.view,p=h.pos;
  vec3 q=vec3(p.x*3.73,p.y*1.78,p.z*2.628)+uPattern;
  float mineral=strata(q);
  float pore=lattice(q*8.435);
  float facet=.67+.29*sin(13.13*mineral+1.48*p.y+sin(7.46*p.x));
  float crust=smoothstep(.533,.751,mineral+.081*pore);
  float flow=sin(p.x*3.61+p.y*.41+4.471*pore+2.816*mineral);
  vec3 delta=uLamp-p;
  float cloud=.379+.52*max(.0,dot(n,normalize(delta)));
  float sheen=pow(max(.0,dot(n,normalize(normalize(delta)+v))),32.);
  float blue=(.281+uPulse.x)*cloud/(.782+.691*dot(delta,delta));
  vec3 base=mix(vec3(.002,.003,.012),vec3(.024,.043,.088),mineral*facet);
  base+=vec3(.029,.039,.096)*(.14+.24*crust)*(.31+.69*keyed(n));
  base*=.43+.31*pore+.35*mineral;
  float lightPath=.61+.23*flow+.21*pore;
  base+=vec3(.016,.241,.287)*lightPath*blue;
  base+=vec3(.06,.232,.367)*(sheen*blue+.176*gloss(n,v,124.));
  base+=vec3(.011,.044,.061)*fresnel(n,v,4.);
  float deep=smoothstep(-5.147,-.63,p.z);
  return vec4(base*(.37+.68*deep),1.);
}
`
const water=frame+`
vec3 surface(vec2 uv){
  vec2 p=(uv-.5)*vec2(17.4,11.31);
  float h=.023*sin(p.x*4.44+uT*1.51)+.018*cos(p.y*8.13+p.x-uT*2.491);
  h+=.011*cos(p.x*14.61+p.y*8.344-uT*3.47);
  return vec3(p.x,.116+h,p.y);
}
`
const reflection=light+life+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.pos;
  vec3 n=h.normal;
  float grain=lattice(vec3(6.11*p.x,16.33*p.z,uT*.761));
  n.xz+=.089*vec2(sin(72.14*p.z+8.41*grain+uT*2.),cos(49.55*p.z+grain*7.43));
  vec3 ray=reflect(-h.view,normalize(n));
  vec3 lightDir=normalize(uLamp-p);
  float gleam=pow(max(.0,dot(ray,lightDir)),13.);
  float path=bell((p.x-uLamp.x+.371*n.x)*1.798)*smoothstep(-2.,1.,p.z);
  float glimmer=smoothstep(.637,.811,grain)*path;
  vec3 c=vec3(.002,.009,.021)+vec3(.009,.049,.091)*(.38+.45*grain);
  c+=mix(uBody,vec3(.074,.676,.916),.49)*(.374+uPulse.x)*(.657*gleam+.321*glimmer);
  c*=.81+.28*abs(n.y);
  return vec4(c,1.);
}
`

// A second colony hangs behind the main nest. One instanced draw holds
// the luminous tips, a second adds their faint optical bloom.
const tips=frame+`
void pose(inout vec3 p,inout vec3 n){
  p=seat.xyz+p*vec3(1.,1.24,1.)*seat.w;
}
`
const shine=light+`
vec4 paint(Hit h){
  curtain(h);
  float glint=.66+.29*sin(uT*h.trait.x+h.trait.y);
  vec3 dye=mix(vec3(.039,.616,.889),uGlow,.59*h.trait.z);
  return vec4(dye*(.82+2.39*glint)*(.56+.44*keyed(h.normal)),1.);
}
`
const halo=frame+`
vec4 mote(float t){
  float fade=smoothstep(.073,.696,min(t,1.-t)*uDuration);
  return vec4(seat.xyz,seat.w*(4.84+trait.y*.63)*fade);
}
`
const haze=frame+`
vec4 speck(vec2 q,float speed){
  float power=.23+.079*sin(uT*vTrait.x+vTrait.y);
  return vec4(vec3(.031,.472,.827),power*exp(-4.417*dot(q,q)));
}
`

export function cave(s){
  const {group,detail,own,uniforms,roll}=s
  surface(group,{name:'Karst · vaulted limestone',detail,uniforms,columns:detail.pick(162,91,47),
    rows:detail.pick(95,54,24),shape:vault,paint:wet})
  const n=detail.pick(57,37,18)+own.layout
  const pendants=copiesOf(n,i=>{
    const z=roll.range(-4.914,1.521),side=i%2?1:-1
    const x=roll.range(.11,6.628)*side
    const close=z>-.971&&Math.abs(x)<3.42
    const r=roll.range(.19,.674)
    const length=close?roll.range(.732,1.31):roll.range(1.13,3.713)
    return [[x,5.69,z,r],[roll.range(-.182,.16),roll.range(-.131,.241),length,0]]
  })
  surface(group,{name:'Karst · fluted pendants',copies:pendants,detail,uniforms,
    columns:detail.pick(13,9,6),rows:detail.pick(21,14,9),closed:true,shape:calcite,paint:wet})
  surface(group,{name:'Karst · reflected lure',detail,uniforms,columns:detail.pick(84,45,24),
    rows:detail.pick(63,36,16),shape:water,paint:reflection})
  const count=detail.pick(159,103,63)+11*own.layout
  const colony=copiesOf(count,i=>{
    const x=roll.range(-6.516,6.637)
    const y=roll.range(1.481,4.913)-.398*Math.cos(1.52*x+own.pattern)
    const z=roll.range(-5.283,-3.216)
    return [[x*own.direction,y,z,roll.range(.009,.034)],[roll.range(.884,2.18),roll.range(0,6.283),roll.next(),i]]
  })
  bodies(group,{name:'Karst · distant colony',copies:colony,detail,uniforms,
    geometry:new SphereGeometry(1,detail.pick(7,6,4),detail.pick(5,4,3)),pose:tips,paint:shine})
  motes(group,{name:'Karst · blue haze',copies:colony,detail,uniforms,mote:halo,speck:haze,fit:true})
}
