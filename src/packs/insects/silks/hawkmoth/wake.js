import {NormalBlending} from 'three'
import {copiesOf,motes} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {withdraw,finish} from './score.js'

// Backing away lifts pollen from the stamens. The grain receives the
// instantaneous stem motion, then curls into the receding downwash.
export function wake({group,detail,uniforms,loose,roll},pose){
  const at=uniforms.uFlower.value
  const copies=copiesOf(loose(71,12),i=>{
    const j=i%2,release=(j?finish:withdraw)+roll.range(.021,.226)
    pose(release-.008)
    const previous=at[j].y
    pose(release)
    const p=at[j],speed=(p.y-previous)/.008
    return [[p.x,p.y,p.z,release],[roll.range(-1,1),speed,roll.range(-1,1),roll.next()]]
  })
  motes(group,{name:'Petunias · pollen in the departing wing wake',detail,uniforms,copies,
    blending:NormalBlending,stretch:.61,fit:true,
    mote:frame+`
vec4 mote(float clock){
  float t=max(0.,clock*uDuration-seat.w);
  float span=1.-exp(-t*3.47);
  vec3 p=seat.xyz;
  p.x-=uDirection*(.094+span*(.733+.593*trait.x+.339*uPower));
  p.z+=(.069+.73*span)*trait.z+.037;
  float gust=1.86+.795*trait.w+.219*trait.y;
  p.y+=.082+t*gust-2.161*t*t;
  float open=smoothstep(.0,.046,t)*outAt(.533,1.31,t);
  return vec4(p,open*(.0079+.0079*trait.w));
}
`,speck:frame+`
vec4 speck(vec2 f,float speed){
  return vec4(mix(uBody,uGlow,.391+.417*bell(length(f+vec2(.4,.1)))),outAt(.422,1.,length(f)));
}
`})
}
