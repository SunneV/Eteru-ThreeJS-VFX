import {availableParallelism} from 'node:os'
import {Worker} from 'node:worker_threads'

// Each worker announces the same catalog, processes a bounded batch at a
// time and closes its port on {}. Never accept a partially sampled catalog.
export async function presetPool<Ready=number[]>(url,workerData,{
  workers=Math.max(1,availableParallelism()-2),batch,select,request=ids=>({ids}),onProgress,timeout=180000
}:{
  workers?:number,batch:number,select:(ready:Ready)=>Iterable<number>,request?:(ids:number[])=>object,
  onProgress?:(finished:number,total:number)=>void, timeout?:number
}){
  if(!Number.isSafeInteger(workers)||workers<1)throw Error('Invalid worker count')
  if(!Number.isSafeInteger(batch)||batch<1)throw Error('Invalid preset batch size')
  const pool=[],results=new Map()
  let queue,cursor=0
  function start(){
    return new Promise<void>((resolve,reject)=>{
      const worker=new Worker(url,{workerData})
      pool.push(worker)
      let closing=false,started=false,assigned=null
      const timer=setTimeout(()=>reject(Error('Preset worker stalled')),timeout)
      worker.on('error',reject)
      worker.on('exit',code=>{
        clearTimeout(timer)
        if(code===0&&closing)resolve()
        else reject(Error('Preset worker stopped before completion (exit '+code+')'))
      })
      worker.on('message',message=>{
        try{
          timer.refresh()
          if(!started&&message.ready){
            started=true
            queue??=[...new Set(select(message.ready))]
          }
          else{
            if(!assigned||!Array.isArray(message)||message.length!==assigned.length||
                message.some((row,i)=>row.id!==assigned[i]))throw Error('Unexpected preset batch')
            for(const row of message)results.set(row.id,row)
            assigned=null
            onProgress?.(results.size,queue.length)
          }
          if(cursor===queue.length){
            closing=true
            worker.postMessage({})
            return
          }
          const end=Math.min(cursor+batch,queue.length)
          const chunk=queue.slice(cursor,end)
          cursor=end
          assigned=chunk
          worker.postMessage(request(chunk))
        }catch(error){reject(error)}
      })
    })
  }
  try{
    await Promise.all(Array.from({length:workers},start))
    if(results.size!==queue.length||queue.some(id=>!results.has(id)))throw Error('Incomplete preset results')
    return results
  }catch(error){
    await Promise.allSettled(pool.map(worker=>worker.terminate()))
    throw error
  }
}
