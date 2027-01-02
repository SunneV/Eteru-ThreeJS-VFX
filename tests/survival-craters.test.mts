import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGraveyardWorld} from '../src/survival/world.js'

function terrain(t){
  const scene=new T.Scene(),world=createGraveyardWorld(scene)
  t.after(()=>world.dispose())
  const root=scene.getObjectByName('Impact terrain')
  const paving:RenderNode=scene.getObjectByName('Weathered slate')
  const basin:RenderNode=root.getObjectByName('Fractured basin')
  const rubble=root.getObjectByName('Ejected basalt')
  const faults:RenderNode=root.getObjectByName('Radiating fractures')
  const {openings,openingCount}=paving.material.uniforms
  const {poses,tones}=basin.material.uniforms
  const {fronts}=faults.material.uniforms
  const run={hero:{accent:0xffab77},walls:[],trees:[],bushes:[],enemies:[],airTime:0,x:0,z:0}
  function frame(time,lod=2,dt=1/60){
    run.airTime=time
    world.update(run,dt,lod,false)
    const n=openingCount.value
    assert.equal(basin.geometry.instanceCount,n)
    assert.equal(faults.geometry.instanceCount,n)
    assert.equal(root.visible,n>0)
    return Array.from({length:n},(_,i)=>({
      opening:openings.value[i].toArray(),
      pose:poses.value[i].toArray(),
      tone:tones.value[i].toArray(),
      front:fronts.value[i]
    }))
  }
  world.reset('play')
  frame(0)
  return {scene,world,root,paving,basin,rubble,faults,run,frame}
}

test('the floor and the instanced Combat mesh share a cut below a raised sill',t=>{
  const {world,basin,paving,root,frame}=terrain(t)
  world.crater(4.5,-1,1.35)
  world.crater(-5,3,2.7,'#3366ff')
  const [a,b]=frame(.28)
  assert.deepEqual(a.opening.slice(0,2),[4.5,-1])
  assert.equal(b.opening[2],4*a.opening[2])
  assert.ok(b.tone[3]>a.tone[3])
  assert.ok(b.tone[2]>b.tone[0])
  assert.equal((basin as RenderNode).material.uniforms.openings,(paving as RenderNode).material.uniforms.openings)
  assert.equal(root.position.y,paving.position.y)
  const p=(basin as RenderNode).geometry.attributes.position
  const positions=Array.from({length:p.count},(_,i)=>p.getY(i)*a.tone[3])
  assert.ok(Math.min(...positions)<-.3)
  assert.ok(Math.max(...positions)>.1)
})

test('the heat decays before the depression heals, even on a long frame',t=>{
  const {world,frame}=terrain(t)
  world.crater(1,2,1.35)
  const [hot]=frame(.21)
  const [cold]=frame(3)
  const [fading]=frame(7.7)
  assert.ok(hot.pose[3]>.8)
  assert.equal(cold.pose[3],0)
  assert.equal(hot.opening[2],cold.opening[2])
  assert.ok(fading.opening[2]<cold.opening[2])
  assert.ok(fading.opening[3]>0&&fading.opening[3]<1)
  assert.deepEqual(frame(9),[])
})

test('pausing or rehearsing a draft cannot replace the original sites or advance their clock',t=>{
  const {world,frame}=terrain(t)
  world.crater(2,5,1.35)
  const before=frame(.48)
  assert.deepEqual(frame(.48,2,2),before)
  world.reset('preview')
  assert.deepEqual(frame(.01),[])
  world.crater(7,11,2.4,new T.Color(0x66ccff))
  assert.deepEqual(frame(1.7)[0].opening.slice(0,2),[7,11])
  assert.deepEqual(frame(.04),[])
  world.crater(0,0,1.7)
  assert.equal(frame(1.2).length,1)
  world.reset('preview')
  assert.deepEqual(frame(.1),[])
  world.reset('play')
  assert.deepEqual(frame(.48),before)
  assert.ok(frame(.98)[0].pose[2]>before[0].pose[2])
  world.reset('play')
  assert.deepEqual(frame(.98),[])
  world.crater(2,5,1.35)
  assert.equal(frame(1.22).length,1)
  world.reset('portrait')
  assert.deepEqual(frame(.1),[])
})

test('a fresh impact survives a restart directly from the draft',t=>{
  const {world,frame}=terrain(t)
  world.crater(2,5,1.35)
  frame(1)
  world.reset('preview')
  frame(.9)
  world.reset('play')
  world.crater(-1,4,1.6)
  const fresh=frame(1/60)
  assert.equal(fresh.length,1)
  assert.deepEqual(fresh[0].opening.slice(0,2),[-1,4])
})

test('an echo deepens the first crater and keeps its rim open',t=>{
  const {world,frame}=terrain(t)
  world.crater(1,2,1.35)
  const [first]=frame(.48)
  world.crater(1,2,1.52)
  const after=frame(.49)
  assert.equal(after.length,1)
  assert.deepEqual(after[0].pose.slice(0,2),first.pose.slice(0,2))
  assert.ok(after[0].opening[2]>=first.opening[2])
  assert.equal(after[0].front,first.front)
  assert.ok(after[0].tone[3]>first.tone[3])
  assert.ok(frame(1)[0].opening[2]>first.opening[2])
})

test('neighbours share the rim space and follow the world while off screen',t=>{
  const {world,run,frame}=terrain(t)
  world.crater(0,0,2.5)
  world.crater(1.7,0,1.35)
  const [a,b]=frame(.53)
  assert.ok(Math.sqrt(a.opening[2])+Math.sqrt(b.opening[2])<1.701)
  run.x=58
  assert.deepEqual(frame(1),[])
  run.x=0
  assert.equal(frame(1.25).length,2)
  run.z=90
  assert.deepEqual(frame(9),[])
  run.z=0
  assert.deepEqual(frame(10),[])
})

test('salvos stay in three batches across LODs, even when the pool saturates',t=>{
  const {world,frame,rubble,root}=terrain(t)
  world.crater(Number.NaN,0,2)
  world.crater(0,1,0)
  assert.deepEqual(frame(.1),[])
  for(let i=0;i<30;i++)world.crater(1.8*(i%6-3),1.8*(Math.floor(i/6)-2),1.35)
  const a=frame(.54)
  assert.equal(a.length,16)
  assert.ok(a.every(site=>site.opening[1]>=0))
  assert.equal(root.children.length,3)
  const full=(rubble as RenderNode).geometry.instanceCount
  assert.deepEqual(frame(.54,1),a)
  const medium=(rubble as RenderNode).geometry.instanceCount
  assert.deepEqual(frame(.54,0),a)
  assert.ok(full>medium&&medium>(rubble as RenderNode).geometry.instanceCount)
  assert.ok((rubble as RenderNode).geometry.instanceCount>=a.length)
  assert.deepEqual(frame(.54,2),a)
  assert.equal((rubble as RenderNode).geometry.instanceCount,full)
})

test('terrain disposal releases the three shared buffers and shaders',t=>{
  const {scene,world,root}=terrain(t)
  let calls=0
  for(const node of root.children){
    ;(node as RenderNode).material.addEventListener('dispose',()=>calls++)
    ;(node as RenderNode).geometry.addEventListener('dispose',()=>calls++)
  }
  world.dispose()
  world.dispose()
  assert.equal(calls,6)
  assert.equal(scene.children.length,0)
})
