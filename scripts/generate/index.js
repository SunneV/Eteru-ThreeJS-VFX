// Procedural candidate generator, uniqueness curator, 100k scale bench, and append-only publisher (Step 9).
// Candidate shards & sheets go to .artifacts/reports/vfx-100k/generated/ (never mutating repo ids.lock.json unless --publish).
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import '../../src/runtime.js'
import * as api from '../../src/api/index.js'
import {effects} from '../../src/catalog/collection.js'
import {createIndexClient} from '../../src/catalog/indexClient.js'
import {slug} from '../../src/core/slug.js'
import {buildIndexData} from '../index.mjs'
import {generateCandidate} from './grammars.js'
import {runQualityGates} from './gates.js'
import {DEFAULT_NOVELTY_THRESHOLD,calibrateCatalog,classifyUniqueness,computeFingerprint,fingerprintFromRecord} from './fingerprint.js'

const repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')

export async function generateBatch({count=240,maxAttempts=Math.max(1200,count*8),seed=90001,threshold=DEFAULT_NOVELTY_THRESHOLD,outDir=null,checkRuntime=true}={}){
  const accepted=[]
  const rejected=[]
  const knownFps=effects.slice(0,600).map(fingerprintFromRecord)
  const seenTitles=new Set(effects.map(e=>String(e.short||'').trim().toLowerCase()))

  for(let attempt=0;attempt<maxAttempts&&accepted.length<count;attempt++){
    const cand=generateCandidate({seed,idx:attempt})
    const gate=await runQualityGates(cand.doc,{seenTitles,checkRuntime})
    if(!gate.ok){
      rejected.push({attempt,name:cand.doc.name,grammarId:cand.grammarId,status:'gate_fail',reasons:gate.reasons,doc:cand.doc})
      continue
    }
    const fp=await computeFingerprint(cand.doc)
    const uniq=classifyUniqueness(fp,[...knownFps,...accepted.map(a=>a.fp)],threshold)
    if(uniq.status!=='distinct'){
      rejected.push({attempt,name:cand.doc.name,grammarId:cand.grammarId,status:uniq.status,reason:uniq.reason,distance:uniq.distance,closestId:uniq.closestId,doc:cand.doc})
      continue
    }
    seenTitles.add(cand.doc.name.toLowerCase())
    accepted.push({id:10000+accepted.length+1,key:`gen:${slug(cand.doc.name)}`,doc:cand.doc,taxonomy:gate.taxonomy,fp,cost:gate.cost,grammarId:cand.grammarId,distance:uniq.distance})
  }

  const calibration=calibrateCatalog(effects,threshold)
  const summary={
    seed,threshold,
    requested:count,
    acceptedCount:accepted.length,
    rejectedCount:rejected.length,
    rejectedByReason:rejected.reduce((acc,r)=>{acc[r.status]=(acc[r.status]||0)+1;return acc},{}),
    calibration
  }

  if(outDir){
    mkdirSync(outDir,{recursive:true})
    const shardSize=100
    for(let i=0;i<accepted.length;i+=shardSize){
      const shard=accepted.slice(i,i+shardSize).map(({id,key,doc,cost})=>({id,key,doc,cost}))
      writeFileSync(path.join(outDir,`candidates-shard-${String(Math.floor(i/shardSize)).padStart(3,'0')}.json`),JSON.stringify(shard,null,2))
    }
    writeFileSync(path.join(outDir,'rejected-sample.json'),JSON.stringify(rejected.slice(0,60).map(({doc,...rest})=>rest),null,2))
    writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,2))
  }
  return {accepted,rejected,summary}
}

export function publishBatch(batchDir,{lockFile=path.join(repoRoot,'ids.lock.json'),outShardsDir=path.join(repoRoot,'recipes/generated')}={}){
  if(!existsSync(batchDir))throw Error('Batch directory not found: '+batchDir)
  const lock=existsSync(lockFile)?JSON.parse(readFileSync(lockFile,'utf8')):{}
  const usedKeys=new Set(Object.values(lock).map(v=>v.key))
  let nextId=Object.keys(lock).reduce((m,k)=>Math.max(m,Number(k)||0),0)+1
  mkdirSync(outShardsDir,{recursive:true})

  const summaryPath=path.join(batchDir,'summary.json')
  if(!existsSync(summaryPath))throw Error('Missing summary.json in '+batchDir)
  const files=Array.from({length:100},(_,i)=>path.join(batchDir,`candidates-shard-${String(i).padStart(3,'0')}.json`)).filter(existsSync)
  const published=[]
  for(const file of files){
    const rows=JSON.parse(readFileSync(file,'utf8'))
    const shardOut=[]
    for(const item of rows){
      const id=nextId++
      let key=item.key||('gen:'+slug(item.doc.name))
      for(let n=2;usedKeys.has(key);n++)key=item.key+'-'+n
      usedKeys.add(key)
      lock[id]={key,level:item.doc.level||'effect'}
      shardOut.push({id,key,doc:item.doc})
      published.push({id,key})
    }
    writeFileSync(path.join(outShardsDir,path.basename(file)),JSON.stringify(shardOut,null,2))
  }
  const formatted='{\n'+Object.entries(lock).sort((a,b)=>Number(a[0])-Number(b[0])).map(([id,v])=>JSON.stringify(String(id))+':'+JSON.stringify(v)).join(',\n')+'\n}\n'
  writeFileSync(lockFile,formatted)
  return {publishedCount:published.length,firstId:published[0]?.id??null,lastId:published.at(-1)?.id??null,lockFile,outShardsDir}
}

export async function benchmark100kFromGenerated(accepted,outDir){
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

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const flag=(name,def)=>{const i=args.indexOf(name);return i>=0&&args[i+1]?args[i+1]:def}
  if(args.includes('--publish')){
    const batch=flag('--publish','')
    const lock=flag('--lock',path.join(repoRoot,'ids.lock.json'))
    const shards=flag('--out-shards',path.join(repoRoot,'recipes/generated'))
    console.log(JSON.stringify(publishBatch(batch,{lockFile:lock,outShardsDir:shards}),null,2))
    process.exit(0)
  }
  const count=Number(flag('--count','220'))
  const seed=Number(flag('--seed','90001'))
  const outDir=flag('--out',path.resolve(repoRoot,'../../.artifacts/reports/vfx-100k/generated'))
  const res=await generateBatch({count,seed,outDir,checkRuntime:true})
  if(args.includes('--bench-100k'))await benchmark100kFromGenerated(res.accepted,outDir)
  console.log(JSON.stringify(res.summary,null,2))
}
