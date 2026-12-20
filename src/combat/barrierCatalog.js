import {searchOf} from '../core/registry.js'
import {effects,keyOfId} from '../catalog/collection.js'
import {taxonomyOf} from '../catalog/taxonomy.js'
import {actionProfile} from '../catalog/actions.js'

// The ward action also covers counters, concealment, break effects and cages.
// Keep only recipes with an actual shield, dome or wall in their choreography.
const excluded=new Set([
  'classic:orbiting-boulders','classic:ice-prison','classic:ice-counterstrike','classic:barrier-shatter',
  'classic:fade-in','classic:forest-camouflage','classic:repulsion-wave','classic:shared-damage',
  'classic:thorn-counter','classic:smoke-cloak','classic:death-ward','spirit:mist-blade',
  'spirit:last-window','spirit:midnight-fold','frontier:shield-heel','umbra:bastion-of-seals',
  'babylon:command-of-fetters','babylon:chasm-jaws','babylon:temple-trap','babylon:wheel-of-penitence',
  'babylon:iron-day','babylon:tesla-bloom','siege:golden-umbrella'
])
const included=new Set([
  'grimoire:beyond-the-water-wall','curse:wall-piercer','curse:thunder-wall','pyre:gale-wall',
  'prism:tidal-wall','psyche:protection-sphere','ritual:the-last-wall','siege:pike-wall'
])
const direct={bastion:'Bastion',aureole:'Aureole',shield:'Classic shields',wall:'Classic walls'}
const finishes=['hex','prism','tide','prism','glass','prism']
function profileOf(e,source){
  if(source==='bastion')return finishes[e.finish]??'hex'
  if(e.hexShield||source==='empower'||source==='grimoire')return 'hex'
  if(/water|tide|tidal|rain|gale|wind|flood|wave|sand|swell/i.test(e.short+' '+e.element))return 'tide'
  if(/crystal|prism|ice|frost|mirror|frozen|glass|diamond/i.test(e.short+' '+e.element))return 'prism'
  return e.domeShield||e.discShield||source==='aureole'||e.aureoleWard?'glass':'hex'
}
function select(e){
  const ward=searchOf(e).ward
  if(ward)return !!ward(e)
  const key=keyOfId(e.id)
  if(direct[e.kind]||included.has(key))return true
  if(excluded.has(key))return false
  const action=actionProfile(e).action
  return action==='ward'||(action!=='guard'&&taxonomyOf(e).type==='barrier')
}
function entry(e){
  const source=e.kind
  const family=direct[source]??(source[0].toUpperCase()+source.slice(1))
  const renderer=searchOf(e).ward?.(e)?'atlas':source==='bastion'?'bastion':source==='aureole'?'aureole':e.aureoleWard?'legacy':null
  return {id:e.id,name:e.short,family,colors:e.colors.slice(),profile:profileOf(e,source),native:!!renderer,renderer}
}
export const barrierCatalog=effects.filter(select).map(entry).sort((a,b)=>a.family.localeCompare(b.family)||a.id-b.id)
const byNumber=new Map(barrierCatalog.map(row=>[row.id,row]))
export function barrierOf(id){return byNumber.get(Number(id))??null}
