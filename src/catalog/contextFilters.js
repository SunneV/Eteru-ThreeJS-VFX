import {actionProfile} from './actions.js'
import {equipmentFor} from './compatibility.js'
import {taxonomyOf} from './taxonomy.js'

export const CONTEXT_FILTERS={
  delivery:{volley:'Salvo',beam:'Beam',projectile:'Projectile',world:'In place',sweep:'Blade path',attached:'Attached'},
  rhythm:{single:'Single',multiple:'Multiple',continuous:'Continuous'},
  defense:{barrier:'Magic shield',shield:'Shield',open:'Open'},
  aim:{formation:'Formation',focus:'One point',cross:'Four sectors',cluster:'Cluster',whorl:'Spiral',sweep:'Diagonal',scatter:'Random area',other:'Free'},
  target:{none:'No barrier',honeycomb:'Hex shield',glass:'Glass wall',frost:'Frost glass',sigil:'Runic seal',lattice:'Magnetic lattice'}
}
const cache=new WeakMap()
export function contextTags(s){
  if(cache.has(s))return cache.get(s)
  const p=actionProfile(s),gear=equipmentFor(s,p),tax=taxonomyOf(s)
  const count=s.count??s.projectileCount??1
  const delivery=p.action==='melee'?'sweep':p.action==='self'?'attached':p.delivery
  const defense=p.action==='ward'?'barrier':p.action==='guard'?'shield':'open'
  const rhythm=count>1?'multiple':s.loop?'continuous':'single'
  const tags={action:p.action,weapon:gear.recommended,compatible:gear.compatible,
    element:tax.element,type:tax.type,role:tax.role,delivery,defense,rhythm,
    aim:s.aim??'other',target:s.target??'none',count}
  cache.set(s,tags)
  return tags
}
export function fitsContext(s,filters={}){
  const tags=contextTags(s)
  return Object.entries(filters).every(([key,want])=>{
    if(!want||want==='all')return true
    if(key==='weapon')return tags.compatible.includes(String(want).toLowerCase())
    return String(tags[key]).toLowerCase()===String(want).toLowerCase()
  })
}
