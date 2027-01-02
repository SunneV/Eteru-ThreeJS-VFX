import {parentPort,workerData} from 'node:worker_threads'
import {loadEngine,samplePreset} from './run.mjs'

// Pulls batches of IDs until the queue is empty. `dump` returns full
// entry maps for one preset; `repeat` IDs also run the determinism checks.
const {root,dump}=workerData
const api=await loadEngine(root)
const byId=new Map<number,{kind:string,id:number}>(api.effects.map(e=>[e.id,e]))
parentPort.on('message',({ids,repeat=[]})=>{
  if(!ids){parentPort.close();return}
  const again=new Set(repeat),out=[]
  for(const id of ids){
    const e=byId.get(id)
    if(!e){out.push({id,missing:true});continue}
    try{out.push(samplePreset(api,e,{dump,repeat:again.has(id)}))}
    catch(error){out.push({id,kind:e.kind,error:String(error?.stack||error)})}
  }
  parentPort.postMessage(out)
})
parentPort.postMessage({ready:api.effects.map(e=>[e.id,e.kind])})
