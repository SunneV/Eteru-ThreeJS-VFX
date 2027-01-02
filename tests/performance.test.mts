import test from 'node:test'
import assert from 'node:assert/strict'
import {createPerformanceHandlers,performanceTools,verify} from '../mcp/performance.mjs'
import {counts} from '../mcp/render/perfCoverage.js'
import {gpuTimer} from '../mcp/render/perfStage.js'
import * as api from '../src/api/index.js'

test('overdraw counts include transparent writes, overlapping pixels and saturation',()=>{
  const values=counts(Uint8Array.of(0,0,0,0,1,1,0,1,3,2,0,3,255,90,0,255))
  assert.equal(values.pixels,3)
  assert.equal(values.peak,255)
  assert.equal(values.coverage,.75)
  assert.equal(values.fragments,259)
  assert.equal(values.overlap,2)
  assert.equal(values.transparent,93)
  assert.equal(values.saturated,1)
  assert.equal(values.onCovered,259/3)
  assert.equal(counts(new Uint8Array(16)).onCovered,0)
})

test('timer reports nanoseconds in milliseconds and drops disjoint or unsupported samples',async()=>{
  let disjoint=false,deleted=0
  const gl={getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),getParameter:()=>disjoint,
    getQuery:()=>null,createQuery:()=>({}),beginQuery(){},endQuery(){},deleteQuery(){deleted++},
    QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,isContextLost:()=>false,getQueryParameter:(_,k)=>k===3?true:1260000}
  const timer=gpuTimer(gl)
  timer.begin();timer.end()
  assert.equal(await timer.result(),1.26)
  timer.begin();timer.end()
  disjoint=true
  assert.equal(await timer.result(),null)
  assert.equal(timer.status().available,false)
  assert.match(timer.status().reason,/disjoint/)
  assert.equal(deleted,2)
  const missing=gpuTimer({getExtension:()=>null})
  missing.begin();missing.end()
  assert.equal(await missing.result(),null)
  assert.equal(missing.status().available,false)
})

const thumb=Buffer.alloc(64*36*4).toString('base64')
const fake=(request,fragments=36,triangles=42)=>({
  backend:{api:'WebGL2',software:false},gpu:{available:false,reason:'Unavailable',samples:0},
  timings:request.times.map(t=>({t,cpuMs:3,syncedMs:6,gpuMs:7,drawCalls:10,triangles:168,points:0,lines:0})),
  overdraw:request.times.map(t=>({t,fragments,triangles,drawCalls:2,transparent:23,pixels:12,coverage:.2,mean:.6,
    onCovered:3,overlap:7,peak:5,saturated:0})),peakTime:request.times[0],thumbnails:request.times.map(()=>thumb)
})

function handlers(report){
  let proposals=0
  const tools=createPerformanceHandlers({source:args=>args.doc??api.get(args.ref),ctx:{},
    renderer:()=>({profile:report}),
    propose:async(args,doc,extra)=>{proposals++;return {data:{...extra,proposal:true,doc}}}})
  return {...tools,proposals:()=>proposals}
}

test('without GPU queries only synchronized wall time can be used as time budget fallback',async()=>{
  assert.deepEqual(performanceTools.map(t=>t.name),['vfx_profile','vfx_optimize'])
  const tools=handlers(fake)
  const {data}=await tools.vfx_profile({ref:1,budget_ms:5,draw_call_budget:8,frames:2})
  assert.equal(data.summary.cpuMs,3)
  assert.equal(data.summary.gpuMs,null)
  assert.equal(data.frames[0].gpuMs,null)
  assert.equal(data.summary.p95.gpuMs,null)
  assert.equal(data.summary.budget.timeSource,'syncedMs')
  assert.ok(data.summary.budget.timeExceeded&&data.summary.budget.drawCallsExceeded)
  assert.equal(data.summary.drawCalls,10)
  assert.equal(data.summary.overdraw.drawCalls,2)
  for(const extra of [{times:[]},{times:[-1]},{frames:31},{times:[.5],frames:2},{width:1},{height:3900},{repeats:0}])
    await assert.rejects(tools.vfx_profile({ref:1,...extra}))
})

test('a candidate must lower measured work with the same times and preserve its source',async()=>{
  const doc=await api.get(4817),copy=structuredClone(doc),requests=[]
  const tools=handlers(req=>{
    requests.push(req)
    return fake(req,requests.length===1?52:32)
  })
  const {data}=await tools.vfx_optimize({doc,times:[.3,.7,1.3],factor:.66})
  assert.equal(tools.proposals(),1)
  assert.ok(data.verification.pass)
  assert.equal(data.doc.render.params.density,.66)
  assert.deepEqual(requests[0].times,requests[1].times)
  assert.equal(data.doc.origin,'fx:4817')
  assert.deepEqual(doc,copy)
})

test('no change, work regression, severe image drift or repeated GPU regression prevent a proposal',async()=>{
  for(const cost of [[36,42],[39,31]]){
    let n=0
    const tools=handlers(req=>n++?fake(req,...cost):fake(req))
    const {data}=await tools.vfx_optimize({ref:4817,save_as:'unused'})
    assert.equal(tools.proposals(),0)
    assert.equal(data.proposal,false)
    assert.equal(data.verification.pass,false)
  }
  const input=(ms,n)=>({repeats:3,frames:[{overdraw:{pixels:82}}],summary:{
    overdraw:{fragments:n,triangles:12,drawCalls:3},p95:{gpuMs:ms},gpuMs:ms}})
  const white=Buffer.alloc(64*36*4,255).toString('base64')
  assert.equal(verify(input(3,120),input(3,100),[thumb],[white]).pass,false)
  assert.equal(verify(input(3,120),input(5,100),[thumb],[thumb]).pass,false)
})
