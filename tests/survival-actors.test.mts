import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSurvivalRenderers} from '../src/survival/actors.js'
import {ENEMIES,PICKUP_CATEGORIES} from '../src/survival/data.js'
import {BARRIER_RADIUS,MAX_BLADES,MAX_CHESTS,MAX_ENEMIES,MAX_PICKUPS} from '../src/survival/arena.js'

function fixture(t){
  const scene=new T.Scene(),actors=createSurvivalRenderers(scene)
  t.after(()=>actors.dispose())
  const camera=new T.PerspectiveCamera(34,16/9,.25,180)
  camera.position.set(.56,.5,.56).setLength(17.5)
  camera.lookAt(0,.78,0)
  const named=s=>scene.getObjectByName(s)
  const visible=prefix=>{
    const found=[]
    scene.traverseVisible(node=>{if(node.name.startsWith(prefix))found.push(node)})
    return found
  }
  return {scene,actors,camera,named,visible}
}

function enemy(i,archetype='zombie'){
  return {...ENEMIES[archetype],id:i,x:(i%12-6)*.33,z:Math.floor(i/12)*.35-1,
    angle:.785,phase:i*.632,flash:0,maxHp:12,hp:3,hpTrail:9}
}

const entries=Object.keys(ENEMIES)
const matrixAt=(mesh,index=0)=>{const m=new T.Matrix4();mesh.getMatrixAt(index,m);return m}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)

test('one vitality draw covers every visible mob while detailed actor counts adapt to budget',t=>{
  const {actors,camera,named,visible}=fixture(t)
  const enemies=Array.from({length:MAX_ENEMIES},(_,i)=>enemy(i,entries[i%entries.length]))
  const bars:RenderNode=named('Enemy vitality')
  const {anchor,health}=bars.geometry.attributes
  for(const lod of [2,0,1,2]){
    assert.equal(actors.syncEnemies(enemies,.2,camera,lod),0)
    assert.equal(visible('Enemy vitality').length,1)
    assert.equal(bars.geometry.instanceCount,MAX_ENEMIES)
    const close=visible('enemy_').length
    assert.equal(close,[1,2,4][lod])
    assert.equal(visible('Crowd ').reduce((n,m)=>n+m.count,close),MAX_ENEMIES)
    for(let i=0;i<enemies.length;i++){
      const e=enemies[i]
      near(anchor.getX(i),e.x)
      near(anchor.getZ(i),e.z)
      assert.equal(anchor.getW(i),e.isBoss?2:e.isElite?1:0)
      near(health.getX(i),.25)
      near(health.getY(i),.75)
    }
  }
  actors.syncEnemies([],1,camera)
  assert.equal(visible('enemy_').length,0)
  assert.equal(visible('Crowd ').length,0)
  assert.equal(bars.visible,false)
})

test('camera culling, reused IDs and altitude apply to the body, bar and ground marker independently',t=>{
  const {actors,camera,named,visible}=fixture(t)
  const g=enemy(1,'elite_gargoyle')
  const offscreen={...enemy(2),x:400}
  const dead={...enemy(3),hp:0}
  const bar=(named('Enemy vitality') as RenderNode).geometry
  const {anchor}=bar.attributes
  actors.syncEnemies([g,offscreen,dead],0,camera)
  assert.equal(bar.instanceCount,1)
  const y=anchor.getY(0)
  const actor=named('enemy_elite_gargoyle')
  const oldY=actor.position.y
  g.lift=2
  actors.syncEnemies([g],0,camera)
  near(anchor.getY(0),y+2)
  near(actor.position.y,oldY+2)
  const ground=(named('Contact markers') as RenderNode).geometry.attributes.center
  near(ground.getX(0),g.x)
  near(ground.getY(0),g.z)
  const next=enemy(1,'elite_oracle')
  actors.syncEnemies([next],1,camera)
  assert.equal(actor.visible,false)
  assert.equal(visible('enemy_elite_oracle').length,1)
  assert.ok(visible('Regalia').length>0)
  camera.position.x+=400
  camera.lookAt(400,0,0)
  actors.syncEnemies([next,offscreen],2,camera)
  assert.equal(bar.instanceCount,1)
  near(anchor.getX(0),400)
})

test('the entire pickup capacity can belong to any one type without clipping or leaking the previous batch',t=>{
  const {actors,visible}=fixture(t)
  const drops=[...Object.values(PICKUP_CATEGORIES.coin.items),...Object.values(PICKUP_CATEGORIES.run.items)]
  for(const d of drops){
    const items=Array.from({length:MAX_PICKUPS},(_,i)=>({...d,pickupType:d.id,x:i,z:0,phase:.7}))
    actors.syncPickups(items,1,0,0)
    const meshes=visible('Loot ')
    assert.equal(meshes.length,1)
    assert.equal(meshes[0].count,MAX_PICKUPS)
    near(matrixAt(meshes[0],MAX_PICKUPS-1).elements[12],MAX_PICKUPS-1)
  }
  actors.syncPickups([],2)
  assert.deepEqual(visible('Loot '),[])
})

test('coffers retain their world transform as wards break and only the beacons rotate',t=>{
  const {actors,named,visible}=fixture(t)
  const list=Array.from({length:MAX_CHESTS},(_,i)=>{const value={
    id:i,x:2+i,z:-1.4,rotY:Math.PI*.25,chestType:'barrier',barrierHp:3,barrierMaxHp:12
  };return value as typeof value & {barrierBroken?:boolean}})
  actors.chests.sync(list,.25)
  const coffer=named('Coffer barrier'),ward:RenderNode=named('Coffer wards')
  assert.equal(coffer.count,MAX_CHESTS)
  assert.equal(ward.count,MAX_CHESTS)
  const before=matrixAt(coffer)
  near(before.elements[0],Math.SQRT1_2)
  near(before.elements[12],2)
  near(before.elements[14],-1.4)
  near(new T.Vector3().setFromMatrixScale(matrixAt(ward)).x,BARRIER_RADIUS)
  near(ward.instanceColor.getX(0),.25)
  list[0].barrierBroken=true
  actors.chests.sync(list,1.2)
  assert.deepEqual(matrixAt(coffer),before)
  assert.equal(ward.count,MAX_CHESTS-1)
  assert.equal(named('Treasure beacons').count,5)
  actors.chests.sync([],2)
  assert.deepEqual(visible('Coffer '),[])
})

test('all orbit shuriken share a draw, retain upgraded size and release all owned resources exactly once',t=>{
  const {actors,named,scene}=fixture(t)
  const blades=Array.from({length:MAX_BLADES},(_,i)=>({angle:i*.5,x:6+i,z:7-i,size:1+i*.1}))
  actors.syncOrbitBlades(blades)
  const batch=named('Orbit shuriken')
  assert.equal(batch.count,MAX_BLADES)
  near(matrixAt(batch).elements[12],6)
  near(matrixAt(batch).elements[14],7)
  const scale=i=>new T.Vector3().setFromMatrixScale(matrixAt(batch,i)).x
  near(scale(MAX_BLADES-1)/scale(0),blades.at(-1).size)
  actors.syncOrbitBlades([])
  assert.equal(batch.visible,false)
  actors.syncEnemies(entries.map((name,i)=>enemy(i,name)),.3)
  const resources=new Set<DisposeSource>()
  scene.traverse((n:RenderNode)=>{
    if(n.isMesh){
      for(const obj of [n.geometry,n.material,n.isInstancedMesh?n as import('three').InstancedMesh:null]){
        if(obj&&!obj.userData?.shared)resources.add(obj)
      }
    }
  })
  let released=0
  for(const obj of resources)obj.addEventListener('dispose',()=>released++)
  actors.dispose()
  actors.dispose()
  assert.equal(released,resources.size)
  assert.equal(scene.children.length,0)
})

test('the initial shader pass has an off-scene cloak before the first caster enters close range',t=>{
  const {actors}=fixture(t)
  const {cloakedRig}=actors
  assert.equal(cloakedRig.parent,null)
  assert.ok(cloakedRig.getObjectByName('dummy_physics_cape'))
  actors.syncEnemies([enemy(0,'cultist')],0)
  assert.ok(cloakedRig.parent)
  actors.syncEnemies([],1)
  assert.equal(cloakedRig.parent,null)
})

test('prewarming respects a busy frame and cancels outstanding work on disposal',t=>{
  const callbacks=new Map()
  let token=0
  const request=globalThis.requestIdleCallback,cancel=globalThis.cancelIdleCallback
  t.after(()=>{
    if(request)globalThis.requestIdleCallback=request
    else delete globalThis.requestIdleCallback
    if(cancel)globalThis.cancelIdleCallback=cancel
    else delete globalThis.cancelIdleCallback
  })
  globalThis.requestIdleCallback=callback=>{callbacks.set(++token,callback);return token}
  globalThis.cancelIdleCallback=id=>callbacks.delete(id)
  const {scene,actors}=fixture(t)
  function run(available){
    assert.equal(callbacks.size,1)
    const [id,callback]=callbacks.entries().next().value
    callbacks.delete(id)
    callback({timeRemaining:()=>available})
  }
  const crowdCount=()=>{
    let count=0
    scene.traverse(n=>{if(n.name.startsWith('Crowd '))count++})
    return count
  }
  const start=crowdCount()
  run(0)
  assert.equal(crowdCount(),start)
  run(12)
  assert.equal(crowdCount(),start+1)
  assert.equal(callbacks.size,1)
  actors.dispose()
  assert.equal(callbacks.size,0)
  assert.equal(scene.children.length,0)
})
