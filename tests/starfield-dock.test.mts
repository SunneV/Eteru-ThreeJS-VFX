import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDock} from '../src/starfield/dock.js'
import {formation} from '../src/starfield/formation.js'
import {pilot} from '../src/starfield/flight.js'
import {campaign} from '../src/starfield/campaign.js'
import {yard,outfit} from '../src/starfield/catalog.js'

function hangar(t){
  const scene=new T.Scene(),dock=createDock(scene)
  t.after(dock.dispose)
  const berth=scene.getObjectByName('Orbital drydock')
  const pads=berth.getObjectByName('Magnetic keel couplers')
  const pistons=berth.getObjectByName('Telescopic launch pistons')
  function moor(ship){
    const player=pilot(outfit(campaign({ship,ships:[ship]})),0,0)
    const flight=formation(scene,[player],0,null)
    flight.update(3.1,.016,[])
    return flight
  }
  return {berth,dock,pads,pistons,moor}
}

function tip(mesh,i,y=0){
  const m=new T.Matrix4()
  mesh.getMatrixAt(i,m)
  return new T.Vector3(0,y,0).applyMatrix4(m)
}

test('each pair of telescopic arms meets the actual moving keel of every ship',t=>{
  const {berth,dock,pads,pistons,moor}=hangar(t)
  for(const ship of yard){
    const flight=moor(ship.key),actor=flight.actors[0]
    const pos=actor.group.position.clone(),q=actor.group.quaternion.clone()
    const shell=new T.Mesh(actor.armor.geometry,actor.armor.material)
    dock.update(actor,3.1,0)
    assert.deepEqual(actor.group.position,pos)
    assert.ok(actor.group.quaternion.equals(q))
    for(let i=0;i<4;i++){
      const point=tip(pads,i)
      for(let j=0;j<2;j++)assert.ok(tip(pistons,i*2+j,1).distanceTo(point)<1e-5)
      point.add(berth.position).sub(pos).applyQuaternion(q.clone().invert())
      const ray=new T.Raycaster(new T.Vector3(point.x,-16,point.z),new T.Vector3(0,1,0))
      const [hit]=ray.intersectObject(shell,false)
      assert.ok(hit&&hit.point.distanceTo(point)<.001,ship.key+' pad '+i)
    }
    flight.dispose()
  }
})

test('couplers release before movement, the port passes astern and can be revisited',t=>{
  const {berth,dock,pads,moor}=hangar(t)
  const fleet=moor('meridian'),actor=fleet.actors[0]
  t.after(fleet.dispose)
  assert.equal(berth.visible,false)
  dock.update(actor,0,0)
  const initial=(pads as RenderNode).instanceMatrix.array.slice()
  dock.update(actor,.48,.1)
  assert.ok(tip(pads,0).y<initial[13]&&tip(pads,0).y>.34)
  dock.update(actor,1.08,.225)
  assert.ok(Math.abs(berth.position.x)<1e-6)
  for(let i=0;i<4;i++)assert.ok(Math.abs(tip(pads,i).y-.34)<1e-6)
  let previous=0
  for(let i=24;i<100;i++){
    dock.update(actor,4.8*i/100,i/100)
    assert.ok(berth.position.x<previous)
    previous=berth.position.x
  }
  assert.ok(previous< -90)
  dock.update(actor,4.8,1)
  assert.equal(berth.visible,false)
  dock.update(actor,0,0)
  assert.deepEqual((pads as RenderNode).instanceMatrix.array,initial)
  assert.equal(berth.visible,true)
  dock.hide()
  assert.equal(berth.visible,false)
})

test('docking hardware is batched, shared and released exactly once',t=>{
  const {berth,dock}=hangar(t)
  let draws=0,triangles=0
  const resources=new Map()
  berth.traverse((o:RenderNode)=>{
    if(!o.isMesh)return
    draws++
    triangles+=(o.geometry.instanceCount??o.count??1)*o.geometry.index.count/3
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
    for(const r of (o.isInstancedMesh?[o,o.geometry,o.material]:[o.geometry,o.material]) as import('../src/core/renderNode.js').DisposeSource[]){
      if(resources.has(r))continue
      resources.set(r,0)
      r.addEventListener('dispose',()=>resources.set(r,resources.get(r)+1))
    }
  })
  assert.ok(draws<=6&&triangles<=28000)
  dock.dispose()
  dock.dispose()
  assert.equal(berth.parent,null)
  for(const count of resources.values())assert.equal(count,1)
})
