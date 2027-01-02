import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {createCombat} from '../src/combat/runtime.js'
import {sampleSurface,bakeCut} from '../src/reactions/dissolveSurface.js'
import {bladeScar} from '../src/reactions/cuts.js'
import {bloomSolo,growthSites} from '../src/reactions/bloom.js'

test('area sampling skips a degenerate batch and both portal sides retain independent planes',t=>{
  const group=new T.Group(),tip=new T.Object3D()
  const flat=new T.Mesh(new T.PlaneGeometry(0,0))
  const solid=new T.Mesh(new T.BoxGeometry(1,2,1))
  group.add(tip,flat,solid)
  t.after(()=>disposeTree(group))
  const rig={group,sockets:{weapon_tip:tip}}
  const pose=u=>{
    tip.position.set(u,1.3,1-u)
    solid.rotation.y=u
    group.position.x=u<.5?-2:3
    group.rotation.z=u*.02
  }
  pose(.28)
  const samples=sampleSurface(group,96,923)
  assert.equal(samples.size,1)
  assert.equal(samples.get(solid).length,96)
  const snapshot=structuredClone(samples.get(solid))
  const a=bakeCut(rig,samples,96,pose),b=bakeCut(rig,samples,96,pose)
  assert.deepEqual(samples.get(solid),snapshot)
  assert.deepEqual(a.anchors,b.anchors)
  const first=a.planes[0](.2),frozen=first.clone(),second=a.planes[1](.7)
  assert.notEqual(first,second)
  assert.deepEqual(first,frozen)
  assert.notEqual(first.x,second.x)
  assert.ok(a.anchors.every(Number.isFinite))
  for(let i=0;i<96;i++){
    const left=i*4,right=(i+96)*4
    assert.ok(a.anchors[left]<-1&&a.anchors[right]>2)
    assert.ok(a.anchors[left+3]>=.139&&a.anchors[left+3]<=.421)
    assert.ok(a.anchors[right+3]>=.579&&a.anchors[right+3]<=.861)
  }
})

test('portal shadow passes and instanced props release once while shared maps survive both takes',t=>{
  const config={type:'wave',variant:'spiral',motion:'teleport',count:2,seed:302,skin:'ice'}
  const a=createCombat(config),b=createCombat(config)
  t.after(()=>{a.dispose();b.dispose()})
  const counts=new Map()
  function watch(resource){
    if(!resource||counts.has(resource))return
    const release=()=>counts.set(resource,counts.get(resource)+1)
    counts.set(resource,0)
    resource.addEventListener('dispose',release)
    t.after(()=>resource.removeEventListener('dispose',release))
  }
  const ramp=a.cast.hero.torso.material.gradientMap
  assert.ok(ramp?.userData.shared)
  assert.equal(ramp,b.cast.hero.torso.material.gradientMap)
  a.group.traverse((o:RenderNode)=>{
    if(o.isInstancedMesh)watch(o)
    watch(o.geometry)
    watch(o.customDepthMaterial)
    watch(o.customDistanceMaterial)
    for(const material of [].concat(o.material??[])){
      watch(material)
      watch(material.gradientMap)
      watch(material.map)
      for(const {value} of Object.values<import('three').IUniform>(material.uniforms??{}))if(value?.isTexture)watch(value)
    }
  })
  assert.ok([...counts.keys()].some(o=>o.isMeshDepthMaterial))
  assert.ok([...counts.keys()].some(o=>o.isMeshDistanceMaterial))
  a.dispose()
  a.dispose()
  for(const [object,released] of counts)assert.equal(released,object.userData.shared?0:1,object.name||object.type)
  b.update(.25)
  assert.equal(counts.get(ramp),0)
})

test('blade scar projection leaves the entire baked sword path unchanged',()=>{
  const path=Array.from({length:37},(_,i)=>({
    base:new T.Vector3(i-18,0,-1),tip:new T.Vector3(i-18,1,1)
  }))
  const beat={path,cutStart:0,cutEnd:1,tilt:.1}
  const hit={event:{contact:.5},rotation:new T.Quaternion(),point:new T.Vector3(),uv:new T.Vector2()}
  const original=JSON.stringify(path)
  const line=bladeScar(beat,hit,2)
  assert.deepEqual(line.centre.toArray(),[0,.5])
  assert.deepEqual(line.direction.toArray(),[1,0])
  assert.equal(JSON.stringify(path),original)
})

test('garden links cannot cross a missing hit, even when arrival order differs from release order',()=>{
  const hit=(id,x,contact,defense='hit')=>({id,beat:0,defense,damage:1,contact,seed:id,end:{x,z:0}})
  const events=[hit(0,0,.1),hit(1,1,.6,'evade'),hit(2,2,.2),hit(3,3,.3),hit(4,2,.4)]
  const {links}=growthSites(events,'meadow',false)
  assert.equal(links.length,1)
  assert.equal(links[0].a.p.x,2)
  assert.equal(links[0].b.p.x,3)
})

test('a paused garden responds to wind without resending the unused pool or prior frame',t=>{
  const group=new T.Group()
  t.after(()=>disposeTree(group))
  const draw=bloomSolo(group,{seed:7,duration:5.55,colors:['#fff','#eef','#abc'],lod:0})
  const leaves=group.getObjectByName('Folded calyx and petals')
  draw(1,1,0)
  const {instanceMatrix}:RenderNode=leaves,version=instanceMatrix.version
  const prefix=instanceMatrix.array.slice(0,16*leaves.count)
  assert.ok(prefix.length>0&&prefix.length<instanceMatrix.array.length)
  assert.deepEqual(instanceMatrix.updateRanges,[{start:0,count:prefix.length}])
  draw(1,1,0)
  assert.equal(instanceMatrix.version,version)
  draw(1,-2,1)
  assert.notDeepEqual(instanceMatrix.array.slice(0,prefix.length),prefix)
  draw(4,0,1)
  draw(1,1,0)
  assert.deepEqual(instanceMatrix.array.slice(0,prefix.length),prefix)
})
