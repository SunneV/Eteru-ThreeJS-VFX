import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {shade} from '../../contact.js'
import {light} from '../../materials/satin.js'

const substrate=frame+`
uniform float uBark;
float cambium(float x,float z){
  return 1.573+.021*sin(x*3.71+z*2.39+uBark)+.047*sin(z*7.61+x*.67)
    +.013*sin(13.71*z+x*2.87)-.013*z*z;
}
float fold(float x,float z){
  float ridge=smoothstep(.911,1.66,abs(z));
  return ridge*(.114*sin(z*16.+2.33*x)+.072*sin(z*31.-x*5.79)+.081);
}
`

// A closed section cut through the bark, split at the two jagged edges.
// The top shares the walking surface with the leg solver.
const shape=substrate+`
vec3 surface(vec2 uv){
  float a=turn*uv.x,t=cos(a),slab=sin(a);
  float x=mix(-4.449,4.217,uv.y);
  float z=t*(2.371+.117*sin(2.59*x+uPattern)+.073*cos(9.71*x));
  x+=.229*sin(3.43*z+x)*pow(abs(uv.y*2.-1.),6.);
  float y=cambium(x,z)+fold(x,z)*smoothstep(.0,.47,slab);
  y-=.458*(1.-smoothstep(-.17,.17,slab));
  return vec3(x*uDirection,y,z);
}
`
const paint=light+shade+`
vec4 paint(Hit h){
  curtain(h);
  float x=h.pos.x*uDirection,z=h.pos.z;
  vec3 q=vec3(x*.943,h.pos.y*.641,z*3.517)+uPattern;
  float split=strata(q*1.717),flake=lattice(q*7.73);
  float dust=lattice(q*19.61);
  float fissure=1.-smoothstep(.32,.43,split);
  float scale=smoothstep(.472,.694,split);
  vec3 c=mix(vec3(.067,.029,.019),vec3(.317,.144,.082),split+.26*flake);
  float ridge=sin(z*39.7+2.291*x+7.13*split);
  c*=.396+.42*dust+.186*ridge;
  c*=1.-.831*fissure;
  c+=vec3(.057,.048,.023)*smoothstep(.612,.91,dust);
  c+=vec3(.099,.051,.033)*scale;
  float lichen=lattice(vec3(x*2.117,z*2.36,uPattern))+.28*flake;
  c=mix(c,vec3(.196,.227,.112)*(.391+.71*dust),smoothstep(.752,1.036,lichen));
  float end=smoothstep(.0,.027,min(h.uv.y,1.-h.uv.y));
  float top=smoothstep(1.122,1.536,h.pos.y);
  float gallery=1.-.183*(1.-smoothstep(.797,1.207,abs(z)))*(1.-smoothstep(-.91,.336,x));
  c*=.41+.729*keyed(h.normal);
  c*=shadowAt(h.pos)*gallery*(.342+.658*end)*(.33+.67*top);
  return vec4(c,1.);
}
`
function rosette(d){
  const m=model(d)
  const n=d.pick(9,7,5)
  for(let i=0;i<n;i++){
    const a=2.39996*i,r=.049+.014*i
    m.oval(.1*i,[r*Math.cos(a),.041+.071*Math.cos(a*2.48),-r*Math.sin(a)],
      [.141,.049,.093],.18+.271*Math.sin(a*1.21),a,d.pick(10,8,6))
  }
  m.line(1,[[0,0,0],[.021,.096,.033],[.04,.177,.02]],t=>.024-.006*t,6)
  m.oval(1.1,[.041,.167,.022],[.061,.024,.051],.036,0,d.pick(12,9,6))
  m.oval(1.2,[.041,.177,.022],[.049,.021,.041],.036,0,d.pick(10,8,6))
  return m.finish()
}
const sprout=substrate+`
void pose(inout vec3 p,inout vec3 n){
  float x=seat.x,z=seat.y;
  p*=seat.z;
  p.xz=spun(seat.w)*p.xz;
  n.xz=spun(seat.w)*n.xz;
  p+=vec3(x,cambium(x,z)+fold(x,z)+.009,z);
  p.x*=uDirection;
  n.x*=uDirection;
}
`
const moss=light+`
vec4 paint(Hit h){
  curtain(h);
  float wet=lattice(h.rest*44.+uPattern);
  vec3 c=mix(vec3(.023,.081,.033),vec3(.364,.423,.157),h.trait.x*.47+.433*wet);
  c*=.817+.199*sin(h.part*13.9);
  if(h.part>.928)c=mix(vec3(.396,.177,.048),vec3(.691,.588,.239),wet);
  if(h.part>1.16)c*=vec3(.72,.453,.321);
  return vec4(silk(h,c,.081,.097)*.72,1.);
}
`

export function barkBed(s){
  const {group,detail,own,uniforms,roll}=s
  surface(group,{name:'Lichen · furrowed bark',columns:detail.pick(149,79,47),
    rows:detail.pick(126,65,41),closed:true,detail,uniforms,shape,paint})
  const count=detail.pick(25,17,9)+own.layout
  const copies=copiesOf(count,i=>{
    const x=roll.range(-4.01,3.911),z=roll.range(1.166,2.035)*(i%2?1:-1)
    return [[x,z,roll.range(.433,1.173),roll.range(0,6.283)],[roll.next(),0,0,0]]
  })
  bodies(group,{name:'Lichen · pale rosettes',geometry:rosette(detail),copies,
    detail,uniforms,pose:sprout,paint:moss,side:DoubleSide})
}
