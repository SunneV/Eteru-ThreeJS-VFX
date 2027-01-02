import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {effects,byId} from '../src/catalog/collection.js'
import {barrierCatalog,barrierOf} from '../src/combat/barrierCatalog.js'
import {createBarrierOverlay} from '../src/combat/barrierOverlay.js'

test('all dedicated ward families retain stable IDs and original palettes',()=>{
  assert.equal(new Set(barrierCatalog.map(e=>e.id)).size,barrierCatalog.length)
  for(const e of effects.filter(e=>['shield','wall','bastion','aureole'].includes(e.kind))){
    assert.ok(barrierOf(e.id),e.short)
  }
  for(const e of barrierCatalog){
    assert.equal(barrierOf(String(e.id)),e)
    assert.deepEqual(e.colors,byId.get(e.id).colors)
    assert.ok(['hex','glass','prism','tide'].includes(e.profile))
  }
  for(const id of [0,null,826,835,849,2873,4653])assert.equal(barrierOf(id),null)
  assert.equal(createBarrierOverlay(new T.Group(),0),null)
})

test('personal ward impact is spatially anchored and deterministic after seeking',()=>{
  const group=new T.Group(),center=new T.Vector3(-3,1.3,-1)
  const normal=new T.Vector3(1,.17,.22).normalize()
  const point=center.clone().add(new T.Vector3(.05,-.2,.25))
  for(const e of barrierCatalog){
    const layer=createBarrierOverlay(group,e.id),root=group.children[0]
    for(const t of [3.15,4,1,3.15]){
      layer.update(t,center,normal,1.15,point,t-3)
      const panel:RenderNode=root.children.find(n=>n.visible)
      assert.ok(panel?.material?.fragmentShader,e.name)
      const u=panel.material.uniforms
      const local=(u.site??u.hitA??u.contact).value
      const elapsed=(u.hit??u.phaseA??u.age).value
      assert.equal(elapsed,t-3,e.name)
      assert.ok(root.localToWorld(local.clone()).distanceTo(point)<1e-6,e.name)
    }
    layer.update(7,center,normal,1.15,null,0,0)
    assert.equal(root.visible,false)
    layer.dispose()
    assert.equal(group.children.length,0)
  }
})
