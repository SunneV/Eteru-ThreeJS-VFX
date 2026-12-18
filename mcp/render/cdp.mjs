// Minimal Chrome DevTools Protocol client over Node's global WebSocket.
export async function connect(url,{timeout=15000}={}){
  if(typeof WebSocket!=='function')throw Error('Previews and baked exports need Node.js 22 or later (global WebSocket).')
  const ws=new WebSocket(url)
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('CDP connection timed out')),timeout)
    ws.onopen=()=>{clearTimeout(timer);resolve()}
    ws.onerror=()=>{clearTimeout(timer);reject(Error('CDP connection failed: '+url))}
  })
  let next=1,closed=false
  const pending=new Map(),listeners=new Set()
  ws.onmessage=event=>{
    const message=JSON.parse(typeof event.data==='string'?event.data:Buffer.from(event.data).toString('utf8'))
    if(message.id){
      const call=pending.get(message.id)
      if(!call)return
      pending.delete(message.id)
      if(message.error)call.reject(Object.assign(Error(call.method+': '+message.error.message),{data:message.error}))
      else call.resolve(message.result)
    }else for(const listener of listeners)listener(message)
  }
  ws.onclose=()=>{
    closed=true
    for(const call of pending.values())call.reject(Error('CDP connection closed'))
    pending.clear()
  }
  return {
    send(method,params={},sessionId){
      if(closed)return Promise.reject(Error('CDP connection closed'))
      const id=next++
      ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}))
      return new Promise((resolve,reject)=>pending.set(id,{resolve,reject,method}))
    },
    on(listener){listeners.add(listener);return ()=>listeners.delete(listener)},
    get closed(){return closed},
    close(){if(!closed)ws.close()}
  }
}
