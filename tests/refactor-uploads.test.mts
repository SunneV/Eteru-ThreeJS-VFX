import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {blackFrame} from '../mcp/compare.mjs'
import {effects} from '../src/catalog/collection.js'
import {byKey} from '../src/catalog/identity.js'
import {stateFor} from '../src/core/document/state.js'
import {createVFX} from '../src/engine/engine.js'
import {kinetic} from '../src/core/kinetic.js'
import {createBlockContext} from '../src/core/blocks.js'
import {lcg,randomFloats} from '../src/core/rng.js'
import {seededVolume} from '../src/effects/volumeNoise.js'
import {voxelNoise} from '../src/effects/collections/spatial.js'

test('seeded volume texels and all later particle draws match a continuous stream',()=>{
  for(const seed of [0,1,-1,0xdeadbeef]){
    const {noise,random}=seededVolume(seed)
    const sequence=lcg(seed)
    const reference=voxelNoise(sequence)
    assert.deepEqual(noise.image.data,reference.image.data)
    const data=noise.image.data,bytes=lcg(seed)
    for(let i=0;i<data.length;i+=2)assert.equal(data[i],Math.floor(bytes()*256))
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      assert.equal(data[2*(x+y*256)+1],data[2*(((x+37)&255)+((y+17)&255)*256)])
    }
    for(let i=0;i<512;i++)assert.equal(random(),sequence())
    noise.dispose();reference.dispose()
  }
})

test('typed random data has the same bits and consumes exactly one draw per float',()=>{
  const stream=lcg(0xdeadbeef),reference=lcg(0xdeadbeef)
  for(const length of [0,1,3,4096,15360]){
    assert.deepEqual(randomFloats(length,stream),Float32Array.from({length},reference))
    assert.equal(stream(),reference())
  }
})

test('all 65,536 sRGB and opacity pairs retain linear-light compositing on black',()=>{
  const data=new Uint8Array(256*256*4)
  for(let i=0;i<65536;i++)data.set([i&255,255-(i&255),37,i>>8],4*i)
  const frame={data,width:256,height:256}
  const out=blackFrame(frame).data
  assert.notEqual(out,data)
  for(let i=0;i<65536;i++){
    const c=(i&255)/255,alpha=i>>8
    const light=(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*alpha/255
    const rgb=Math.round((light<=.0031308?light*12.92:1.055*light**(1/2.4)-.055)*255)
    assert.equal(out[4*i],rgb)
    assert.equal(out[4*i+3],255)
  }
  assert.deepEqual(blackFrame(frame).data,out)
})

test('in-place volley edits update every pass without growing the pending upload range',t=>{
  const fx=createVFX({...stateFor(byKey('volley:golden-arsenal-x10')),lod:0})
  t.after(()=>fx.dispose())
  const group=fx.group.children[0].children[0]
  const set=group.userData.setVolleyOrigins
  const points=[new T.Vector3(1,.2,3),new T.Vector3(4,5,6)]
  set(points)
  const layers=group.children.filter((m:RenderNode)=>m.geometry?.attributes.actorOrigin)
  assert.ok(layers.length>1)
  const first=(layers[0] as RenderNode).geometry.attributes.actorOrigin
  const version=first.version,materialVersion=(layers[0] as RenderNode).material.version
  set(points.map(p=>p.clone()))
  assert.equal(first.version,version)
  for(let i=0;i<120;i++){
    points[i%2].x=.27+i
    set(points)
  }
  assert.equal((layers[0] as RenderNode).material.version,materialVersion)
  for(const mesh of layers){
    const attr=(mesh as RenderNode).geometry.attributes.actorOrigin
    assert.deepEqual([...attr.array.slice(0,8)],points.flatMap(p=>[Math.fround(p.x),Math.fround(p.y),Math.fround(p.z),1]))
    assert.deepEqual(attr.updateRanges,[{start:0,count:8}])
  }
  set(null)
  assert.ok(first.array.every(v=>v===0))
})

for(const kind of ['fracture','cataclysm']){
  test('paused '+kind+' skips redundant uploads and responds to a seek',t=>{
    const state=stateFor(effects.find(e=>e.kind===kind))
    const fx=createVFX({...state,lod:0})
    t.after(()=>fx.dispose())
    const versions=()=>{
      const values=[]
      fx.group.traverse((o:RenderNode)=>{
        for(const a of Object.values(o.geometry?.attributes??{}))if(a.usage===T.DynamicDrawUsage)values.push(a.version)
      })
      return values
    }
    fx.update(state.duration*.47,[.2,.7])
    const before=versions()
    assert.ok(before.some(n=>n>0))
    fx.update(state.duration*.47,[.2,.7])
    assert.deepEqual(versions(),before)
    fx.update(state.duration*.38,[.2,.7])
    assert.notDeepEqual(versions(),before)
  })
}

test('kinetic upload covers only visible instances and tracks moved sockets while paused',()=>{
  let x=0
  const ctx=createBlockContext({duration:2,anchors:{get:()=>assert.fail('unexpected get'),set:()=>assert.fail('unexpected set'),sample:ref=>[ref==='start'?x:4,1,0]}})
  const fx=kinetic(ctx,{medium:'collision',from:'start',to:'end'})
  const bits:RenderNode=ctx.group.children[0],attr=bits.instanceMatrix
  fx.update(1.3,{})
  const start=attr.version
  assert.ok(bits.count>0&&bits.count<attr.count)
  assert.deepEqual(attr.updateRanges,[{start:0,count:bits.count*16}])
  fx.update(1.3,{})
  assert.equal(attr.version,start)
  x=1
  fx.update(1.3,{})
  assert.equal(attr.version,start+1)
  fx.update(0,{})
  assert.equal(bits.count,0)
  assert.equal(attr.version,start+1)
  fx.dispose()
})
