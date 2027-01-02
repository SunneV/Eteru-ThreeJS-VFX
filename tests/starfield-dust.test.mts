import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {drift} from '../src/starfield/drift.js'
import {formation} from '../src/starfield/formation.js'

function setup(t,key='shrike'){
  const scene=new T.Scene(),quality={density:1}
  const battle=battleFor(campaign({ship:key,ships:[key],racks:{shrike:['pulse','beam']}}),0)
  const pilot=battle.units[0],dust=drift(scene,quality)
  const mesh:RenderNode=scene.getObjectByName('Local interstellar dust')
  t.after(()=>disposeTree(scene))
  return {scene,pilot,battle,dust,mesh,quality,u:mesh.material.uniforms}
}

test('one static interleaved buffer retains eight world scales at every graphics level',t=>{
  const {scene,pilot,dust,mesh,quality}=setup(t)
  const {geometry}:RenderNode=mesh
  assert.equal(scene.children.length,1)
  assert.equal((mesh as RenderNode).isPoints,true)
  const {position,grain,band}=geometry.attributes
  assert.equal(position.data,grain.data)
  assert.equal(position.data,band.data)
  assert.ok(position.data.array.byteLength<=164*1024)
  const before=position.data.array.slice()
  for(const [density,budget] of [[1,5120],[.68,3200],[.39,2000],[.21,1000]]){
    quality.density=density
    pilot.x+=2
    dust.update(pilot,5-density,1920,1080)
    const scales=new Set<number>()
    const n=geometry.drawRange.count
    assert.ok(n<=budget)
    for(let i=0;i<n;i++)if(band.getX(i)>0)scales.add(band.getX(i))
    assert.equal(scales.size,8)
    assert.ok(Math.min(...scales)<6&&Math.max(...scales)>140)
    assert.equal((mesh as RenderNode).material.depthWrite,false)
  }
  assert.deepEqual(before,position.data.array)
  dust.update(null,undefined,1920,1080)
  assert.equal(mesh.visible,false)
})

test('shield glints use the rolled pose and surviving sectors without changing the combat clock or reserves',t=>{
  const {dust,u,pilot}=setup(t)
  pilot.sectors=[0,.5,1,1.25,0,.25].map(k=>k*pilot.spec.shield)
  pilot.heading=2.3
  const snapshot=structuredClone(pilot)
  const group=new T.Group()
  group.position.set(-2,.1,8)
  group.rotation.set(.12,-pilot.heading,.26)
  group.updateMatrixWorld()
  const flight={actors:[{group}]}
  dust.update(pilot,.51,900,450,flight)
  assert.deepEqual(Array.from(u.charge.value),[0,.5,1,1.25,0,.25])
  assert.equal(u.heading.value,pilot.heading)
  assert.deepEqual(u.ship.value.toArray().slice(0,3),group.position.toArray())
  assert.ok(u.hull.value.equals(new T.Matrix3().setFromMatrix4(group.matrixWorld)))
  assert.deepEqual(pilot,snapshot)
  pilot.shields=false
  dust.update(pilot,.52,900,450,flight)
  assert.ok(u.charge.value.every(x=>x===0))
  pilot.shields=true
  pilot.hp=0
  dust.update(pilot,.53,900,450,flight)
  assert.ok(u.charge.value.every(x=>x===0))
})

test('a live laser illuminates only its reached segment and follows a moving muzzle',t=>{
  const {battle,scene,pilot,u,dust}=setup(t)
  const fleet=formation(scene,battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const gun=pilot.spec.loadout.find(g=>g.key==='beam')
  const shot={type:'shot',id:gun.fx,serial:4,source:0,target:1,weapon:gun.key,time:1,flight:.4,power:1}
  fleet.update(1,1/60,[shot])
  dust.update(pilot,1,1280,720,fleet)
  assert.equal(u.lamps.value,1)
  const from=new T.Vector3().fromArray(u.start.value)
  assert.ok(from.distanceTo(new T.Vector3().fromArray(u.end.value))<1e-4)
  pilot.z+=2.5
  fleet.update(1.2,1/60,[])
  dust.update(pilot,1.2,1280,720,fleet)
  const muzzle=new T.Vector3().fromArray(u.start.value)
  assert.ok(muzzle.distanceTo(from)>2)
  fleet.illuminate((trace,round)=>{
    const mid=trace.releases.value[0].clone().lerp(trace.intercepts.value[0],.5)
    mid.multiplyScalar(round.scale.x).add(round.position)
    assert.ok(mid.distanceTo(new T.Vector3().fromArray(u.end.value))<1e-4)
  })
  fleet.update(1.8,1/60,[])
  dust.update(pilot,1.8,1280,720,fleet)
  assert.equal(u.lamps.value,0)
})

test('a cold-ejected torpedo lights its rising arc rather than the straight sight line',t=>{
  const {battle,scene,pilot,u,dust}=setup(t,'manta')
  const fleet=formation(scene,battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const gun=pilot.spec.loadout.find(g=>g.key==='torpedo')
  const shot={type:'shot',id:gun.fx,serial:3,source:0,target:1,weapon:gun.key,time:.5,flight:1,power:1}
  fleet.update(.5,1/60,[shot])
  fleet.update(1,1/60,[])
  dust.update(pilot,1,1280,720,fleet)
  assert.equal(u.lamps.value,1)
  const head=new T.Vector3().fromArray(u.end.value)
  assert.ok(head.y>1)
  assert.ok(head.x>pilot.x&&head.x<(pilot.x+battle.units[1].x)*.5)
  assert.ok(head.x>u.start.value[0])
  assert.ok(u.light.value[0]>u.light.value[2])
})

test('salvo lighting is capped, retires without a glow and reuses the upload buffers',t=>{
  const {battle,scene,pilot,u,dust,quality}=setup(t)
  const fleet=formation(scene,battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const gun=pilot.spec.loadout.find(g=>g.key==='beam')
  const shots=Array.from({length:6},(_,serial)=>({type:'shot',id:gun.fx,serial,
    source:0,target:1,weapon:gun.key,time:1,flight:.4,power:1}))
  fleet.update(1,1/60,shots)
  const light=u.light.value
  for(const [density,limit] of [[1,4],[.39,2],[.21,1]]){
    quality.density=density
    dust.update(pilot,1,1280,720,fleet)
    assert.equal(u.lamps.value,limit)
    assert.equal(u.light.value,light)
  }
  fleet.update(2,1/60,[])
  dust.update(pilot,2,1280,720,fleet)
  assert.equal(u.lamps.value,0)
})
