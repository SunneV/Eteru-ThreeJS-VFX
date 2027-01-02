import {DoubleSide,SphereGeometry} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {model} from '../../model.js'
import {shade} from '../../contact.js'

const rolling=frame+`
uniform vec4 uBall;
float crust(vec3 p){
  return uBall.z+.047*(lattice(p*7.1+uPattern)-.481)+.037*(lattice(p*23.6)-.386);
}
void turnBall(inout vec3 p,inout vec3 n){
  p.xy=spun(uBall.w)*p.xy;n.xy=spun(uBall.w)*n.xy;
  p.xy+=uBall.xy;
  p.x*=uDirection;n.x*=uDirection;
}
`
const pose=rolling+`
void pose(inout vec3 p,inout vec3 n){
  float g=crust(p);
  n=normalize(p+.128*(cellular3(28.*p)-.5));
  p*=g;
  turnBall(p,n);
}
`
const pile=light+shade+`
vec4 paint(Hit h){
  vec3 p=h.rest;
  float grain=strata(72.*p+uPattern);
  float moisture=lattice(7.21*p+uPattern);
  float stalk=lattice(vec3(11.9,71.3,124.5)*p+uPattern);
  vec2 cells=plates(p*10.31+grain*.361);
  float crack=ink(cells.x-cells.y,.048);
  float rim=ink(cells.y-cells.x-.081,.024);
  vec3 c=mix(vec3(.021,.008,.005),vec3(.292,.131,.034),.861*grain+.193*moisture);
  c=mix(c,vec3(.348,.217,.078),smoothstep(.691,.931,stalk)*.526);
  c*=.663+.603*grain-.523*crack+.227*rim;
  c*=.278+.813*keyed(h.normal);
  c+=vec3(.216,.171,.098)*gloss(h.normal,h.view,37.)*moisture*moisture;
  c+=.093*sky(h.normal,h.view)*grain;
  c*=.469+.531*smoothstep(1.09,1.683,h.pos.y);
  return vec4(c*shadowAt(h.pos),1.);
}
`
const fiber=rolling+`
void pose(inout vec3 p,inout vec3 n){
  vec3 axis=seat.xyz;
  vec3 x=normalize(cross(axis,vec3(.03,1.,.04)));
  vec3 z=cross(x,axis);
  p.xz=spun(trait.x)*p.xz;n.xz=spun(trait.x)*n.xz;
  mat3 basis=mat3(x,axis,z);
  n=basis*n;
  p=basis*(p*seat.w*vec3(trait.y,1.,1.))+axis*(crust(axis)-.012);
  turnBall(p,n);
}
`
const straw=light+shade+`
vec4 paint(Hit h){
  float grain=lattice(h.rest*132.+uPattern);
  vec3 c=mix(vec3(.048,.019,.014),vec3(.266,.121,.038),h.trait.z);
  if(h.part>.5)c=mix(c,vec3(.56,.371,.121),.52*grain+.237*h.trait.w);
  c*=.634+.529*grain;
  c*=.347+.735*keyed(h.normal);
  return vec4(c*shadowAt(h.pos),1.);
}
`
function clump(d){
  const m=model(d)
  m.oval(0,[0,0,0],[.062,.037,.053],-.41,-.086,d.pick(8,6,4))
  m.line(1,[[-.128,-.011,0],[.013,.028,.021],[.079,.024,.016],[.149,.013,-.012]],q=>.011-.006*q,d.pick(7,5,3),4)
  return m.finish()
}

export function pellet({group,detail,own,uniforms,loose,roll}){
  bodies(group,{name:'Ball · compressed organic core',uniforms,detail,side:DoubleSide,pose,paint:pile,
    geometry:new SphereGeometry(1,detail.pick(111,72,36),detail.pick(83,51,24))})
  const copies=copiesOf(loose(3*own.count,47),i=>{
    const a=2.39996*i+own.pattern,v=roll.range(-1,1),r=Math.sqrt(1-v*v)
    return [[Math.cos(a)*r,v,Math.sin(a)*r,roll.range(.523,1.182)],
      [roll.range(0,6.28),roll.range(.441,1.274),roll.next(),roll.next()]]
  })
  bodies(group,{name:'Ball · turning straw and compacted knots',detail,uniforms,copies,
    geometry:clump(detail),side:DoubleSide,pose:fiber,paint:straw})
}
