import {effects,byId} from '../catalog/collection.js'
import {taxonomyOf} from '../catalog/taxonomy.js'
import {names,category} from '../i18n/lang.js'

// This is a data export. Keep the stable renderer slug in `type` by default so
// existing consumers can dispatch directly, while exposing canonical taxonomy
// facets when `includeTaxonomy` is requested and filtering/searching over them.
const fold=value=>String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const documents=new Map()
function searchable(e){
  if(!documents.has(e.id)){
    const t=taxonomyOf(e)
    documents.set(e.id,fold([
      e.kind,...names(e),category(e.cat),e.inspiration,e.element,e.keywords,
      t.type,t.role,t.archetype,t.scale,t.playback,t.level,t.family,t.tags.join(' ')
    ].join(' ')))
  }
  return documents.get(e.id)
}
const same=(a,b)=>!a||String(a).toLowerCase()===String(b).toLowerCase()

export function jsRows({includeId=false,includeTiming=false,includeTaxonomy=false,
  query='',scope='all',currentId=0,favorites=new Set(),kind='',
  type='',role='',archetype='',element='',scale='',playback='',level='',collection='',family=''}={}){
  const search=fold(query.trim())
  const id=/^#?\d+$/.test(search)?Number(search.replace('#','')):null
  const words=[...new Set(search.split(/\s+/).filter(Boolean))]
  const hasFacet=!!(type||role||archetype||element||scale||playback||level||collection||family)
  const rows=[]
  const selected=id??(scope==='current'?currentId:null)
  const records=selected==null?effects:byId.has(selected)?[byId.get(selected)]:[]
  for(const e of records){
    if(scope==='current'&&e.id!==currentId)continue
    if(scope==='favorites'&&!favorites.has(e.id))continue
    if(kind&&kind!==e.kind)continue
    let t=null
    if(hasFacet||includeTaxonomy){
      t=taxonomyOf(e)
      if(!same(type,t.type)||!same(role,t.role)||!same(archetype,t.archetype)||
        !same(element,t.element)||!same(scale,t.scale)||!same(playback,t.playback)||
        !same(level,t.level)||!same(collection,t.collection)||!same(family,t.family))continue
    }
    if(id===null&&words.length){
      const text=searchable(e)
      if(!words.every(w=>text.includes(w)))continue
    }
    const [name,description]=names(e)
    const row=includeId?{id:e.id}:{}
    Object.assign(row,{name,type:e.kind,description})
    if(includeTiming){
      const mode=e.shieldMode==='still'?'still':e.loop?'loop':'once'
      const durationSeconds=mode==='still'?null:+(e.duration/e.energy).toFixed(4)
      Object.assign(row,{playback:mode,durationSeconds})
    }
    if(includeTaxonomy){
      Object.assign(row,{
        taxonomy:{type:t.type,role:t.role,archetype:t.archetype,element:t.element,
          scale:t.scale,playback:t.playback,level:t.level,collection:t.collection,
          family:t.family,tags:t.tags},
        summary:t.summary
      })
    }
    rows.push(row)
  }
  return rows
}

// Keep one item per line. The array alone is valid JSON. The declaration
// can also be pasted in an inline script without ending its script element.
export function source(rows){
  const lines=rows.map(row=>{
    const fields=Object.entries(row).map(([key,value])=>JSON.stringify(key)+': '+JSON.stringify(value))
    return '  { '+fields.join(', ')+' }'
  })
  return ('const effects = [\n'+lines.join(',\n')+'\n];\n// Eteru-ThreeJS-VFX · SunneV · Apache-2.0\n')
    .replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029')
}
export function serialize(options={}){return source(jsRows(options))}
