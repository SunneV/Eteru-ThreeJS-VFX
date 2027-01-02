import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {disposeChildren,disposeTree,releaseResources} from '../src/core/dispose.js'
import {footprint,previewCache} from '../src/engine/cache.js'
import {previewKey} from '../src/engine/previewKey.js'
import {stateFor} from '../src/core/document/state.js'
import {effects} from '../src/catalog/collection.js'
import {createVFX} from '../src/engine/engine.js'

function releases(resource){
  let count=0
  resource.addEventListener('dispose',()=>count++)
  return ()=>count
}

test('a retained VFX handle keeps scalar metadata but cannot restore a disposed emitter',()=>{
  const state={...stateFor(effects.find(e=>e.id===2701)),lod:0,repeat:false}
  const scene=new T.Scene(),fx=createVFX(state)
  scene.add(fx.group)
  const first=fx.group.children[0]
  fx.setLOD(1)
  fx.setTransform(1.25,2,.75,.9,1.3)
  fx.update(.42,[1,2])
  const active=fx.group.children[0],scale=active.scale.clone(),height=active.position.y
  const {duration,repeat,lod}=fx
  assert.notEqual(active,first)
  assert.ok(fx.estimateBytes()>0)
  const counts=[first,active].map(root=>releases((root.getObjectByName('Vault · filigree') as RenderNode).geometry))
  const revive=()=>{
    fx.setLOD(2)
    fx.setDistance(22)
    fx.setTransform(2,3,4,5,6)
    fx.update(9.7)
    fx.dispose()
  }
  ;(first.getObjectByName('Vault · filigree') as RenderNode).geometry.addEventListener('dispose',revive)
  fx.dispose()
  revive()
  assert.equal(fx.group.parent,null)
  assert.equal(fx.group.children.length,0)
  assert.equal(fx.estimateBytes(),0)
  assert.equal(fx.lod,lod)
  assert.equal(fx.duration,duration)
  assert.equal(fx.repeat,repeat)
  assert.deepEqual(active.scale,scale)
  assert.equal(active.position.y,height)
  assert.deepEqual(counts.map(count=>count()),[1,1])
})

test('one cleanup releases owned aliases, keeping atlas and render pass textures alive',()=>{
  const scene=new T.Scene(),container=new T.Group()
  scene.add(container)
  const atlas=new T.Texture(),local=new T.Texture()
  atlas.userData.shared=true
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  const material=new T.ShaderMaterial({uniforms:{
    textures:{value:[local,local,atlas]},image:{value:target.texture},depth:{value:target.depthTexture}
  }})
  const geometry=new T.BoxGeometry()
  const instanced=new T.InstancedMesh(geometry,material,2)
  const sprite=new T.Sprite(new T.SpriteMaterial({map:atlas}))
  container.add(instanced,new T.Mesh(geometry,[material,new T.MeshBasicMaterial({map:atlas})]),sprite)
  const owned=[geometry,material,instanced,local,sprite.material].map(releases)
  const borrowed=[atlas,target.texture,target.depthTexture,sprite.geometry].map(releases)
  disposeChildren(container)
  assert.equal(container.children.length,0)
  assert.equal(container.parent,scene)
  disposeTree(container)
  assert.equal(container.parent,null)
  for(const count of owned)assert.equal(count(),1)
  for(const count of borrowed)assert.equal(count(),0)
  target.dispose()
  atlas.dispose()
})

test('one tracker release covers roots and detached allocations without detaching nodes',()=>{
  const scene=new T.Scene(),atlas=new T.Texture(),map=new T.Texture()
  const geometry=new T.BoxGeometry(),extra=new T.PlaneGeometry(),shared=new T.SphereGeometry()
  const material=new T.MeshBasicMaterial({map}),foreign=new T.MeshBasicMaterial({map:atlas})
  const detached=new T.ShaderMaterial({uniforms:{maps:{value:[map]}}})
  shared.userData.shared=foreign.userData.shared=true
  const mesh=new T.Mesh(geometry,[material,foreign])
  scene.add(mesh)
  const owned=[geometry,extra,material,detached,map].map(releases)
  const borrowed=[shared,foreign,atlas].map(releases)
  releaseResources([scene,mesh],new Set([geometry,shared,extra]),[material,[foreign,material,detached]])
  assert.equal(mesh.parent,scene)
  for(const count of owned)assert.equal(count(),1)
  for(const count of borrowed)assert.equal(count(),0)
  shared.dispose()
  foreign.dispose()
  atlas.dispose()
})

test('preview footprints include cube faces, mip chains, texture depth and morph buffers once',()=>{
  const cube=new T.CubeTexture(Array.from({length:6},()=>({width:4,height:4})))
  cube.type=T.HalfFloatType
  const volume=new T.Data3DTexture(new Float32Array(2*2*2*4),2,2,2)
  volume.type=T.FloatType
  volume.generateMipmaps=true
  const material=new T.ShaderMaterial({uniforms:{maps:{value:[cube,volume]},source:{value:cube}}})
  const geometry=new T.BufferGeometry()
  const morph=new T.Float32BufferAttribute([1,2,3],3)
  geometry.morphAttributes.position=[morph,morph]
  const root=new T.Group()
  root.add(new T.Mesh(geometry,material),new T.Mesh(geometry,material))
  const expected=8192+12+(16+4+1)*8*6+(8+1)*16
  assert.equal(footprint(root),expected)
  disposeTree(root)
})

test('cache reports rejected previews before speculative program compilation',()=>{
  const cache=previewCache({count:1,limit:10})
  const calls=[]
  const preview=bytes=>({group:new T.Group(),estimateBytes:()=>bytes,dispose:()=>calls.push(bytes)})
  assert.equal(cache.put('ok',preview(10),'A'),true)
  assert.equal(cache.put('oversize',preview(11),'B',()=>assert.fail('compiling a rejected preview')),false)
  assert.deepEqual(calls,[11])
  assert.throws(()=>cache.put('broken',preview(7),'C',()=>{throw Error('compile')}),/compile/)
  assert.equal(cache.has('broken'),false)
  assert.deepEqual(calls,[11,7])
  assert.equal(cache.stats().bytes,10)
  cache.clear()
  assert.deepEqual(calls,[11,7,10])
})

test('all catalog presets keep every renderer input in a stable preview key',()=>{
  const keys=new Set(),checked=new Set()
  for(const effect of effects){
    const state=stateFor(effect)
    const key=previewKey(state)
    for(const field of Object.keys(effect)){
      if(['height','girth','stretch','scale','rate','holdMs','impactBlur'].includes(field))continue
      const signature=effect.kind+'.'+field
      if(checked.has(signature))continue
      assert.notEqual(previewKey({...state,[field]:'changed'}),key,signature)
      checked.add(signature)
    }
    keys.add(key)
  }
  assert.equal(keys.size,effects.length)
})

test('preview keys ignore presentation and live controls while respecting nested data and actor bindings',()=>{
  const record=stateFor(effects.find(e=>e.kind==='bastion'))
  const key=previewKey(record)
  assert.equal(previewKey(Object.fromEntries(Object.entries(record).reverse())),key)
  assert.equal(previewKey({...record,futurePanel:42,lod:2,height:2,wind:50,mood:'studio',rate:2}),key)
  for(const patch of [{main:false},{colors:[]},{seed:-1},{impactZ:9},{shieldMode:'standalone'},{quality:'ultra'}])
    assert.notEqual(previewKey({...record,...patch}),key)
  assert.notEqual(previewKey(record,'bind-a'),previewKey(record,'bind-b'))
  const withData=contacts=>previewKey({kind:'legends',contacts})
  assert.equal(withData([{at:0,span:.5}]),withData([{span:.5,at:0}]))
  assert.notEqual(withData([{at:null}]),withData([{at:NaN}]))
  assert.notEqual(withData([{at:undefined}]),withData([{}]))
})
