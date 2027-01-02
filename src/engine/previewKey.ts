import {hasKind,recordKeysOf} from '../core/document/schema.js'
import {controlsOf} from '../core/registry.js'

// Keep editor-only controls out of the preview pool. Kind descriptors and
// the record schema declare the inputs read by a renderer and its mods.
const fieldsByKind=new Map()
const runtimeFields=['style','quality','main','repeat','cadence','impactAt','splitParts']
const liveFields=['height','girth','stretch','scale','rate','holdMs','impactBlur']
function previewFields(state){
  const {kind}=state
  let fields=fieldsByKind.get(kind)
  if(fields)return fields
  if(!hasKind(kind))return Object.keys(state).sort()
  fields=recordKeysOf(kind)
  for(const key of runtimeFields)fields.add(key)
  for(const key of controlsOf(state).extraKeys??[])fields.add(key)
  // These reach an existing instance via setTransform or its playback clock.
  for(const key of liveFields)fields.delete(key)
  const keys=[...fields].sort()
  fieldsByKind.set(kind,keys)
  return keys
}

// Sort JSON object keys at each level, preserving array order. Keep explicit
// undefined and non-finite numeric inputs distinct from null and omission.
function canonical(value){
  if(value===undefined||typeof value==='number'&&!Number.isFinite(value))return {literal:String(value)}
  if(value===null||typeof value!=='object')return value
  if(Array.isArray(value))return value.map(canonical)
  const fields=[]
  for(const key of Object.keys(value).sort())fields.push(key,canonical(value[key]))
  return {fields}
}

export function previewKey(state,bladeSignature?){
  const recipe=[]
  for(const key of previewFields(state)){
    if(Object.hasOwn(state,key))recipe.push(key,canonical(state[key]))
  }
  return JSON.stringify(bladeSignature==null?recipe:[recipe,bladeSignature])
}
