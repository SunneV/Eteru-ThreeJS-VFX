// Browser/Node client for the sharded index (manifest + on-demand shards & buckets).
// Supports O(bucket) queries even across 100k–1M entries without loading all shards into RAM.
const FNV_OFFSET=2166136261,FNV_PRIME=16777619

function hashBucket(tok,buckets){
  let h=FNV_OFFSET
  for(let i=0;i<tok.length;i++){h^=tok.charCodeAt(i);h=Math.imul(h,FNV_PRIME)}
  return ((h>>>0)&(buckets-1)).toString(16).padStart(2,'0')
}

export function createIndexClient({base='./index/',fetchJson}={}){
  const loader=fetchJson??(async rel=>{
    const r=await fetch(base+rel,{cache:'force-cache'})
    if(!r.ok)throw Error('Failed to load index '+rel+': '+r.status)
    return r.json()
  })
  let manifest=null,manifestPromise=null
  const shards=new Map(),buckets=new Map()

  async function init(){
    if(manifest)return manifest
    if(!manifestPromise)manifestPromise=loader('manifest.json').then(m=>(manifest=m))
    return manifestPromise
  }
  async function loadShard(i){
    if(shards.has(i))return shards.get(i)
    const p=init().then(m=>loader(m.shards[i].file)).then(data=>(shards.set(i,data),data))
    shards.set(i,p)
    return p
  }
  async function loadBucket(b){
    if(buckets.has(b))return buckets.get(b)
    const p=loader('buckets/b'+b+'.json').then(data=>(buckets.set(b,data),data))
    buckets.set(b,p)
    return p
  }
  function decodeRow(row,m){
    const d=m.dict
    return {
      id:row[0],key:row[1],short:row[2],summary:row[3],
      kind:d.kind[row[4]],type:d.type[row[5]],role:d.role[row[6]],archetype:d.archetype[row[7]],
      element:d.element[row[8]],scale:d.scale[row[9]],playback:d.playback[row[10]],collection:d.collection[row[11]],
      seconds:row[12],family:row[13],palette:[row[14],row[15],row[16]]
    }
  }
  const decodePost=arr=>{
    const out=new Array(arr.length)
    let acc=0
    for(let i=0;i<arr.length;i++){acc+=arr[i];out[i]=acc}
    return out
  }
  async function search(query='',{limit=40,offset=0}={}){
    const m=await init()
    const raw=String(query||'').trim()
    const idMatch=raw.match(/^#?(\d+)$/)
    if(idMatch){
      const id=Number(idMatch[1])
      const shardIdx=m.shards.findIndex(s=>id>=s.minId&&id<=s.maxId)
      if(shardIdx<0)return {total:0,items:[]}
      const rows=await loadShard(shardIdx)
      const hit=rows.find(r=>r[0]===id)
      return hit?{total:1,items:[decodeRow(hit,m)]}:{total:0,items:[]}
    }
    const terms=raw.toLowerCase().split(/\s+/).filter(Boolean)
    if(!terms.length){
      const first=Math.floor(offset/m.shardSize),end=Math.min(m.shards.length-1,Math.floor((offset+limit-1)/m.shardSize))
      const loaded=await Promise.all(Array.from({length:Math.max(0,end-first+1)},(_,k)=>loadShard(first+k)))
      const out=[]
      for(let i=offset;i<Math.min(m.total,offset+limit);i++){
        const si=Math.floor(i/m.shardSize)-first
        out.push(decodeRow(loaded[si][i%m.shardSize],m))
      }
      return {total:m.total,items:out}
    }
    const lists=await Promise.all(terms.map(async tok=>{
      const b=await loadBucket(hashBucket(tok,m.buckets))
      return decodePost(b[tok]||[])
    }))
    let matching=lists[0]
    for(let i=1;i<lists.length;i++){
      const set=new Set(lists[i])
      matching=matching.filter(id=>set.has(id))
    }
    const slice=matching.slice(offset,offset+limit)
    const neededShards=[...new Set(slice.map(idx=>Math.floor(idx/m.shardSize)))]
    const loaded=await Promise.all(neededShards.map(loadShard))
    const byShard=new Map(neededShards.map((s,i)=>[s,loaded[i]]))
    return {
      total:matching.length,
      items:slice.map(idx=>{
        const s=Math.floor(idx/m.shardSize)
        return decodeRow(byShard.get(s)[idx%m.shardSize],m)
      })
    }
  }
  return {init,search,loadShard,get manifest(){return manifest}}
}
