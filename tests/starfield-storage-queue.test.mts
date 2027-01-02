import assert from 'node:assert/strict'
import test from 'node:test'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'
import {isStale,load,persist} from '../src/starfield/campaign.js'
import {serializeCareer} from '../src/starfield/storageQueue.js'

interface StoreTransaction {
  key?:string
  written?:{value:unknown,key:string}
  store?:string
  mode?:string
  onabort?:()=>void
}


function browser(t,locks,indexedDB?){
  const prior=Object.getOwnPropertyDescriptor(globalThis,'window')
  const value={navigator:{locks},indexedDB}
  Object.defineProperty(globalThis,'window',{value,configurable:true})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'window',prior)
    else delete globalThis.window
  })
  return value
}

function database(){
  const read:{result?:number,onsuccess?:()=>void,onerror?:()=>void}={},baseTx={objectStore:()=>({
    get(key){tx.key=key;return read},
    put(value,key){tx.written={value,key}}
  })},tx:typeof baseTx & StoreTransaction=baseTx
  const baseDb={
    createObjectStore(name){db.store=name},
    transaction(name,mode){tx.store=name;tx.mode=mode;return tx},
    close(){db.closed=true}
  }
  const db:typeof baseDb & {store?:string,closed?:boolean}=baseDb
  const baseRequest={result:db}
  const request:typeof baseRequest & {onupgradeneeded?:()=>void,onsuccess?:()=>void,onblocked?:()=>void}=baseRequest
  const factory={open(){return request}}
  return {factory,request,read,tx,db}
}

test('nonbrowser calls stay synchronous even on Node versions with navigator.locks',()=>{
  assert.equal(serializeCareer(()=>42),42)
  assert.throws(()=>serializeCareer(()=>{throw Error('mutation')}),/mutation/)
})

test('the first lock holds back the next mutation, including a failure after the grant',async t=>{
  const grants=[],order=[]
  const locks={request:(key,options,enter)=>new Promise((resolve,reject)=>{
    grants.push(()=>{enter();reject(Error('late rejection'))})
  })}
  browser(t,locks)
  const one=serializeCareer(()=>{order.push('save');return false})
  const two=serializeCareer(()=>{order.push('reset');return true})
  assert.equal(grants.length,1)
  assert.deepEqual(order,[])
  grants[0]()
  assert.equal(await one,false)
  await Promise.resolve()
  assert.equal(grants.length,2)
  grants[1]()
  assert.equal(await two,true)
  assert.deepEqual(order,['save','reset'])
})

test('a thrown mutation is never retried, and the next request can still run',async t=>{
  const locks={async request(key,options,enter){enter()}}
  browser(t,locks)
  let calls=0
  const first=serializeCareer(()=>{calls++;throw Error('mutation')})
  const second=serializeCareer(()=>++calls)
  await assert.rejects(first,/mutation/)
  assert.equal(await second,2)
})

test('LAN storage mutates inside one readwrite request and never stores a second copy',async t=>{
  const {factory,request,read,tx,db}=database()
  browser(t,null,factory)
  let inside=false,calls=0
  const saved=serializeCareer(()=>{assert.ok(inside);return ++calls})
  request.onupgradeneeded()
  request.onsuccess()
  assert.equal(tx.mode,'readwrite')
  assert.equal(tx.store,db.store)
  assert.equal(tx.key,'career')
  assert.equal(calls,0)
  inside=true
  read.onsuccess()
  inside=false
  tx.onabort()
  assert.equal(await saved,1)
  assert.equal(calls,1)
  assert.ok(db.closed)
})

test('a lagging renderer sees the new revision while a cleared local slot can start over',async t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const disk={raw:null,getItem(){return this.raw},setItem(key,value){this.raw=value}}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:disk})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  const {factory,request,read,tx}=database()
  browser(t,null,factory)
  for(const cleared of [false,true]){
    disk.raw=cleared?null:JSON.stringify({wins:8,revision:8})
    const save=load()
    let attempts=0
    factory.open=()=>{
      queueMicrotask(()=>{
        attempts++
        request.onsuccess()
        read.result=9
        read.onsuccess()
        if(!cleared)disk.raw=JSON.stringify({wins:9,revision:9})
      })
      return request
    }
    assert.equal(await serializeCareer(()=>persist(save)),cleared)
    assert.equal(attempts,2)
    assert.equal(isStale(save),!cleared)
    assert.deepEqual(tx.written,cleared?{value:1,key:'career'}:undefined)
  }
})

test('a failed transaction falls back to Web Locks and finally the local check',async t=>{
  const {factory,request,read,tx}=database()
  let locks=0
  browser(t,{async request(){locks++;throw Error('denied')}},factory)
  let calls=0
  const result=serializeCareer(()=>++calls)
  await Promise.resolve()
  request.onsuccess()
  assert.equal(calls,0)
  read.onerror()
  tx.onabort()
  read.onsuccess()
  assert.equal(await result,1)
  assert.equal(locks,1)
  assert.equal(calls,1)
})

test('blocked upgrades, denied properties and thrown opens preserve the local check',async t=>{
  const {factory,request,db}=database()
  const win=browser(t,null,factory)
  let calls=0
  const change=()=>++calls
  const blocked=serializeCareer(change)
  request.onblocked()
  request.onsuccess()
  assert.ok(db.closed)
  assert.equal(await blocked,1)
  win.indexedDB={open(){throw Error('permission')}}
  assert.equal(await serializeCareer(change),2)
  const denied={get(){throw Error('permission')}}
  Object.defineProperty(win.navigator,'locks',denied)
  Object.defineProperty(win,'indexedDB',denied)
  assert.equal(serializeCareer(change),3)
})

test('a hung grant cannot freeze the queue or repeat the write after timeout',async t=>{
  let expire,late,signal,calls=0
  t.mock.method(globalThis,'setTimeout',callback=>{expire=callback;return 0})
  const locks={request(key,options,enter){
    signal=options.signal
    late=enter
    return new Promise(()=>{})
  }}
  browser(t,locks)
  const result=serializeCareer(()=>++calls)
  expire()
  assert.equal(await result,1)
  assert.ok(signal.aborted)
  late()
  assert.equal(calls,1)
})

async function tab(edge,origin){
  const page=await edge.page({init:null})
  // Import just the simulation modules without starting a renderer.
  await page.goto(origin+'/src/starfield/campaign.js')
  const web=await page.evaluate(`(async()=>{
    document.title='Eteru Starfield Command · Concurrent saves'
    const map=document.createElement('script')
    map.type='importmap'
    map.textContent=JSON.stringify({imports:{three:'/vendor/three.module.min.js'}})
    document.head.append(map)
    window.game=await import('/src/starfield/campaign.js')
    window.gate=(await import('/src/starfield/storageQueue.js')).serializeCareer
    window.slot=()=>JSON.parse(localStorage.getItem(game.storageKey))
    return !!navigator.locks?.request
  })()`)
  assert.equal(web,origin.includes('127.0.0.1'))
  return page
}

async function compete(a,b,revision){
  await a.evaluate(`localStorage.setItem(game.storageKey,JSON.stringify({wins:5,revision:${revision}}))`)
  for(let n=0;n<40&&await b.evaluate('slot()?.revision')!==revision;n++)await wait(5)
  for(const page of [a,b]){
    assert.equal(await page.evaluate('window.career=game.load();slot().revision'),revision)
  }
  const [victory,reset]=await Promise.all([
    a.evaluate('career.wins++;gate(()=>game.persist(career))'),
    b.evaluate('gate(()=>game.resetCareer(career))')
  ])
  assert.equal(Number(victory)+Number(reset),1)
  for(const [page,won] of [[a,victory],[b,reset]]){
    assert.deepEqual(await page.evaluate('[game.isStale(career),slot().revision,slot().wins]'),
      [!won,revision+1,victory?6:0])
  }
}

test('browser: simultaneous victory and reset allow exactly one writer on localhost and LAN HTTP',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:60000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  // A non-loopback origin exercises real insecure-context permissions.
  // Its reserved .test hostname resolves to the same private server.
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??'build','starfield-storage','browser'),
    args:['--host-resolver-rules=MAP starfield-queue.test 127.0.0.1','--no-proxy-server','--disable-gpu']})
  t.after(()=>edge.close())
  for(const origin of [server.origin,server.origin.replace('127.0.0.1','starfield-queue.test')]){
    const a=await tab(edge,origin),b=await tab(edge,origin)
    for(let i=0;i<20;i++)await compete(a,b,2*i)
    const fresh=await b.evaluate(`(async()=>{
      localStorage.removeItem(game.storageKey)
      const current=game.load()
      return [await gate(()=>game.persist(current)),slot().revision,slot().wins]
    })()`)
    assert.deepEqual(fresh,[true,1,0])
    if(origin===server.origin){
      for(const page of [a,b])await page.evaluate("Object.defineProperty(window,'indexedDB',{value:undefined});true")
      for(let i=0;i<3;i++)await compete(a,b,40+2*i)
    }
    for(const page of [a,b]){
      assert.deepEqual(page.errors,[])
      await page.close()
    }
  }
})
