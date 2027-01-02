// Legacy adapter: preset records (src/catalog) <-> eteru-vfx/1 documents.
// Pure, no imports, no catalog lookups. toRecord(toDoc(r)) equals r for every
// published preset (tests/api.test.mjs checks all of them).
//
//   record field         document field
//   id                   id (published) · origin "fx:<id>" (draft)
//   short                name
//   name                 description
//   colors               palette
//   duration · loop      duration · loop
//   phases               phases (only when authored)
//   element              taxonomy.element
//   scaleTag             taxonomy.scale
//   inspiration          taxonomy.collection
//   keywords             taxonomy.tags (words of the space separated string)
//   seed                 seed (published presets play with seed = id)
//   palette (a name)     render.params.paletteName
//   mods [k1..kn]        composition layers 1..n {as: k, mod: true}
//   any other field      render.params of the main renderer
//
// Derived fields (key, taxonomy type/role/playback/family, inputs, anchors and
// anything listed in doc.derived) are never written back into a record.

interface DocumentFields {
  inputs?:Record<string,unknown>
  layers?:{as:string,mod?:boolean,effect?:{format?:string,id?:number,key?:string,[field:string]:unknown}}[]
  taxonomy?:Record<string,unknown>
  anchors?:Record<string,unknown>
  render?:{kind:string,[key:string]:unknown}
}

export const FORMAT='eteru-vfx/1'
const header={short:'name',name:'description',colors:'palette',duration:'duration',loop:'loop',phases:'phases'}
const facets={element:'element',scaleTag:'scale',inspiration:'collection'}
const skipped=new Set(['id','kind','mods','seed','keywords'])
const renamed={palette:'paletteName'},restored={paletteName:'palette'}
const copy=value=>value===undefined?undefined:structuredClone(value)
const defined=object=>Object.fromEntries(Object.entries(object).filter(([,v])=>v!==undefined))

// Parses "fx:4767", "#4767" or 4767 into a published ID, otherwise null.
export function publishedId(ref){
  if(Number.isSafeInteger(ref)&&ref>0)return ref
  const match=typeof ref==='string'&&ref.trim().match(/^(?:fx:|#)?([1-9]\d*)$/)
  return match?Number(match[1]):null
}

// derived: {key, taxonomy:{type, role, playback, family}} from the catalog.
export function toDoc(record,derived:{taxonomy?:{type?:string,role?:string,playback?:string,family?:string},key?:string}={}){
  const params={}
  for(const [field,value] of Object.entries(record)){
    if(value===undefined||field in header||field in facets||skipped.has(field))continue
    params[renamed[field]??field]=copy(value)
  }
  const t=derived.taxonomy??{}
  const baseDoc={format:FORMAT,level:record.mods?.length?'composition':'effect'}
  const doc:typeof baseDoc & DocumentFields=baseDoc
  Object.assign(doc,defined({id:record.id,key:derived.key,name:record.short,description:record.name}))
  doc.taxonomy=defined({type:t.type,role:t.role,element:record.element,scale:record.scaleTag,playback:t.playback,
    collection:record.inspiration,family:t.family,tags:record.keywords===undefined?undefined:record.keywords.split(' ')})
  Object.assign(doc,defined({palette:copy(record.colors),duration:record.duration,loop:record.loop,
    seed:record.seed??record.id,phases:copy(record.phases)}))
  doc.inputs={}
  doc.anchors={}
  const main={level:'effect',render:{kind:record.kind,params}}
  if(doc.level==='effect')doc.render=main.render
  else doc.layers=[{as:record.kind,effect:main},
    ...record.mods.map(kind=>({as:kind,mod:true,effect:{level:'effect',render:{kind,params:{}}}}))]
  return doc
}

// The main renderer and stacked mod kinds of a legacy-shaped document, or a
// reason why the document needs the composition runtime (step 7).
export function legacyShape(doc){
  if(doc?.level==='effect'){
    if(String(doc.render?.kind??'').startsWith('blk-'))return {reason:'native block "'+doc.render.kind+'" uses the block runtime'}
    return doc.render?.kind?{main:doc,mods:[]}:{reason:'effect has no render.kind'}
  }
  if(doc?.level!=='composition')return {reason:'level "'+doc?.level+'" needs the composition runtime'}
  const [first,...rest]=doc.layers??[]
  if(!first)return {reason:'composition has no layers'}
  for(const layer of doc.layers){
    if(layer.use)return {reason:'layer "'+layer.as+'" is not resolved'}
    if(!layer.effect)return {reason:'layer "'+layer.as+'" is not an effect'}
    if(layer.anchor||layer.transform||layer.override||(layer.speed??1)!==1)
      return {reason:'layer "'+layer.as+'" uses anchor, transform, speed or override'}
    const [a,b]=layer.at??[0,1]
    if(a!==0||b!==1)return {reason:'layer "'+layer.as+'" has its own time window'}
  }
  if(first.mod)return {reason:'the first layer must be the main renderer'}
  const free=rest.find(layer=>!layer.mod)
  if(free)return {reason:'layer "'+free.as+'" is an independent component, not a mod of the main layer'}
  return {main:first.effect,mods:rest.map(layer=>layer.effect.render.kind)}
}

// Record of a resolved legacy-shaped document. Throws for other documents.
export function toRecord(doc){
  const shape=legacyShape(doc)
  if(!shape.main)throw Error('Not a legacy preset: '+shape.reason)
  const ignore=new Set(doc.derived??[])
  const own=field=>ignore.has(field)?undefined:copy(doc[field])
  const id=doc.id??publishedId(doc.origin)??undefined
  const record:{id?:number,mods?:unknown[],seed?:number}={}
  if(id!==undefined)record.id=id
  for(const [field,value] of Object.entries<import('../parameterTypes.js').ParameterSpec>(shape.main.render.params??{}))record[restored[field]??field]=copy(value)
  const t=doc.taxonomy??{}
  Object.assign(record,defined({kind:shape.main.render.kind,short:doc.name,name:doc.description,colors:own('palette'),
    duration:own('duration'),loop:own('loop'),phases:own('phases'),element:t.element,scaleTag:t.scale,
    inspiration:t.collection,keywords:t.tags?.join(' ')}))
  record.mods=shape.mods
  if(doc.seed!==undefined&&doc.seed!==id)record.seed=doc.seed
  return record
}
