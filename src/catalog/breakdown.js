// Hierarchical breakdown of complex effects & packs into inspectable sub-components and grouped family trees.
// Pure catalog-layer module: zero Three.js, packs, or UI imports.
import {searchOf} from '../core/registry.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {layerKinds} from '../core/document/state.js'
import {names} from '../i18n/lang.js'
import {variations} from './groups.js'
import {groupKey,taxonomyOf} from './taxonomy.js'
import {MOD_BLOCK_HINT,PACK_STAGES,ARCHETYPE_FALLBACK} from './breakdownStages.js'
import {sanitizeSoloParams} from './breakdownParameters.js'

const breakdownCache=new WeakMap()

export function breakdownOf(e){
  if(breakdownCache.has(e))return breakdownCache.get(e)
  const [title,desc]=names(e)
  const t=taxonomyOf(e)
  const vars=variations(e)
  const components=[]

  // Every modifier can be previewed independently of the base layer.
  if(e.mods?.length){
    components.push({
      partId:'base',
      label:'Base · '+title.split(' · ')[0],
      role:'Base',
      blockId:null,
      timing:[0,1],
      description:'Core renderer ('+e.kind+') isolated without secondary modifier layers.',
      params:{kind:e.kind,duration:e.duration,element:t.element},
      previewMode:'base'
    })
    for(const mod of e.mods){
      const label=(layerKinds[mod]?.[0])||mod
      const hint=MOD_BLOCK_HINT[mod]||{blockId:null,role:'Layer',desc:'Secondary particle/shader layer composited over Base.'}
      components.push({
        partId:'mod:'+mod,
        label:'Layer · '+label,
        role:hint.role,
        blockId:hint.blockId,
        timing:[0,1],
        description:hint.desc,
        params:{layer:mod,weight:1.0,duration:e.duration},
        previewMode:'mod',
        modKey:mod
      })
    }
  }

  // Registered stages take priority over the catalog and archetype defaults.
  const packBuilder=searchOf(e).stages??PACK_STAGES[e.kind]
  const stageList=packBuilder?packBuilder(e):(ARCHETYPE_FALLBACK[t.archetype]||ARCHETYPE_FALLBACK['burst-explosion'])
  for(const stage of stageList){
    components.push({
      partId:stage.partId,
      label:stage.label,
      role:stage.role,
      blockId:stage.blockId,
      timing:stage.timing||[0,1],
      description:stage.description,
      params:stage.params||{},
      previewMode:'block'
    })
  }

  const out={
    id:e.id,
    title,
    desc,
    kind:e.kind,
    collection:t.collection,
    archetype:t.archetype,
    duration:e.duration,
    colors:e.colors,
    isComplex:Boolean(e.mods?.length||packBuilder||vars.length>1),
    components,
    variants:vars
  }
  breakdownCache.set(e,out)
  return out
}

export function buildSoloPartDocument(e,partId){
  const bd=breakdownOf(e)
  const part=bd.components.find(c=>c.partId===partId)??bd.components[0]
  if(!part)return null
  if(part.previewMode==='base'){
    return {mode:'preset-layer',id:e.id,main:true,mods:[],label:part.label,part}
  }
  if(part.previewMode==='mod'){
    return {mode:'preset-layer',id:e.id,main:false,mods:[part.modKey],label:part.label,part}
  }
  const blockDef=BLOCK_BY_ID[part.blockId]
  if(!blockDef)return {mode:'preset-layer',id:e.id,main:true,mods:[],label:part.label,part}
  const span=Math.max(1.2,Math.min(8.0,+((e.duration||3.0)*Math.max(0.25,(part.timing[1]-part.timing[0]))).toFixed(2)))
  const doc={
    format:'eteru-vfx/1',
    level:'effect',
    name:part.label+' · '+bd.title.split(' · ')[0],
    description:part.description+' (Extracted solo component from #'+e.id+')',
    palette:[...(e.colors||['#1c2438','#ff9d3b','#fff2c6'])],
    duration:span,
    loop:blockDef.playback==='loop',
    seed:e.id,
    render:{
      kind:part.blockId,
      params:sanitizeSoloParams(part.blockId,part.params)
    }
  }
  return {mode:'block',id:e.id,label:part.label,doc,part}
}

const BOLIDE_SCHOOLS=['Asteroid Fire','Polar Comet','Orbital Braid','Void Singularity','Shrapnel Rain','Satellite Swarm','Ion Plasma','Solar Spire']

function familyGroupingKey(e,singleKind){
  // When browsing within a multi-variant release pack (e.g. Meteors = 40 bolide presets across 8 schools),
  // collapse identical-anatomy school variants under their archetype cluster so 40 duplicates become 8 clean nodes!
  if(singleKind==='bolide'&&Number.isInteger(e.variant)){
    return 'bolide-school:'+Math.floor(e.variant/5)
  }
  if(singleKind){
    const title=names(e)[0]
    const head=title.split(/[·—–]/)[0].replace(/\s×\d+$/,'').trim()
    const g=groupKey(e)
    return g!==e.id?('grp:'+e.kind+':'+g):('sub:'+e.kind+':'+(e.influence||e.element||head))
  }
  // When browsing across multiple packs (All / New / Combined / Collections), collapse huge multi-school packs cleanly!
  const packBuilder=searchOf(e).stages??PACK_STAGES[e.kind]
  if(packBuilder)return 'pack:'+e.kind
  return 'grp:'+e.kind+':'+groupKey(e)
}

function familyTitle(e,repList,singleKind,key){
  if(key.startsWith('bolide-school:')){
    const idx=Number(key.split(':')[1])
    return 'Meteors · '+(BOLIDE_SCHOOLS[idx]||e.element||'School')
  }
  if(key.startsWith('pack:')){
    const bd=breakdownOf(e)
    return bd.collection==='Originals'?names(e)[0].split(' · ')[0]:bd.collection
  }
  const [title]=names(e)
  return repList.length>1?title.split(' · ')[0].replace(/ ×\d+$/,''):title
}

export function buildLibraryGraph(matching){
  if(!matching.length)return {families:[],singleKind:null,systemRoot:null}
  const firstKind=matching[0].kind
  const singleKind=matching.every(e=>e.kind===firstKind)?firstKind:null

  const buckets=new Map()
  for(const e of matching){
    const key=familyGroupingKey(e,singleKind)
    if(!buckets.has(key))buckets.set(key,{key,items:[]})
    buckets.get(key).items.push(e)
  }

  const families=[]
  for(const {key,items} of buckets.values()){
    // Expand full sibling variants stored inside items' variation clusters (deduped by id)
    const allVars=[]
    const seenIds=new Set()
    for(const item of items){
      const cluster=key.startsWith('bolide-school:')||key.startsWith('sub:')||key.startsWith('pack:')?[item]:variations(item)
      for(const v of cluster){
        if(!seenIds.has(v.id)){seenIds.add(v.id);allVars.push(v)}
      }
      if(!seenIds.has(item.id)){seenIds.add(item.id);allVars.push(item)}
    }
    const rep=allVars[0]
    const bd=breakdownOf(rep)
    families.push({
      key,
      title:familyTitle(rep,allVars,singleKind,key),
      subtitle:key.startsWith('pack:')?('Unified '+bd.kind+' architecture · '+allVars.length+' presets'):(bd.desc),
      rep,
      breakdown:bd,
      variants:allVars,
      componentCount:bd.components.length
    })
  }

  let systemRoot=null
  if(singleKind&&(searchOf(matching[0]).stages||PACK_STAGES[singleKind])){
    const lead=matching[0]
    const bd=breakdownOf(lead)
    systemRoot={
      kind:singleKind,
      title:bd.collection==='Originals'?(names(lead)[0]):bd.collection,
      summary:matching.length+' presets · '+families.length+' archetypes sharing '+bd.components.length+' modular sub-effects',
      rep:lead,
      components:bd.components
    }
  }
  return {families,singleKind,systemRoot}
}
