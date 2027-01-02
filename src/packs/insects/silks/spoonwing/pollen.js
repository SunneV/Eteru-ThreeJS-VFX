import {NormalBlending} from 'three'
import {copiesOf,motes} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {surfaceY} from './motion.js'
import {lift} from './score.js'

// The stalk crosses its neutral position at different speeds under load.
// Sample it once at each floret's release, before the next oscillation.
export function pollen(s,blooms,sample){
  const {group,detail,roll,uniforms}=s
  const a={},b={}
  const copies=copiesOf(s.loose(109,16),()=>{
    const bloom=roll.pick(blooms),[x,z,h]=bloom.seat
    const release=lift+roll.range(.064,.161)
    sample(release,a)
    sample(release-.006,b)
    const y=surfaceY(x,z,a),rise=(y-surfaceY(x,z,b))/.006
    return [[x,y+h+.036,z,release],[roll.range(-1,1),rise,roll.range(-1,1),roll.next()]]
  })
  motes(group,{name:'Umbel recoil · scattered pollen grains',uniforms,detail,copies,
    blending:NormalBlending,stretch:.61,fit:true,
    mote:frame+`
vec4 mote(float clock){
  float t=max(.0,clock*uDuration-seat.w);
  float pull=1.-exp(-t*3.13);
  vec2 drift=.487*seat.xz+trait.xz*.691+vec2(-.177,.041)+breeze*.137;
  vec3 p=seat.xyz;
  p.xz+=pull*drift+.04*pull*sin(vec2(12.,18.)*t+6.283*trait.w);
  float thrust=1.09+.268*trait.y+.694*trait.w+.33*uPower;
  p.y+=t*thrust-2.03*t*t;
  p.x*=uDirection;
  float life=smoothstep(.0,.033,t)*outAt(.568+.14*trait.w,1.36+.224*trait.w,t);
  return vec4(p,(.007+.012*trait.w)*life);
}
`,speck:frame+`
vec4 speck(vec2 f,float speed){
  float edge=outAt(.637,1.,length(f));
  float lamp=bell(length(f+vec2(.23,.41))*2.);
  return vec4(mix(uBody,uGlow,.36+.63*lamp),.971*edge);
}
`})
}
