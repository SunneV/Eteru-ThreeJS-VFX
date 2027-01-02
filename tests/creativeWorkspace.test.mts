import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {validate} from '../src/api/index.js'
import {mergeTracks,splitTrack} from '../src/core/creativeGroups.js'
import {createComposition} from '../src/core/compose.js'
import {createEmptyCreativeDoc,presetToCreativeDoc,createBlockLayer} from '../src/catalog/creativeConvert.js'
import {compositionShot,heldTime,impactMotion} from '../src/engine/impactMotion.js'

test('empty projects serialize and render without a placeholder',()=>{
  const doc=createEmptyCreativeDoc()
  assert.deepEqual(doc.beats,[])
  assert.equal(doc.colorDirector.enabled,false)
  assert.equal(doc.cameraTrack,undefined)
  assert.equal(validate(doc).ok,true)
  const instance=createComposition(doc)
  instance.update(1)
  assert.deepEqual(instance.layers,[])
  assert.equal(instance.group.children.length,0)
  instance.dispose()
})

test('merging and splitting clips preserves offsets and nested settings',()=>{
  const doc={format:'eteru-vfx/1',level:'composition',name:'Example',duration:6,layers:[
    createBlockLayer('blk-hex-barrier',{at:[.2,.7]}),
    createBlockLayer('blk-impact-flash',{at:[.6,.8]})
  ]}
  const saved=structuredClone(doc)
  const joined=mergeTracks(doc,new Set(doc.layers.map(l=>l.as)))
  assert.deepEqual(doc,saved)
  assert.ok(validate(joined.doc).ok)
  assert.equal(joined.doc.layers.length,1)
  assert.deepEqual(joined.doc.layers[0].at,[.2,.8])
  const restored=splitTrack(joined.doc,joined.select)
  assert.deepEqual(restored.doc,doc)
})

test('camera motion follows the selected impact and hit stop on any Creative timeline',()=>{
  const hoshi=compositionShot(presetToCreativeDoc(4824))
  assert.equal(hoshi.at,.26)
  assert.equal(hoshi.holdMs,135)
  const shot=compositionShot({cameraTrack:{at:.65,holdMs:180,fov:43,shake:.76}})
  assert.equal(heldTime(shot,1,6),1)
  assert.ok(Math.abs(heldTime(shot,4,6)-3.9)<1e-6)
  assert.equal(heldTime(shot,6,6),6)
  assert.ok(impactMotion(shot,.65).fovDeg<-10)
  assert.ok(impactMotion(shot,.65).blur>.99)
  assert.equal(impactMotion(shot,1).blur,0)
})
