// Procedural candidate generator, uniqueness curator, 100k scale bench, and append-only publisher (Step 9).
// Candidate shards & sheets go to .artifacts/reports/vfx-100k/generated/ (never mutating repo ids.lock.json unless --publish).
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import '../../src/runtime.js'
import {effects} from '../../src/catalog/collection.js'
import {slug} from '../../src/core/slug.js'
import {publishBatch,writeCandidates} from './files.js'
import {generateCandidate} from './grammars.js'
import {runQualityGates} from './gates.js'
import {DEFAULT_NOVELTY_THRESHOLD,calibrateCatalog,classifyUniqueness,computeFingerprint,fingerprintFromRecord} from './fingerprint.js'

const repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')

export async function generateBatch({count=240,maxAttempts=Math.max(1200,count*8),seed=90001,threshold=DEFAULT_NOVELTY_THRESHOLD,outDir=null,checkRuntime=true}={}){
  const accepted=[]
  const rejected=[]
  const knownFps:Array<ReturnType<typeof fingerprintFromRecord>|Awaited<ReturnType<typeof computeFingerprint>>>=effects.slice(0,600).map(fingerprintFromRecord)
  const seenTitles=new Set(effects.map(e=>String(e.short||'').trim().toLowerCase()))

  for(let attempt=0;attempt<maxAttempts&&accepted.length<count;attempt++){
    const cand=generateCandidate({seed,idx:attempt})
    const gate=await runQualityGates(cand.doc,{seenTitles,checkRuntime})
    if(!gate.ok){
      rejected.push({attempt,name:cand.doc.name,grammarId:cand.grammarId,status:'gate_fail',reasons:gate.reasons,doc:cand.doc})
      continue
    }
    const fp=await computeFingerprint(cand.doc)
    const uniq=classifyUniqueness(fp,knownFps,threshold)
    if(uniq.status!=='distinct'){
      rejected.push({attempt,name:cand.doc.name,grammarId:cand.grammarId,status:uniq.status,reason:uniq.reason,distance:uniq.distance,closestId:uniq.closestId,doc:cand.doc})
      continue
    }
    seenTitles.add(cand.doc.name.toLowerCase())
    knownFps.push(fp)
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

  const batch={accepted,rejected,summary}
  if(outDir)writeCandidates(outDir,batch)
  return batch
}

export {publishBatch}

// Normal generation and publication need neither the search client nor
// the synthetic index builder.
export async function benchmark100kFromGenerated(accepted,outDir){
  const benchmark=await import('./benchmark.js')
  return benchmark.benchmark100kFromGenerated(accepted,outDir)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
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
