import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {studioVisits,counterURL} from '../src/ui/visits.js'
import {createEditorDialogs} from '../src/ui/editorDialogs.js'

const base='https://sunnev.github.io/Eteru-ThreeJS-VFX/'
const ok=count=>({ok:true,json:async()=>({count})})

function fixture({search='',referrer='',fetch}:{search?:string,referrer?:string,fetch?:(url:string,options:RequestInit)=>unknown}={}){
  const calls=[],timers=new Map(),document=Object.assign(new EventTarget(),{referrer,hidden:false})
  const {document:html}=parseHTML('<html><body><div hidden><strong></strong></div><div hidden><strong></strong></div></body></html>')
  let cursor=0
  const baseHost={
    location:new URL(base+search),navigator:{},document,
    setTimeout(run,delay){timers.set(++cursor,{run,delay});return cursor},
    clearTimeout(id){timers.delete(id)},
    async fetch(url,options){
      calls.push({url,options})
      return fetch?fetch(url,options):ok(String(calls.length))
    }
  }
  const host:typeof baseHost & {performance?:{now:()=>number}}=baseHost
  function next(delay){
    assert.equal(timers.size,1)
    const [id,task]=timers.entries().next().value
    assert.equal(task.delay,delay)
    timers.delete(id)
    return task.run()
  }
  function hide(hidden){
    document.hidden=hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }
  return {host,visits:studioVisits(host),panels:html.querySelectorAll('div'),calls,timers,next,hide}
}

test('source labels allow only known campaigns and canonical origins',async()=>{
  for(const [search,referrer,source,origin] of [
    ['','https://t.co/opaque?token=private','x','https://x.com/'],
    ['','https://mobile.twitter.com/user/status/123','x','https://x.com/'],
    ['','https://x.com/post#secret','x','https://x.com/'],
    ['?src=github','https://t.co/shared','x','https://x.com/'],
    ['','https://github.com/account/repo?key=private','github','https://github.com/'],
    ['?src=github&seed=2#doc=private','','github',null],
    ['?utm_source=TWITTER&utm_campaign=private','','x',null],
    ['?src=x&fx=4','','x',null],
    ['?src=untrusted','https://github.com.invalid/private','other',null],
    ['?src=x%26secret','https://notx.com/private','other',null],
    ['?utm_source=secret','malformed','direct-or-unknown',null],
    ['?fx=4#doc=private','','direct-or-unknown',null]
  ]){
    const {host,visits,calls}=fixture({search,referrer})
    host.location.search='?src=changed'
    await Promise.all([visits.record(),visits.record()])
    assert.equal(calls.length,1)
    const url=new URL(calls[0].url)
    assert.equal(url.searchParams.get('p'),'/Eteru-ThreeJS-VFX')
    assert.equal(url.searchParams.get('q'),'utm_campaign=studio&utm_source='+source)
    assert.equal(url.searchParams.get('r'),origin)
    assert.equal(url.searchParams.size,origin?3:2)
    assert.equal(calls[0].options.referrerPolicy,'no-referrer')
    assert.equal(calls[0].options.credentials,'omit')
    assert.doesNotMatch(calls[0].url,/private|token|key=|doc=|secret|seed=|status|opaque|invalid|untrusted/)
  }
})

test('visible Home reads every ten seconds and resumes immediately without new visits',async()=>{
  const {visits,calls,timers,panels:[panel],next,hide}=fixture()
  await visits.record()
  await Promise.all([visits.display(panel),visits.display(panel)])
  assert.equal(panel.textContent,'2')
  await next(10000)
  assert.equal(panel.textContent,'3')
  hide(true)
  assert.equal(timers.size,0)
  await visits.display(panel)
  assert.equal(calls.length,3)
  hide(false)
  await visits.display(panel)
  assert.equal(panel.textContent,'4')
  assert.deepEqual(calls.slice(1).map(c=>c.url),Array(3).fill(counterURL))
  assert(calls.every(c=>c.options.cache==='no-store'))
  visits.stop()
  visits.stop()
  hide(true)
  hide(false)
  assert.equal(calls.length,4)
  assert.equal(timers.size,0)
})

test('a late read cannot overwrite another Home or reactivate a closed timer',async()=>{
  const waiting=[]
  const {visits,calls,timers,panels:[a,b],hide}=fixture({fetch:()=>new Promise(resolve=>waiting.push(resolve))})
  const old=visits.display(a)
  const fresh=visits.display(b)
  assert.equal(calls[0].options.signal.aborted,true)
  waiting[1](ok('54'))
  await fresh
  waiting[0](ok('2'))
  await old
  assert.equal(a.hidden,true)
  assert.equal(b.textContent,'54')
  assert.equal(timers.size,1)
  const late=visits.display(b)
  hide(true)
  assert.equal(calls[2].options.signal.aborted,true)
  waiting[2](ok('17'))
  await late
  assert.equal(b.textContent,'54')
  assert.equal(timers.size,0)
  visits.stop()
})

test('temporary failures retain the previous reading, back off and recover',async()=>{
  const replies=[ok('54'),{ok:false,status:503},ok('<bad>'),ok('55')]
  const {visits,panels:[panel],next,timers}=fixture({fetch:()=>replies.shift()})
  await visits.display(panel)
  await next(10000)
  assert.equal(panel.textContent,'54')
  assert.match(panel.title,/Last known/)
  await next(20000)
  assert.equal(panel.textContent,'54')
  await next(40000)
  assert.equal(panel.textContent,'55')
  assert.match(panel.title,/10 seconds/)
  panel.remove()
  await next(10000)
  assert.equal(timers.size,0)
})

test('network time counts towards the ten second polling period',async()=>{
  let time=0
  const {host,visits,panels:[panel],next}=fixture({fetch:()=>{
    time+=750
    return ok('54')
  }})
  host.performance={now:()=>time}
  await visits.display(panel)
  await next(9250)
  assert.equal(panel.textContent,'54')
  visits.stop()
})

test('a hanging counter read times out, then retries once without overlapping',async()=>{
  let attempt=0
  const {visits,calls,panels:[panel],next,timers}=fixture({fetch:(_url,{signal})=>{
    if(attempt++)return ok('54')
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout'))))
  }})
  const pending=visits.display(panel)
  const shared=visits.display(panel)
  assert.equal(calls.length,1)
  await next(10000)
  await Promise.all([pending,shared])
  assert(panel.hidden)
  await next(20000)
  assert.equal(panel.textContent,'54')
  assert.equal(calls.length,2)
  visits.stop()
  assert.equal(timers.size,0)
})

test('a late response from a fetch adapter that ignores abort cannot replace a newer count',async()=>{
  let release
  const {visits,calls,panels:[panel],next,timers}=fixture({fetch:()=>release?ok('55'):new Promise(r=>{release=r})})
  const first=visits.display(panel)
  await next(10000)
  assert(calls[0].options.signal.aborted)
  assert.equal(timers.size,1)
  await next(20000)
  assert.equal(panel.textContent,'55')
  release(ok('2'))
  await first
  assert.equal(panel.textContent,'55')
  assert.equal(calls.length,2)
  visits.stop()
  assert.equal(timers.size,0)
})

test('closing or replacing Home cancels its request and removes its visibility listener',async t=>{
  const {document,window}=parseHTML('<html><body><aside id="notice"></aside><div id="menu"></div><main></main></body></html>')
  const calls=[]
  const environment={document,location:new URL(base+'?src=github')}
  for(const [key,value] of Object.entries(environment)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  t.mock.method(globalThis,'fetch',(url,options)=>{
    calls.push({url,options})
    return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('closed'))))
  })
  const modal=createEditorDialogs({
    dialog:document.querySelector('main'),curtain:document.body,menu:document.querySelector('#menu'),
    read:()=>({working:false}),sound:{stop(){}},release(){},pic:()=>''
  })
  t.after(modal.visits.stop)
  modal.openWorkspaces()
  assert(document.querySelector('.studioVisits'))
  assert.equal(calls[0].url,counterURL)
  modal.closeModal()
  assert(calls[0].options.signal.aborted)
  document.dispatchEvent(new window.Event('visibilitychange'))
  assert.equal(calls.length,1)
  modal.openWorkspaces()
  modal.showModal('other','Other','icon','')
  assert(calls[1].options.signal.aborted)
  document.dispatchEvent(new window.Event('visibilitychange'))
  assert.equal(calls.length,2)
})
