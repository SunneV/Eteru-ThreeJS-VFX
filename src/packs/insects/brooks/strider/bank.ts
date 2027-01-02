import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shore} from '../current.js'

// Linked daughter fronds share a root and rock together when the wakes
// arrive. The bladders puff up near the petiole, tapering to a thin rim.
const frond=frame+shore+`
vec3 surface(vec2 q){
  float u=q.x,v=2.*q.y-1.;
  float phase=trait.z+uT*2.7;
  float sun=bell((uT-uHit-1.11)*1.3);
  float heading=trait.x+.081*sin(phase)+.166*sun;
  vec2 root=seat.xy+vec2(.042*sin(phase*.243),.052*cos(phase*.293));
  float width=.416*sqrt(max(.0,1.-(2.*u-1.)*(2.*u-1.)))*(.742+.439*u);
  vec2 p=root+spun(heading)*vec2(u*seat.z,v*width*seat.z);
  float lift=.038*(1.-v*v)+.011*v*v+.013*u*sin(phase+2.6*u)*(1.+sun);
  return vec3(p.x,water+.013+lift+seat.w,p.y);
}
`
const green=frame+shore+`
vec4 paint(Hit h){
  float u=h.uv.x,v=abs(h.uv.y*2.-1.);
  float grain=strata(vec3(h.uv*vec2(11.,6.),h.trait.z));
  float nearEdge=smoothstep(.834,.981,v);
  float ribs=ink(v,.037)+.58*ink(v-.49*sin(u*3.171),.014);
  vec3 moss=mix(vec3(.019,.059,.006),vec3(.269,.367,.053),grain*h.trait.w+.089);
  vec3 pale=vec3(.511,.624,.161)*(.39+.61*grain);
  vec3 c=mix(moss,pale,.61*nearEdge+.36*ribs);
  c*=.468+.632*keyed(h.normal);
  c+=vec3(.366,.572,.639)*gloss(h.normal,h.view,116.);
  return vec4(c,1.);
}
`
export function bank({group,detail,own,uniforms,roll,loose}){
  let x,z,base,phase,size
  const leaves=copiesOf(own.count,i=>{
    if(i%3===0){
      const a=i/3*2.398+own.layout*.48+own.pattern
      x=4.624*Math.cos(a)
      z=3.47*Math.sin(a)
      base=roll.range(-1.3,1.3)
      phase=roll.range(0,9)
      size=roll.range(.143,.352)
    }
    const l=size*(1-.218*(i%3))
    return [[x,z,l,.006*(i%3)],[base+(i%3)*2.047,i%3,phase,roll.range(.6,1.24)]]
  })
  surface(group,{name:'Water · three-veined duckweed on the bank',detail,uniforms,
    columns:detail.pick(17,10,6),rows:detail.pick(8,5,4),shape:frond,paint:green,copies:leaves})
  motes(group,{name:'Water · small drifting pollen',detail,uniforms,fit:true,
    copies:copiesOf(loose(own.count*7,19),()=>[
      [roll.range(-4.4,4.4),roll.range(-3,3),roll.range(.005,.017),roll.range(.22,.74)],
      [roll.range(0,6.3),roll.next(),0,0]]),
    mote:frame+shore+`
    vec4 mote(float clock){
      vec2 p=seat.xy+.054*unitAt(trait.x+uT*seat.w)+vec2(.17*clock,0.);
      float span=seat.z*(1.-smoothstep(.691,.926,beach(p)));
      return vec4(p.x,water+.025,p.y,span);
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      float glow=.16+.474*vTrait.y;
      return vec4(.714,.491,.174,glow*(1.-smoothstep(.02,1.,dot(q,q))));
    }`})
}
