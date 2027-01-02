import {monitor} from './diagnostics.mjs'

// One poller for all local Live clients. Only the newest state matters to
// slow readers, so skip writes while their outgoing buffer is full.
export function liveStream(status,limit=32){
  const report=monitor('Read stream')
  const clients=new Map()
  // Readers return a new snapshot when state changes. A single shared
  // encoding avoids serializing the same large Live project on every tick.
  let timer,ping,busy=false,previous,text,version=0,generation=0
  async function push(){
    if(busy)return
    const session=generation
    busy=true
    try{
      const value=status()
      const next=value?.then?await value:value
      if(session!==generation||!clients.size)return
      if(!text||previous!==next){
        const encoded=JSON.stringify(next??{state:'idle'})
        if(text!==encoded){text=encoded;version++}
        previous=next
      }
      for(const [client,last] of clients){
        if(version===last||client.writableNeedDrain)continue
        client.write('event: live\ndata: '+text+'\n\n')
        if(clients.has(client))clients.set(client,version)
      }
      report()
    }catch(error){
      if(session===generation)report(error)
    }finally{if(session===generation)busy=false}
  }
  return function subscribe(res){
    if(clients.size>=limit)return res.writeHead(503,{'Retry-After':'5'}).end('Too many Live clients')
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'})
    clients.set(res,null)
    res.once('close',()=>{
      clients.delete(res)
      if(!clients.size){
        clearInterval(timer);clearInterval(ping)
        previous=text=undefined
        generation++
        busy=false
      }
    })
    if(clients.size===1){
      timer=setInterval(push,120)
      ping=setInterval(()=>{
        for(const client of clients.keys())if(!client.writableNeedDrain)client.write(': ping\n\n')
      },15000)
    }
    push()
  }
}

export function acceptsLoopback({host,origin}:{host?:string,origin?:string}){
  const local=/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i
  if(!host||!local.test(host))return false
  if(origin===undefined)return true
  return /^https?:\/\//i.test(origin)&&local.test(origin.slice(origin.indexOf('//')+2))
}
