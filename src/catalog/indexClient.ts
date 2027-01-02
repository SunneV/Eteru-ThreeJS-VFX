import {bucketName,bucketNumber,cardsKey,decodeRow} from './indexFormat.js'
import type {Bucket,Cards,CompactRow,Manifest} from './indexFormat.js'
import {indexCache} from './indexCache.js'
import {postingWindow} from './postings.js'

interface IndexOptions {
  base?:string
  fetchJson?:(relativePath:string)=>unknown|Promise<unknown>
  maxShards?:number
  maxBuckets?:number
}
interface WindowOptions {limit?:number,offset?:number}

function bucketSize(data:Bucket){
  let units=0
  for(const entry of Object.values(data))units+=Array.isArray(entry)?entry.length:Object.keys(entry).length*32
  return units
}

function isManifest(value:unknown):value is Manifest{
  if(!value||typeof value!=='object')return false
  const m=value as Partial<Manifest>
  return (!m.format||m.format==='eteru-index/2')&&Array.isArray(m.shards)&&Boolean(m.dict)
    &&Number.isSafeInteger(m.total)&&Number(m.total)>=0&&Number.isSafeInteger(m.shardSize)&&Number(m.shardSize)>0
    &&Number.isSafeInteger(m.buckets)&&Number(m.buckets)>0
}

export function createIndexClient({base='./index/',fetchJson,maxShards=12,maxBuckets=24}:IndexOptions={}){
  const loader=fetchJson??(async (rel:string)=>{
    // Paths are stable across releases. Allow the server to revalidate them.
    const response=await fetch(base+rel,{cache:'no-cache'})
    if(!response.ok)throw Error('Failed to load index '+rel+': '+response.status)
    return response.json()
  })
  let manifest:Manifest|null=null,manifestPromise:Promise<Manifest>|null=null
  const shardCache=indexCache<CompactRow[]>(maxShards,32000,rows=>rows.length)
  const bucketCache=indexCache<Bucket>(maxBuckets,4_000_000,bucketSize)

  function init():Promise<Manifest>{
    if(!manifestPromise){
      manifestPromise=Promise.resolve().then(()=>loader('manifest.json')).then(value=>{
        if(!isManifest(value))throw Error('Invalid catalog index manifest')
        manifest=value
        return value
      }).catch(error=>{manifestPromise=null;throw error})
    }
    return manifestPromise
  }
  async function loadShard(index:number){
    const m=await init()
    const file=m.shards[index]?.file
    if(!file)throw RangeError('Unknown catalog shard '+index)
    return shardCache(file,async()=>{
      const rows=await loader(file)
      if(!Array.isArray(rows))throw Error('Invalid catalog shard '+file)
      return rows as CompactRow[]
    })
  }
  function loadBucket(index:number,m:Manifest){
    const file=m.bucketFiles?.[index]??'buckets/b'+bucketName(index)+'.json'
    return bucketCache(file,async()=>{
      const data=await loader(file)
      if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid posting bucket '+file)
      return data as Bucket
    })
  }

  async function materialize(rows:number[],m:Manifest,cards:Cards[]){
    const output=new Array<ReturnType<typeof decodeRow>>(rows.length)
    const groups=new Map<number,number[]>()
    for(let i=0;i<rows.length;i++){
      const row=rows[i]
      let cached:CompactRow|undefined
      for(const table of cards)if(table[row]){cached=table[row];break}
      if(cached){output[i]=decodeRow(cached,m);continue}
      const index=Math.floor(row/m.shardSize)
      const group=groups.get(index)
      if(group)group.push(i)
      else groups.set(index,[i])
    }
    // A very scattered, uncached query should not start hundreds of downloads.
    // Write directly to the result slots so each shard can be released promptly.
    const work=groups.entries()
    async function read(){
      for(const [index,slots] of work){
        const shard=await loadShard(index)
        for(const slot of slots)output[slot]=decodeRow(shard[rows[slot]%m.shardSize],m)
      }
    }
    await Promise.all(Array.from({length:Math.min(6,groups.size)},read))
    return output
  }

  async function search(query='',{limit=40,offset=0}:WindowOptions={}){
    const m=await init(),raw=String(query||'').trim()
    const idMatch=raw.match(/^#?(\d+)$/)
    if(idMatch){
      const id=Number(idMatch[1])
      for(let i=0;i<m.shards.length;i++){
        const {minId,maxId}=m.shards[i]
        if(id<minId||id>maxId)continue
        const hit=(await loadShard(i)).find(row=>row[0]===id)
        if(hit)return {total:1,items:[decodeRow(hit,m)]}
      }
      return {total:0,items:[]}
    }

    const start=Math.max(0,Math.trunc(offset)||0)
    const count=Math.max(0,Math.min(m.total-start,Math.trunc(limit)||0))
    const terms=[...new Set(raw.toLowerCase().split(/\s+/).filter(Boolean))]
    if(!terms.length){
      const rows=Array.from({length:count},(_,i)=>start+i)
      return {total:m.total,items:await materialize(rows,m,[])}
    }
    const ids=terms.map(token=>bucketNumber(token,m.buckets))
    const buckets=new Map(await Promise.all([...new Set(ids)].map(async i=>[i,await loadBucket(i,m)] as const)))
    const lists=terms.map((token,i)=>{
      const bucket=buckets.get(ids[i])!
      const post=Object.hasOwn(bucket,token)?bucket[token]:undefined
      return Array.isArray(post)?post:[]
    })
    const {rows,total}=postingWindow(lists,start,count)
    const cards:Cards[]=[]
    for(const bucket of buckets.values()){
      const table=bucket[cardsKey]
      if(table&&!Array.isArray(table))cards.push(table)
    }
    return {total,items:await materialize(rows,m,cards)}
  }
  return {init,search,loadShard,get manifest(){return manifest}}
}
