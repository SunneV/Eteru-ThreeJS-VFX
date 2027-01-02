import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/blocks/runtime.js'
import {createTracker} from '../src/blocks/shared.js'
import {disposeTree} from '../src/core/dispose.js'
import {createComposition} from '../src/core/compose.js'
import {createVFX} from '../src/engine/engine.js'

function releases(t){
  const events=new Map()
  function watch(resource){
    if(!resource||events.has(resource))return
    const onDispose=()=>events.set(resource,events.get(resource)+1)
    events.set(resource,0)
    resource.addEventListener('dispose',onDispose)
    t.after(()=>resource.removeEventListener('dispose',onDispose))
  }
  function watchGroup(root){
    root.traverse(node=>{
      if(node.isInstancedMesh)watch(node)
      watch(node.geometry)
      for(const m of [].concat(node.material??[])){
        watch(m)
        for(const {value} of Object.values<import('three').IUniform>(m.uniforms??{}))if(value?.isTexture)watch(value)
      }
    })
  }
  function check(count=1){
    assert.ok(events.size>0)
    for(const [object,released] of events)assert.equal(released,count,object.name||object.type)
  }
  return {watch,watchGroup,check,events}
}

test('tracker owns nested and directly mounted resources, leaving external parents and borrowed textures alive',t=>{
  const group=new T.Group(),parent=new T.Group(),other=new T.Group()
  group.add(parent)
  parent.add(other)
  const tracker=createTracker({T,group})
  const owned=releases(t),borrowed=releases(t)
  const texture=new T.Texture(),shared=new T.Texture()
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  shared.userData.shared=true
  const materials=[
    new T.MeshBasicMaterial({map:texture}),
    new T.ShaderMaterial({uniforms:{maps:{value:[texture,shared,texture,target.texture,target.depthTexture]}}})
  ]
  const geometry=new T.BoxGeometry()
  const instance=tracker.instances('nested',geometry,materials[0],3,1,parent)
  tracker.mesh('multi',geometry,[...materials,materials[0]])
  tracker.add(new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial()))
  owned.watchGroup(group)
  owned.watch(texture)
  owned.watch(tracker.trackGeo(new T.BufferGeometry()))
  const extra=new T.MeshBasicMaterial()
  tracker.trackMat([extra,...materials])
  owned.watch(extra)
  const external=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.Texture()}))
  external.geometry.userData.shared=external.material.userData.shared=true
  tracker.add(external)
  tracker.trackGeo(external.geometry)
  tracker.trackMat(external.material)
  for(const item of [external.geometry,external.material,external.material.map,shared,target.texture,target.depthTexture])
    borrowed.watch(item)
  tracker.dispose()
  tracker.dispose()
  assert.equal(instance.parent,null)
  assert.deepEqual(group.children,[parent])
  assert.deepEqual(parent.children,[other])
  disposeTree(group)
  owned.check()
  borrowed.check(0)
  target.dispose()
  shared.dispose()
  external.geometry.dispose()
  external.material.map.dispose()
  external.material.dispose()
})

test('real plume, blast and furnace release each texture once on LOD swaps and final teardown',t=>{
  for(const [kind,params] of [['blk-volume-plume',{}],['blk-cloud-parting-blast',{}],['blk-inferno-plume',{breath:true}]]){
    const fx=createComposition({format:'eteru-vfx/1',level:'effect',name:kind,duration:2.5,seed:42,render:{kind,params}})
    const parent=new T.Group(),root=fx.group
    parent.add(root)
    root.position.set(1,2,3)
    const previous=[]
    for(const lod of [0,2,0]){
      fx.setLOD(lod)
      assert.equal(fx.group,root)
      assert.equal(root.parent,parent)
      assert.deepEqual(root.position.toArray(),[1,2,3])
      for(const item of previous)item.check()
      const current=releases(t)
      current.watchGroup(root)
      assert.equal([...current.events.keys()].filter(x=>x.isData3DTexture).length,1,String(kind))
      fx.update(.42)
      fx.setLOD(lod)
      current.check(0)
      previous.push(current)
    }
    fx.dispose()
    fx.dispose()
    assert.equal(root.parent,null)
    for(const item of previous)item.check()
  }
})

test('emitter cache retains the last two detail levels and evicts old block resources once',t=>{
  const fx=createVFX({kind:'blk-volume-plume',mods:[],duration:2.5,colors:['#021122','#773311','#ffeedd'],
    density:1,turbulence:1,direction:0,wind:0,gusts:0,energy:1,size:1,height:0,scale:1,rate:1,lod:0,seed:42,style:'cinematic'})
  const watchEmitter=()=>{
    const probe=releases(t)
    probe.watchGroup(fx.group)
    return probe
  }
  const first=fx.group.children[0],a=watchEmitter()
  fx.setLOD(1)
  const second=fx.group.children[0],b=watchEmitter()
  fx.setLOD(0)
  assert.equal(fx.group.children[0],first)
  a.check(0)
  b.check(0)
  fx.setLOD(2)
  const c=watchEmitter()
  b.check()
  a.check(0)
  fx.setLOD(1)
  assert.notEqual(fx.group.children[0],second)
  const d=watchEmitter()
  a.check()
  c.check(0)
  d.check(0)
  fx.dispose()
  fx.dispose()
  for(const item of [a,b,c,d])item.check()
})
