import {FORMAT} from '../core/document/adapter.js'

// Inputs have already been bound by resolve(). Keep local layer connections,
// but let native renderers use their procedural paths outside the source rig.
function detach(doc,local){
  delete doc.id
  delete doc.key
  const names=new Set(local)
  for(const layer of doc.layers??[])names.add(layer.as)
  const external=value=>typeof value==='string'&&value.includes('.')&&!names.has(value.split('.')[0])
  const params=doc.render?.params
  for(const k of ['from','to','quenchSource','palm']){
    if(external(params?.[k]))delete params[k]
  }
  for(const input of Object.values<import('../core/parameterTypes.js').DocumentInput>(doc.inputs??{})){
    if(!input.bind?.some(p=>/(?:^|\.)(?:from|to|quenchSource|palm)$/.test(p)))continue
    for(const k of ['value','default'])if(external(input[k]))input[k]=''
  }
  for(const layer of doc.layers??[]){
    if(external(layer.anchor))delete layer.anchor
    delete layer.from
    if(layer.mod){
      // The resolver injects size and energy. Only the main layer owns them.
      layer.effect.render.params={}
    }
    detach(layer.effect??layer.composition,names)
  }
}

export function standaloneRecipe(actor){
  const doc=structuredClone(actor.effect??actor.composition)
  doc.format=FORMAT
  doc.name=actor.as.replaceAll('_',' ')
  detach(doc,[])
  return doc
}
