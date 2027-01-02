import {foldSearch} from './searchText.js'
import {createTextBits} from './searchBits.js'
import {createFacets} from './searchFacets.js'
import type {Facets,SearchFilters} from './searchFacets.js'

interface RecordFields {
  id?:number|string
  name?:string
  short?:string
  kind?:string
}
interface Source<Item,Taxonomy> {
  getTaxonomy:(entry:Item)=>Taxonomy
  getText?:(entry:Item,taxonomy:Taxonomy)=>string
  getGroupKey?:(entry:Item)=>unknown
}
export interface SearchOptions<Item> {
  query?:string
  filters?:SearchFilters
  deduplicate?:boolean
  indices?:ArrayLike<number>|null
  predicate?:((entry:Item)=>boolean)|null
}
export interface Page<Item> {
  items:Item[]
  total:number
}
type Match=(row:number)=>boolean

export function fold(value:unknown){
  const plain=foldSearch(value)
  return /[’'./-]/.test(plain)?plain.replace(/[’'./-]/g,''):plain
}

// When the next word is typed, an earlier long word often stays unchanged.
// Cache only those substring checks, one byte per row. A new constraint may
// select a sibling that was skipped after its family had a match.
function wordMatcher(texts:string[]){
  let word:string,checked:Uint8Array
  function contains(i:number){
    if(!checked[i])checked[i]=texts[i].includes(word)?1:2
    return checked[i]===1
  }
  return (words:string[]):Match|null=>{
    if(!words.length)return null
    if(word!==words[0]){
      word=words[0]
      if(checked)checked.fill(0)
      else checked=new Uint8Array(texts.length)
    }
    if(words.length===1)return contains
    return (i:number)=>{
      if(!contains(i))return false
      for(let j=1;j<words.length;j++)if(!texts[i].includes(words[j]))return false
      return true
    }
  }
}

// The editor's main path has no per-card callback or secondary filters.
// Count the whole result, but only allocate cards inside the requested page.
function matchingCards<Item>(items:readonly Item[],mask:Uint32Array,matches:Match|null,
  families:ArrayLike<number>,seen:Uint32Array,stamp:number,start:number,end:number,
  remember?:Uint32Array):Page<Item>{
  const out:Item[]=[]
  let total=0
  for(let block=0;block<mask.length;block++){
    let bits=mask[block]
    while(bits){
      const i=block*32+31-Math.clz32(bits&-bits)
      bits&=bits-1
      const family=families[i]
      if(seen[family]===stamp||(matches&&!matches(i)))continue
      seen[family]=stamp
      if(remember&&total<remember.length)remember[total]=i
      if(total>=start&&total<end)out.push(items[i])
      total++
    }
  }
  return {items:out,total}
}

export function createSearchIndex<Item extends RecordFields,Taxonomy extends Facets>(
  items:readonly Item[],{getText,getTaxonomy,getGroupKey}:Source<Item,Taxonomy>
){
  const n=items.length
  const texts=new Array<string>(n)
  const bits=createTextBits(texts)
  const facets=createFacets(n)
  const firstInFamily:Item[]=[]
  // Most published IDs are contiguous. Row + 1 reserves zero for a missing ID.
  const dense=new Uint32Array(n+1),other=new Map<number|string,number>()
  function indexOf(id:number|string){
    return typeof id==='number'&&Number.isInteger(id)&&id>=0&&id<=n
      ? dense[id]?dense[id]-1:undefined
      : other.get(id)
  }

  for(let i=0;i<n;i++){
    const entry=items[i],{id}=entry
    if(typeof id==='number'&&Number.isInteger(id)&&id>=0&&id<=n)dense[id]||=i+1
    else if(id!=null&&!other.has(id))other.set(id,i)
    const t=getTaxonomy(entry)
    const raw=getText?getText(entry,t):[entry.name,entry.short,entry.kind,t.type,t.role,t.archetype,t.element,t.scale,t.playback,t.level,t.collection,t.tags?.join(' ')].join(' ')
    const folded=fold(raw)
    texts[i]=folded
    bits.add(i)
    facets.add(i,t,getGroupKey?getGroupKey(entry):t.family)
    if(facets.family.ids.size>firstInFamily.length)firstInFamily.push(entry)
  }

  const families=facets.family.codes,familyCount=facets.family.ids.size
  const seen=new Uint32Array(familyCount)
  const matcher=wordMatcher(texts)
  let epoch=0,active=false
  // The UI can request the same results again for a new page or preview.
  // Retain row numbers for one exact text query, at most 256 KiB. Never
  // derive a longer query from these rows: it can select different siblings.
  let lastQuery='',lastTotal=0,lastRows:Uint32Array|undefined

  function page({query='',filters={},deduplicate=true,indices=null,predicate=null}:SearchOptions<Item>={},
    offset=0,limit=Infinity):Page<Item>{
    const start=Math.max(0,Math.trunc(offset)||0),end=start+Math.max(0,Math.trunc(limit)||0)
    const out:Item[]=[]
    const q=fold(String(query??'').trim()).replace(/^#/,'')
    if(/^\d+$/.test(q)){
      const idx=indexOf(Number(q))
      const found=idx!==undefined&&(!predicate||predicate(items[idx]))
      if(found&&start===0&&end>0)out.push(items[idx])
      return {items:out,total:found?1:0}
    }
    const selected=facets.constraints(filters)
    if(!selected)return {items:out,total:0}
    const constraints=selected
    const unfiltered=!q&&!constraints.length&&!indices&&!predicate
    if(unfiltered&&!deduplicate)return {items:items.slice(start,end),total:n}
    if(unfiltered)return {items:firstInFamily.slice(start,end),total:familyCount}

    const reuse=!!q&&deduplicate&&!constraints.length&&!indices&&!predicate&&!active
    if(reuse&&q===lastQuery&&lastRows){
      const stop=Math.min(end,lastTotal)
      if(start>=stop||stop<=lastRows.length){
        for(let i=start;i<stop;i++)out.push(items[lastRows[i]])
        return {items:out,total:lastTotal}
      }
    }

    const words=q?q.split(/\s+/).filter(Boolean):[]
    const candidates=bits.select(words)
    if(!candidates)return {items:out,total:0}
    let {mask}=candidates
    const {verify}=candidates
    if(!indices&&!mask&&constraints.length)mask=facets.maskFor(constraints.shift()!)
    // A caller-supplied predicate may perform another search. The nested call
    // must not overwrite the outer family's stamp or its word cache.
    const nested=active
    const matches=nested?wordMatcher(texts)(verify):matcher(verify)
    const stamps=nested?new Uint32Array(familyCount):seen
    if(!nested&&++epoch===0xffffffff){seen.fill(0);epoch=1}
    const stamp=nested?1:epoch
    if(mask&&deduplicate&&!constraints.length&&!predicate&&!indices){
      if(!reuse)return matchingCards(items,mask,matches,families,stamps,stamp,start,end)
      lastRows??=new Uint32Array(Math.min(familyCount,65536))
      const page=matchingCards(items,mask,matches,families,stamps,stamp,start,end,lastRows)
      lastQuery=q
      lastTotal=page.total
      return page
    }
    let total=0
    function visit(i:number){
      const family=families[i]
      if(deduplicate&&stamps[family]===stamp)return
      for(let j=0;j<constraints.length;j++){
        const filter=constraints[j]
        if(filter.codes[i]!==filter.code)return
      }
      if(matches&&!matches(i))return
      const item=items[i]
      if(predicate&&!predicate(item))return
      if(deduplicate)stamps[family]=stamp
      if(total>=start&&total<end)out.push(item)
      total++
    }

    active=true
    try{
      if(indices){
        // Favorites and history have a caller-defined order, including duplicates.
        for(let k=0;k<indices.length;k++){
          const i=indices[k]
          if(!mask||(mask[i>>>5]&(1<<(i&31))))visit(i)
        }
      }else if(mask){
        // Iterate only matching bits, including filtered and ungrouped queries.
        for(let block=0;block<mask.length;block++){
          let bits=mask[block]
          while(bits){
            visit(block*32+31-Math.clz32(bits&-bits))
            bits&=bits-1
          }
        }
      }else for(let i=0;i<n;i++)visit(i)
    }finally{active=nested}

    return {items:out,total}
  }

  function search(options?:SearchOptions<Item>){return page(options).items}
  return {search,page,size:n,familyCount,indexOf}
}
