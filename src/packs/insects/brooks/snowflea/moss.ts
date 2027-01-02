import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {crystal} from '../../../../core/formKit/solids.js'
import {powder} from './bed.js'

const blades=powder+`
vec3 surface(vec2 q){
  float u=q.x,v=q.y*2.-1.;
  float phase=trait.z+uT*1.464;
  float width=.021+sqrt(max(.0,sin(u*3.141593)));
  float bend=u*u*(.016*sin(phase)+.137*seat.w);
  vec2 root=seat.xy;
  vec2 p=root+spun(seat.z)*vec2(u*trait.x+bend,width*trait.y*v);
  float h=u*seat.w+.023*v*v+.013*bell(v*7.)-.061*u*u*u;
  return vec3(p.x,terrain(root)-.033+h,p.y);
}
`
const rime=powder+`
vec4 paint(Hit h){
  float grain=strata(vec3(h.uv*vec2(11.,6.),uPattern));
  float frost=smoothstep(.57,.831,h.uv.x+.47*(grain-.31)+.163*h.trait.w);
  float v=abs(h.uv.y*2.-1.);
  vec3 moss=mix(vec3(.019,.046,.006),vec3(.317,.277,.037),grain+.084*ink(v,.057));
  vec3 snow=mix(vec3(.168,.317,.423),vec3(.768,.881,.954),grain);
  vec3 c=mix(moss,snow,frost)*(.612+.407*keyed(h.normal));
  return vec4(c,1.);
}
`
const crystalPose=powder+`
void pose(inout vec3 p,inout vec3 n){
  p=vec3(p.x*trait.x,p.y,p.z*trait.x)*seat.z;
  p.xy=spun(trait.y)*p.xy;
  n.xy=spun(trait.y)*n.xy;
  p.xz=spun(seat.w)*p.xz;
  n.xz=spun(seat.w)*n.xz;
  p.xz+=seat.xy;
  p.y+=terrain(seat.xy)-.018;
}
`
const facet=powder+`
vec4 paint(Hit h){
  vec3 n=h.normal,v=h.view;
  float edge=smoothstep(.72,.927,h.rest.y);
  float frost=.024+.653*keyed(n)+.087*edge;
  vec3 c=mix(vec3(.127,.219,.394),vec3(.769,.931,.994),frost);
  c+=vec3(.124,.229,.291)*(.454*h.edge+.601*fresnel(n,v,1.7));
  return vec4(c+gloss(n,v,48.)*.594,1.);
}
`

export function hummocks({group,detail,own,uniforms,loose,roll}){
  const roots=Array.from({length:own.count},(_,i)=>{
    const a=2.393*i+own.layout*.43+own.pattern
    const radius=roll.range(.68,.772)
    return [4.996*radius*Math.cos(a),3.161*radius*Math.sin(a),roll.range(0,6.3)]
  })
  const cushions=copiesOf(loose(own.count*12,56),i=>{
    const [x,z,phase]=roots[i%roots.length]
    const direction=i*2.39+phase
    const size=roll.range(.133,.41)
    const radius=roll.range(.021,.116)
    return [[x+radius*Math.cos(direction),z+radius*Math.sin(direction),direction,size],
      [roll.range(.049,.159),roll.range(.021,.064),phase,roll.next()]]
  })
  surface(group,{name:'Snow · frost-tipped winter moss',shape:blades,paint:rime,detail,uniforms,
    rows:detail.pick(4,4,3),columns:detail.pick(9,6,4),copies:cushions})
  const pieces=copiesOf(loose(own.count*8,41),i=>{
    const [x,z]=roots[i%roots.length]
    const lean=roll.range(-1.07,1.07)
    return [[x+roll.range(-.271,.271),z+roll.range(-.204,.204),roll.range(.063,.316),roll.range(.0,6.3)],
      [roll.range(.471,1.381),lean,0,0]]
  })
  bodies(group,{name:'Snow · faceted hoar crystals',detail,uniforms,copies:pieces,side:DoubleSide,
    geometry:crystal(roll,{sides:detail.pick(6,5,4),radius:.164}),pose:crystalPose,paint:facet})
}
