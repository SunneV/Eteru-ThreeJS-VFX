import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildTimeWarp} from '../src/core/warpClock.js'
import {buildCompWarp} from '../src/core/compose.js'
import {layerPlayback} from '../src/core/layerPlayback.js'
import {compileScene} from '../src/core/scene.js'
import {instanceBands} from '../src/core/geometry/instanceBands.js'
import {simplifyStroke} from '../src/core/creativeMotion.js'
import {createIndexClient} from '../src/catalog/indexClient.js'
import {createSearchIndex} from '../src/catalog/search.js'
import {presetPool} from '../scripts/presetPool.mjs'

test('adding or removing a search term can select a different item in the same family',()=>{
  const items=['fire ash','fire bolt','fi ir re bolt','fire bow','frost bolt','fire barrier']
    .map((name,i)=>({name,id:i+1,family:i<2?'a':i<4?'b':'c'}))
  const index=createSearchIndex(items,{getTaxonomy:e=>e,getText:e=>e.name})
  const ids=query=>index.search({query}).map(e=>e.id)
  assert.deepEqual(ids('fire'),[1,4,6])
  assert.deepEqual(ids('fire b'),[2,4,6])
  assert.deepEqual(ids('fire bo'),[2,4])
  assert.deepEqual(ids('fire bolt'),[2])
  assert.deepEqual(ids('fire'),[1,4,6])
  assert.deepEqual(ids('frost bolt'),[5])
  assert.deepEqual(ids('bolt fire'),[2])
  assert.deepEqual(ids('fire ba'),[6])
  assert.deepEqual(ids('fire ash'),[1])
})

test('overlapping warps keep the first interval and seek left on exact cuts',()=>{
  const warps=[
    {at:[.25,.875],rate:2,label:'late'},
    {at:[.125,.75],rate:.5,label:'first'},
    {at:[.125,.375],rate:4,label:'nested'},
    {at:[0,.125],rate:.25,label:'muted',mute:true}
  ]
  const base=structuredClone(warps)
  const scene=buildTimeWarp(warps,8)
  const layers=buildCompWarp(warps,8)
  assert.deepEqual(scene.segments.map(s=>s.label),['muted','first','first','first','late',undefined])
  for(const [t,elapsed,rate] of [[8,6.5,1],[9,7.5,1],[6,3.5,.5],[1,1,1],[7,5.5,2],[-1,0,1],[4,2.5,.5]]){
    assert.equal(layers.displayToSim(t),elapsed)
    assert.equal(layers.rateAt(t),rate)
  }
  assert.equal(scene.rateAt(1),.25)
  assert.equal(scene.simDuration,5.75)
  assert.equal(buildCompWarp([],8).displayToSim(10),10)
  assert.deepEqual(warps,base)
})

test('adding and removing a warp during preview changes only the draft clock',()=>{
  const layer={as:'light'}
  const baseDoc={layers:[layer]},doc:typeof baseDoc & {timeWarp?:unknown[]}=baseDoc,node=new T.Group()
  const first={index:0,offset:[0,0,0],rotationOffset:[0,0,0],scaleMul:1,intensityMul:1,delayNorm:0}
  const clone={spec:first,node,child:{duration:2,update(){}}}
  const baseItem={as:layer.as,index:0,holder:new T.Group(),clones:[clone]}
  const item:typeof baseItem & {u?:number}=baseItem
  const fx=layerPlayback(doc,{},{entries:[item],anchors:{},duration:2,repeat:false})
  const slow=[{at:[0,1],rate:.5}]
  for(const [timeWarp,u] of [[slow,.25],[[],.5],[slow,.25],[undefined,.5]]){
    assert.ok(fx.previewLayers(doc.layers,{timeWarp}))
    fx.update(1)
    assert.equal(item.u,u)
  }
  assert.equal(doc.timeWarp,undefined)
})

test('links keep authored priority with chronological events for each source',()=>{
  const effect={level:'effect',duration:1,events:[
    {type:'contact',at:.8},{type:'launch',at:.1},{type:'contact',at:.2}
  ]}
  const schedule=compileScene({duration:2,actors:[{as:'source',effect},{as:'target'}],links:[
    {on:'source.contact',do:'target.react',spawn:{effect,at:'$event.point'}},
    {on:'source.launch',do:'target.hold'},{on:'absent.contact',do:'target.hold'},
    {on:'source.contact',do:'target.spark'}
  ]})
  assert.deepEqual(schedule.linksFired.map(e=>[e.linkIndex,e.t]),[[0,.4],[0,1.6],[1,.2],[3,.4],[3,1.6]])
  assert.deepEqual(schedule.linkSpawns.map(v=>v.id),['0_0','0_1'])
  assert.deepEqual(schedule.actors[1].actionsScheduled.map(e=>e.action),['react','react','hold','spark','spark'])
})

test('odd instance bands keep ties stable and copy packed attributes in original row order',()=>{
  const g=new T.InstancedBufferGeometry()
  g.instanceCount=5
  g.setAttribute('rank',new T.InstancedBufferAttribute(new Float32Array([3,1,1,1,2]),1))
  g.setAttribute('pair',new T.InstancedBufferAttribute(new Uint8Array([0,5,1,6,2,7,3,8,4,9]),2,true))
  const mesh=new T.Mesh(g,new T.ShaderMaterial()),group=new T.Group()
  group.add(mesh)
  instanceBands(mesh,'rank','bottom','top')
  assert.deepEqual(group.children.map((o:RenderNode)=>o.geometry.instanceCount),[2,3])
  assert.deepEqual(group.children.map((o:RenderNode)=>Array.from(o.geometry.getAttribute('pair').array)),[[1,6,2,7],[0,5,3,8,4,9]])
  for(const node of group.children){
    assert.equal((node as RenderNode).geometry.getAttribute('pair').normalized,true)
    ;(node as RenderNode).geometry.dispose()
    ;(node as RenderNode).material.dispose()
  }
})

test('closed paths preserve the earliest corner when deviations repeat at the knot cap',()=>{
  const path=Array.from({length:65},(_,i)=>[[0,0,0],[1,1,1],[0,0,0],[-1,-1,-1]][i%4])
  const knots=simplifyStroke(path)
  assert.equal(knots.length,16)
  assert.deepEqual(knots,[path[0],...Array.from({length:14},(_,i)=>path[1+i*2]),path.at(-1)])
  assert.deepEqual(simplifyStroke([[0,0,0],[1,.5,0],[2,0,0]],.5),[[0,0,0],[2,0,0]])
})

test('multi-term search intersects delta lists across shards, tolerates duplicates and retries failures',async()=>{
  const dict=Object.fromEntries(['kind','type','role','archetype','element','scale','playback','collection'].map(k=>[k,[k]]))
  const manifest={total:10,dict,shardSize:5,buckets:1,shards:[{file:'a'},{file:'b'}]}
  const index={red:[0,1,1,1,4,2],light:[0,3,2,2,1,1],warm:[0,2,1,6]}
  const snapshot=structuredClone(index)
  const calls=new Map()
  const client=createIndexClient({fetchJson:async key=>{
    const n=calls.get(key)??0
    calls.set(key,n+1)
    if(!n&&key!=='b')throw Error('retry '+key)
    if(key==='manifest.json')return manifest
    if(key.startsWith('buckets/'))return index
    return Array.from({length:5},(_,i)=>[i+(key==='a'?100:105)])
  }})
  const query=()=>client.search('light red warm RED')
  for(const fail of [/retry manifest/,/retry buckets/,/retry a/])await assert.rejects(query,fail)
  const result=await query()
  assert.deepEqual(result.items.map(v=>v.id),[100,103,109])
  const page=await client.search('warm red light',{offset:1,limit:1})
  assert.equal(page.total,3)
  assert.deepEqual(page.items.map(v=>v.id),[103])
  assert.deepEqual(await client.search('light missing'),{total:0,items:[]})
  assert.equal((await client.search('red')).total,6)
  assert.deepEqual(index,snapshot)
  assert.equal(calls.get('buckets/b00.json'),2)
})

const worker=src=>new URL('data:text/javascript,'+encodeURIComponent(
  'import {parentPort as port} from "node:worker_threads";'+src))
const options={workers:2,batch:2,select:ids=>ids}
test('preset workers report total including in-flight jobs and reject partial runs',async()=>{
  const progress=[]
  const complete=worker('port.on("message",m=>m.ids?port.postMessage(m.ids.map(id=>({id}))):port.close());port.postMessage({ready:[1,2,3,4,5]})')
  const rows=await presetPool(complete,{},{...options,onProgress:(done,total)=>progress.push([done,total])})
  assert.equal(rows.size,5)
  assert.ok(progress.every(([,total])=>total===5))
  assert.deepEqual(progress.at(-1),[5,5])
  await assert.rejects(presetPool(worker('port.close()'),{},options),/stopped before completion/)
  await assert.rejects(presetPool(complete,{},{...options,onProgress(){throw Error('stop')}}),/stop/)
  await assert.rejects(presetPool(complete,{},{...options,workers:0}),/Invalid worker count/)
  const malformed=worker('port.on("message",()=>port.postMessage([{id:1},{id:1}]));port.postMessage({ready:[1,2]})')
  await assert.rejects(presetPool(malformed,{},{...options,workers:1}),/Unexpected preset batch/)
  const stalled=worker('port.on("message",()=>{})')
  await assert.rejects(presetPool(stalled,{},{...options,workers:1,timeout:80}),/stalled/)
})
