import {ensureKinds,kindsOfRender} from '../core/registry.js'
import {createComposition} from '../core/compose.js'
import {renderParts} from '../core/renderParts.js'
import {uniqueLayerName} from '../catalog/creativeConvert.js'

// Probe the actual emitter only when adding/opening a preset. Never create
// thousands of preview scenes just to populate the library.
export async function presetParts(layers,settings,existing=[]){
  const used=new Set(existing.flatMap(l=>[l.as,l.group]).filter(Boolean))
  const out=[]
  const group=uniqueLayerName(layers[0].as,used)
  await ensureKinds(layers.flatMap(l=>l.effect?kindsOfRender(l.effect.render):[]))
  for(const [index,layer] of layers.entries()){
    if(!layer.effect||layer.part||layer.effect.render.kind.startsWith('blk-')){
      out.push(layer)
      continue
    }
    const source=createComposition(layer.effect,{settings:{style:settings.style,lod:settings.lod},splitParts:true})
    let keys
    try{keys=[...renderParts(source.group).keys()]}finally{source.dispose()}
    const budget=64-existing.length-out.length-(layers.length-index-1)
    if(keys.length<2||keys.length>budget){
      const as=index?uniqueLayerName(layer.as,used):group
      out.push({...layer,as,...(layers.length>1?{group}:{})})
      continue
    }
    for(const [i,key] of keys.entries()){
      const part=structuredClone(layer)
      part.as=uniqueLayerName(key,used)
      part.group=group
      part.part={key,keys,rest:i===0}
      out.push(part)
    }
  }
  return out
}
