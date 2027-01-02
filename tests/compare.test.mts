import test from 'node:test'
import assert from 'node:assert/strict'
import {blackFrame,comparison,comparePixels} from '../mcp/compare.mjs'
import {generateShader} from '../mcp/shader.mjs'
import {qualityChecks,inspectFrame,reviewTimes} from '../mcp/review.mjs'
import {createHandlers} from '../mcp/tools.mjs'
import {decodePng,encodePng} from '../src/export/png.js'
import {layout,pinContact,timeForFrame} from '../src/export/atlas.js'
import {readProject} from '../src/ui/liveLibrary.js'

const pixel=(n=0,a=255)=>({width:1,height:1,data:Uint8Array.of(n,n,n,a)})
test('Visual diff uses alpha, distinguishes absent samples and never passes blank frames',async()=>{
  assert.equal(blackFrame(pixel(255,0)).data[0],0)
  assert.equal(blackFrame(pixel(255,128)).data[0],188)
  const {stats}=comparePixels(pixel(42),pixel(76),8)
  assert.equal(stats.mae,34)
  assert.equal(stats.changedPercent,100)
  assert.equal(stats.result,'different')
  const rows=await comparison([pixel(80),pixel()],[pixel(84),pixel()],[0,.1],8,{})
  assert.equal(rows.data.metrics[0].result,'within-tolerance')
  assert.equal(rows.data.metrics[1].result,'empty')
  assert.equal(rows.data.withinTolerance,false)
  const diff=await decodePng(Buffer.from(rows.images[0].data,'base64'))
  assert.deepEqual([diff.width,diff.height],[3,2])
  assert.equal(comparePixels(pixel(10),pixel(),24).stats.result,'missing-side')
})

test('Bevy playback pins a single interior contact and keeps all other timestamps',()=>{
  for(const loop of [true,false]){
    const atlas=layout({duration:3,energy:1,rate:1},{columns:4,loop})
    const stamps=Array.from({length:atlas.frames},(_,i)=>timeForFrame(atlas,i))
    pinContact(atlas,.78)
    const pinned=stamps.map((_,i)=>timeForFrame(atlas,i))
    assert.equal(pinned[atlas.contact.index],.78)
    assert.equal(pinned.filter((t,i)=>t!==stamps[i]).length,1)
    assert.ok(pinned.every((t,i)=>i===0||t>pinned[i-1]))
    for(const bad of [0,3,-1,NaN])assert.throws(()=>pinContact(atlas,bad))
  }
})

test('Native Bevy captures use identical WebGL dimensions, timestamps and RGBA data',async()=>{
  const captured={width:6,height:3,data:new Uint8Array(72).fill(81)}
  const png=Buffer.from(await encodePng(captured)).toString('base64')
  const handlers=createHandlers({renderer:()=>({async render({width,height,times,transparent}){
    assert.deepEqual([width,height,times,transparent],[6,3,[.78],true])
    return [captured]
  }})})
  const args={ref:4824,captures:[{time:.78,png}]}
  const out=await handlers.vfx_bevy_parity(args)
  assert.equal(out.data.withinTolerance,true)
  assert.equal(out.data.mode,'supplied-captures')
  await assert.rejects(handlers.vfx_bevy_parity({...args,times:[.9]}),/timestamps/)
  await assert.rejects(handlers.vfx_bevy_parity({ref:4824,captures:[{time:.7,png:'bad'}]}),/Invalid/)
})

test('review brackets impact, distinguishes an empty take and exposes edge and whiteout warnings',()=>{
  const {times,contact}=reviewTimes({beats:[{id:'impact',at:.26}]},3)
  assert.equal(contact,.78)
  assert.ok(times.includes(.74667)&&times.includes(contact)&&times.includes(.81333))
  const blank=inspectFrame(pixel())
  assert.equal(qualityChecks([blank])[0].code,'empty')
  const bright=inspectFrame({width:8,height:8,data:new Uint8Array(256).fill(255)})
  assert.deepEqual(qualityChecks([bright]).map(c=>c.code),['touches-edge','white-core'])
  assert.throws(()=>reviewTimes({},3,-1))
})

test('procedural shader output reflects layer choices and rejects invalid code input',()=>{
  const arc=generateShader({layers:[{shape:'lightning',intensity:3.2,color:'#ff0020'}]})
  assert.match(arc.fragment,/3\.20000/)
  assert.match(arc.module,/RawShaderMaterial/)
  assert.notEqual(arc.fragment,generateShader({}).fragment)
  assert.throws(()=>generateShader({layers:[{shape:'ring',color:'untrusted'}]}))
  assert.throws(()=>generateShader({layers:[{shape:'bad code'}]}))
  assert.throws(()=>generateShader({layers:[{shape:'disc',width:0}]}))
})

test('My FX returns paged metadata only until a version is requested',async()=>{
  const projects={list:async()=>['East','West'].map((name,i)=>({id:String(i),doc:{name,layers:[{as:'secret'}]}})),
    version:async(id,v)=>({id,v}),versions:async()=>[{versionId:3}]}
  const result=await readProject(projects,{action:'list',limit:1})
  assert.equal(result.next,1)
  assert.equal(result.items[0].doc,undefined)
  assert.equal((await readProject(projects,{action:'versions',id:'1'})).items[0].ref,'myfx:1:3')
  assert.deepEqual((await readProject(projects,{action:'get',id:'1',version:3})).doc,{id:'1',v:3})
  await assert.rejects(readProject(projects,{action:'delete'}))
})
