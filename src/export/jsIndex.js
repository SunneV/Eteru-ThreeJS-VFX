import {effects} from '../catalog/collection.js'
import {names,category} from '../i18n/lang.js'

// This is a data export. Keep the stable renderer slug in type so consumers
// can dispatch directly without localization overhead.
const fold=value=>String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const documents=new Map()
function searchable(e){
  if(!documents.has(e.id))documents.set(e.id,fold([
    e.kind,...names(e),category(e.cat),e.inspiration,e.element,e.keywords
  ].join(' ')))
  return documents.get(e.id)
}

export function jsRows({includeId=false,includeTiming=false,
  query='',scope='all',currentId=0,favorites=new Set(),kind=''}={}){
  const search=fold(query.trim())
  const id=/^#?\d+$/.test(search)?Number(search.replace('#','')):null
  const words=search.split(/\s+/)
  const rows=[]
  for(const e of effects){
    if(scope==='current'&&e.id!==currentId)continue
    if(scope==='favorites'&&!favorites.has(e.id))continue
    if(kind&&kind!==e.kind)continue
    if(id!==null?e.id!==id:search&&!words.every(w=>searchable(e).includes(w)))continue
    const [name,description]=names(e)
    const row=includeId?{id:e.id}:{}
    Object.assign(row,{name,type:e.kind,description})
    if(includeTiming){
      const playback=e.shieldMode==='still'?'still':e.loop?'loop':'once'
      const durationSeconds=playback==='still'?null:+(e.duration/e.energy).toFixed(4)
      Object.assign(row,{playback,durationSeconds})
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
