import {registeredPacks} from '../kinds.js'
import {allKinds,kindOf} from '../core/registry.js'
import {eventMarks} from './timing.js'
import {customEffects} from './custom.js'
import {effects as original,categories as names} from './legacy.js'
import {takeOf} from '../core/forms.js'
import {successors} from './authored.js'
import {slug} from '../core/slug.js'
import {reactions} from '../core/reactionSettings.js'

// Packs fill the library (src/kinds.js), and it stands in the order of the IDs:
// a pack that grew later has a second block of them. Classic records come from
// the legacy catalog.
const shelves=registeredPacks.filter(p=>p.catalog)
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
  ...from('classic',original),
  ...shelves.flatMap(p=>from(p.key,p.catalog()))
].sort((a,b)=>a.id-b.id)
export const effects=[...builtins,...from('custom',customEffects(builtins))]
for(const e of effects){
  if(typeof e.cat==='string'){
    if(!categoryIndex.has(e.cat))throw Error('#'+e.id+': unknown category '+e.cat)
    e.cat=categoryIndex.get(e.cat)
  }
  const d=kindOf(e.kind)
  d.normalize?.(e)
  if(d.defaults)for(const [key,value] of Object.entries(d.defaults))e[key]??=value
}
// Public IDs and keys: see src/catalog/identity.js and ids.lock.json.
export const byId=new Map(effects.map(e=>[e.id,e]))
export const packKeyOf=e=>origin.get(byId.get(e.id))
const seenKeys=new Map(),keyIndex=new Map(),idKeys=new Map()
for(const e of effects){
  const base=packKeyOf(e)+':'+slug(e.short),n=(seenKeys.get(base)??0)+1
  seenKeys.set(base,n)
  const k=n===1?base:base+'-'+n
  keyIndex.set(k,e.id)
  idKeys.set(e.id,k)
}
export const idOfKey=key=>keyIndex.get(key)
export const keyOfId=id=>idKeys.get(id)

// These recipes own the secondary passes (sparks, frost, droplets, etc.).
// User-added layers remain available through the normal composition tools.
for(const [reaction,{key,kind,defaults}] of Object.entries(reactions)){
  const record=byId.get(idOfKey(key))
  if(record?.kind!==kind)throw Error('Missing reaction source '+key)
  Object.assign(record,{surfaceResponse:reaction,mods:[]},defaults)
}

// A form that took the place of a preset brings its own layers and its own
// moments, the cues of the original no longer play.
for(const [form,id] of Object.entries(successors)){
  const record=byId.get(id)
  Object.assign(record,{form,mods:[]})
  for(const key of ['score','spiritScore','motif','wingStyle'])delete record[key]
  const {lead,tail}=takeOf(record)
  record.duration+=lead+tail
}

// Launch formations of the kind that declares them (volley).
export const patternNames=allKinds().find(d=>d.controls?.patterns)?.controls.patterns??{}
// A record without the time that its form adds to the take.
function published(id){
  const ref=byId.get(id),{lead,tail}=ref?takeOf(ref):{}
  return lead||tail?{...ref,duration:ref.duration-lead-tail}:ref
}
export function durationFor(s){
  const {lead,tail}=takeOf(s)
  return firstDuration(s)+lead+tail
}
function firstDuration(s){
  const d=kindOf(s.kind)
  // Classic emitters derive their take from the emitter period of the look.
  if(d.period)return d.period({...s,style:s.style==='natural'?'cinematic':s.style},s.loop)
  const ref=published(s.id)
  return d.duration?d.duration(s,ref):ref.duration
}
export function timeMarks(s,_lang?:string){
  if(s.phases?.length && Array.isArray(s.phases[0]))return s.phases
  const d=kindOf(s.kind)
  if(d.controls?.shieldModes&&!d.score?.barrier&&d.marks)return d.marks(s)
  if(s.shieldMode==='powered')return [[0,'Charging'],[.25,'Flow'],[.5,'Resonance'],[.75,'Return']]
  if(s.shieldMode==='raise')return [[0,'Assembly'],[.24,'Stable field'],[.8,'Dispersion']]
  if(s.shieldMode==='absorb')return [[0,'Protective field'],[.36,'Impact'],[.52,'Absorb'],[.8,'Recovery']]
  if(s.shieldMode==='impact'||s.shieldMode==='break')return [[0,'Protective field'],[.36,'Impact'],[.52,'Response'],[.8,s.loop?'Recovery':'Fade-out']]
  if(s.shieldMode==='still')return [[0,'Static field']]
  const own=d.marks?.(s)
  if(own)return own
  const events=eventMarks(s)
  if(events)return events
  // Loops read quarter cycles unless the kind keeps its phases (loopMarks).
  if(s.loop&&d.loopMarks!==false)return [[0,'Start'],[.25,'¼ cycle'],[.5,'½ cycle'],[.75,'¾ cycle']]
  return d.phases||[[0,'Start'],[.18,'Build-up'],[.46,'Peak'],[.81,'Fade-out']]
}
