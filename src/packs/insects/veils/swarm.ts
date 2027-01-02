import {DoubleSide,Vector3} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {smooth} from '../../../shared/meadow/motion.js'
import {mandibles} from './rig.js'
import {model} from '../model.js'
import {light} from '../cuticle.js'

// The swarm is anchored at the *future* foot position, independent of the
// seek order. Only the intercepted midge follows the moving basket.
function basket({uBones,uAttitude,uChest},out,take=0,jaw?){
  out.copy(uBones.value[14]).lerp(uBones.value[19],.5)
  if(take>0)out.lerp(jaw,take)
  return out.applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)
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
    at=mix(uStrike+(vec3(.39*uDirection,.09,.13)+.24*erratic)*approach,uCaught,smoothstep(-.094,0.,t));
    // The target ducks under the forefeet before the middle pair closes.
    at.y-=.107*smoothstep(-.368,-.137,t)*(1.-smoothstep(-.094,0.,t));
  }else{
    // The wake divides the cloud. The low group skims under the legs,
    // the forward group keeps its lead as the dragonfly banks away.
    float dodge=smoothstep(-.932+.12*seat.z,-.618+.026*seat.z,t);
    if(scatter.x*uDirection<-.04){
      float low=uStrike.y-.442-.15*seat.z+.103*erratic.y+.124*scatter.z;
      float floorY=2.073+.032*erratic.y+.021*scatter.z;
      float gap=low-.156*flee-floorY;
      at.y=mix(at.y,floorY+.5*(gap+sqrt(gap*gap+.002)),dodge);
      float drift=.26+.41*scatter.z+.154*erratic.z+flee*(.93+.47*scatter.z);
      at.z=mix(at.z,uStrike.z+drift,smoothstep(-.174,.273,t));
    }else{
      at.x+=uDirection*(.913+.18*seat.z+2.831*flee)*dodge;
      at.y-=flee*(.76+1.446*max(.0,trait.z));
    }
  }
  // Approach the rush from in front. The opening stroke then passes
  // behind the swarm even when the load delays the ascent.
  at.x+=uDirection*2.013*(1.-smoothstep(-2.01,-.63,t));
  float alive=rise*(1.-smoothstep(.59,1.42,t));
  if(chosen>.5){
    alive*=1.-smoothstep(.362,.487,t);
    phase=seat.y+(uT-.887*max(.0,t))*trait.x;
  }
  if(part>1.5&&part<2.5){
    float close=chosen*smoothstep(.094,.354,t);
    float angle=mix(-.51-.52*sin(phase*8.17),-.061,close);
    mat2 flap=spun(sign(p.z)*angle);
    p.yz=flap*p.yz;
    n.yz=flap*n.yz;
  }
  p.xz=spun(phase)*p.xz;
  n.xz=spun(phase)*n.xz;
  p=at+p*alive*trait.y*(1.+.2*chosen);
}
`
const pigment=light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.016,.006,.003),vec3(.563,.196,.03),keyed(h.normal));
  if(h.part<.5)c*=.72+.2*sin(h.rest.x*324.);
  if(h.part>1.5)c=vec3(.586,.763,.797)*(.33+.52*keyed(h.normal));
  if(h.part>2.5)c=vec3(.018,.006,.003);
  if(h.seat.x<.5){
    float rim=fresnel(h.normal,h.view,1.4);
    c+=vec3(.97,.42,.061)*(.19+.76*rim)*(h.part>2.5?.179:1.);
  }
  c+=vec3(.621,.744,.864)*gloss(h.normal,h.view,43.);
  return vec4(c,1.);
}
`
export function swarm({group,detail,own,uniforms,roll,hit},actor){
  actor.pose(hit)
  uniforms.uStrike={value:basket(uniforms,new Vector3())}
  const caught=new Vector3(),jaw=new Vector3()
  uniforms.uCaught={value:caught}
  const m=model(detail),sides=detail.pick(9,7,4)
  m.oval(0,[-.031,0,0],[.061,.014,.016],.31,0,sides)
  m.oval(1,[.022,0,0],[.024,.023,.023],0,0,sides)
  m.oval(1,[.041,.006,0],[.016,.015,.017],-.11,0,sides)
  for(const s of [-1,1]){
    m.oval(2,[-.01,0,s*.044],[.021,.004,.052],0,-s*.44,sides)
    m.oval(3,[.046,.009,.012*s],[.009,.008,.007],0,0,detail.pick(6,5,4))
    if(detail.pick(1,1,0))for(let i=0;i<3;i++){
      const x=.032-.012*i
      m.line(3,[[x,0,.009*s],[x-.013*i,-.023,.031*s],
        [x+.015-.038*i,-.042,.042*s]],u=>.0029-.002*u,3,3)
    }
  }
  bodies(group,{name:'Midges · broken swarm and single catch',uniforms,detail,geometry:m.finish(),
    pose,paint:pigment,side:DoubleSide,copies:copiesOf(own.count,i=>[
      [i,roll.range(0,6.28),roll.range(.17,.72),0],
      [roll.range(5.43,8.94),roll.range(.66,1.21),roll.range(-.166,.717),0]
    ])})
  return f=>{
    const take=smooth(hit+.251,hit+.408,f.time)
    if(take>0)mandibles(f,jaw,1)
    basket(uniforms,caught,take,jaw)
    return f.time<hit?uniforms.uStrike.value:caught
  }
}
