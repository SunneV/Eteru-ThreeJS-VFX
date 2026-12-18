import {Worker} from 'node:worker_threads'
import {availableParallelism} from 'node:os'

// A fixed share of presets also rebuilds from scratch to prove determinism.
export const repeatSample=id=>id%20===7

// Runs presets of one source tree on a pool of workers. Results map ID to
// {id, kind, hashes, shaders, issues, dumps} as returned by samplePreset.
export async function runAll(treeRoot,{ids=null,workers=Math.max(1,availableParallelism()-2),dump=false,onProgress}={}){
  const pool=Array.from({length:workers},()=>new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{root:treeRoot,dump}}))
  const results=new Map()
  let queue=null,catalog=null
  const batch=dump?1:6
  await new Promise((resolve,reject)=>{
    let open=pool.length
    for(const w of pool){
      w.on('error',reject)
      w.on('exit',()=>{if(--open===0)resolve()})
      const next=()=>{
        if(!queue.length){w.postMessage({});return}
        const ids=queue.splice(0,batch)
        w.postMessage({ids,repeat:dump?[]:ids.filter(repeatSample)})
      }
      w.on('message',msg=>{
        if(msg.ready){
          catalog??=new Map(msg.ready)
          queue??=(ids??[...catalog.keys()]).slice()
          next();return
        }
        for(const r of msg)results.set(r.id,r)
        onProgress?.(results.size,queue.length+results.size)
        next()
      })
    }
  })
  return {results,catalog}
}
