import {wardInputs} from '../core/wardModes.js'
import {byId,idOf as idOfKey,keyOf,lookup} from '../catalog/identity.js'
import {effects,packKeyOf} from '../catalog/collection.js'
import {filters as noFilters,queryCards,queryCardPage,variations} from '../catalog/groups.js'
import {ARCHETYPES,ROLES,TYPES,facetsOf as searchFacets,taxonomyOf} from '../catalog/taxonomy.js'
import {toDoc} from '../core/document/adapter.js'
import {forms} from '../core/forms.js'
import {controlsOf} from '../core/registry.js'
import {formOfVersion,versionsOf} from '../catalog/versions.js'
import {contextTags,fitsContext,CONTEXT_FILTERS} from '../catalog/contextFilters.js'

// Published presets behind the facade: stable keys from ids.lock.json (via
// catalog/identity.js), taxonomy facets (spec §6) and compact index entries.
export {byId,idOfKey,keyOf,lookup,ARCHETYPES as archetypes,ROLES as roles,TYPES as types}
export const packOf=e=>packKeyOf(e)==='classic'?'classic':e.kind
export const recordOf=id=>Number.isSafeInteger(id)?byId.get(id):undefined
export const count=()=>effects.length

export function facetsOf(e){
  const t=taxonomyOf(e)
  return {type:t.type,role:t.role,archetype:t.archetype,playback:t.playback,level:t.level,
    element:t.element,scale:t.scale,collection:t.collection,family:t.family,tags:t.tags,summary:t.summary}
}
export const publishedDoc=e=>{
  const t=taxonomyOf(e)
  const doc=toDoc(e,{key:keyOf(e.id),taxonomy:{type:t.type,role:t.role,playback:t.playback,family:t.family}})
  if(e.wardBreak&&doc.level==='effect')doc.inputs=wardInputs(e)
  return doc
}

export function entryOf(e){
  const t=taxonomyOf(e)
  const seedDecides=forms[e.form]??controlsOf(e).seedPlan?.(e)
  return {
    ref:'fx:'+e.id,id:e.id,key:keyOf(e.id),level:t.level,
    name:e.short,description:e.name,summary:t.summary,action:contextTags(e).action,context:contextTags(e),
    kind:e.kind,...(e.mods.length?{mods:e.mods}:{}),
    type:t.type,role:t.role,archetype:t.archetype,element:t.element,
    scale:t.scale,playback:t.playback,collection:t.collection,
    family:t.family,tags:t.tags,palette:e.colors,
    seconds:+(e.duration/e.energy).toFixed(3),variants:variations(e).length,
    ...(versionsOf(e.id).length>1?{versions:versionsOf(e.id).slice(1).map(version=>{
      const form=formOfVersion(e.id,version)
      return {version,form,seedDecides:structuredClone(forms[form])}
    })}:{}),
    ...(e.form?{form:e.form}:{}),
    // Public search results must never expose the generator's mutable ranges.
    ...(seedDecides?{seedDecides:structuredClone(seedDecides)}:{})
  }
}

// Text and facet search over the published catalog. Text, group, theme,
// technique and cue filters reuse the indexed library query; one card per
// family unless filters.family lists the variants of one family.
const passed=['group','cat','count','series','influence','cue','theme','technique','type','role','archetype','element','collection','level']
const same=(a,b)=>a==null||String(a).toLowerCase()===String(b).toLowerCase()
export type CatalogFilters=Record<string,unknown> & {
  family?:string
  kind?:string
  look?:string
  tag?:string
}
export interface Pagination {limit?:number,cursor?:string}
let families:Map<string,typeof effects[number]>|undefined
function firstInFamily(key:string){
  if(!families){
    families=new Map()
    for(const entry of effects){
      const {family}=searchFacets(entry)
      if(!families.has(family))families.set(family,entry)
    }
  }
  return families.get(key)
}

export function search(query='',f:CatalogFilters={},{limit=20,cursor}:Pagination={}){
  const size=Math.max(1,Math.min(200,Number(limit)||20)),start=Math.max(0,Number.parseInt(cursor??'0',10)||0)
  const tag=f.tag?String(f.tag).toLowerCase():null
  const context=Object.fromEntries(['action','weapon',...Object.keys(CONTEXT_FILTERS)].filter(k=>f[k]!=null).map(k=>[k,f[k]]))
  const postFilter=Boolean(f.kind||f.family||tag||Object.keys(context).length)
  let list
  if(f.family){
    const first=firstInFamily(f.family)
    list=first?variations(first).filter(e=>searchFacets(e).family===f.family):[]
  }else{
    const legacy=noFilters()
    for(const key of passed)if(f[key]!=null)legacy[key]=String(f[key])
    if(f.scale!=null)legacy.size=String(f.scale)
    if(f.playback!=null)legacy.mode=String(f.playback)
    if(f.kind&&legacy.group==='all')legacy.group=f.kind
    if(!postFilter){
      const {items,total}=queryCardPage(legacy,String(query??''),new Set(),[],f.look||'cinematic',start,size)
      return {items:items.map(entryOf),total,next:start+size<total?String(start+size):null}
    }
    list=queryCards(legacy,String(query??''),new Set(),[],f.look||'cinematic')
  }
  if(postFilter){
    list=list.filter(e=>{
      const t=searchFacets(e)
      return same(f.kind,e.kind)&&same(f.type,t.type)&&same(f.role,t.role)&&
        same(f.archetype,t.archetype)&&same(f.element,t.element)&&
        same(f.scale,t.scale)&&same(f.playback,t.playback)&&
        same(f.collection,t.collection)&&same(f.level,t.level)&&
        (!tag||t.tags.includes(tag))&&fitsContext(e,context)
    })
  }
  const items=list.slice(start,start+size).map(entryOf)
  return {items,total:list.length,next:start+size<list.length?String(start+size):null}
}
