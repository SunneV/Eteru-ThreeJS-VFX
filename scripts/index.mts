// Sharded compact catalog index + bucketed inverted search index (100k/1M ready).
// CLI:
//   node scripts/index.mjs [--out dist/index]
//   node scripts/index.mjs --bench-synthetic [100000]
import {mkdir,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'

const BUCKETS=256
const hashBucket=tok=>{
  let h=2166136261
  for(let i=0;i<tok.length;i++){h^=tok.charCodeAt(i);h=Math.imul(h,16777619)}
  return ((h>>>0)&(BUCKETS-1)).toString(16).padStart(2,'0')
}
const tokenize=text=>{
  const out=new Set()
  for(const w of String(text||'').toLowerCase().split(/[^a-z0-9:-]+/)){
    if(w.length<2||/^\d+$/.test(w))continue
    out.add(w)
    if(w.length>3)out.add(w.slice(0,3))
  }
  return out
}

export function buildIndexData(entries,{shardSize=2000}={}){
  const list=entries.map(e=>typeof e.toEntry==='function'?e.toEntry():e)
  const tables={kind:[],type:[],role:[],archetype:[],element:[],scale:[],playback:[],collection:[]}
  const maps=Object.fromEntries(Object.keys(tables).map(k=>[k,new Map()]))
  const intern=(k,v)=>{
    const s=String(v??'')
    let i=maps[k].get(s)
    if(i===undefined){i=tables[k].length;tables[k].push(s);maps[k].set(s,i)}
    return i
  }

  const bucketMaps=Array.from({length:BUCKETS},()=>new Map())
  const rows=[]
  const facetCounts={level:{},type:{},role:{},archetype:{},element:{},scale:{},playback:{}}
  const inc=(bag,k)=>{bag[k]=(bag[k]||0)+1}

  for(let idx=0;idx<list.length;idx++){
    const e=list[idx]
    const id=e.id??idx+1
    const dur=+(e.seconds??(e.duration/(e.energy||1))??4).toFixed(3)
    rows.push([
      id,
      e.key||'',
      e.short||e.name||'',
      e.name&&e.short&&e.name!==e.short?e.name:(e.summary||''),
      intern('kind',e.kind),
      intern('type',e.type),
      intern('role',e.role),
      intern('archetype',e.archetype),
      intern('element',e.element),
      intern('scale',e.scale),
      intern('playback',e.playback),
      intern('collection',e.collection||''),
      dur,
      e.family||'',
      e.palette?.[0]||'#000000',
      e.palette?.[1]||'#888888',
      e.palette?.[2]||'#ffffff'
    ])
    inc(facetCounts.level,e.level||'effect')
    inc(facetCounts.type,e.type||'')
    inc(facetCounts.role,e.role||'')
    inc(facetCounts.archetype,e.archetype||'')
    inc(facetCounts.element,e.element||'')
    inc(facetCounts.scale,e.scale||'')
    inc(facetCounts.playback,e.playback||'')

    const text=[e.name,e.short,e.kind,e.type,e.role,e.archetype,e.element,e.collection,e.family,...(e.tags||[])].join(' ')
    for(const tok of tokenize(text)){
      const b=bucketMaps[parseInt(hashBucket(tok),16)]
      let post=b.get(tok)
      if(!post){post=[];b.set(tok,post)}
      if(post[post.length-1]!==idx)post.push(idx)
    }
  }

  const shards=[],files=new Map()
  for(let i=0;i<rows.length;i+=shardSize){
    const slice=rows.slice(i,i+shardSize)
    const file='shards/s'+String(shards.length).padStart(3,'0')+'.json'
    shards.push({file,offset:i,count:slice.length,minId:slice[0][0],maxId:slice[slice.length-1][0]})
    files.set(file,JSON.stringify(slice))
  }
  const deltaEncode=arr=>{
    const out=new Array(arr.length)
    let prev=0
    for(let i=0;i<arr.length;i++){out[i]=arr[i]-prev;prev=arr[i]}
    return out
  }
  const bucketFiles=[]
  for(let i=0;i<BUCKETS;i++){
    const b=i.toString(16).padStart(2,'0')
    const file='buckets/b'+b+'.json'
    const obj={}
    for(const [tok,post] of bucketMaps[i])obj[tok]=deltaEncode(post)
    bucketFiles.push(file)
    files.set(file,JSON.stringify(obj))
  }
  const manifest={
    format:'eteru-index/2',
    total:rows.length,
    shardSize,
    buckets:BUCKETS,
    dict:tables,
    facets:facetCounts,
    fields:['id','key','short','summary','kind','type','role','archetype','element','scale','playback','collection','seconds','family','c0','c1','c2'],
    shards,
    bucketFiles
  }
  files.set('manifest.json',JSON.stringify(manifest))
  return {manifest,files,bucketOf:hashBucket}
}

export async function buildCatalogIndex({outDir}={}){
  const {effects}=await import('../src/catalog/collection.js')
  const {entryOf}=await import('../src/api/catalog.js')
  const entries=effects.map(entryOf)
  const built=buildIndexData(entries)
  if(outDir){
    await rm(outDir,{recursive:true,force:true})
    await mkdir(outDir,{recursive:true})
    for(const [rel,text] of built.files){
      const full=path.join(outDir,rel)
      await mkdir(path.dirname(full),{recursive:true})
      await writeFile(full,text)
    }
  }
  return built
}

export function syntheticEntries(n=100000){
  const kinds=['babylon','bastion','volley','kiln','electric','current','vault','spirit','blade','fracture']
  const types=['slash','beam','projectile','volley','barrier','explosion','shockwave','vortex','lightning','fire','water-flow','aura']
  const roles=['attack','defense','support','movement','environment']
  const archetypes=['slash-blade','beam-ray','projectile-volley','shield-barrier','burst-explosion','shockwave-ground','vortex-gravity','lightning-arc','fire-plume','water-fluid']
  const elements=['Fire','Ice','Lightning','Arcane','Light','Shadow','Water','Wind','Earth','Nature']
  const scales=['small','medium','epic']
  const playbacks=['once','loop','still']
  const collections=['Astral Arsenal','Relic Vault','Elemental Control','Magic Volleys','Living Fire']
  const nouns=['Edge','Beam','Ward','Bolt','Nova','Surge','Pulse','Rift','Crown','Storm','Ember','Frost']
  const entries=new Array(n)
  for(let i=0;i<n;i++){
    const k=kinds[i%kinds.length],t=types[i%types.length],el=elements[(i*7)%elements.length]
    const n1=nouns[(i*3)%nouns.length],n2=nouns[(i*11+5)%nouns.length]
    entries[i]={
      id:i+1,
      key:k+':synth-'+(i+1),
      level:i%20===0?'composition':'effect',
      short:el+' '+n1+' '+n2,
      name:el+' '+n1+' '+n2+' #'+((i%50)+1),
      summary:t+' · '+el+' · '+(i%3+1)+'s',
      kind:k,
      type:t,
      role:roles[i%roles.length],
      archetype:archetypes[i%archetypes.length],
      element:el,
      scale:scales[i%scales.length],
      playback:playbacks[i%playbacks.length],
      collection:collections[i%collections.length],
      seconds:+((1.2+(i%40)*0.15).toFixed(2)),
      family:k+':'+((i/5)|0),
      palette:['#181024','#ff7722','#fff4c0'],
      tags:[el.toLowerCase(),t,n1.toLowerCase()]
    }
  }
  return entries
}

export function benchSynthetic(n=100000){
  const tGen=performance.now()
  const entries=syntheticEntries(n)
  const genMs=performance.now()-tGen
  const tBuild=performance.now()
  const {manifest,files,bucketOf}=buildIndexData(entries,{shardSize:2000})
  const buildMs=performance.now()-tBuild

  let rawBytes=0,gzipBytes=0,shardsGzipBytes=0,bucketsGzipBytes=0
  const parsedShards=[]
  const tParseStart=performance.now()
  const parsedManifest=JSON.parse(files.get('manifest.json'))
  for(const [rel,text] of files){
    const raw=Buffer.byteLength(text),gz=gzipSync(text,{level:6}).length
    rawBytes+=raw;gzipBytes+=gz
    if(rel.startsWith('shards/')){shardsGzipBytes+=gz;parsedShards.push(JSON.parse(text))}
    else if(rel.startsWith('buckets/'))bucketsGzipBytes+=gz
  }
  const parseAllShardsMs=performance.now()-tParseStart

  // Realistic startup + search parse: manifest + 1 bucket per query term
  const queries=['fire','beam','bastion','ice','lightning','shadow','nova','storm','frost','arcane']
  const searchMs=[],bucketParseMs=[]
  const bucketCache=new Map()
  for(const q of queries){
    const t0=performance.now()
    const b=bucketOf(q)
    let bucket=bucketCache.get(b)
    if(!bucket){
      const tp=performance.now()
      bucket=JSON.parse(files.get('buckets/b'+b+'.json'))
      bucketParseMs.push(performance.now()-tp)
      bucketCache.set(b,bucket)
    }
    const rawIds=bucket[q]||[]
    // Decode delta-encoded postings only for first window (fast early break) or full match
    const limit=Math.min(24,rawIds.length),hitRows=[]
    const ss=parsedManifest.shardSize
    let acc=0
    for(let i=0;i<limit;i++){
      acc+=rawIds[i]
      hitRows.push(parsedShards[(acc/ss)|0][acc%ss])
    }
    searchMs.push(performance.now()-t0)
  }
  const sortedSearch=[...searchMs].sort((a,b)=>a-b)
  const manifestGz=gzipSync(files.get('manifest.json')).length
  const firstShardGz=gzipSync(files.get('shards/s000.json')).length
  const firstBucketGz=gzipSync(files.get('buckets/b00.json')).length
  return {
    entries:n,
    shards:manifest.shards.length,
    buckets:BUCKETS,
    genMs:+genMs.toFixed(1),
    buildMs:+buildMs.toFixed(1),
    rawBytes,
    shardsGzipBytes,
    bucketsGzipBytes,
    totalGzipBytes:gzipBytes,
    parseAllShardsMs:+parseAllShardsMs.toFixed(2),
    manifestGzipBytes:manifestGz,
    firstShardGzipBytes:firstShardGz,
    firstBucketGzipBytes:firstBucketGz,
    searchMedianMs:+sortedSearch[sortedSearch.length>>1].toFixed(3),
    searchMaxMs:+sortedSearch[sortedSearch.length-1].toFixed(3),
    bucketParseMedianMs:+(bucketParseMs.sort((a,b)=>a-b)[bucketParseMs.length>>1]||0).toFixed(3),
    budgets:{
      shardsGzipOk:shardsGzipBytes<=3*1024*1024,
      totalGzipOk:gzipBytes<=3*1024*1024,
      startupDownload1MOk:(manifestGz+firstShardGz+firstBucketGz)<=3*1024*1024,
      searchOk:sortedSearch[sortedSearch.length-1]<=16
    }
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const benchIdx=args.indexOf('--bench-synthetic')
  if(benchIdx>=0){
    const n=Number(args[benchIdx+1]||100000)
    console.log(JSON.stringify(benchSynthetic(n),null,2))
  }else{
    const outIdx=args.indexOf('--out')
    const outDir=path.resolve(outIdx>=0?args[outIdx+1]:'dist/index')
    const {manifest,files}=await buildCatalogIndex({outDir})
    let gz=0
    for(const t of files.values())gz+=gzipSync(t).length
    console.log('Built index:',manifest.total,'entries ·',manifest.shards.length,'shards ·',files.size,'files ·',gz.toLocaleString('en-US'),'B gzip ->',outDir)
  }
}
