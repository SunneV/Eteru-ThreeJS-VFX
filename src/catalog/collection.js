import '../kinds.js'
import {allKinds,allPacks,kindOf} from '../core/registry.js'
import {eventMarks} from './timing.js'
import {customEffects} from './custom.js'
import {effects as original,categories as names} from './legacy.js'
import {classify} from './taxonomy.js'
import {slug} from '../core/slug.js'

// Packs fill the library in registration order (src/kinds.js). Classic
// records come from the legacy catalog.
const shelves=allPacks().filter(p=>p.catalog)
export const categories=[...names,...shelves.flatMap(p=>(p.categories??[p]).map(c=>c.label))]
// Categories are string keys (slug of the English label; a pack may name its
// own). Records keep the numeric `cat` only as the legacy index of saved
// projects: pack catalogs write the key, it is mapped here once.
export const categoryKeys=[...names.map(slug),...shelves.flatMap(p=>p.categories?p.categories.map(c=>c.key):[slug(p.label)])]
const categoryIndex=new Map(categoryKeys.map((key,i)=>[key,i]))
export const categoryKeyOf=e=>categoryKeys[e.cat]
export const legacyCategory=key=>categoryIndex.get(key)
const origin=new Map()
const from=(key,list)=>{for(const e of list)origin.set(e,key);return list}
const builtins=[
  ...from('classic',original.map(e=>({...e,...classify(e)}))),
  ...shelves.flatMap(p=>from(p.key,p.catalog()))
]
export const effects=[...builtins,...from('custom',customEffects(builtins))]
for(const e of effects){
  if(typeof e.cat==='string'){
    if(!categoryIndex.has(e.cat))throw Error('#'+e.id+': unknown category '+e.cat)
    e.cat=categoryIndex.get(e.cat)
  }
  // Track residues, spray and the hearth already include attached detail.
  // Leave the layer stack available for optional user-added overlays.
  if([168,607,803].includes(e.id))e.mods=[]
  if([4,155].includes(e.id))e.mods=e.mods.filter(m=>m!=='shards')
  if(e.id===543){
    e.mods=['bolt']
    e.colors=['#0e184b','#4270ff','#ddfbff']
    e.name='Two electric masses squeeze into a single flash and release a spray of charged fragments.'
    e.phases=[[0,'Gather'],[.21,'Approach'],[.48,'Contact'],[.62,'Separation'],[.83,'Decay']]
  }
  if([151,152,155,156].includes(e.id))e.mods=e.mods.filter(m=>m!=='smoke')
  if(e.loop&&[199,611,809].includes(e.id))e.shieldMode='still'
  const d=kindOf(e.kind)
  d.normalize?.(e)
  if(d.defaults)for(const [key,value] of Object.entries(d.defaults))e[key]??=value
}
// Public IDs and keys: see src/catalog/identity.js and ids.lock.json.
export const byId=new Map(effects.map(e=>[e.id,e]))
export const packKeyOf=e=>origin.get(byId.get(e.id))

// Launch formations of the kind that declares them (volley).
export const patternNames=allKinds().find(d=>d.controls?.patterns)?.controls.patterns??{}
export function durationFor(s){
  const d=kindOf(s.kind)
  // Classic emitters derive their take from the emitter period of the look.
  if(d.period)return classify({...s,style:s.style==='natural'?'cinematic':s.style}).duration
  const ref=byId.get(s.id)
  return d.duration?d.duration(s,ref):ref.duration
}
export function timeMarks(s){
  if(s.phases?.length && Array.isArray(s.phases[0]))return s.phases
  if(s.id===2733)return [[0,'Condensation'],[1.26/5.2,'Impact'],[1.72/5.2,'Crown'],[1.9/5.2,'Dispersion'],[3.26/5.2,'Volley'],[.75,'Burst']]
  if(s.shieldMode==='powered')return [[0,'Charging'],[.25,'Flow'],[.5,'Resonance'],[.75,'Return']]
  if(s.shieldMode==='raise')return [[0,'Assembly'],[.24,'Stable field'],[.8,'Dispersion']]
  if(s.shieldMode==='still')return [[0,'Static field']]
  const d=kindOf(s.kind)
  if(d.marks)return d.marks(s)
  const events=eventMarks(s)
  if(events)return events
  // Loops read quarter cycles unless the kind keeps its phases (loopMarks).
  if(s.loop&&d.loopMarks!==false)return [[0,'Start'],[.25,'¼ cycle'],[.5,'½ cycle'],[.75,'¾ cycle']]
  return d.phases||[[0,'Start'],[.18,'Build-up'],[.46,'Peak'],[.81,'Fade-out']]
}
