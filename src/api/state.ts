import {applyLook} from '../engine/looks.js'
import {byId,durationFor} from '../catalog/collection.js'
import {fitClip,stateFor} from '../core/document/state.js'

export * from '../core/document/state.js'
export const defaultState=(id=4767)=>stateFor(byId.get(id))

// Keys keep the order of the published record, so a project of an edited
// preset matches what the editor writes for the same state byte for byte.
function orderLike(record){
  const ref=byId.get(record.id)
  if(!ref||ref.id!==record.id)return record
  const out={}
  for(const key of Object.keys(ref))if(key in record)out[key]=record[key]
  return Object.assign(out,record)
}
// Editor state of a record with optional settings, as the editor builds it:
// a new look brings its profile, and the derived duration follows the look
// unless the document changed the duration on purpose.
export function stateOf(record,settings:{style?:string,[field:string]:unknown}={}){
  if(record.id===undefined)throw Object.assign(Error('This draft has no origin. Set origin to "fx:<id>" of the published preset it is based on; legacy renderers key some looks by that ID.'),{code:'needs_origin'})
  const {style,...rest}=settings??{}
  let s=stateFor(orderLike(record))
  if(style&&style!==s.style)s={...s,...applyLook(s,style)}
  s={...s,...rest}
  const published=byId.get(record.id)
  if(published&&record.duration===published.duration)s.duration=durationFor(s)
  return fitClip(s)
}
