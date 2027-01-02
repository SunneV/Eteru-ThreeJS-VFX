import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pondFrame} from './mirror.js'

// The wave reaches the two banks at different times. The trailing edge
// of each pad follows the local crest after the side nearest the impact.
const position=frame+pondFrame+`
vec3 surface(vec2 q){
  float t=1.-abs(2.*q.y-1.),a=.314+q.x*(turn-.628);
  float tooth=.016*sin(a*22.+trait.z)+.037*sin(a*9.+uPattern);
  float radius=seat.z*t*(1.+tooth);
  vec2 dir=unitAt(a+seat.w+.055*sin(uT*1.63+trait.x));
  vec2 offset=dir*radius*vec2(1.,.876);
  vec2 point=seat.xy+offset;
  float separation=length(point-vec2(-.76,.152));
  float delay=uT-uHit-.121-separation*.689;
  float wake=bell((delay-.29)*2.12)*sin(delay*11.71)*smoothstep(.0,.11,delay);
  float wave=.021*sin(point.x*3.86+point.y*1.71+uT*3.28+uPattern);
  float tip=pow(t,6.)*(.152+.057*sin(7.*a+trait.x));
  float margin=.028*smoothstep(.494,.51,q.y);
  float y=.049+wave+seat.z*tip+.073*wake*uPower-margin+.011*trait.y;
  point+=vec2(.064,.046)*wake;
  return vec3(point.x*uPond.x*uDirection,water+y*uPond.x,point.y*uPond.x);
}
`
const wax=frame+`
vec4 paint(Hit h){
  float t=1.-abs(h.uv.y*2.-1.),x=h.uv.x;
  vec3 n=h.normal,v=h.view;
  float stain=lattice(vec3(x*16.,t*6.,h.trait.z));
  float rib=ink(fract(x*15.+.091*sin(10.*t+h.trait.w)+stain*.13)-.5,.043);
  float fine=ink(fract(17.*t+abs(fract(x*15.)-.5)+.37*stain)-.5,.066);
  float border=ink(1.-t,.031);
  vec3 c=mix(vec3(.006,.026,.023),vec3(.039,.225,.086),.24+.52*stain+.25*h.trait.x);
  c=mix(c,vec3(.308,.441,.098),.26*rib*(1.-t)+.096*fine+.76*border);
  if(h.uv.y>.5)c=mix(c,vec3(.327,.031,.024),.38);
  c*=.52+.59*keyed(n);
  c+=vec3(.241,.352,.53)*(.241*gloss(n,v,37.)+.107*fresnel(n,v,2.4));
  return vec4(c,1.);
}
`
const margins=[
  [-2.526,-.694,.47,1.36],[-2.694,.098,.322,-2.36],
  [-2.12,-1.301,.279,2.74],[-1.69,-1.29,.158,1.61],
  [-2.391,.338,.138,.71],[-2.226,1.062,.284,.83],[-1.954,1.384,.14,3.8],
  [2.614,.518,.396,-.38],[2.473,1.016,.226,1.66],[2.104,1.307,.169,-2.14],
  [2.84,-.237,.277,.85],[2.441,-.392,.137,-2.21]
]
export function pads({group,uniforms,detail,roll,own},bank){
  surface(group,{name:'Water lily · split margins riding the wake',uniforms,detail,shape:bank?.pads??position,paint:bank?.wax??wax,
    columns:detail.pick(38,25,15),rows:detail.pick(16,12,8),
    copies:bank?bank.leaves(own,roll):copiesOf(margins.length,i=>{
      const [x,z,r,a]=margins[i]
      return [[x,z+.034*(own.layout-1),r*roll.range(.831,1.041),a+roll.range(-.42,.42)],
        [roll.next(),roll.next(),roll.range(0,20),roll.next()]]
    })})
}
