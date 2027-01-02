import {bucketName,bucketNumber,cardsKey} from '../src/catalog/indexFormat.js'
import type {Bucket,Cards,CompactRow,Dictionary,Manifest,Tables} from '../src/catalog/indexFormat.js'

export const BUCKETS=256
export interface IndexEntry extends Partial<Record<Dictionary,string>> {
  id?:number
  key?:string
  short?:string
  name?:string
  summary?:string
  seconds?:number
  duration?:number
  energy?:number
  family?:string
  palette?:readonly string[]
  tags?:readonly string[]
  level?:string
}
type Source=IndexEntry|{toEntry:()=>IndexEntry}
interface IndexOptions {
  shardSize?:number
  sparseCards?:boolean
}

function tokenize(text:string){
  const out=new Set<string>()
  for(const word of text.toLowerCase().split(/[^a-z0-9:-]+/)){
    if(word.length<2||/^\d+$/.test(word))continue
    out.add(word)
    if(word.length>3)out.add(word.slice(0,3))
  }
  return out
}

function dictionaries(){
  const tables:Tables={kind:[],type:[],role:[],archetype:[],element:[],scale:[],playback:[],collection:[]}
  const maps=new Map<Dictionary,Map<string,number>>()
  function intern(key:Dictionary,value?:string){
    const text=String(value??'')
    let map=maps.get(key)
    if(!map)maps.set(key,map=new Map())
    let index=map.get(text)
    if(index===undefined){
      index=tables[key].length
      tables[key].push(text)
      map.set(text,index)
    }
    return index
  }
  return {tables,intern}
}

// Small result sets scattered over many files otherwise cost a whole shard
// for almost every card. Co-locate just these rows, once per bucket. The
// writer limits both the per-bucket overhead and the total duplicated rows.
function addSparseCards(post:number[],cards:Cards,rows:CompactRow[],shardSize:number,budget:number){
  if(post.length<4||post.length>64)return 0
  let files=0,previous=-1,missing=0
  for(const row of post){
    const file=Math.floor(row/shardSize)
    if(file!==previous){files++;previous=file}
    if(!cards[row])missing++
  }
  if(missing>budget||files<4||files*3<post.length)return 0
  for(const row of post)cards[row]=rows[row]
  return missing
}

export function buildIndexData(entries:readonly Source[],{shardSize=2000,sparseCards=true}:IndexOptions={}){
  if(!Number.isSafeInteger(shardSize)||shardSize<=0)throw RangeError('shardSize must be a positive integer')
  const {tables,intern}=dictionaries()
  const buckets=Array.from({length:BUCKETS},()=>new Map<string,number[]>())
  const rows:CompactRow[]=[]
  const counts=()=>Object.create(null) as Record<string,number>
  const facets:Manifest['facets']={level:counts(),type:counts(),role:counts(),archetype:counts(),element:counts(),scale:counts(),playback:counts()}
  const inc=(bag:Record<string,number>,key:string)=>{bag[key]=(bag[key]??0)+1}

  for(let idx=0;idx<entries.length;idx++){
    const source=entries[idx]
    const e='toEntry' in source?source.toEntry():source
    const seconds=e.seconds??(e.duration??4)/(e.energy||1)
    rows.push([
      e.id??idx+1,e.key||'',e.short||e.name||'',
      e.name&&e.short&&e.name!==e.short?e.name:e.summary||'',
      intern('kind',e.kind),intern('type',e.type),intern('role',e.role),intern('archetype',e.archetype),
      intern('element',e.element),intern('scale',e.scale),intern('playback',e.playback),intern('collection',e.collection||''),
      +seconds.toFixed(3),e.family||'',e.palette?.[0]||'#000000',e.palette?.[1]||'#888888',e.palette?.[2]||'#ffffff'
    ])
    inc(facets.level,e.level||'effect')
    inc(facets.type,e.type||'')
    inc(facets.role,e.role||'')
    inc(facets.archetype,e.archetype||'')
    inc(facets.element,e.element||'')
    inc(facets.scale,e.scale||'')
    inc(facets.playback,e.playback||'')

    const text=[e.name,e.short,e.kind,e.type,e.role,e.archetype,e.element,e.collection,e.family,...(e.tags||[])].join(' ')
    for(const token of tokenize(text)){
      const bucket=buckets[bucketNumber(token,BUCKETS)]
      const post=bucket.get(token)
      if(post)post.push(idx)
      else bucket.set(token,[idx])
    }
  }

  const shards:Manifest['shards']=[],files=new Map<string,string>()
  for(let offset=0;offset<rows.length;offset+=shardSize){
    const slice=rows.slice(offset,offset+shardSize)
    const file='shards/s'+String(shards.length).padStart(3,'0')+'.json'
    let minId=Infinity,maxId=-Infinity
    for(const [id] of slice){
      if(id<minId)minId=id
      if(id>maxId)maxId=id
    }
    shards.push({file,offset,count:slice.length,minId,maxId})
    files.set(file,JSON.stringify(slice))
  }
  const bucketFiles:string[]=[]
  let budget=sparseCards?Math.min(32768,Math.floor(rows.length/40)):0
  for(let i=0;i<BUCKETS;i++){
    const file='buckets/b'+bucketName(i)+'.json'
    const data:Bucket=Object.create(null),cards:Cards=Object.create(null)
    let room=128
    for(const [token,post] of buckets[i]){
      if(room&&budget&&shards.length>=4){
        const used=addSparseCards(post,cards,rows,shardSize,Math.min(room,budget))
        room-=used
        budget-=used
      }
      // These private lists are never used again. Encode backwards in place.
      for(let j=post.length-1;j>0;j--)post[j]-=post[j-1]
      data[token]=post
    }
    if(room<128)data[cardsKey]=cards
    bucketFiles.push(file)
    files.set(file,JSON.stringify(data))
    buckets[i].clear()
  }
  const manifest:Manifest={
    format:'eteru-index/2',total:rows.length,shardSize,buckets:BUCKETS,dict:tables,facets,
    fields:['id','key','short','summary','kind','type','role','archetype','element','scale','playback','collection','seconds','family','c0','c1','c2'],
    shards,bucketFiles
  }
  files.set('manifest.json',JSON.stringify(manifest))
  return {manifest,files,bucketOf:(token:string)=>bucketName(bucketNumber(token,BUCKETS))}
}
