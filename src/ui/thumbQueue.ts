interface ThumbnailJob {
  key:string
  e:unknown
  state:unknown
  started:boolean
  visible:Set<HTMLElement>
  targets:Set<HTMLElement>
}

// The same effect can appear in both the rail and a library shelf. An
// off-screen target must not keep an otherwise visible request asleep.
export function createThumbQueue({Observe,kick,stats}){
  const queue=new Set<ThumbnailJob>()
  const byKey=new Map<string,ThumbnailJob>()
  const owns=job=>byKey.get(job.key)===job
  let io=null

  function ensureObserver(){
    if(io||typeof Observe!=='function')return io
    io=new Observe(entries=>{
      let woke=false
      for(const {target,isIntersecting} of entries){
        const job=byKey.get(target.dataset?.thumbKey)
        if(!job||job.started||!job.targets.has(target))continue
        if(isIntersecting){job.visible.add(target);woke=true}
        else job.visible.delete(target)
      }
      if(woke)kick()
    },{threshold:.01})
    return io
  }

  function prune(){
    for(const job of queue){
      for(const node of job.targets){
        if(node.isConnected!==false&&node.dataset?.thumbKey===job.key)continue
        if(node.dataset?.thumbKey===job.key)io?.unobserve?.(node)
        job.targets.delete(node)
        job.visible.delete(node)
      }
      if(!job.targets.size){
        byKey.delete(job.key)
        queue.delete(job)
        stats.dropped++
      }
    }
  }

  function nextJob(){
    prune()
    const job=firstVisible()
    if(!job)return null
    queue.delete(job)
    job.started=true
    for(const node of job.targets)io?.unobserve?.(node)
    return job
  }

  function firstVisible(){
    for(const job of queue)if(job.visible.size)return job
    return null
  }

  function attach(container,key,e,state){
    let job=byKey.get(key)
    if(!job){
      job={key,e,state,targets:new Set(),visible:new Set(),started:false}
      byKey.set(key,job)
      queue.add(job)
    }
    job.targets.add(container)
    if(job.started)return
    if(ensureObserver())io.observe(container)
    else job.visible.add(container)
    kick()
  }

  function detach(container,key){
    const job=byKey.get(key)
    if(!job)return
    job.targets.delete(container)
    job.visible.delete(container)
    if(!job.started&&!job.targets.size){
      byKey.delete(key)
      queue.delete(job)
    }
    if(container.dataset?.thumbKey===key)io?.unobserve?.(container)
  }

  function reset(){
    io?.disconnect?.()
    io=null
    queue.clear()
    byKey.clear()
  }

  return {
    attach,detach,owns,nextJob,firstVisible,reset,
    finish(job){if(owns(job))byKey.delete(job.key)},
    get size(){return queue.size}
  }
}
