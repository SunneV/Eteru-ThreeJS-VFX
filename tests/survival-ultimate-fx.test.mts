import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createUltimateFx} from '../src/survival/ultimateFx.js'
import {ULTIMATE_DURATION,ULTIMATE_IMPACT,ULTIMATE_WAVE_TIME,ultimateWave} from '../src/survival/ultimateFx/timing.js'

const ids=['angel','meteors','pillar','gravity']
function cast(id,offset,level=3){
  return {id,x:11,z:-18,age:ULTIMATE_IMPACT+offset,impact:ULTIMATE_IMPACT,
    duration:ULTIMATE_DURATION,level,radius:7+level,seed:179}
}

function visibleMeshes(scene){
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(node=>{
    if(!node.isMesh)return
    assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name)
    if(node.isInstancedMesh){
      assert.ok(node.count<=node.instanceMatrix.count)
      assert.ok(node.instanceMatrix.array.subarray(0,node.count*16).every(Number.isFinite),node.name)
    }
    meshes.push(node)
  })
  return meshes
}

test('ultimate shock front starts on contact and stops at the gameplay radius',()=>{
  const delta=ULTIMATE_WAVE_TIME
  for(const [t,fraction] of [[-.1,0],[0,0],[delta/2,.75],[delta,1],[1.24,1]]){
    const sample=cast('angel',t)
    assert.ok(Math.abs(ultimateWave(sample)-fraction*sample.radius)<1e-8)
  }
})

test('all cinematic levels keep the visible pressure crest at the damage front across LODs',()=>{
  const scene=new T.Scene()
  const fx=createUltimateFx(scene)
  for(const id of ids)for(const level of [1,5])for(const lod of [2,0,1]){
    for(const t of [-.16,0,.05,.22,.42]){
      const sample=cast(id,t,level)
      fx.sync(sample,lod)
      const meshes=visibleMeshes(scene)
      const crest=meshes.find(mesh=>mesh.name==='Ultimate pressure crest')
      assert.equal(!!crest,t>0)
      if(!crest)continue
      const position=crest.getWorldPosition(new T.Vector3())
      assert.equal(position.x,sample.x)
      assert.equal(position.z,sample.z)
      const scale=crest.getWorldScale(new T.Vector3())
      assert.ok(Math.abs(scale.x-ultimateWave(sample))<1e-6)
      assert.ok(Math.abs(scale.z-scale.x)<1e-6)
    }
  }
  fx.dispose()
})

test('meteor upgrades add delayed impacts exactly when the shock passes each landing',()=>{
  const scene=new T.Scene()
  const fx=createUltimateFx(scene)
  let count=0
  for(let level=1;level<=5;level++){
    const sample=cast('meteors',.075,level)
    fx.sync(sample,2)
    const body=visibleMeshes(scene).find(mesh=>mesh.name==='Ablating mantle')
    const slots=body.material.uniforms.roots.value.filter(v=>v.w>0)
    assert.ok(slots.length>count)
    count=slots.length
    const scale=body.getWorldScale(new T.Vector3()).x
    for(const v of slots){
      const wave=ultimateWave({...sample,age:sample.age-v.z})
      assert.ok(Math.abs(Math.hypot(v.x,v.y)*scale-wave)<1e-6)
    }
  }
  fx.dispose()
})

test('cinematic sampling is reversible, pooled and has a lower detail fallback',()=>{
  const scene=new T.Scene()
  const fx=createUltimateFx(scene)
  const owned=new Set()
  scene.traverse((o:RenderNode)=>{if(o.isMesh)owned.add(o)})
  for(const id of ids){
    const sample=cast(id,.28,5)
    fx.sync(sample,2)
    const full=visibleMeshes(scene)
    const first=full.map(mesh=>mesh.matrixWorld.toArray())
    fx.sync(cast(id,-.42),1)
    fx.sync(sample,0)
    assert.ok(visibleMeshes(scene).length<full.length)
    fx.sync(null)
    assert.equal(visibleMeshes(scene).length,0)
    fx.sync(sample,2)
    const repeated=visibleMeshes(scene)
    assert.ok(repeated.every(mesh=>owned.has(mesh)))
    assert.deepEqual(repeated.map(mesh=>mesh.matrixWorld.toArray()),first)
    fx.sync(cast(id,ULTIMATE_DURATION-ULTIMATE_IMPACT),2)
    assert.equal(visibleMeshes(scene).length,0)
  }
  fx.dispose()
})

test('disposal releases shared meshes, materials and geometry once without unmounting siblings',()=>{
  const scene=new T.Scene(),sibling=new T.Group()
  scene.add(sibling)
  const fx=createUltimateFx(scene)
  const released=new Map()
  scene.traverse((o:RenderNode)=>{
    for(const resource of [o.geometry,o.material,o.isInstancedMesh?o:null] as import('../src/core/renderNode.js').DisposeSource[]){
      if(!resource||released.has(resource))continue
      released.set(resource,0)
      resource.addEventListener('dispose',()=>released.set(resource,released.get(resource)+1))
    }
  })
  for(const id of ids)fx.sync(cast(id,.28),2)
  fx.dispose()
  fx.dispose()
  fx.sync(cast('pillar',.1),2)
  assert.deepEqual(scene.children,[sibling])
  for(const count of released.values())assert.equal(count,1)
})
