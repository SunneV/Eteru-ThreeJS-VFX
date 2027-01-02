import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDashFx} from '../src/survival/dashFx.js'
import {DASH_LEVELS} from '../src/survival/data.js'
import {MAX_TRAILS,dashTransfer} from '../src/survival/movement.js'

function route(level,element){
  const {distance,duration}=DASH_LEVELS[level-1]
  return {ax:-4,az:5,bx:-4+distance,bz:5,level,element,duration,life:2.5,radius:1.04,id:71,age:.31}
}

function fixture(t){
  const scene=new T.Scene(),fx=createDashFx(scene)
  t.after(()=>fx.dispose())
  function draw(dashes,preview=null,lod=2){
    fx.sync({dashes,dashPreview:preview},1,.016,lod)
    const active=[]
    scene.traverseVisible((node:RenderNode)=>{
      if(node.isInstancedMesh&&node.count)active.push(node)
    })
    return active
  }
  return {scene,fx,draw}
}

test('Rift Gate preview and crossing share exact world endpoints and a pair of 3D doorways',t=>{
  const {scene,draw}=fixture(t),d=route(3,null)
  draw([],d)
  const entry=scene.getObjectByName('Rift entrance'),exit=scene.getObjectByName('Rift exit')
  assert.deepEqual([entry.position.x,entry.position.z,exit.position.x,exit.position.z],[d.ax,d.az,d.bx,d.bz])
  assert.ok(entry.visible&&exit.visible)
  draw([d])
  for(const gate of [entry,exit]){
    assert.ok(gate.getObjectByName('box').count>0)
    assert.ok(gate.getObjectByName('Medium').count>0)
  }
  d.age=.63
  draw([d])
  assert.ok(!entry.visible&&!exit.visible,'gates close before elemental damage ends')
})

test('Blink and teleport leave crystals only after the actual transfer',t=>{
  const {scene,draw}=fixture(t)
  const crystals=scene.getObjectByName('crystal')
  for(const level of [2,3]){
    const d=route(level,'ice')
    d.age=d.duration*dashTransfer(level)-.01
    draw([d])
    assert.equal(crystals.count,0)
    d.age+=.12
    draw([d])
    assert.ok(crystals.count>0)
    d.age=d.life
    assert.equal(draw([d]).length,0)
  }
})

test('six concurrent elemental wakes stay inside the Atlas buffers at each LOD',t=>{
  const {draw}=fixture(t)
  for(const [element,shape] of [['fire','Medium'],['ice','crystal'],['earth','rock']]){
    const dashes=Array.from({length:MAX_TRAILS},(_,id)=>({...route(3,element),id}))
    const counts=[]
    for(const lod of [0,1,2]){
      const active=draw(dashes,null,lod)
      const volume=active.find(node=>node.name===shape)
      assert.ok(volume?.count>0)
      counts.push(volume.count)
      for(const mesh of active){
        assert.ok(mesh.count<=mesh.instanceMatrix.count)
        const values=mesh.instanceMatrix.array.subarray(0,mesh.count*16)
        assert.ok(values.every(Number.isFinite))
      }
    }
    assert.ok(counts[0]<counts[2])
  }
})

test('movement effects ignore invalid short routes, freeze while paused and reset on restart',t=>{
  const {scene,fx,draw}=fixture(t)
  const d=route(2,'earth')
  const matrix=()=>Array.from(draw([d]).find(node=>node.name==='rock').instanceMatrix.array)
  assert.deepEqual(matrix(),matrix())
  assert.equal(draw([{...d,bx:d.ax,bz:d.az}]).length,0)
  draw([d])
  fx.reset()
  scene.traverseVisible((node:RenderNode)=>assert.ok(!node.isMesh))
  assert.ok(draw([d]).length>0)
  fx.dispose()
  fx.dispose()
  assert.equal(scene.children.length,0)
})
