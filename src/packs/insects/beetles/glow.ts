import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'

const glow=frame+`
uniform vec3 uLamp;
uniform vec4 uEffort,uChest;
vec4 mote(float t){
  return vec4(uLamp,uChest.w*(.341+.611*uEffort.w));
}
`
const shine=frame+`
uniform vec4 uEffort;
vec4 speck(vec2 face,float speed){
  float r=dot(face,face);
  float a=(.081*exp(-4.11*r)+.49*exp(-19.*r))*uEffort.w;
  return vec4(uGlow,a);
}
`
const pollen=frame+`
uniform vec3 uLamp;
uniform vec4 uEffort,uLeaf;
vec4 mote(float t){
  vec3 p=seat.xyz+.211*wander(t,trait.x);
  p.y+=.123*sin(19.*t+trait.x);
  float flash=uEffort.w/(.817+dot(p-uLamp,p-uLamp));
  return vec4(p,seat.w*(.71+2.18*flash)*uLeaf.z);
}
`
const speck=frame+`
vec4 speck(vec2 face,float speed){
  float a=exp(-4.61*dot(face,face));
  return vec4(mix(uGlow,vec3(.32,.54,.91),vTrait.y),a*.46);
}
`

export function glowAtDusk({group,detail,own,recipe,uniforms}){
  const rng=dice(recipe.seed,104)
  motes(group,{name:'Firefly · abdominal lamp',uniforms,detail,mote:glow,speck:shine,fit:true,stretch:0,
    copies:copiesOf(1,()=>[[0,0,0,0],[0,0,0,0]])})
  const copies=copiesOf(own.count,()=>[
    [rng.range(-2.37,2.31),rng.range(1.81,3.97),rng.range(-1.38,.83),rng.range(.013,.052)],
    [rng.range(0,20),rng.next(),0,0]
  ])
  motes(group,{name:'Firefly · drifting pollen',uniforms,detail,mote:pollen,speck,fit:true,copies})
}
