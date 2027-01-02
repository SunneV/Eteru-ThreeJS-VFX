import {mkdirSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {gzipSync} from 'node:zlib'
import {createIndexClient} from '../../src/catalog/indexClient.js'
import {buildIndexData} from '../index.mjs'

export async function benchmark100kFromGenerated(accepted,outDir){
  if(!accepted.length)throw Error('The benchmark requires at least one accepted candidate')
  const t0=performance.now()
  const base=accepted.map(a=>({
    id:a.id,key:a.key,short:a.doc.name,name:a.taxonomy?.summary||a.doc.description,kind:a.doc.render?.kind||a.doc.layers?.[0]?.effect?.render?.kind||'blk-aura-halo',
    type:a.doc.taxonomy.type,role:a.doc.taxonomy.role,archetype:a.taxonomy?.archetype||'aura-trail',element:a.doc.taxonomy.element,
    scale:a.doc.taxonomy.scale,playback:a.doc.taxonomy.playback,collection:a.doc.taxonomy.collection,
    family:a.doc.taxonomy.family,palette:a.doc.palette,seconds:a.doc.duration,tags:a.doc.taxonomy.tags
  }))
  const entries=[]
  for(let i=0;i<100000;i++){
    const src=base[i%base.length]
    entries.push({...src,id:10000+i+1,key:src.key+'-'+i,short:src.short+' #'+i})
  }
  const built=buildIndexData(entries,{shardSize:5000})
  let totalGzipBytes=0
  for(const text of built.files.values())totalGzipBytes+=gzipSync(text,{level:6}).byteLength
  const manifest=JSON.parse(built.files.get('manifest.json'))
  const client=createIndexClient({fetchJson:async rel=>JSON.parse(built.files.get(rel)||'{}')})
  const qt=[]
  for(const q of ['fire','crimson','beam','shield','slash','arcane','duel','vortex']){
    const s0=performance.now()
    await client.search(q,{limit:40})
    qt.push(+(performance.now()-s0).toFixed(3))
  }
  const idxDir=path.join(outDir,'index-100k')
  mkdirSync(idxDir,{recursive:true})
  writeFileSync(path.join(idxDir,'manifest.json'),built.files.get('manifest.json'))
  const sorted=[...qt].sort((a,b)=>a-b)
  const report={entries:entries.length,shards:manifest.shards.length,buckets:manifest.buckets,totalGzipBytes,buildMs:+(performance.now()-t0).toFixed(2),searchMedianMs:sorted[sorted.length>>1],searchMaxMs:sorted.at(-1)}
  writeFileSync(path.join(outDir,'bench-100k.json'),JSON.stringify(report,null,2))
  return report
}
