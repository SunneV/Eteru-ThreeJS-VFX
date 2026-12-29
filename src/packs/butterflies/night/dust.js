import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../habitat.js'

const glint=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),lit=bell(r*2.7);
  vec3 c=mix(uBody,uGlow,.12+.31*vTrait.y+.54*lit);
  return vec4(c*(.78+1.6*lit*uPower),outAt(.0,1.,r));
}
`

// A separate stream preserves the carrier and its landing sites when LOD
// changes the number of grains. The first attribute identifies a site.
export function dust(s,name,salt,count,mote,{speck=glint,stretch=2.7}={}){
  const {group,detail,uniforms,loose,own,recipe}=s,roll=dice(recipe.seed,salt)
  const copies=copiesOf(loose(count,96),i=>[
    [i%own.count,roll.next(),roll.next(),roll.next()],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  motes(group,{name,detail,uniforms,copies,mote,speck,stretch,fit:true})
}
