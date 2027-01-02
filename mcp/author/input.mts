import {mergePatch} from '../../src/core/document/patch.js'

export function requireInput(ok,message) {
  if (!ok) throw Error(message)
}
export function selectedLayer(doc,args,alias=args.layer) {
  const name = !alias || alias === '$selected' ? args.selectedLayer : alias
  if (!name && alias !== '$selected' && doc.layers.length === 1) return doc.layers[0]
  requireInput(name,'Specify layer or share a selection in Live.')
  const layer = doc.layers.find(l=>l.as===name)
  requireInput(layer,'Unknown layer '+name)
  return layer
}
export function indexed(list,index) {
  requireInput(Number.isInteger(index) && index>=0 && index<list?.length,'Expected an existing zero-based index.')
  return list[index]
}
export function numeric(value) {
  requireInput(Number.isFinite(value),'Expected a finite number.')
  return value
}
export function fraction(n) {
  requireInput(numeric(n)>=0 && n<=1,'Expected a fraction between 0 and 1.')
  return n
}
export function vector(p,size=3) {
  requireInput(Array.isArray(p) && p.length===size && p.every(Number.isFinite),'Expected '+size+' finite coordinates.')
  return p.slice()
}
export function interval(at) {
  const [a,b] = vector(at,2).map(fraction)
  requireInput(a<b,'Expected a non-empty window [start,end].')
  return [a,b]
}
export function updateNumber(start,edit) {
  return edit.delta === undefined ? numeric(edit.value) : start+numeric(edit.delta)
}
export function patch(current,value,allowed?) {
  requireInput(value && typeof value==='object' && !Array.isArray(value),'Expected an object value.')
  if (allowed) for (const key of Object.keys(value)) requireInput(allowed.includes(key),'Unsupported field '+key)
  return mergePatch(current,value)
}
