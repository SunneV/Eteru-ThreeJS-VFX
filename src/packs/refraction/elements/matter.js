import {dice} from '../../../core/formKit/recipe.js'
import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {polar,sat,tau} from '../../../core/glsl/math.js'
import {gritTile} from '../../../core/matter/grit.js'
import {time} from '../../../core/choreography/stage.js'

// Draw the large decisions before any sampling of the surface or the spray.
// A separate stream for each secondary layer keeps LOD changes local.
export function structure(seed,salt,min,max){
  const r=dice(seed,salt)
  return {count:r.int(min,max),layout:r.int(0,2),direction:r.sign(),
    size:r.range(.89,1.12),path:r.range(.73,1.24),pattern:r.range(0,31)}
}

export function matter(stage,own){
  const {count,layout,direction,size,path,pattern}=own
  const uniforms={...stage.uniforms,uGrit:{value:gritTile()},uCount:{value:count},
    uLayout:{value:layout},uDirection:{value:direction},uSize:{value:size},
    uPath:{value:path},uPattern:{value:pattern}}
  return {...stage,uniforms,own}
}

export const frame=time+polar+sat+tau+`
uniform float uCount,uLayout,uDirection,uSize,uPath,uPattern;
float peak(float x){return exp(-x*x);}
float rush(float t,float rate){return 1.-exp(-rate*max(0.,t));}
`

export const sparks=frame+`
vec4 speck(vec2 f,float speed){
  float r=dot(f,f);
  if(r>1.)discard;
  float hot=exp(-6.*r),thin=1.-r;
  vec3 c=mix(uDeep,uBody,thin)*.66+mix(uBody,uGlow,vTrait.y)*hot*1.95;
  return vec4(c*uPower,min(1.,(hot*1.7+.35*thin*thin)));
}
`

export function scatter(stage,name,counts,mote,speck=sparks,stretch=4,order=8){
  const {group,detail,uniforms,recipe}=stage,r=dice(recipe.seed,counts[0])
  const copies=copiesOf(detail.copies(detail.pick(...counts),12),
    ()=>[[r.next(),r.next(),r.next(),r.next()],[r.next(),r.next(),r.next(),r.next()]])
  return motes(group,{name,detail,uniforms,copies,mote,speck,stretch,order,fit:true})
}

export const eased=(a,b,t)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

export function lamp({light,power},x,y,z,watts,reach){
  light.position[0]=x
  light.position[1]=y
  light.position[2]=z
  light.intensity=power*watts
  light.distance=reach
}
