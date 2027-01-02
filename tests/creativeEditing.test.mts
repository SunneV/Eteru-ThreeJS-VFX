import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {validate} from '../src/api/index.js'
import {createComposition} from '../src/core/compose.js'
import {duplicateTrack} from '../src/core/creativeGroups.js'
import {createEmptyCreativeDoc,createBlockLayer} from '../src/catalog/creativeConvert.js'
import {blockComponents,presetComponents,instanceOfPart} from '../src/ui/partLibrary.js'
import {addCue,addMarker,editTiming} from '../src/ui/creativeCues.js'
import {cameraPose,moveKey,storeFrame} from '../src/core/cameraKeys.js'
import {assignSpline} from '../src/core/creativeMotion.js'

test('all block parts and Tunnel Threads are independently usable draw groups',async()=>{
  const parts=await blockComponents()
  assert.equal(parts.length,200)
  const portal=await presetComponents(4736,{style:'cinematic',lod:0})
  assert.equal(portal.length,6)
  assert.equal(new Set(parts.map(p=>p.id)).size,parts.length)
  for(const part of [...parts,...portal]){
    const doc=createEmptyCreativeDoc()
    doc.layers.push(instanceOfPart(part,doc,{at:[.1,.9]}))
    assert.ok(validate(doc).ok,part.id)
    const fx=createComposition(doc)
    fx.update(1.3)
    let meshes=0
    fx.group.traverse((o:RenderNode)=>{if(o.geometry)meshes++})
    assert.ok(meshes>0,part.id)
    fx.dispose()
  }
})

test('a moving beam keeps a subdivided, curved core through LOD changes',()=>{
  const doc=createEmptyCreativeDoc()
  const layer=createBlockLayer('blk-beam-tube')
  assignSpline(layer,[[-4,1,0],[0,2,2],[4,1,0]])
  doc.layers.push(layer)
  assert.ok(validate(doc).ok)
  const fx=createComposition(doc)
  for(const lod of [0,2,1]){
    fx.setLOD(lod)
    fx.update(1.7)
    let core
    fx.group.traverse(o=>{if(o.name.endsWith('beam-core'))core=o})
    assert.ok(core.geometry.parameters.heightSegments>=32)
    assert.match(core.material.customProgramCacheKey(),/spline-bend/)
  }
  fx.dispose()
})

test('duplicating an isolated track preserves the exact seed, path, timing and scatter',()=>{
  const doc=createEmptyCreativeDoc()
  const layer=createBlockLayer('blk-impact-flash',{seed:789,array:{pattern:'scatter',count:3},at:[.1,.9]})
  doc.layers=[layer,createBlockLayer('blk-runic-ring')]
  const copy=duplicateTrack(doc,0)
  assert.equal(copy.layers.length,3)
  assert.deepEqual({...copy.layers[1],as:layer.as},layer)
  assert.notEqual(copy.layers[1].effect,layer.effect)
  const fx=createComposition(copy)
  fx.update(1)
  const [a,b]=fx.getLayerStates()
  assert.deepEqual(a.clonePositions,b.clonePositions)
  fx.dispose()
})

test('editable markers retain stable IDs and linked offsets after deleting and adding markers',()=>{
  const doc=createEmptyCreativeDoc()
  addMarker(doc,.01)
  const b=addMarker(doc,.25)
  doc.beats.shift()
  addMarker(doc,.8)
  doc.layers.push(createBlockLayer('blk-runic-ring',{beatAnchor:b.id,at:[.3,.5]}))
  editTiming(doc,'beat:'+b.id+':label','First splash')
  editTiming(doc,'beat:'+b.id+':color','#12ef44')
  editTiming(doc,'beat:'+b.id+':at',doc.duration*.45)
  assert.equal(doc.beats[0].label,'First splash')
  assert.equal(doc.beats[0].color,'#12ef44')
  assert.deepEqual(doc.layers[0].at,[.5,.7])
  assert.ok(validate(doc).ok)
})

test('independent impacts sample display time even during hit stop and preview mute live',()=>{
  const doc=createEmptyCreativeDoc()
  addCue(doc,'hitstop',.1)
  addCue(doc,'hitstop',.3)
  addCue(doc,'bloom',.6)
  editTiming(doc,'cue:postFx:0:bloomSpike',3)
  assert.equal(doc.timeWarp.length,2)
  assert.ok(validate(doc).ok)
  const fx=createComposition(doc)
  fx.update(.6*doc.duration)
  assert.ok(fx.getPostFx().bloomSpike>2.99)
  const draft=structuredClone(doc)
  draft.postFx[0].mute=true
  fx.previewLayers([],draft)
  fx.update(.6*doc.duration)
  assert.equal(fx.getPostFx().bloomSpike,0)
  fx.dispose()
})

test('camera keys sample absolute time, ease, hold, retime and serialize into the project',()=>{
  const doc=createEmptyCreativeDoc()
  const a={eye:[1,3,7],aim:[0,1,0],fov:36,roll:0}
  const b={eye:[5,5,7],aim:[0,3,0],fov:48,roll:12}
  const start=storeFrame({},.1,a,true)
  const shot=storeFrame(start,.9,b)
  assert.equal(start.keys.length,1)
  assert.equal(cameraPose(shot,.5).roll,6)
  assert.deepEqual(cameraPose(shot,.5).eye,[3,4,7])
  const updated=storeFrame(shot,.1,{...a,ease:'hold'})
  assert.equal(cameraPose(updated,.7).fov,36)
  const linear=storeFrame(shot,.1,{...a,ease:'linear'})
  assert.equal(cameraPose(linear,.3).fov,39)
  doc.cameraTrack={keys:moveKey(shot.keys,1,.6)}
  assert.equal(cameraPose(doc.cameraTrack,.75).roll,12)
  assert.ok(validate(JSON.parse(JSON.stringify(doc))).ok)
  doc.cameraTrack.keys.reverse()
  assert.equal(validate(doc).ok,false)
})
