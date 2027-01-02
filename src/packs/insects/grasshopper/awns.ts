import {DoubleSide} from 'three'
import {dice} from '../../../core/formKit/recipe.js'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {grass} from './grass.js'
import {light} from '../cuticle.js'
import {model} from '../model.js'
import {blade} from './motion.js'
import {lift} from './score.js'

function husks(detail){
  const m=model(detail)
  m.oval(0,[0,0,0],[.083,.024,.021],0,0,detail.pick(11,8,5))
  for(const z of [-1,1]){
    m.line(1,[[-.081,0,.005*z],[0,.008,.021*z],[.073,.003,.006*z]],u=>.011-.009*u,6)
    m.line(2,[[.049,.011,z*.013],[.122,.017,.024*z],[.221,.056,.049*z]],u=>.006-.005*u,6,4)
  }
  return m.finish()
}

const pose=grass+`
void pose(inout vec3 p,inout vec3 n){
  float t=max(0.,uT-seat.z);
  float drag=1.-exp(-2.31*t);
  vec3 start=blade(seat.x,seat.y);
  if(t>0.)start.y=seat.w;
  vec3 velocity=vec3(trait.y*uDirection,trait.x,sign(seat.y)*(2.246+.691*trait.w));
  vec3 flight=start+velocity*(drag/2.31);
  flight.y-=2.488*t*t;
  flight.xz+=t*t*(vec2(-.371*uDirection,.237*sign(seat.y))+.14*breeze);
  float flutter=t*(4.67+2.41*trait.w);
  flight.x+=.091*sin(flutter)*drag;
  float roll=.101+drag*trait.y+flutter;
  float yaw=trait.z+drag*3.1+flutter*.421;
  p.xy=spun(roll)*p.xy;n.xy=spun(roll)*n.xy;
  p.xz=spun(yaw)*p.xz;n.xz=spun(yaw)*n.xz;
  p=p*(.73+.37*trait.w)*smoothstep(.038,.319,flight.y)*outAt(.94,1.31,t)+flight+vec3(0.,.039,0.);
}
`
const gold=light+`
vec4 paint(Hit h){
  float grain=lattice(h.rest*vec3(61.,102.,239.)+h.trait.z);
  vec3 c=mix(vec3(.217,.068,.017),vec3(.916,.571,.093),.31+.601*grain);
  if(h.part>.5)c=mix(c,uGlow,h.part*.293);
  float rim=fresnel(h.normal,h.view,2.1);
  return vec4(lacquer(h,c,41.)+uGlow*(.262*rim+.141),1.);
}
`

// The stem is still accelerating at take-off. A grain breaks contact
// on the return stroke and inherits the local vertical velocity.
export function release(p,sample,x,v,t){
  const z=v*(.938+.018*p.layout)
  const height=at=>blade(x,z,sample(at,{}).stem)
  return [height(t),120*(height(t+1/240)-height(t-1/240))]
}
export function scatter({group,detail,uniforms,loose,own,recipe},sample){
  // Separate stream: simplifying the basal shoots cannot retime a grain.
  const roll=dice(recipe.seed,3827)
  const copies=copiesOf(loose(own.count,6),i=>{
    const at=roll.range(-1.716,.198)
    const x=at< -1.02?at:at+.394,v=(i%2?1:-1)*roll.range(.721,.82)
    const t=lift+roll.range(.053,.151)
    const [y,vy]=release(own,sample,x,v,t)
    return [[x,v,t,y],[vy*roll.range(.961,1.446),roll.range(-2.6,.713),roll.range(-2.93,2.93),roll.next()]]
  })
  bodies(group,{name:'Dune grass · loose grains riding the backlash',detail,uniforms,
    side:DoubleSide,geometry:husks(detail),copies,pose,paint:gold})
}
