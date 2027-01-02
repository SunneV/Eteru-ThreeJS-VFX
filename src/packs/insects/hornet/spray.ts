import {SphereGeometry,Vector3} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {crystal} from '../../../shared/meadow/blade/dew.js'
import {pondFrame} from './mirror.js'
import {waterPass,water} from './score.js'

const gravity=12.8,ringLife=.614
const drops=frame+pondFrame+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-seat.w;
  float g=${gravity/2};
  float height=t*(trait.y-g*t);
  if(t<=0.||height<=0.){p=vec3(0.);return;}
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
  float angle=turn*q.x;
  float drift=.014*sin(3.*angle+seat.w*3.)+.026*sin(2.*angle-seat.y*12.);
  float radius=age*(.863+.316*seat.z+drift)+(.038*q.y-.019)+.032;
  float y=.008+.033*seat.z*sin(q.y*3.141593)*exp(-age*4.2);
  vec2 p=seat.xy+radius*dir;
  return vec3(p.x,water+y,p.y);
}
`
const ripple=frame+pondFrame+`
vec4 paint(Hit h){
  float age=uT-h.seat.w;
  if(age<0.||age>.913)discard;
  float fade=(1.-smoothstep(.082,${ringLife},age))*smoothstep(.0,.069,age);
  float grain=sin(turn*3.*h.uv.x+uPattern+5.22*age+h.seat.w*7.);
  float intact=1.-.61*smoothstep(.03,.37,age)*smoothstep(.06,.68,-grain);
  float rim=sin(3.141593*h.uv.y);
  float w=(1.-smoothstep(.68,.921,shore(h.pos.xz)))*(.76+.221*grain);
  vec3 c=mix(vec3(.021,.161,.218),vec3(.69,.979,1.),rim);
  return vec4(c,rim*fade*w*h.seat.z*.306*intact);
}
`

// A re-entry ring starts at the end of that droplet's parabolic path.
// The first sprays define the largest beads and survive detail changes.
export function spray({group,recipe,uniforms,detail,power},actor,window=waterPass){
  const rng=dice(recipe.seed,699),toe=new Vector3(),prior=new Vector3()
  const ringsCount=detail.pick(21,13,6)
  const returns=[]
  let first=Infinity,last=-Infinity,firstRing=Infinity,lastRing=-Infinity
  const shots=copiesOf(detail.pick(212,113,47),i=>{
    const side=i%2?1:-1
    const pass=window(side),front=rng.next(),wave=(i>>1)%5
    const time=wave===0?pass.start+.113*front:wave===1?pass.end-.119*front:pass.start+pass.duration*front
    actor.pose(time-.017)
    actor.foot(side,prior)
    actor.pose(time)
    actor.foot(side,toe)
    const mass=i<ringsCount?rng.range(.78,1.14):rng.range(.31,.77)
    const radius=.051*mass
    const strength=Math.sqrt(power)
    const vx=-rng.range(.31,2.79)*strength*uniforms.uDirection.value+.096*(toe.x-prior.x)/.017
    const vy=rng.range(.849,3.61)*strength*(1.-.18*mass)+.147*(prior.y-toe.y)/.017
    const vz=side*rng.range(.149,1.814)*strength+.12*(toe.z-prior.z)/.017
    const age=2*vy/gravity
    const landing=time+age
    first=Math.min(first,time)
    last=Math.max(last,landing)
    if(i<ringsCount){
      returns.push([toe.x+age*vx,toe.z+age*vz,mass,landing])
      firstRing=Math.min(firstRing,landing)
      lastRing=Math.max(lastRing,landing+ringLife)
    }
    return [[toe.x,toe.z,radius,time],[vx,vy,vz,water]]
  })
  const beads=bodies(group,{name:'Spray · beads lifted from the two trails',uniforms,detail,
    geometry:new SphereGeometry(1,detail.pick(9,7,5),detail.pick(7,5,4)),
    pose:drops,paint:crystal,copies:shots,transparent:true,order:6})
  const arcs=surface(group,{name:'Rings · bead re-entry on the water',uniforms,detail,
    shape:rings,paint:ripple,copies:copiesOf(returns.length,i=>[returns[i],[0,0,0,0]]),
    columns:detail.pick(39,26,18),rows:detail.pick(6,4,3),closed:true,transparent:true,order:5})
  return t=>{
    beads.visible=t>=first&&t<last
    arcs.visible=t>=firstRing&&t<lastRing
  }
}
