import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {slug} from '../../src/core/slug.js'
import {formatLock} from '../ids.mjs'

const repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')

export function writeCandidates(outDir,{accepted,rejected,summary}){
  mkdirSync(outDir,{recursive:true})
  const shardSize=100
  for(let i=0;i<accepted.length;i+=shardSize){
    const shard=accepted.slice(i,i+shardSize).map(({id,key,doc,cost})=>({id,key,doc,cost}))
    writeFileSync(path.join(outDir,`candidates-shard-${String(Math.floor(i/shardSize)).padStart(3,'0')}.json`),JSON.stringify(shard,null,2))
  }
  writeFileSync(path.join(outDir,'rejected-sample.json'),JSON.stringify(rejected.slice(0,60).map(({doc,...rest})=>rest),null,2))
  writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,2))
}

export function publishBatch(batchDir,{lockFile=path.join(repoRoot,'ids.lock.json'),outShardsDir=path.join(repoRoot,'recipes/generated')}={}){
  if(!existsSync(batchDir))throw Error('Batch directory not found: '+batchDir)
  const lock:import('../ids.mjs').IdLock=existsSync(lockFile)?JSON.parse(readFileSync(lockFile,'utf8')):{}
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
      const base=item.key||('gen:'+slug(item.doc.name))
      let key=base
      for(let n=2;usedKeys.has(key);n++)key=base+'-'+n
      usedKeys.add(key)
      lock[id]={key,level:item.doc.level||'effect'}
      shardOut.push({id,key,doc:item.doc})
      published.push({id,key})
    }
    writeFileSync(path.join(outShardsDir,path.basename(file)),JSON.stringify(shardOut,null,2))
  }
  writeFileSync(lockFile,formatLock(lock))
  return {publishedCount:published.length,firstId:published[0]?.id??null,lastId:published.at(-1)?.id??null,lockFile,outShardsDir}
}
