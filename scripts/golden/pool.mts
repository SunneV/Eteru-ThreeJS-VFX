import {presetPool} from '../presetPool.mjs'

// A fixed share of presets also rebuilds from scratch to prove determinism.
export const repeatSample=id=>id%20===7

// Runs presets of one source tree on a pool of workers. Results map ID to
// {id, kind, hashes, shaders, issues, dumps} as returned by samplePreset.
export async function runAll(treeRoot,{ids=null,workers,dump=false,onProgress}:{
  ids?:Iterable<number>,workers?:number,dump?:boolean,onProgress?:(finished:number,total:number)=>void
}={}){
  let catalog
  const results=await presetPool(new URL('./worker.mjs',import.meta.url),{root:treeRoot,dump},{
    workers,batch:dump?1:6,onProgress,
    select(entries:[number,string][]){
      catalog=new Map(entries)
      return ids??catalog.keys()
    },
    request:chunk=>({ids:chunk,repeat:dump?[]:chunk.filter(repeatSample)})
  })
  return {results,catalog}
}
