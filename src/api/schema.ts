import {effects} from '../catalog/collection.js'
import {documentSchema,eventTypes,hasKind,kindParams as coreKindParams,kinds,kindsList,modKinds,recordHeaderKeys,recordKeysOf,schema as coreSchema,settingsSchema,top,undeclaredRecordKeys} from '../core/document/schema.js'

export {documentSchema,eventTypes,hasKind,kinds,kindsList,modKinds,recordHeaderKeys,recordKeysOf,settingsSchema,top,undeclaredRecordKeys}

let stats
function kindStats(){
  if(stats)return stats
  stats=new Map()
  for(const e of effects){
    let row=stats.get(e.kind)
    if(!row){row={presets:0,example:e.id};stats.set(e.kind,row)}
    row.presets++
  }
  return stats
}

export function kindParams(kind){
  const base=coreKindParams(kind)
  const row=kindStats().get(kind)
  return row?{...base,'x-presets':row.presets,'x-example':row.example}:base
}

export function schema(of='document'){
  if(of==='kinds'){
    const list=kindsList()
    const s=kindStats()
    return {kinds:list.map(k=>({kind:k,presets:s.get(k)?.presets??0,example:s.get(k)?.example!=null?'fx:'+s.get(k).example:undefined,mod:modKinds.includes(k)})),modKinds}
  }
  if(hasKind(of))return kindParams(of)
  return coreSchema(of)
}
