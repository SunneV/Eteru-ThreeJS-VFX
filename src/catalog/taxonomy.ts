import {allPacks,packOf,searchOf} from '../core/registry.js'
import {roles,types} from '../core/document/schema.js'
import {contacts} from '../engine/events/index.js'
import {byId,categoryKeyOf,keyOfId,packKeyOf} from './collection.js'
import overrides from './taxonomyOverrides.json' with {type:'json'}

export {roles as ROLES,types as TYPES}
export const ARCHETYPES=[
  'slash-blade','beam-ray','projectile-volley','shield-barrier','rune-seal',
  'burst-explosion','shockwave-ground','vortex-gravity','lightning-arc',
  'fire-plume','water-fluid','debris-fracture','aura-trail','weather-sky'
]
export const ARCHETYPE_LABELS={
  'slash-blade':'Slash & Blade','beam-ray':'Beam & Ray','projectile-volley':'Projectile & Volley',
  'shield-barrier':'Shield & Barrier','rune-seal':'Rune & Seal','burst-explosion':'Burst & Explosion',
  'shockwave-ground':'Shockwave & Ground','vortex-gravity':'Vortex & Gravity','lightning-arc':'Lightning & Arc',
  'fire-plume':'Fire & Plume','water-fluid':'Water & Fluid','debris-fracture':'Debris & Fracture',
  'aura-trail':'Aura & Trail','weather-sky':'Weather & Sky'
}
export const ROLE_LABELS={
  attack:'Attack',defense:'Defense',support:'Support',movement:'Movement',
  environment:'Environment',ambient:'Ambient',feedback:'Feedback'
}
export const TYPE_LABELS={
  projectile:'Projectile',volley:'Volley',beam:'Beam',slash:'Slash',impact:'Impact',
  explosion:'Explosion',shockwave:'Shockwave',barrier:'Barrier',aura:'Aura',buff:'Buff',
  heal:'Heal',summon:'Summon',portal:'Portal',rift:'Rift',seal:'Seal',trail:'Trail',
  footstep:'Footstep','ground-mark':'Ground Mark',weather:'Weather',wind:'Wind',
  'water-flow':'Water Flow',splash:'Splash',fire:'Fire',smoke:'Smoke',lightning:'Lightning',
  ice:'Ice',growth:'Growth',crystal:'Crystal',debris:'Debris',feedback:'Feedback',
  loot:'Loot',environment:'Environment'
}
export const DEFAULT_ROLE_BY_TYPE={
  projectile:'attack',volley:'attack',beam:'attack',slash:'attack',impact:'attack',
  explosion:'attack',shockwave:'attack',lightning:'attack',barrier:'defense',
  aura:'support',buff:'support',heal:'support',summon:'support',seal:'support',
  portal:'movement',rift:'movement',trail:'movement',footstep:'movement',
  weather:'environment',wind:'environment','water-flow':'environment',environment:'environment',
  growth:'environment',ice:'environment',crystal:'environment',fire:'ambient',smoke:'ambient',
  debris:'ambient','ground-mark':'feedback',splash:'feedback',feedback:'feedback',loot:'feedback'
}
export const DEFAULT_ARCHETYPE_BY_TYPE={
  slash:'slash-blade',beam:'beam-ray',loot:'beam-ray',projectile:'projectile-volley',
  volley:'projectile-volley',barrier:'shield-barrier',seal:'rune-seal',explosion:'burst-explosion',
  impact:'burst-explosion',shockwave:'shockwave-ground','ground-mark':'shockwave-ground',
  portal:'vortex-gravity',rift:'vortex-gravity',lightning:'lightning-arc',fire:'fire-plume',
  smoke:'fire-plume','water-flow':'water-fluid',splash:'water-fluid',debris:'debris-fracture',
  crystal:'debris-fracture',ice:'debris-fracture',aura:'aura-trail',buff:'aura-trail',
  heal:'aura-trail',summon:'aura-trail',trail:'aura-trail',footstep:'aura-trail',
  feedback:'aura-trail',growth:'aura-trail',weather:'weather-sky',wind:'weather-sky',
  environment:'weather-sky'
}

const packSearch=e=>packOf(packKeyOf(e))?.search??{}
export function groupKey(e){
  const group=packSearch(e).group
  return group?group(e):e.id
}
export const playbackOf=e=>e.shieldMode==='still'?'still':e.loop?'loop':'once'
export const levelOf=e=>e.mods?.length?'composition':'effect'

const cap=s=>s?s[0].toUpperCase()+s.slice(1):''
const baseCache=new WeakMap()
const facetsCache=new WeakMap()
const fullCache=new WeakMap()

function resolveBase(e){
  // Published variants share their canonical recipe. Two unpublished
  // drafts can have the same temporary ID without sharing any metadata.
  const ref=byId.get(e.id)??e
  const cached=baseCache.get(ref)
  if(cached)return cached
  const kSearch=searchOf(ref)
  const pSearch=packSearch(ref)
  const base=kSearch.taxonomy??pSearch.taxonomy??{type:'environment',role:'environment',archetype:'weather-sky'}
  const ctx={categoryKey:Number.isInteger(ref.cat)?categoryKeyOf(ref):'',base}
  const classified=kSearch.classify?.(ref,ctx)??pSearch.classify?.(ref,ctx)??null
  const key=ref.id?keyOfId(ref.id):null
  const over=key&&overrides[key]?overrides[key]:null

  const type=over?.type??classified?.type??base.type??'environment'
  const role=over?.role??classified?.role??(over?.type||classified?.type?DEFAULT_ROLE_BY_TYPE[type]:base.role)??DEFAULT_ROLE_BY_TYPE[type]??'environment'
  const archetype=over?.archetype??classified?.archetype??(over?.type||classified?.type?DEFAULT_ARCHETYPE_BY_TYPE[type]:base.archetype)??DEFAULT_ARCHETYPE_BY_TYPE[type]??'weather-sky'
  const family=ref.kind+':'+groupKey(ref)
  const tagSet=new Set()
  for(const raw of [ref.keywords,kSearch.tags,pSearch.tags]){
    if(!raw)continue
    for(const w of String(raw).toLowerCase().split(/\s+/))if(w)tagSet.add(w)
  }
  for(const w of over?.tags??[])if(w)tagSet.add(String(w).toLowerCase())
  const result={type,role,archetype,collection:ref.inspiration??'Originals',family,tags:[...tagSet]}
  baseCache.set(ref,result)
  return result
}

function contactLabel(e,playback,span){
  if(playback==='still')return 'Static field'
  let at=null,kind='impact'
  if(Number.isFinite(e.cine?.hit)){at=e.cine.hit;kind='impact'}
  else{
    const hits=contacts({...e,style:'cinematic',seed:e.id||1,rate:1})
    if(hits.length){at=hits[0].at;kind=hits[0].type||'impact'}
  }
  if(at!==null&&Number.isFinite(at))return cap(kind)+' '+(span*at).toFixed(1)+'s'
  return playback==='loop'?'Continuous':'No contact'
}

// Filters, action selection and group counts need the metadata of each
// family. Only a displayed card needs its first contact and formatted time.
export function facetsOf(e){
  const cached=facetsCache.get(e)
  if(cached)return cached
  const b=resolveBase(e)
  const playback=playbackOf(e)
  const level=levelOf(e)
  const scale=e.scaleTag||'medium'
  const element=e.element||'Arcane'
  const fields={type:b.type,role:b.role,archetype:b.archetype,element,scale,playback,level,collection:b.collection,family:b.family,tags:b.tags}
  facetsCache.set(e,fields)
  return fields
}

export function taxonomyOf(e){
  const cached=fullCache.get(e)
  if(cached)return cached
  const fields=facetsOf(e)
  const {type,role,playback,element,scale}=fields
  const span=playback==='still'?0:(e.duration||1)/(e.energy||1)
  const dur=playback==='still'?'0.0s':span.toFixed(1)+'s'
  const summary=[
    TYPE_LABELS[type]||cap(type),
    element,
    ROLE_LABELS[role]||cap(role),
    cap(scale),
    playback==='still'?'Static':playback==='loop'?'Loop':'One-shot',
    dur,
    contactLabel(e,playback,span)
  ].join(' · ')
  // Search can retain its original fields while the UI reads the description.
  const record={...fields,summary}
  fullCache.set(e,record)
  return record
}
export const summaryOf=e=>taxonomyOf(e).summary

// Legacy ?cat=<slug|index> compatibility mapping to orthogonal facets.
const legacyCatMap={
  'footsteps-movement':{type:'footstep',role:'movement'},
  weather:{type:'weather',role:'environment'},
  'wind-pollen':{type:'wind',role:'environment'},
  'water-fluids':{type:'water-flow',element:'Water'},
  environment:{role:'ambient',archetype:'weather-sky'},
  'melee-combat':{type:'slash',role:'attack'},
  'hits-impacts':{type:'impact',role:'attack'},
  'ranged-weapons':{type:'projectile',role:'attack'},
  'fire-lava':{element:'Fire'},
  'ice-frost':{element:'Ice'},
  lightning:{element:'Lightning'},
  'earth-nature':{element:'Earth'},
  'water-blood-poison':{element:'Water'},
  'arcane-magic':{element:'Arcane'},
  'light-healing':{element:'Light'},
  'shadow-void':{element:'Shadow'},
  'barriers-shields':{type:'barrier',role:'defense'},
  teleportation:{role:'movement'},
  'status-effects-auras':{role:'support',archetype:'aura-trail'},
  'ultimates-bosses-loot':{scale:'epic'}
}
const packByCat=new Map()
for(const p of allPacks()){
  if(p.categories)for(const c of p.categories)packByCat.set(c.key,p)
  else if(p.catalog)packByCat.set(p.key,p)
}
export function legacyCategoryTaxonomy(catKey){
  if(Object.hasOwn(legacyCatMap,catKey))return legacyCatMap[catKey]
  const p=packByCat.get(catKey)
  if(p)return {collection:p.label,...p.categories?.find(c=>c.key===catKey)?.facets}
  return {}
}
