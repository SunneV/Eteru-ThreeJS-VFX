import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {bed} from '../../../shared/meadow/level.js'
import {chipLength,leverFor} from './lever.js'

// Torn fibres protrude from both ends of a curled, double-sided flake.
// The outer face carries old bark while the freshly split side is pale.
const shape=frame+`
uniform float uBreak,uOpening;
uniform vec4 uLeaf,uSplinter;
vec3 surface(vec2 q){
  float u=q.x,v=1.-abs(q.y*4.-2.);
  float back=smoothstep(.494,.51,q.y);
  float chip=seat.w,thin=1.-abs(v);
  float edges=smoothstep(.0,.13,thin)*(1.-smoothstep(.963,1.,u));
  float split=sin(14.1*v+.434*trait.x)+.651*sin(25.71*v+trait.x);
  float splinter=pow(u,7.)*(.066*split+.032*v)+u;
  float grain=sin(23.6*v+1.77*u+trait.x)*.011;
  float y=(.079-.035*u+grain)*back*edges;
  y+=.041*smoothstep(.329,.974,abs(v))*smoothstep(.0,.194,u);
  float width=(.174+.073*sin(3.21*u))*(1.-.313*u*u);
  vec3 p=vec3(-${chipLength}*splinter,y,width*v);
  float age=max(0.,uT-uBreak-seat.y);
  float away=1.-exp(-2.436*age);
  float pitch=-uOpening-away*(2.44+chip*trait.z);
  p*=mix(1.,seat.x*smoothstep(.0,.021,age),chip);
  p+=chip*vec3(-.173,.041,trait.y);
  p.xy=spun(pitch)*p.xy;
  p.yz=spun(away*(3.616+chip*trait.x))*p.yz;
  p*=uSize*outAt(.762,1.103,age);
  float anchor=uSplinter.x;
  float perch=${bed}+.041*anchor+.037*sin(2.42*anchor)+uLeaf.x*(1.+.175*anchor);
  float flight=age*(uSplinter.z+chip*trait.w-5.213*age);
  p+=vec3(anchor+uSplinter.w*away+chip*seat.z*away,(age>0.?uSplinter.y:perch)+flight,away*(1.691+chip*trait.y*5.2));
  p.x*=uDirection;
  return p;
}
`
const paint=frame+`
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*4.-2.);
  float grain=lattice(vec3(19.*v,4.7*u,h.trait.x));
  float tooth=sin(88.*v+3.16*u+1.72*grain)+.53*cos(38.1*v-1.328*u);
  float thread=ink(abs(fract(12.*v+u*.481+.314*grain)-.5),.041);
  float fresh=1.-smoothstep(.491,.51,h.uv.y);
  vec3 hue=mix(vec3(.117,.031,.009),vec3(.513,.211,.051),fresh);
  vec3 c=hue*(.49+.514*grain+.162*tooth)+vec3(.207,.113,.039)*thread;
  c+=vec3(.143,.094,.023)*smoothstep(.819,.987,u);
  return vec4(c*(.41+.84*keyed(h.normal)),1.);
}
`
export function chip({group,detail,own,uniforms,recipe},sample){
  const {release,pivot,height,throwSpeed,tilt}=leverFor(own,sample)
  const angle={value:0}
  uniforms.uOpening=angle
  uniforms.uBreak={value:release}
  uniforms.uSplinter={value:[pivot,height,throwSpeed,.813+.121*throwSpeed]}
  const rng=dice(recipe.seed,1148)
  const copies=copiesOf(detail.pick(13,9,5),i=>i===0?[[1,0,0,0],[0,0,0,0]]:[
    [rng.range(.064,.219),rng.range(.006,.078),rng.range(-.967,.811),1],
    [rng.range(-9,9),rng.range(-.21,.17),rng.range(-4,7),rng.range(-.469,1.311)]
  ])
  surface(group,{name:'Oak · torn bark and loose fibres thrown by the horn',detail,uniforms,copies,shape,paint,
    rows:detail.pick(44,28,12),columns:detail.pick(12,9,5)})
  return (t,f)=>{angle.value=tilt(t,f)}
}
