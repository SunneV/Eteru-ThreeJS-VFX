// Public identity of published presets. The numeric ID (`?fx=4767`, saved
// projects, exported lists) and the internal key `<pack>:<slug>` both come
// from ids.lock.json, which is append-only (scripts/ids.mjs). Never derive
// an ID or a key from a position in the catalog.
import lock from '../../ids.lock.json' with {type:'json'}
import {byId} from './collection.js'

const keys=new Map(),ids=new Map()
for(const [id,{key}] of Object.entries(lock)){keys.set(+id,key);ids.set(key,+id)}
export {byId}
export const keyOf=id=>keys.get(+id)
export const idOf=key=>ids.get(key)
export const byKey=key=>byId.get(ids.get(key))
// 4767, '4767', 'fx:4767' or 'key:current:heart-of-the-tide'.
export function lookup(ref){
  if(typeof ref==='number')return byId.get(ref)
  const text=String(ref)
  if(/^(fx:)?\d+$/.test(text))return byId.get(+text.replace('fx:',''))
  if(text.startsWith('key:'))return byKey(text.slice(4))
  return undefined
}
