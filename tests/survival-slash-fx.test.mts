import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSlashFx} from '../src/survival/slashFx.js'
import {computeSlashProfile} from '../src/survival/stats.js'
import {swingBearing,swingFraction,swingPattern} from '../src/survival/swings.js'
import {SLASH_UPGRADES} from '../src/survival/data.js'

const base=new T.Vector3(5,1.3,-4.5),tip=new T.Vector3(5,1.3,-3.3)
function swing(index,phase,profile=computeSlashProfile({})){
  return {id:index+1,angle:0,pattern:swingPattern(index),age:phase*profile.swingDuration,profile}
}
function frame(fx,scene,swings,lod=2){
  fx.sync({x:5,z:-5,swings},base,tip,lod)
  const meshes=[]
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    if(mesh.isInstancedMesh){
      assert.ok(mesh.count<=mesh.instanceMatrix.count)
      assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite))
      assert.ok(mesh.instanceColor.array.subarray(0,mesh.count*3).every(Number.isFinite))
    }else{
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    }
    meshes.push(mesh)
  })
  return meshes
}
const edges=meshes=>meshes.filter(mesh=>mesh.name==='Cutting edge')
function point(mesh,progress){
  const pos=mesh.geometry.attributes.position
  return new T.Vector3().fromBufferAttribute(pos,Math.round(progress*(pos.count/2-1))*2+1)
}

test('the advancing edge follows contact bearing and range at every LOD',()=>{
  const scene=new T.Scene(),fx=createSlashFx(scene)
  for(const lod of [2,0,1])for(const index of [0,1,2,3,4,9])for(const phase of [.46,.51,.61,.8]){
    const cut=swing(index,phase)
    cut.angle=-1.24
    const [main]=edges(frame(fx,scene,[cut],lod))
    const angle=swingBearing(cut,swingFraction(cut))
    const end=point(main,1)
    assert.ok(Math.abs(end.x-Math.sin(angle)*cut.profile.range)<1e-5)
    assert.ok(Math.abs(end.z-Math.cos(angle)*cut.profile.range)<1e-5)
    assert.deepEqual(main.parent.parent.position.toArray(),[5,0,-5])
  }
  fx.dispose()
})

test('rise, cleave, level, overhead and crossing cuts occupy distinct planes',()=>{
  const scene=new T.Scene(),fx=createSlashFx(scene)
  const sample=index=>edges(frame(fx,scene,[swing(index,.67)]))
  const height=index=>{
    const [edge]=sample(index)
    return point(edge,1).y-point(edge,0).y
  }
  assert.ok(height(0)<-2)
  assert.ok(height(1)>2)
  assert.ok(Math.abs(height(2))<.55)
  const [,vertical]=sample(3)
  assert.ok(point(vertical,0).y>4&&point(vertical,1).y<.1)
  assert.ok(point(vertical,0).z<1&&point(vertical,1).z>3)
  for(const index of [4,9]){
    const [a,b]=sample(index)
    for(const t of [0,.25,.5,.75,1]){
      const x=point(a,t),y=point(b,t)
      assert.ok(Math.abs(x.x+y.x)<1e-6)
      assert.equal(x.y,y.y)
      assert.equal(x.z,y.z)
    }
    assert.ok(point(a,0).x*point(b,0).x<0)
  }
  fx.dispose()
})

test('the weapon flare follows the physical sockets before projection',()=>{
  const scene=new T.Scene(),fx=createSlashFx(scene)
  const wind=[swing(1,.3)]
  const visible=frame(fx,scene,wind)
  assert.equal(edges(visible).length,0)
  const glow=visible.find(mesh=>mesh.name==='Live sword edge')
  const origin=glow.parent.position
  assert.ok(point(glow,0).add(origin).distanceTo(base)<1e-6)
  assert.ok(point(glow,1).add(origin).distanceTo(tip)<1e-6)
  fx.dispose()
})

test('all trait ranks, combined traits and evolution affect the same stroke',()=>{
  const scene=new T.Scene(),fx=createSlashFx(scene)
  const all={}
  const signatures=new Set()
  function signature(traits,evolved=false){
    const profile=computeSlashProfile({slash:{traits},evolved:{slash:evolved}})
    const visible=frame(fx,scene,[swing(2,.65,profile)])
    const [edge]=edges(visible)
    const {edge:rim,body}=edge.material.uniforms
    const count=visible.find(m=>m.isInstancedMesh).count
    const key=[...rim.value.toArray(),...body.value.toArray(),count].join(',')
    assert.ok(!signatures.has(key))
    signatures.add(key)
    return count
  }
  const baseCount=signature({})
  for(const {id,category,maxRank,basePower} of Object.values<import('../src/core/capabilities.js').VariantValue<typeof SLASH_UPGRADES>>(SLASH_UPGRADES)){
    if(category!=='trait')continue
    for(let rank=1;rank<=maxRank;rank++){
      all[id]={rank,power:rank*basePower}
      assert.ok(signature({[id]:all[id]})>baseCount)
    }
  }
  signature(all)
  signature(all,true)
  fx.dispose()
})

test('six concurrent cross strikes stay pooled, reversible and cheaper at low detail',()=>{
  const scene=new T.Scene(),fx=createSlashFx(scene)
  const swings=Array.from({length:6},(_,i)=>({...swing(4,.59),id:i+1,angle:i}))
  const owned=new Set<import('../src/core/renderNode.js').RenderNode>()
  scene.traverse((mesh:RenderNode)=>{if(mesh.isMesh)owned.add(mesh)})
  const full=frame(fx,scene,swings)
  const sample=edges(full).map(mesh=>mesh.geometry.attributes.position.array.slice())
  assert.equal(sample.length,12)
  assert.ok(full.length<=19)
  const reduced=frame(fx,scene,swings,0)
  assert.ok(reduced.length<full.length)
  assert.equal(edges(reduced).length,12)
  fx.reset()
  assert.equal(scene.children[0].visible,false)
  assert.equal(frame(fx,scene,[]).length,0)
  assert.equal(frame(fx,scene,[swing(2,1)]).length,0)
  frame(fx,scene,[swing(1,.46)])
  const again=frame(fx,scene,swings)
  assert.ok(again.every(mesh=>owned.has(mesh)))
  assert.deepEqual(edges(again).map(mesh=>mesh.geometry.attributes.position.array),sample)
  let releases=0
  for(const mesh of owned)mesh.geometry.addEventListener('dispose',()=>releases++)
  fx.dispose()
  fx.dispose()
  assert.equal(releases,owned.size)
  assert.equal(scene.children.length,0)
})
