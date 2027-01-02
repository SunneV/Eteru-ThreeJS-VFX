import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCombatFx} from '../src/survival/combatFx.js'
import {MAX_ENEMY_ORBS,MAX_FIRE_ORBS,MAX_SHIELD_LAYERS,ORB_HEIGHT,layerRadius,shieldReach} from '../src/survival/combatFx/limits.js'

function fixture(t){
  const scene=new T.Scene(),fx=createCombatFx(scene)
  t.after(()=>fx.dispose())
  const baseRun={x:4,z:-7,shieldHitsMax:2,shieldHits:2,shieldRadius:2.1,shieldPct:1,fireOrbs:[],enemyOrbs:[]}
  const run:typeof baseRun & {shieldLayersMax?:number,shieldLayers?:number,shieldIntegrity?:number}=baseRun
  const dome=scene.getObjectByName('Ward hex')
  const batch=scene.getObjectByName('Distant orbs')
  const visible=()=>{
    const meshes=[]
    scene.traverseVisible((node:RenderNode)=>{if(node.isMesh)meshes.push(node)})
    return meshes
  }
  return {scene,fx,run,dome,batch,visible}
}

const orb=i=>({x:4+i*.3,y:ORB_HEIGHT,z:-7,vx:8,vz:3,radius:.4,age:.31})

test('a live strike lights the correct hexes on the spherical interception surface',t=>{
  const {fx,run,dome}=fixture(t)
  const u=(dome as RenderNode).material.uniforms
  fx.sync(run,0,.01,2)
  run.shieldHits--
  fx.block(-3,4,false)
  fx.sync(run,.05,.05,2)
  const strike=u.strikes.value.find(v=>v.w===.05)
  assert.ok(strike)
  const hit=new T.Vector3().copy(strike).multiplyScalar(dome.parent.scale.x)
  const reach=shieldReach(run.shieldRadius)
  assert.ok(Math.abs(hit.length()-run.shieldRadius)<1e-6)
  assert.ok(hit.distanceTo(new T.Vector3(-.6*reach,ORB_HEIGHT,.8*reach))<1e-6)
  assert.equal(u.damage.value,.5)
  assert.equal(u.fraction.value,-1)
  assert.equal(shieldReach(.45),0)
})

test('a broken shell stays at the impact point until its shards fade, then regrows on the player',t=>{
  const {fx,run,dome,visible}=fixture(t)
  const u=(dome as RenderNode).material.uniforms
  fx.sync(run,0,.016,2)
  run.shieldHits=run.shieldPct=0
  fx.block(0,0,true)
  fx.sync(run,.1,.1,2)
  assert.ok(u.fraction.value>0)
  assert.equal(u.hole.value.y,u.radius.value)
  const impact=dome.parent.position.clone()
  run.x+=4
  fx.sync(run,.25,.15,2)
  assert.deepEqual(dome.parent.position,impact)
  for(let i=1;i<=7;i++)fx.sync(run,.25+i/10,.1,2)
  assert.equal(visible().length,0)
  run.shieldHits=run.shieldPct=1
  fx.sync(run,1,.05,2)
  assert.ok(visible().includes(dome))
  assert.equal(dome.parent.position.x,run.x)
  assert.equal(u.fraction.value,-1)
})

test('only depleted layers fracture and each hit uses the radius at its own contact time',t=>{
  const {scene,fx,run,visible}=fixture(t)
  const shells=Array.from({length:MAX_SHIELD_LAYERS},(_,i)=>
    scene.getObjectByName('Aegis '+(i+1)).getObjectByName('Ward hex'))
  const live=()=>visible().filter(n=>n.name==='Ward hex'&&n.material.uniforms.fraction.value<0)
  function charge(count,integrity=1){
    run.shieldLayersMax=MAX_SHIELD_LAYERS
    run.shieldLayers=count
    run.shieldRadius=layerRadius(3.12,count,MAX_SHIELD_LAYERS)
    run.shieldHitsMax=3*MAX_SHIELD_LAYERS
    run.shieldHits=3*(count-1+integrity)
    run.shieldIntegrity=integrity
  }
  charge(4)
  fx.sync(run,0,.01,2)
  assert.equal(live().length,4)
  assert.equal(new Set(shells.map((s:RenderNode)=>s.geometry)).size,1)
  assert.equal(new Set(shells.map((s:RenderNode)=>s.material.uniforms.strikes.value)).size,4)
  fx.block(-1,0,true)
  fx.block(0,1,true)
  fx.block(1,0,false)
  charge(2,1/3)
  fx.sync(run,.1,.1,1)
  assert.equal(live().length,2)
  for(let i=1;i<=4;i++){
    const shell:RenderNode=shells[i-1]
    const r=layerRadius(3.12,i,4)
    const u=shell.material.uniforms
    assert.ok(Math.abs(u.radius.value*shell.parent.scale.x-r)<1e-6)
    if(i>2){
      assert.ok(u.fraction.value>0)
      assert.ok(Math.abs(u.hole.value.y*shell.parent.scale.x-ORB_HEIGHT)<1e-6)
    }
    if(i===2)assert.ok(Math.abs(u.damage.value-2/3)<1e-6)
  }
  run.z+=4
  fx.sync(run,.2,.1,0)
  assert.equal(shells[3].parent.position.z,run.z-4)
  assert.equal(shells[1].parent.position.z,run.z)
  charge(3,1/3)
  fx.sync(run,.4,.2,0)
  assert.equal(live().length,3)
  assert.equal(shells[2].parent.position.z,run.z)
})

test('guided shots keep a piercing tip and cage at minimum detail until reflected',t=>{
  const {fx,run,visible}=fixture(t)
  run.enemyOrbs=[{...orb(1),guided:true}]
  fx.sync(run,.1,.1,0)
  const accents=visible().find(n=>n.isInstancedMesh)
  assert.equal(accents.count,5)
  run.enemyOrbs[0].reflected=true
  fx.sync(run,.2,.1,0)
  assert.equal(accents.visible,false)
})

test('LOD always covers the entire volley and gives detailed slots to nearby shots',t=>{
  const {fx,run,visible,batch}=fixture(t)
  run.fireOrbs=Array.from({length:MAX_FIRE_ORBS},(_,i)=>orb(i)).reverse()
  run.enemyOrbs=Array.from({length:MAX_ENEMY_ORBS},(_,i)=>orb(i+1))
  run.enemyOrbs[0].reflected=true
  const {center,flight}=(batch as RenderNode).geometry.attributes
  for(const lod of [2,0,1,2,0]){
    fx.sync(run,1,.016,lod)
    const heads=visible().filter(n=>n.material.uniforms?.uSeed&&n.geometry.type==='IcosahedronGeometry')
    assert.equal(heads.length+(batch as RenderNode).geometry.instanceCount,MAX_FIRE_ORBS+MAX_ENEMY_ORBS)
    if(lod){
      assert.ok(heads.some(h=>Math.abs(h.position.x-run.x)<1e-5))
    }else{
      assert.equal(heads.length,0)
      assert.equal(center.getW(0),Math.fround(run.fireOrbs[0].radius))
      assert.equal(flight.getW(MAX_FIRE_ORBS),0,'reflected shots change allegiance')
      assert.equal(flight.getW(MAX_FIRE_ORBS+1),1)
    }
  }
})

test('impact burst buffers stay bounded, reset cleanly and release owned resources once',t=>{
  const {scene,fx,run,visible}=fixture(t)
  const resources=new Set<DisposeSource>()
  scene.traverse((node:RenderNode)=>{
    if(node.isInstancedMesh)resources.add(node as import('three').InstancedMesh)
    if(node.isMesh)resources.add(node.geometry).add(node.material)
  })
  let disposed=0
  for(const resource of resources)resource.addEventListener('dispose',()=>disposed++)
  function burst(count){
    for(let i=0;i<count;i++)fx.orbImpact(i,2,1,-1,2,Boolean(i%2))
    fx.sync(run,1,.04,2)
    return visible().length
  }
  assert.equal(burst(24),burst(240))
  assert.ok(visible().length>1)
  fx.reset()
  assert.deepEqual(visible(),[])
  fx.dispose()
  fx.dispose()
  assert.equal(disposed,resources.size)
  assert.equal(scene.children.length,0)
})
