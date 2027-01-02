// Facet cardinality depends on the loaded packs, not the number of presets.
// Widen only the column that actually outgrows its representation.
const names=['type','role','archetype','element','scale','playback','level','collection','family'] as const
type Name=typeof names[number]
export type Facets=Partial<Record<Name,unknown>> & {tags?:readonly string[]}
export type SearchFilters=Partial<Record<Name|'size'|'mode',unknown>>
type Codes=Uint8Array|Uint16Array|Uint32Array
interface Column {
  ids:Map<string,number>
  codes:Codes
}

function intern(column:Column,value:unknown,row:number){
  const key=value==null?'':String(value).toLowerCase()
  const {ids}=column
  let code=ids.get(key)
  if(code===undefined){
    code=ids.size
    ids.set(key,code)
    if(code===256&&column.codes instanceof Uint8Array)column.codes=new Uint16Array(column.codes)
    if(code===65536&&column.codes instanceof Uint16Array)column.codes=new Uint32Array(column.codes)
  }
  column.codes[row]=code
}

interface Filter {
  codes:Codes
  code:number
  key:string
}

export function createFacets(size:number){
  const columns:Column[]=names.map(()=>({ids:new Map(),codes:new Uint8Array(size)}))
  const family=columns[columns.length-1]
  function add(row:number,t:Facets,group:unknown){
    for(let i=0;i<columns.length-1;i++)intern(columns[i],t[names[i]],row)
    intern(family,group,row)
  }

  function constraints(filters:SearchFilters):Filter[]|null{
    const selected:Filter[]=[]
    for(let i=0;i<names.length;i++){
      const name=names[i]
      const value=filters[name]??(name==='scale'?filters.size:name==='playback'?filters.mode:undefined)
      if(value==null||value===''||value==='all')continue
      const {codes,ids}=columns[i]
      const code=ids.get(String(value).toLowerCase())
      if(code===undefined)return null
      selected.push({codes,code,key:i+':'+code})
    }
    return selected
  }

  // Repeated category clicks may span a million records. Keep recent bitsets
  // under 2 MiB per live catalog. Text searches already have their own mask.
  const masks=new Map<string,Uint32Array>()
  const blocks=Math.ceil(size/32)
  const capacity=Math.min(16,Math.floor(2*1024*1024/Math.max(4,4*blocks)))
  function maskFor({key,codes,code}:Filter){
    let mask=masks.get(key)
    if(mask)masks.delete(key)
    else{
      mask=new Uint32Array(blocks)
      for(let i=0;i<size;i++)if(codes[i]===code)mask[i>>>5]|=1<<(i&31)
      if(capacity&&masks.size>=capacity)masks.delete(masks.keys().next().value!)
    }
    if(capacity)masks.set(key,mask)
    return mask
  }
  return {add,constraints,maskFor,family}
}
