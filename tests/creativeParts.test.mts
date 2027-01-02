import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {validate} from '../src/api/index.js'
import {presetToCreativeDoc} from '../src/catalog/creativeConvert.js'
import {createComposition} from '../src/core/compose.js'
import {evalEnvelope,EDGE_STYLES} from '../src/core/creativeMotion.js'
import {presetParts} from '../src/ui/presetParts.js'
import {koiHead} from '../src/packs/legends/art/creatures.js'
import {rewind} from '../src/packs/legends/art/mesh.js'

async function split(id){
  const doc=presetToCreativeDoc(id)
  doc.layers=await presetParts(doc.layers,{style:'cinematic',lod:0})
  assert.ok(validate(doc).ok)
  return doc
}

test('Tunnel Threads exposes independent original geometry without duplicating draws',async()=>{
  const doc=await split(4736)
  assert.deepEqual(doc.layers.map(l=>l.as),['event-horizons','threads','rings','time-glass-and-embers','refracted-air','glancing-rays'])
  assert.equal(new Set(doc.layers.map(l=>l.group)).size,1)
  doc.layers[1].solo=true
  const scene=createComposition(doc)
  scene.update(doc.duration*.5)
  const names=[]
  scene.group.traverseVisible((o:RenderNode)=>{if(o.geometry)names.push(o.name)})
  assert.deepEqual(names,['Fracture / Threads'])
  scene.dispose()
})

test('snow and mist retain all original instance rows in distinct editable bands',async()=>{
  for(const id of [57,63,129,140,610,759]){
    const base=presetToCreativeDoc(id)
    const fx=createComposition(base)
    let total=0
    fx.group.traverse((o:RenderNode)=>{if(o.geometry)total+=o.geometry.instanceCount})
    const doc=await split(id)
    assert.equal(doc.layers.length,2)
    const divided=createComposition(doc)
    const rows=[]
    divided.group.traverse((o:RenderNode)=>{if(o.geometry)rows.push(o.geometry.instanceCount)})
    assert.equal(rows.length,2)
    assert.ok(rows.every(n=>n>0))
    assert.equal(rows[0]+rows[1],total)
    fx.dispose()
    divided.dispose()
  }
})

test('edges run once on the track clock and preserve the authored envelope',async()=>{
  for(const style of EDGE_STYLES){
    const env={inStyle:style,outStyle:style,fadeIn:.25,fadeOut:.25}
    assert.equal(evalEnvelope(env,.73,0).alpha,0)
    assert.equal(evalEnvelope(env,.9,.125).alpha,.5)
    assert.equal(evalEnvelope(env,0,.5).alpha,1)
    assert.equal(evalEnvelope(env,.2,.875).alpha,.5)
    assert.equal(evalEnvelope(env,.3,1).alpha,0)
  }
  const doc=await split(4825)
  Object.assign(doc.layers[0],{speed:2,envelope:{inStyle:'spiral',fadeIn:.2,outStyle:'pop',fadeOut:.35}})
  assert.equal(validate(doc).ok,true)
  const scene=createComposition(doc)
  scene.update(doc.duration*.1)
  const part=scene.group.children[0].children[0]
  assert.ok(Math.abs(part.scale.x-.5)<1e-6)
  let mat
  part.traverse((o:RenderNode)=>{if(o.material)mat=o.material})
  assert.ok(Math.abs(mat.uniforms.uLayerOpacity.value-.5)<1e-6)
  assert.equal(mat.transparent,true)
  scene.update(doc.duration*.4)
  assert.equal(mat.transparent,false)
  scene.dispose()
})

test('koi stagger their apex and slow vertically before descending',()=>{
  rewind()
  for(const side of [-1,1]){
    const top=.468-side*.036
    const y=t=>koiHead(t,side).y
    assert.ok(y(top)>y(top-.08)&&y(top)>y(top+.08))
    assert.ok(y(top-.16)-y(top-.20)>y(top)-y(top-.04))
    assert.ok(y(top+.16)-y(top+.20)>y(top)-y(top+.04))
  }
})
