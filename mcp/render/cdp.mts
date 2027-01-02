// Minimal Chrome DevTools Protocol client over Node's global WebSocket.
export async function connect(url,{timeout=15000,commandTimeout=+process.env.VFX_RENDER_TIMEOUT||120000}={}){
  if(typeof WebSocket!=='function')throw Error('Previews and baked exports need Node.js 22 or later (global WebSocket).')
  const ws=new WebSocket(url)
  const pending=new Map()
  const listeners=new Set<(message:{method:string,sessionId?:string,params?:object})=>void>()
  const waiting=new Set<(error:Error)=>void>()
  let next=1,closed=false

  function finish(id,error,result?){
    const call=pending.get(id)
    if(!call)return
    clearTimeout(call.timer)
    pending.delete(id)
    if(error)call.reject(error)
    else call.resolve(result)
  }
  function close(error=Error('CDP connection closed')){
    if(closed)return
    closed=true
    for(const id of pending.keys())finish(id,error)
    for(const cancel of waiting)cancel(error)
    listeners.clear()
    ws.close()
  }
  await new Promise<void>((resolve,reject)=>{
    const fail=message=>{
      clearTimeout(timer)
      const error=Error(message)
      reject(error)
      close(error)
    }
    const timer=setTimeout(()=>fail('CDP connection timed out'),timeout)
    ws.onerror=()=>fail('CDP connection failed: '+url)
    ws.onclose=()=>fail('CDP connection closed')
    ws.onopen=()=>{clearTimeout(timer);resolve()}
  })
  if(closed)throw Error('CDP connection closed during handshake')
  ws.onerror=()=>close(Error('CDP connection failed'))
  ws.onclose=()=>close()
  ws.onmessage=event=>{
    if(closed)return
    let message
    try{
      message=JSON.parse(typeof event.data==='string'?event.data:Buffer.from(event.data).toString('utf8'))
    }catch(cause){close(Error('Malformed CDP response',{cause}));return}
    if(!message||typeof message!=='object'||Array.isArray(message)){
      close(Error('Invalid CDP message'))
      return
    }
    if(message.id!==undefined){
      const call=pending.get(message.id)
      if(!call)return
      const error=message.error&&Object.assign(Error(call.method+': '+message.error.message),{data:message.error})
      finish(message.id,error,message.result)
    }else for(const listener of listeners)listener(message)
  }
  return {
    async send(method,params={},sessionId?,limit=commandTimeout):Promise<Record<string,unknown>>{
      if(closed)throw Error('CDP connection closed')
      const id=next++
      const payload=JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})
      return new Promise((resolve,reject)=>{
        // A timed-out evaluation can still mutate the page. Retire this session.
        const timer=setTimeout(()=>close(Error('CDP '+method+' timed out')),limit)
        pending.set(id,{resolve,reject,method,timer})
        try{ws.send(payload)}catch(error){close(error)}
      })
    },
    waitFor(method,sessionId,{signal,timeout=commandTimeout}:{signal?:AbortSignal,timeout?:number}={}){
      return new Promise((resolve,reject)=>{
        if(closed)throw Error('CDP connection closed')
        signal?.throwIfAborted()
        const done=(error,params?)=>{
          clearTimeout(timer)
          signal?.removeEventListener('abort',abort)
          listeners.delete(receive)
          waiting.delete(done)
          if(error)reject(error)
          else resolve(params)
        }
        const abort=()=>done(signal.reason??Error('CDP wait aborted'))
        const receive=message=>{
          if(message.sessionId===sessionId&&message.method===method)done(null,message.params)
        }
        const timer=setTimeout(()=>done(Error('Timed out waiting for '+method)),timeout)
        waiting.add(done)
        listeners.add(receive)
        signal?.addEventListener('abort',abort,{once:true})
      })
    },
    on(listener){if(!closed)listeners.add(listener);return ()=>listeners.delete(listener)},
    get closed(){return closed},
    close:()=>close()
  }
}
