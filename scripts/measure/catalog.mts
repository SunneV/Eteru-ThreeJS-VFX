// Run each mode in a fresh process. Times include index lookups and JSON
// decoding, with in-memory files and no network or GPU rendering.
import {gzipSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'
import {createSearchIndex} from '../../src/catalog/search.js'
import {createIndexClient} from '../../src/catalog/indexClient.js'
import {buildIndexData,syntheticEntries} from '../index.mjs'

const [mode='editor',length='100000',flag]=process.argv.slice(2)
const size=Number(length)
if(!['editor','static'].includes(mode)||!Number.isSafeInteger(size)||size<=0||
  (flag!==undefined&&(mode!=='static'||flag!=='--no-sparse-cards'))){
  throw Error('Usage: npm run measure:catalog -- editor|static [rows] [--no-sparse-cards]')
}
const ms=(n:number)=>Number(n.toFixed(3))
const elapsed=(start:number)=>ms(performance.now()-start)
const median=(values:number[])=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
const report=(fields:Record<string,unknown>)=>console.log(JSON.stringify({mode,rows:size,...fields}))
const sparse=(id:number)=>id%24000===10000
const queries=['','fire','fire beam','sparseq','#4767','no-match-23827']

async function editor(){
  const {effects}=await import('../../src/catalog/collection.js')
  const {taxonomyOf}=await import('../../src/catalog/taxonomy.js')
  const samples=effects.map(e=>{
    const f=taxonomyOf(e)
    const words=[e.short,e.name,e.kind,f.type,f.role,f.archetype,f.element,f.scale,f.playback,f.collection].join(' ')
    return {f,words}
  })
  const items=Array.from({length:size},(_,i)=>({id:i+1,spec:samples[Math.floor(i/4)%samples.length]}))
  const start=performance.now()
  const index=createSearchIndex(items,{
    getText:e=>e.spec.words+' #'+e.id+(sparse(e.id)?' sparseq':''),
    getTaxonomy:e=>e.spec.f,
    getGroupKey:e=>Math.floor((e.id-1)/4)
  })
  report({families:index.familyCount,buildMs:elapsed(start),rssBytes:process.memoryUsage().rss})
  for(const query of queries){
    const t=performance.now()
    const first=index.page({query},0,40)
    const firstMs=elapsed(t),times:number[]=[]
    for(let i=0;i<11;i++){
      const before=performance.now()
      const page=index.page({query},i*40,40)
      times.push(elapsed(before))
      if(page.total!==first.total)throw Error('Result count changed between pages')
    }
    report({query,total:first.total,firstMs,pagingMedianMs:median(times)})
  }
  // Exercise invalidation, including transitions to more restrictive terms.
  const typing:Record<string,number>={}
  for(const query of ['fi','fir','fire','fire b','fire be','fire beam','water','ice','spark','wind']){
    const t=performance.now()
    index.page({query},0,40)
    typing[query]=elapsed(t)
  }
  const timings=Object.values(typing)
  report({typing,typingMedianMs:median(timings),typingMaxMs:Math.max(...timings)})
}

async function staticIndex(){
  const sparseCards=flag!=='--no-sparse-cards'
  const entries=syntheticEntries(size)
  for(let i=9999;i<size;i+=24000)entries[i].tags.push('sparseq')
  const start=performance.now()
  const {files,manifest}=buildIndexData(entries,{sparseCards})
  report({sparseCards,shards:manifest.shards.length,buildMs:elapsed(start),files:files.size,
    bytes:[...files.values()].reduce((total,body)=>total+Buffer.byteLength(body),0)})
  for(const query of queries){
    const reads:string[]=[]
    const client=createIndexClient({fetchJson:key=>{
      reads.push(key)
      return JSON.parse(files.get(key)!)
    }})
    const t=performance.now()
    const first=await client.search(query,{limit:40})
    const firstMs=elapsed(t),coldReads=reads.slice(),times:number[]=[]
    for(let i=0;i<11;i++){
      const before=performance.now()
      const repeat=await client.search(query,{limit:40})
      times.push(elapsed(before))
      if(repeat.total!==first.total)throw Error('Result count changed between reads')
    }
    report({query,total:first.total,firstMs,repeatMedianMs:median(times),coldReads:coldReads.length,
      coldBytes:coldReads.reduce((n,key)=>n+Buffer.byteLength(files.get(key)!),0),
      coldGzipBytes:coldReads.reduce((n,key)=>n+gzipSync(files.get(key)!).length,0),
      repeatReads:reads.length-coldReads.length})
  }
}

await (mode==='editor'?editor():staticIndex())
report({peakMiB:Math.round(process.resourceUsage().maxRSS/1024)})
