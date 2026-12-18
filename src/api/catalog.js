import {byId,effects,packKeyOf} from '../catalog/collection.js'
import {filters as noFilters,groupKey,playback,queryCards,techniqueKeys,variations} from '../catalog/groups.js'
import {toDoc} from './document.js'

// Published presets behind the facade: stable keys, provisional taxonomy
// facets (spec §6) and compact index entries. The catalog step replaces the
// tables below with authored data; the shapes stay the same.
export const types=['projectile','volley','beam','slash','impact','explosion','shockwave','barrier','aura','buff','heal',
  'summon','portal','rift','seal','trail','footstep','ground-mark','weather','wind','water-flow','splash','fire','smoke',
  'lightning','ice','growth','crystal','debris','feedback','loot','environment']
export const roles=['attack','defense','support','movement','environment','ambient','feedback']
const kindTypes={
  dust:'debris',splash:'splash',ripple:'splash',steps:'footstep',shards:'debris',leaves:'environment',sparks:'fire',
  motes:'aura',quake:'shockwave',trail:'trail',wind:'wind',wave:'water-flow',waterfall:'water-flow',mist:'smoke',
  burst:'explosion',rain:'weather',snow:'weather',smoke:'smoke',vortex:'wind',bolt:'lightning',beam:'beam',
  rainbow:'environment',aurora:'environment',meteor:'projectile',projectile:'projectile',eclipse:'environment',
  stars:'environment',crack:'ground-mark',fireflies:'environment',web:'seal',fountain:'water-flow',flame:'fire',
  flag:'environment',crystals:'crystal',slash:'slash',aura:'aura',runes:'seal',orb:'aura',vines:'growth',
  implosion:'explosion',nova:'explosion',shield:'barrier',laser:'beam',wall:'barrier',heal:'heal',portal:'portal',
  volley:'volley',plumes:'smoke',cataclysm:'explosion',blade:'slash',tracks:'footstep',rift:'rift',empower:'buff',
  bastion:'barrier',aureole:'barrier',siege:'volley',tide:'water-flow',current:'water-flow',breaker:'water-flow',
  kiln:'fire',electric:'lightning',bolide:'projectile',judgment:'beam',fracture:'rift',conflux:'explosion'
}
// Mixed packs take the first matching technique of each preset.
const techniqueTypes={defense:'barrier',ranged:'projectile',cuts:'slash',beams:'beam',impact:'explosion',portals:'portal',
  seals:'seal',aura:'aura',flow:'water-flow',motion:'trail',heat:'fire',growth:'growth',other:'environment'}
const typeRoles={projectile:'attack',volley:'attack',beam:'attack',slash:'attack',impact:'attack',explosion:'attack',
  shockwave:'attack',lightning:'attack',barrier:'defense',aura:'support',buff:'support',heal:'support',summon:'support',
  seal:'support',portal:'movement',rift:'movement',trail:'movement',footstep:'movement',weather:'environment',
  wind:'environment','water-flow':'environment',environment:'environment',growth:'environment',ice:'environment',
  crystal:'environment',fire:'ambient',smoke:'ambient',debris:'ambient','ground-mark':'feedback',splash:'feedback',
  feedback:'feedback',loot:'feedback'}

const slug=text=>String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'')||'fx'
export const packOf=e=>packKeyOf(e)==='classic'?'classic':e.kind
let keys
function keyIndex(){
  if(keys)return keys
  keys={byKey:new Map(),ofId:new Map()}
  for(const e of effects){
    let key=packOf(e)+':'+slug(e.short)
    if(keys.byKey.has(key))key+='-'+e.id
    keys.byKey.set(key,e.id);keys.ofId.set(e.id,key)
  }
  return keys
}
export const keyOf=id=>keyIndex().ofId.get(id)
export const idOfKey=key=>keyIndex().byKey.get(key)
export const recordOf=id=>Number.isSafeInteger(id)?byId.get(id):undefined
export const count=()=>effects.length

export function facetsOf(e){
  const type=kindTypes[e.kind]??techniqueTypes[techniqueKeys(e)[0]]
  return {type,role:typeRoles[type],playback:playback(e),family:e.kind+':'+groupKey(e)}
}
export const publishedDoc=e=>toDoc(e,{key:keyOf(e.id),taxonomy:facetsOf(e)})

export function entryOf(e){
  const f=facetsOf(e)
  return {ref:'fx:'+e.id,id:e.id,key:keyOf(e.id),level:e.mods.length?'composition':'effect',name:e.short,
    description:e.name,kind:e.kind,...(e.mods.length?{mods:e.mods}:{}),type:f.type,role:f.role,element:e.element,
    scale:e.scaleTag,playback:f.playback,collection:e.inspiration,family:f.family,palette:e.colors,
    seconds:+(e.duration/e.energy).toFixed(3),variants:variations(e).length}
}

// Text and facet search over the published catalog. Text, group, theme,
// technique and cue filters reuse the library query; one card per family
// unless filters.family lists the variants of one family.
const passed=['group','cat','count','series','influence','cue','theme','technique']
const same=(a,b)=>a==null||String(a).toLowerCase()===String(b).toLowerCase()
export function search(query='',f={},{limit=20,cursor}={}){
  let list
  if(f.family){
    const first=effects.find(e=>facetsOf(e).family===f.family)
    list=first?variations(first).filter(e=>facetsOf(e).family===f.family):[]
  }else{
    const legacy=noFilters()
    for(const key of passed)if(f[key]!=null)legacy[key]=String(f[key])
    if(f.kind&&legacy.group==='all')legacy.group=f.kind
    list=queryCards(legacy,String(query??''),new Set(),[],f.look||'cinematic')
  }
  list=list.filter(e=>{
    const x=facetsOf(e)
    return same(f.kind,e.kind)&&same(f.type,x.type)&&same(f.role,x.role)&&same(f.element,e.element)&&
      same(f.scale,e.scaleTag)&&same(f.playback,x.playback)&&same(f.collection,e.inspiration)&&
      same(f.level,e.mods.length?'composition':'effect')
  })
  const size=Math.max(1,Math.min(200,Number(limit)||20)),start=Math.max(0,Number.parseInt(cursor??'0',10)||0)
  const items=list.slice(start,start+size).map(entryOf)
  return {items,total:list.length,next:start+size<list.length?String(start+size):null}
}
