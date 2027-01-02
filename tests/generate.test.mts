import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {generateCandidate} from '../scripts/generate/grammars.js'
import {lintCandidateMeta,runQualityGates} from '../scripts/generate/gates.js'
import {calibrateCatalog,classifyUniqueness,computeFingerprint,fingerprintFromRecord,perceptualDistance} from '../scripts/generate/fingerprint.js'
import {generateBatch,publishBatch} from '../scripts/generate/index.js'

test('generateCandidate is seeded and reproducible across effect, composition, and scene levels',()=>{
  const a=generateCandidate({seed:4242,idx:5})
  const b=generateCandidate({seed:4242,idx:5})
  assert.deepEqual(a,b)
  const seenLevels=new Set()
  for(let i=0;i<24;i++)seenLevels.add(generateCandidate({seed:4242,idx:i}).doc.level)
  assert.equal(seenLevels.has('effect'),true)
  assert.equal(seenLevels.has('composition'),true)
  assert.equal(seenLevels.has('scene'),true)
})

test('quality gates reject invalid schema, banned words, and out-of-window timings',async()=>{
  const cand=generateCandidate({seed:111,idx:0})
  const good=await runQualityGates(cand.doc,{checkRuntime:true})
  assert.equal(good.ok,true,good.reasons.join(', '))
  assert.ok(good.taxonomy.summary.includes('·'))

  const badTitle={...cand.doc,name:'Untitled dummy effect'}
  assert.equal(lintCandidateMeta(badTitle).ok,false)

  const badTiming={...cand.doc,events:[{at:1.5,type:'impact'}]}
  const failGate=await runQualityGates(badTiming,{checkRuntime:false})
  assert.equal(failGate.ok,false)
})

test('perceptual uniqueness routes palette-only edits into family variations and rejects duplicates',async()=>{
  const a=generateCandidate({seed:5001,idx:0,grammarId:'gram-arc-beam',forceElement:'Fire',forcePalette:['#2b0908','#ff5c14','#fff2aa']})
  const b=generateCandidate({seed:5001,idx:0,grammarId:'gram-arc-beam',forceElement:'Ice',forcePalette:['#0b1d3a','#3ac8ff','#eefbff']})
  const fpA=await computeFingerprint(a.doc)
  const fpB=await computeFingerprint(b.doc)
  const dupVerdict=classifyUniqueness(fpA,[fpA])
  assert.equal(dupVerdict.status,'duplicate')
  const varVerdict=classifyUniqueness(fpB,[fpA])
  assert.equal(varVerdict.status,'variant')
})

test('the structural shortlist preserves full search, including ties and custom cutoffs',()=>{
  const records=Array.from({length:96},(_,i)=>effects[(i*53)%effects.length])
  const white=['#ffffff','#ffffff','#ffffff']
  records.unshift({id:9001,kind:'a',colors:white},{id:9002,kind:'b',colors:white},{id:9003,kind:'c',colors:white})
  const [a,b,c]=records.map(fingerprintFromRecord)
  assert.equal(perceptualDistance(c,a).distance,.7)
  assert.equal(classifyUniqueness(c,[a,b],.701).closestId,9001)
  assert.equal(classifyUniqueness(c,[b,a],.701).closestId,9002)
  for(const threshold of [0,.22,.6999,.7,.7001,1.01]){
    const distinct=[],variants=[],duplicates=[]
    for(const entry of records){
      const fp=fingerprintFromRecord(entry)
      const {status,closestId,distance}=classifyUniqueness(fp,distinct,threshold)
      if(status==='distinct')distinct.push(fp)
      else (status==='variant'?variants:duplicates).push({id:entry.id,closestId,distance})
    }
    assert.deepEqual(calibrateCatalog(records,threshold),{
      total:records.length,distinctCount:distinct.length,variationCount:variants.length,duplicateCount:duplicates.length,
      boundarySamples:[...variants.slice(0,12),...duplicates.slice(0,12)]
    })
  }
})

test('catalog calibration and temp-dir --publish preserve repo ids.lock.json',async()=>{
  const cal=calibrateCatalog(effects)
  assert.equal(cal.total,effects.length)
  assert.ok(cal.distinctCount>100&&cal.variationCount>=0)

  const tmp=path.join(os.tmpdir(),'vfx-gen-test-'+Date.now())
  mkdirSync(tmp,{recursive:true})
  try{
    const batchDir=path.join(tmp,'batch')
    const outShards=path.join(tmp,'recipes-gen')
    const tempLock=path.join(tmp,'ids.lock.json')
    writeFileSync(tempLock,readFileSync('./ids.lock.json','utf8'))
    const locked=Object.keys(JSON.parse(readFileSync(tempLock,'utf8')))

    const res=await generateBatch({count:8,maxAttempts:40,seed:777,outDir:batchDir,checkRuntime:true})
    assert.ok(res.accepted.length>=4)
    assert.equal(existsSync(path.join(batchDir,'summary.json')),true)

    const pub=publishBatch(batchDir,{lockFile:tempLock,outShardsDir:outShards})
    assert.equal(pub.publishedCount,res.accepted.length)
    assert.ok(pub.firstId>Math.max(...locked.map(Number)))
    const lockAfter=JSON.parse(readFileSync(tempLock,'utf8'))
    assert.equal(Object.keys(lockAfter).length,locked.length+pub.publishedCount)
  }finally{
    rmSync(tmp,{recursive:true,force:true})
  }
})
