import {DoubleSide,Vector3} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {light} from '../cuticle.js'

// The swarm is anchored at the *future* foot position, independent of the
// seek order. Only the intercepted midge follows the moving basket.
function basket({uBones,uAttitude,uChest},out){
  return out.copy(uBones.value[14]).lerp(uBones.value[19],.5)
    .applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)
}
const pose=frame+`
uniform vec3 uStrike,uCaught;
void pose(inout vec3 p,inout vec3 n){
  float t=uT-uHit,chosen=1.-step(.5,seat.x);
  float phase=seat.y+uT*trait.x;
  vec3 erratic=vec3(sin(phase*1.41),cos(phase*.86),sin(phase*1.73));
  float rise=smoothstep(-3.69,-2.14,t);
  float flee=grow(t-.063*seat.z,1.93);
  vec3 scatter=vec3(cos(seat.y),trait.z,sin(seat.y));
  vec3 at=uStrike+(erratic*.213+scatter*(seat.z+.41+flee*1.64))*(1.-chosen);
  at.y+=.49*(1.-rise)+.514*flee;
  if(chosen>.5){
    float approach=1.-smoothstep(-.56,0.,t);
    at=mix(uCaught,uStrike+(vec3(.39*uDirection,.09,.13)+.24*erratic)*approach,1.-step(0.,t));
  }else{
    // Break below the basket or ahead of the head, then join the scatter.
    float dodge=smoothstep(-.54+.12*seat.z,-.29+.026*seat.z,t)*(1.-smoothstep(.15,.64,t));
    if(scatter.x*uDirection<-.04){
      float low=uStrike.y-.442-.15*seat.z+.103*erratic.y+.124*scatter.z;
      at.y=mix(at.y,max(low,1.98),dodge);
    }else at.x+=uDirection*(.79+.18*seat.z)*dodge;
  }
  float alive=rise*(1.-smoothstep(.59,1.42,t));
  if(chosen>.5)alive*=1.-smoothstep(.27,.46,t);
  if(part>1.5){
    float angle=-.67-.63*sin(phase*11.4);
    p.yz=spun(sign(p.z)*angle)*p.yz;
  }
  p.xz=spun(phase)*p.xz;
  n.xz=spun(phase)*n.xz;
  p=at+p*alive*trait.y*(1.+.2*chosen);
}
`
const pigment=light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.016,.006,.003),vec3(.563,.196,.03),keyed(h.normal));
  if(h.part>1.5)c=vec3(.586,.763,.797)*(.33+.52*keyed(h.normal));
  if(h.seat.x<.5){
    float rim=fresnel(h.normal,h.view,1.4);
    c+=vec3(.97,.42,.061)*(.19+.76*rim);
  }
  c+=vec3(.621,.744,.864)*gloss(h.normal,h.view,43.);
  return vec4(c,1.);
}
`
export function swarm({group,detail,own,uniforms,roll,hit},actor){
  actor.pose(hit)
  uniforms.uStrike={value:basket(uniforms,new Vector3())}
  const caught=new Vector3()
  uniforms.uCaught={value:caught}
  const m=model(detail),sides=detail.pick(9,7,4)
  m.oval(0,[-.031,0,0],[.061,.014,.016],.31,0,sides)
  m.oval(1,[.022,0,0],[.024,.023,.023],0,0,sides)
  for(const s of [-1,1])m.oval(2,[-.01,0,s*.044],[.021,.005,.054],0,-s*.44,sides)
  bodies(group,{name:'Midges · broken swarm and single catch',uniforms,detail,geometry:m.finish(),
    pose,paint:pigment,side:DoubleSide,copies:copiesOf(own.count,i=>[
      [i,roll.range(0,6.28),roll.range(.17,.72),0],
      [roll.range(5.43,8.94),roll.range(.66,1.21),roll.range(-.166,.717),0]
    ])})
  return f=>{
    basket(uniforms,caught)
    return f.time<hit?uniforms.uStrike.value:caught
  }
}
