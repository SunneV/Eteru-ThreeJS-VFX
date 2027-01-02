import {dice} from '../formKit/recipe.js'
import {time} from './stage.js'

// Sample structure before selecting mesh resolution. The editor advertises
// the same count and layout ranges that this plan draws from.
export function variationPlan({count,layout},salt,{size,path}){
  return seed=>{
    const roll=dice(seed,salt)
    return {count:roll.int(...count as Parameters<typeof roll.int>),layout:roll.int(0,layout-1),direction:roll.sign(),
      size:roll.range(...size as Parameters<typeof roll.range>),path:roll.range(...path as Parameters<typeof roll.range>),pattern:roll.range(0,40)}
  }
}

export function varyStage(stage,own){
  const {detail}=stage,uniforms={...stage.uniforms}
  for(const [name,value] of Object.entries(own))uniforms['u'+name[0].toUpperCase()+name.slice(1)]={value}
  const loose=(n,min=1)=>detail.copies(Math.round(n*detail.pick(1,.52,.19)),min)
  return {...stage,own,uniforms,loose}
}

export const frame=time+`
uniform float uCount,uLayout,uDirection,uSize,uPath,uPattern;
const float turn=6.28318530718;
vec2 unitAt(float a){return vec2(cos(a),sin(a));}
float bell(float x){return exp(-x*x);}
float outAt(float a,float b,float t){return 1.-smoothstep(a,b,t);}
float grow(float t,float rate){return 1.-exp(-max(0.,t)*rate);}
`
