import {Group,MathUtils} from 'three'
import {applyPlayEnvelope} from '../material.js'

// A whole effect of the library as a part of an accent: the explosion at the
// end of a shot is the real explosion. It plays from its own moment at its
// own place and size. Options: {at: place, a vector may move, from: moment, span: seconds of its
// take, size, turned, ...recipe fields such as heavyBurst or colors}.
export function layerOf({group,recipe,cycle},kind,{at=[0,0,0] as number[]|import('three').Vector3,from=0,span=2.4,size=1,turned=0,strength=1,density=1,seed=0,...patch}){
  const root=new Group(),power={value:1},scales=[size].flat()
  root.name='Layer'
  if(Array.isArray(at))root.position.set(...at as [number,number,number])
  root.rotation.z=turned
  root.scale.set(scales[0],scales[1]??scales[0],scales[2]??scales[0])
  group.add(root)
  const tick=recipe.layer(root,kind,{duration:span,density:recipe.density*density,seed:recipe.seed+seed,...patch})
  root.traverse(({material}:import('../renderNode.js').RenderNode)=>{if(material?.isShaderMaterial)applyPlayEnvelope(material,power)})
  const update=(t,wx,wz)=>{
    const past=t-from*cycle,s=recipe.loop?MathUtils.euclideanModulo(past,cycle):past,b=s/span
    root.visible=b>=0&&b<1
    if(!root.visible)return
    if('isVector3' in at&&at.isVector3)root.position.copy(at)
    power.value=strength*MathUtils.smoothstep(b,0,.03)*(1-MathUtils.smoothstep(b,.72,1))
    tick(s,wx,wz)
  }
  update.dispose=()=>tick.dispose?.()
  return update
}
