import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {openWorkspace} from '../mcp/workspace.mjs'
import {connect} from '../mcp/render/cdp.mjs'
import {decodeFrame,renderQueue} from '../mcp/render/browser.mjs'
import {browserPid,closeBrowser,removePrivateProfile,terminateBrowser} from '../mcp/render/browserProcess.mjs'
import {openPage,serve} from '../scripts/cdp.mjs'
import {acceptsLoopback,liveStream} from '../mcp/liveStream.mjs'

test('capture decoding preserves distinct plain RGBA views and rejects partial frames',()=>{
  const raw=Uint8Array.of(0,1,128,255,190,53,33,194)
  const value=Buffer.from(raw).toString('base64')
  const first=decodeFrame(value,2,1)
  assert.deepEqual(first,{width:2,height:1,data:raw})
  const second=decodeFrame(value,2,1)
  second.data.fill(0)
  assert.deepEqual(first.data,raw)
  assert.throws(()=>decodeFrame(value,3,1),/Incomplete RGBA frame/)
})

test('a relaunched browser is tracked separately from the launcher and renderer',async()=>{
  const query=id=>browserPid({async send(method){
    assert.equal(method,'SystemInfo.getProcessInfo')
    return {processInfo:[{type:'renderer',id:88},{type:'browser',id}]}
  }})
  assert.equal(await query(42),42)
  for(const id of [null,undefined,process.pid,-1,0,1,'42',1.25])assert.equal(await query(id),undefined)
  const events=[]
  const child={pid:42,exitCode:null,signalCode:null,kill(){events.push('kill');this.signalCode='SIGTERM';return true}}
  const cdp={async send(method){events.push(method);child.exitCode=0},close(){events.push('close')}}
  await closeBrowser({child,cdp,pid:child.pid},assert.fail)
  assert.deepEqual(events,['Browser.close','close'])
  child.exitCode=null
  terminateBrowser({child,pid:child.pid},assert.fail)
  terminateBrowser({child,pid:child.pid},assert.fail)
  assert.equal(events.filter(x=>x==='kill').length,1)
})

test('a disconnected browser can be closed through its own private endpoint only',async t=>{
  const endpoint='ws://127.0.0.1:8080/devtools/browser/original'
  const child={pid:42,exitCode:0,signalCode:null,kill:()=>assert.fail('an exited process must never receive signals')}
  const messages=[],logs=[],probes=[]
  const original=globalThis.WebSocket,kill=process.kill
  t.after(()=>{globalThis.WebSocket=original;process.kill=kill})
  let browser=77
  process.kill=(pid,signal)=>{
    probes.push([pid,signal])
    throw Object.assign(Error('no longer running'),{code:'ESRCH'})
  }
  Object.assign(globalThis,{WebSocket:class{
    declare onopen:()=>void
    declare onmessage:(event:{data:string})=>void
    constructor(url){
      assert.equal(url,endpoint)
      queueMicrotask(()=>this.onopen())
    }
    send(payload){
      const {id,method}=JSON.parse(payload)
      messages.push(method)
      const result={processInfo:[{type:'browser',id:browser}]}
      this.onmessage({data:JSON.stringify({id,result})})
    }
    close(){messages.push('close')}
  }})
  const session={child,cdp:{closed:true},pid:77,endpoint}
  const log=line=>logs.push(line)
  assert.equal(await closeBrowser(session,log),true)
  assert.deepEqual(messages,['SystemInfo.getProcessInfo','Browser.close','close'])
  assert.deepEqual(logs,[])
  messages.length=0
  browser=88
  await closeBrowser(session,log)
  assert.deepEqual(messages,['SystemInfo.getProcessInfo','close'])
  assert.match(logs[0],/identity/)
  terminateBrowser(session,assert.fail)
  assert.ok(probes.length>0&&probes.every(([pid,signal])=>pid===77&&signal===0))
  assert.equal(await closeBrowser({child},log),false)
  assert.match(logs.at(-1),/leaving the private profile/)
})

test('a closing private profile retries a locked database and reports permanent errors',async()=>{
  const calls=[],warnings=[]
  const remove=async(dir,options)=>{
    calls.push(dir)
    assert.deepEqual(options,{recursive:true,force:true})
    if(calls.length===1)throw Object.assign(Error('Database locked'),{code:'EBUSY'})
  }
  assert.equal(await removePrivateProfile('temporary',assert.fail,remove),true)
  assert.deepEqual(calls,['temporary','temporary'])
  const fail=async()=>{throw Object.assign(Error('Unexpected path'),{code:'EINVAL'})}
  assert.equal(await removePrivateProfile('temporary',line=>warnings.push(line),fail),false)
  assert.equal(warnings.length,1)
  assert.match(warnings[0],/EINVAL/)
})

test('failed page initialization releases targets and listeners before retrying',async()=>{
  for(const fail of ['Target.attachToTarget','Page.enable','Page.addScriptToEvaluateOnNewDocument',null]){
    let active=0,closed=0
    const cdp={
      on(){active++;let subscribed=true;return ()=>{if(subscribed)active--;subscribed=false}},
      async send(method,params){
        if(method===fail)throw Error('setup failed')
        if(method==='Target.createTarget')return {targetId:'owned'}
        if(method==='Target.attachToTarget')return {sessionId:'session'}
        if(method==='Target.closeTarget'){assert.equal(params.targetId,'owned');closed++}
      }
    }
    if(fail)await assert.rejects(openPage(cdp),/setup failed/)
    else{
      const page=await openPage(cdp)
      assert.equal(active,1)
      await Promise.all([page.close(),page.close()])
    }
    assert.equal(active,0)
    assert.equal(closed,1)
  }
})

async function link(t,open=true){
  const original=globalThis.WebSocket
  t.after(()=>{globalThis.WebSocket=original})
  let socket
  Object.assign(globalThis,{WebSocket:class{
    declare closed:boolean
    declare onmessage:(event:{data:string})=>void
    constructor(){socket=this}
    sent=[]
    send(text){this.sent.push(JSON.parse(text))}
    close(){this.closed=true}
    reply(data){this.onmessage({data})}
  }})
  const promise=connect('ws://localhost',{timeout:30,commandTimeout:40})
  if(!open){
    await assert.rejects(promise,/connection timed out/)
    assert.equal(socket.closed,true)
    return
  }
  socket.onopen()
  const cdp=await promise
  t.after(()=>cdp.close())
  return {socket,cdp}
}
test('CDP closes a stalled handshake',async t=>{await link(t,false)})
test('CDP rejects a socket that closes before the handshake settles',async t=>{
  const original=globalThis.WebSocket
  t.after(()=>{globalThis.WebSocket=original})
  let socket
  Object.assign(globalThis,{WebSocket:class{
    constructor(){socket=this}
    close(){}
  }})
  const opening=connect('ws://localhost')
  socket.onopen()
  socket.onclose()
  await assert.rejects(opening,/closed during handshake/)
})
test('CDP settles each response once, in any order, and removes event listeners',async t=>{
  const {socket,cdp}=await link(t)
  const messages=[],off=cdp.on(m=>messages.push(m.method))
  const first=cdp.send('Page.enable',{},'abc'),second=cdp.send('Runtime.enable')
  assert.equal(socket.sent[0].sessionId,'abc')
  socket.reply('{"id":2,"result":{"v":1}}')
  socket.reply('{"method":"event"}')
  off()
  socket.reply('{"method":"other"}')
  socket.reply('{"id":2,"result":{}}')
  socket.reply('{"id":1,"error":{"message":"aborted"}}')
  await assert.rejects(first,/Page.enable: aborted/)
  assert.deepEqual(await second,{v:1})
  assert.deepEqual(messages,['event'])
  assert.equal(cdp.closed,false)
})
for(const [mode,pattern] of [['invalid',/Malformed/],['timeout',/timed out/],['disconnect',/closed/]] as const){
  test('CDP rejects outstanding and future requests after '+mode,async t=>{
    const {socket,cdp}=await link(t)
    const requests=[cdp.send('A'),cdp.send('B')].map(p=>assert.rejects(p,pattern))
    if(mode==='invalid')socket.reply('{')
    if(mode==='disconnect')socket.onclose()
    await Promise.all(requests)
    assert.equal(socket.closed,true)
    await assert.rejects(cdp.send('C'),/closed/)
  })
}

test('CDP waits are session-specific and end on abort, timeout or disconnect',async t=>{
  const {socket,cdp}=await link(t)
  const event=cdp.waitFor('load','b')
  socket.reply('{"method":"load","sessionId":"a","params":{"i":1}}')
  socket.reply('{"method":"load","sessionId":"b","params":{"i":2}}')
  assert.deepEqual(await event,{i:2})
  const ctrl=new AbortController()
  const aborted=cdp.waitFor('load','a',{signal:ctrl.signal})
  ctrl.abort()
  await assert.rejects(aborted,/aborted/i)
  await assert.rejects(cdp.waitFor('bad','a',{timeout:1}),/Timed out/)
  const stopped=cdp.waitFor('load','b')
  socket.onclose()
  await assert.rejects(stopped,/closed/)
})

test('concurrent saves cannot share a partial file and broken drafts stay diagnosable',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'vfx-drafts-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const logs=[]
  const ws=await openWorkspace(dir,{publishSaves:false,log:(...args)=>logs.push(args)})
  const drafts=Array.from({length:8},(_,i)=>({level:'effect',name:'Draft '+i,seed:i,data:String(i).repeat(10000)}))
  const second=await openWorkspace(dir,{publishSaves:false})
  await Promise.all(drafts.map((d,i)=>(i%2?second:ws).saveDraft('same',d)))
  const saved=await ws.loadDraft('same')
  assert.deepEqual(saved,drafts.at(-1))
  assert.deepEqual(await readdir(path.join(dir,'drafts')),['same.vfx.json'])
  await writeFile(path.join(dir,'drafts','incomplete.vfx.json'),'{')
  assert.equal((await ws.listDrafts()).length,1)
  assert.match(logs[0].join(' '),/incomplete/)
  await assert.rejects(ws.loadDraft('draft:incomplete'),/Invalid JSON/)
})

test('the renderer isolates console errors between sequential jobs',async()=>{
  const queue=renderQueue(async()=>({cdp:{closed:false},errors:[]}),async()=>{})
  await queue.run(s=>s.errors.push('shader validation'))
  await queue.run(s=>assert.deepEqual(s.errors,[]))
  await queue.close()
})
test('the renderer bounds its queue, retires failed sessions and drains before closing',async()=>{
  let generation=0
  const stopped=[]
  const queue=renderQueue(async()=>({cdp:{closed:false},errors:[],id:++generation}),async s=>stopped.push(s.id),2)
  const first=queue.run(()=>{throw Error('render failed')})
  const next=queue.run(s=>s.id)
  await assert.rejects(queue.run(()=>1),/queue full/)
  await assert.rejects(first,/render failed/)
  assert.equal(await next,2)
  const final=queue.run(s=>s.id)
  const shutdown=queue.close()
  await assert.rejects(queue.run(()=>0),/closing/)
  assert.equal(await final,2)
  await shutdown
  assert.deepEqual(stopped,[1,2])
  assert.equal(queue.started,false)
})
test('renderer retries only on a new request and replaces a disconnected idle page',async()=>{
  let n=0
  const q=renderQueue(async()=>{
    if(++n===1)throw Error('launch failed')
    return {cdp:{closed:false},errors:[],id:n}
  },async()=>{})
  await assert.rejects(q.run(()=>0),/launch failed/)
  await q.run(s=>{s.cdp.closed=true})
  assert.equal(await q.run(s=>s.id),3)
  await q.close()
})

test('HTTP accepts local hosts and origins only',()=>{
  for(const host of ['127.0.0.1:8500','localhost','[::1]:3000']){
    assert.ok(acceptsLoopback({host}))
    assert.ok(acceptsLoopback({host,origin:'http://'+host}))
    assert.ok(!acceptsLoopback({host,origin:'http://localhost.example'}))
  }
  for(const host of [undefined,'remote','127.0.0.1.example','localhost:80@other'])assert.ok(!acceptsLoopback({host}))
})
test('Live limits open streams and frees their slots on disconnect',t=>{
  class Client extends EventEmitter{
    declare code:number
    writes=[]
    writeHead(code){this.code=code;return this}
    write(s){this.writes.push(s)}
    end(){}
  }
  const subscribe=liveStream(()=>({state:'working'}),2)
  const [a,b,c]=[new Client(),new Client(),new Client()]
  t.after(()=>{for(const x of [a,b,c])x.emit('close')})
  subscribe(a)
  subscribe(b)
  subscribe(c)
  assert.equal(c.code,503)
  assert.equal(a.writes.length,1)
  assert.match(a.writes[0],/event: live\ndata: .*working/)
  a.emit('close')
  subscribe(c)
  assert.equal(c.code,200)
})


test('Live coalesces pending reads and writes only the latest state after backpressure',async t=>{
  class Client extends EventEmitter{
    declare writableNeedDrain:boolean
    writes=[]
    writeHead(){}
    write(text){this.writes.push(text)}
  }
  let reads=0,resolve
  const snapshot=new Promise(ready=>{resolve=ready})
  const subscribe=liveStream(()=>++reads===1?snapshot:{state:'ready'})
  const clients=[new Client(),new Client(),new Client()]
  t.after(()=>clients.forEach(client=>client.emit('close')))
  const [a,b,c]=clients
  b.writableNeedDrain=true
  subscribe(a);subscribe(b)
  assert.equal(reads,1)
  resolve({state:'working'})
  await snapshot
  assert.match(a.writes[0],/working/)
  assert.equal(b.writes.length,0)
  b.writableNeedDrain=false
  subscribe(c)
  assert.equal(b.writes.length,1)
  assert.match(b.writes[0],/ready/)
  assert.deepEqual(b.writes,c.writes)
})


test('a pending read cannot reach the first client in a new Live session',async t=>{
  class Client extends EventEmitter{
    writes=[]
    writeHead(){}
    write(data){this.writes.push(data)}
  }
  const reads=[]
  const subscribe=liveStream(()=>new Promise(resolve=>reads.push(resolve)))
  const a=new Client(),b=new Client()
  t.after(()=>{a.emit('close');b.emit('close')})
  subscribe(a)
  a.emit('close')
  subscribe(b)
  assert.equal(reads.length,2)
  reads[1]({state:'new'})
  reads[0]({state:'outdated'})
  await Promise.resolve()
  assert.equal(a.writes.length,0)
  assert.equal(b.writes.length,1)
  assert.match(b.writes[0],/new/)
})

test('workspace handles serialize Live history and keep the last successful projection',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'vfx-log-'))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:3}))
  const a=await openWorkspace(dir),b=await openWorkspace(dir)
  const entries=Array.from({length:12},(_,id)=>({state:'ready',id}))
  await Promise.all(entries.map((entry,i)=>(i%2?a:b).setLiveStatus(entry)))
  const log=JSON.parse(await readFile(a.liveFile,'utf8'))
  assert.deepEqual(log.history.map(row=>row.id),entries.map(row=>row.id).reverse())
  await writeFile(a.liveFile,'{')
  await assert.rejects(a.setLiveStatus({state:'failed',id:99}),SyntaxError)
  assert.equal(a.getLiveStatus().id,11)
  await writeFile(a.liveFile,'{}')
  await a.setLiveStatus({state:'ready',id:12})
  assert.equal(a.getLiveStatus().id,12)
})

test('the development server publishes complete Live snapshots to concurrent subscribers', {timeout:30000},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'vfx-dev-live-'))
  t.after(async()=>{
    await rm(dir,{recursive:true,force:true,maxRetries:3})
  })
  const server=await serve({workspace:dir})
  const url=server.origin+'/__eteru_vfx/live'
  const controller=new AbortController()
  t.after(()=>{controller.abort();server.close()})
  const signal=controller.signal
  const post=body=>fetch(url,{method:'POST',body,signal})
  assert.equal((await fetch(server.origin+'/%ZZ',{signal})).status,400)
  assert.equal((await post(' '.repeat(1048577))).status,413)
  assert.equal((await post('{')).status,400)
  const stream=async()=>{
    const response=await fetch(url,{signal})
    assert.equal(response.status,200)
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer=''
    return async()=>{
      for(;;){
        const index=buffer.indexOf('\n\n')
        if(index>=0){
          const message=buffer.slice(0,index)
          buffer=buffer.slice(index+2)
          if(message.startsWith('event: live\n'))return JSON.parse(message.split('data: ')[1])
        }else{
          const {value,done}=await reader.read()
          assert.equal(done,false)
          buffer+=value
        }
      }
    }
  }
  const clients=await Promise.all([stream(),stream()])
  for(const next of clients)assert.equal((await next()).state,'idle')
  const results=await Promise.all(Array.from({length:8},(_,id)=>post(JSON.stringify({id,state:'cooking'}))))
  for(const [id,res] of results.entries()){
    assert.equal(res.status,200)
    assert.equal((await res.json()).id,id)
  }
  const final=await (await post(JSON.stringify({state:'ready',label:'One\ntwo',updatedAt:123}))).json()
  for(const next of clients){
    let value
    do{value=await next()}while(value.state==='cooking')
    assert.deepEqual(value,final)
  }
  assert.deepEqual(await (await fetch(url+'/latest',{signal})).json(),final)
  assert.deepEqual(await readdir(dir),['.live.json'])
})
