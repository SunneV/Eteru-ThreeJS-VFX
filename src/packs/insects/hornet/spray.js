import {SphereGeometry,Vector3} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {crystal} from '../../../shared/meadow/blade/dew.js'
import {pondFrame} from './mirror.js'
import {skim,pull,water} from './score.js'

const gravity=12.8
const drops=frame+pondFrame+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-seat.w;
  float g=${gravity/2};
  float height=t*(trait.y-g*t);
  float exist=smoothstep(.0,.051,height);
  vec3 center=vec3(seat.x,water,seat.y)+vec3(trait.x*t,height,trait.z*t);
  float radius=seat.z*exist*(1.-smoothstep(.831,.97,shore(center.xz)));
  float strain=sin(21.*t+trait.z)*.26*exp(-2.51*t);
  p.y*=1.+strain;n.y/=1.+strain;
  p.xz*=inversesqrt(1.+strain);
  p=p*radius+center;
}
`
const rings=frame+pondFrame+`
vec3 surface(vec2 q){
  float age=clamp(uT-seat.w,.0,.913);
  vec2 dir=unitAt(q.x*turn);
  float radius=age*(.893+.311*seat.z)+(.047*q.y-.021)+.034;
  float y=.008+.041*seat.z*sin(q.y*3.141593)*exp(-age*3.71);
  vec2 p=seat.xy+radius*dir;
  return vec3(p.x,water+y,p.y);
}
`
const ripple=frame+pondFrame+`
vec4 paint(Hit h){
  float age=uT-h.seat.w;
  if(age<0.||age>.913)discard;
  float fade=(1.-smoothstep(.095,.752,age))*smoothstep(.0,.069,age);
  float grain=sin(21.*h.uv.x+uPattern+5.22*age);
  float rim=sin(3.141593*h.uv.y);
  float w=(1.-smoothstep(.68,.921,shore(h.pos.xz)))*(.76+.221*grain);
  vec3 c=mix(vec3(.021,.161,.218),vec3(.69,.979,1.),rim);
  return vec4(c,rim*fade*w*h.seat.z*.432);
}
`

// A re-entry ring starts at the end of that droplet's parabolic path.
// The first sprays define the largest beads and survive detail changes.
export function spray({group,recipe,uniforms,detail,power},actor){
  const rng=dice(recipe.seed,699),toe=new Vector3()
  const ringsCount=detail.pick(27,16,6)
  const returns=[]
  const shots=copiesOf(detail.pick(212,113,47),i=>{
    const side=i%2?1:-1
    const front=rng.next()
    const time=i%4===0?skim+.121*front:i%4===1?pull-.098*front:skim+(pull-skim)*front
    actor.pose(time)
    actor.foot(side,toe)
    const mass=i<ringsCount?rng.range(.78,1.14):rng.range(.31,.77)
    const radius=.051*mass
    const strength=Math.sqrt(power)
    const vx=-rng.range(.31,2.921)*strength*uniforms.uDirection.value
    const vy=rng.range(.849,3.669)*strength*(1.-.18*mass)
    const vz=side*rng.range(.149,1.814)*strength
    const age=2*vy/gravity
    if(i<ringsCount)returns.push([toe.x+age*vx,toe.z+age*vz,mass,time+age])
    return [[toe.x,toe.z,radius,time],[vx,vy,vz,water]]
  })
  bodies(group,{name:'Spray · beads lifted from the two trails',uniforms,detail,
    geometry:new SphereGeometry(1,detail.pick(9,7,5),detail.pick(7,5,4)),
    pose:drops,paint:crystal,copies:shots,transparent:true,order:6})
  surface(group,{name:'Rings · bead re-entry on the water',uniforms,detail,
    shape:rings,paint:ripple,copies:copiesOf(returns.length,i=>[returns[i],[0,0,0,0]]),
    columns:detail.pick(39,26,18),rows:detail.pick(6,4,3),closed:true,transparent:true,order:5})
}
