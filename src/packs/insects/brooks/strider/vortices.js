import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shore} from '../current.js'
import {strokes} from './motion.js'

// Each oar deposits its own vortex where the strongly loaded stroke ends.
// The outer edge travels backwards. Tracers turn more slowly as it grows.
const orbit=frame+shore+`
vec3 eddy(vec4 foot,vec4 arc,float age,float u,float width){
  float expansion=grow(age,3.54);
  float q=.151+.92*u;
  float sweep=foot.w;
  float spin=(1.-exp(-1.78*age))*5.71;
  float theta=sweep*(spin-7.427*u+arc.x);
  float radius=(.094+expansion*.626)*q*arc.z*(.81+.174*uPower);
  radius+=width+.016*sin(11.*u+foot.w*4.15*age);
  // Turn the whole footprint into the direction of the stroke, then
  // mirror it once. A change of heading cannot drag a shed vortex.
  vec2 curl=unitAt(theta)*vec2(1.126,.816)*radius;
  vec2 drift=vec2(-.741,.177*foot.w)*expansion*arc.z;
  vec2 p=foot.xy+vec2(uDirection,1.)*(spun(arc.y)*(curl+drift));
  return vec3(p.x,water+.023+.018*q*expansion,p.y);
}
`
const crest=orbit+`
vec3 surface(vec2 q){
  float age=max(.0,uT-seat.z);
  float wave=(q.y-.5)*(.071+.091*q.x+.048*age);
  vec3 p=eddy(seat,trait,age,q.x,wave);
  p.y+=sin(q.y*3.141593)*.032*exp(-age*.91);
  return p;
}
`
const foam=frame+shore+`
vec4 paint(Hit h){
  float age=uT-h.seat.z;
  float u=h.uv.x,v=h.uv.y;
  float release=smoothstep(.04,.691,age)*.69+.321;
  float alive=smoothstep(.0,.13,age)*(1.-smoothstep(.37,2.1,age));
  float arc=sin(3.14159*v)*sin(3.14159*u)*(1.-smoothstep(release-.38,release,u));
  float streak=lattice(vec3(h.uv*vec2(18.,4.),uT*.71+h.trait.w));
  float edge=smoothstep(.17,.88,streak+.17*arc);
  float beads=pow(.5+.5*cos(68.*u+4.8*streak-3.1*age),3.);
  vec3 rim=vec3(.29,.62,.709)*beads*edge;
  vec3 c=mix(vec3(.016,.09,.16),vec3(.633,.925,.954),edge*arc+.076);
  return vec4(c+rim,alive*arc*(.39+.65*edge)*h.trait.z);
}
`

export function vortices({group,uniforms,detail,own,roll,loose},actor){
  const starts=[]
  for(const [at,power] of strokes){
    const shed=at+.123/own.rhythm
    const f=actor.pose(shed)
    for(const i of [2,3]){
      const {x,z}=actor.uniforms.uPads.value[i]
      starts.push([[x,z,shed,i===2?-1:1],[0,f.yaw,.41+.59*power,roll.next()]])
    }
  }
  const filaments=copiesOf(12,i=>{
    const [foot,[phase,angle,size,k]]=starts[i>>1]
    return [foot,[phase+(i%2)*2.34,angle,size*(1-.237*(i%2)),k]]
  })
  surface(group,{name:'Water · three counter-rotating vortex pairs',detail,uniforms,
    columns:detail.pick(68,42,19),rows:detail.pick(8,5,3),copies:filaments,
    shape:crest,paint:foam,transparent:true,order:6,flat:true})
  motes(group,{name:'Water · entrained pollen',detail,uniforms,fit:true,stretch:.41,
    copies:copiesOf(loose(own.count*16,36),i=>{
      const [foot,[,a,size]]=starts[i%6]
      return [foot,[roll.range(-.33,.43),a,size,roll.range(.021,.987)]]
    }),
    mote:orbit+`
    vec4 mote(float clock){
      float age=max(.0,uT-seat.z);
      // A few entrained beads leave the oar as it rises. The remainder
      // stay on the water and mark the decaying circulation.
      if(trait.w>.793){
        float t=max(.0,age-.071-.11*(trait.w-.793));
        vec2 launch=spun(trait.y)*vec2(-1.28+trait.x,seat.w*(.53+trait.x));
        vec2 spray=seat.xy+vec2(uDirection,1.)*launch*t;
        float y=t*((1.17+.77*trait.x)*trait.z-4.836*t);
        float size=(.008+.009*trait.z)*smoothstep(.0,.017,y);
        return vec4(spray.x,water+y,spray.y,size);
      }
      float spread=.041*sin(13.71*trait.x+6.84*age)*smoothstep(.0,.32,age);
      vec3 p=eddy(seat,trait,age,trait.w,spread);
      float r=smoothstep(.0,.18,age)*(1.-smoothstep(.412,1.93,age));
      return vec4(p,r*(.006+.012*fract(trait.w*21.274)));
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      return vec4(mix(vec3(.576,.844,.853),vec3(.962,.68,.26),vTrait.w),.743*(1.-smoothstep(.13,1.,dot(q,q))));
    }`})
}
