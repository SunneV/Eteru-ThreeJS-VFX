import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import '../src/runtime.js'
import {atlas} from '../src/packs/atlas/pack.js'
import {render} from '../src/packs/atlas/runtime.js'
import {byId,effects} from '../src/catalog/collection.js'
import {presetToCreativeDoc,createEmptyCreativeDoc} from '../src/catalog/creativeConvert.js'
import {validate} from '../src/api/index.js'
import {miniComponents,instanceOfPart} from '../src/ui/partLibrary.js'
import {disposeTree} from '../src/engine/engine.js'
import {createComposition} from '../src/core/compose.js'
import {createCombat} from '../src/combat/runtime.js'
import {barrierCatalog} from '../src/combat/barrierCatalog.js'

function fingerprint(group){
  const hash=createHash('sha256')
  group.traverseVisible(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.count)return
    hash.update(mesh.name)
    const {pigment,medium}=mesh.geometry.attributes
    for(const attr of [mesh.instanceMatrix,pigment,medium].filter(Boolean)){
      const buffer=attr.array.subarray(0,mesh.count*attr.itemSize)
      assert.ok(buffer.every(Number.isFinite),mesh.name)
      hash.update(buffer)
    }
  })
  return hash.digest('hex')
}

test('Volume Atlas has unique names, reusable block mappings and deterministic density at every sampled phase',()=>{
  const existing=new Set(effects.filter(e=>e.kind!=='atlas').map(e=>e.short.toLowerCase()))
  const motions=new Set(),sources=new Set()
  for(const s of atlas){
    const r=byId.get(s.id)
    assert.equal(existing.has(r.short.toLowerCase()),false,r.short)
    existing.add(r.short.toLowerCase())
    if(s.source)sources.add(s.source)
    const blocks=presetToCreativeDoc(r.id,{mode:'blocks'})
    assert.equal(blocks.layers.length,s.parts.split(' ').length,r.short)
    assert.ok(validate(blocks).ok,r.short)
    const group=new T.Group()
    const draw=render(group,{...r,density:2,seed:733})
    const frames=[]
    for(const u of [.09,.26,.42,.69,.88,.42]){
      draw(r.duration*u)
      assert.ok(group.getObjectByName('Medium').count>0,r.short)
      frames.push(fingerprint(group))
    }
    assert.equal(frames[2],frames[5],r.short)
    assert.ok(!motions.has(frames.join()),r.short)
    motions.add(frames.join())
    draw(r.duration)
    assert.ok(group.children.every(m=>!m.visible))
    disposeTree(group)
  }
  assert.equal(sources.size,99)
  assert.equal(motions.size,100)
})

test('every mini can be dropped, serialized, rendered alone and scrubbed backwards',()=>{
  const rows=miniComponents(),keys=new Set()
  for(const part of rows){
    assert.ok(!keys.has(part.id))
    keys.add(part.id)
    const doc=createEmptyCreativeDoc()
    doc.layers.push(instanceOfPart(part,doc,{at:[0,1]}))
    const saved=JSON.parse(JSON.stringify(doc))
    assert.ok(validate(saved).ok,part.id)
    const fx=createComposition(saved)
    const frames=[]
    for(const u of [.36,.75,.36]){
      fx.update(fx.duration*u)
      assert.ok(fx.group.getObjectByName('Medium')?.count>0,part.id)
      frames.push(fingerprint(fx.group))
    }
    assert.equal(frames[0],frames[2],part.id)
    fx.dispose()
  }
  assert.equal(keys.size,516)
})

test('native wards and three Combat responses follow the resolved hit',()=>{
  assert.equal(barrierCatalog.filter(e=>e.renderer==='atlas'&&e.native).length,5)
  for(const [type,variant] of [['orb','orchard'],['lightning','tempest'],['lightning','urchin']]){
    for(const defense of ['hit','ward','evade','guard']){
      const fx=createCombat({type,variant,defenses:[defense],enemies:1,count:1})
      const node=fx.group.getObjectByName('Atlas contact'),event=fx.plan.events[0]
      fx.update(event.contact+.38)
      assert.equal(node.visible,defense==='hit',variant+' '+defense)
      if(node.visible){
        assert.ok(node.getObjectByName('Medium').count)
        assert.equal(node.position.x,event.end.x)
        assert.equal(node.position.z,event.end.z)
      }
      fx.update(event.contact-.08)
      assert.equal(node.visible,false)
      fx.dispose()
    }
  }
})
