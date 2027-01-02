import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {categories,effects} from '../src/catalog/legacy.js'
import {byId} from '../src/catalog/collection.js'
import {breakdownOf,buildSoloPartDocument} from '../src/catalog/breakdown.js'
import {sanitizeSoloParams} from '../src/catalog/breakdownParameters.js'
import {
  createPresetLayer,ensureCreativeComposition,presetToCreativeDoc,
  sanitizeBlockParamsForCreative,unpackLayerToBlocks
} from '../src/catalog/creativeConvert.js'

test('original project IDs keep their category and title across data file boundaries',()=>{
  assert.equal(categories.length,20)
  assert.equal(effects.length,1000)
  for(const [index,entry] of effects.entries()){
    assert.equal(entry.id,index+1)
    assert.equal(entry.cat,Math.floor(index/50))
  }
  for(const [id,title] of [
    [1,'Dusty Footsteps'],[250,'Secret Passage'],[251,'Sword Slash'],[400,'Thrown Torch'],
    [401,'Fireball'],[650,'Blood Vapor'],[651,'Arcane Missile'],[900,'Fusion'],
    [901,'Burning'],[1000,'Artifact Destroyed']
  ] as const){
    assert.equal(effects[id-1].short,title)
    assert.equal(byId.get(id).short,title)
  }
  assert.notEqual(effects[0].colors,effects[1].colors)
})

test('creative plumes keep their own height limit while solo parts use preview bounds',()=>{
  const values={height:10,turbulence:-5,density:300}
  const creative=sanitizeBlockParamsForCreative('blk-volume-plume',values)
  const solo=sanitizeSoloParams('blk-volume-plume',values)
  assert.equal(creative.height,8)
  assert.equal(solo.height,2.5)
  assert.deepEqual({...solo,height:creative.height},creative)
  assert.equal(creative.turbulence,0)
  assert.equal(creative.density,2)
  assert.deepEqual(sanitizeBlockParamsForCreative('unknown-block',values),values)
  assert.deepEqual(sanitizeSoloParams('unknown-block',values),{})
  for(const sanitize of [sanitizeBlockParamsForCreative,sanitizeSoloParams]){
    const params=sanitize('blk-charge-orb',{ringCount:3.71,medium:'invalid',extra:1})
    assert.equal(params.ringCount,4)
    assert.equal(params.medium,'none')
    assert.ok(!Object.hasOwn(params,'extra'))
  }
})

test('exact layers have independent transforms, seeds and density, including modifier-only edits',()=>{
  const state={id:627,seed:77,mods:['smoke','motes'],height:.4,density:1.75,colors:['#111111','#222222','#333333']}
  const initial=structuredClone(state)
  const doc=presetToCreativeDoc(state)
  const [base,smoke,motes]=doc.layers
  assert.deepEqual(doc.layers.map(l=>l.effect.render.kind),['ripple','smoke','motes'])
  assert.deepEqual(doc.layers.map(l=>l.effect.seed),[77,204,331])
  assert.deepEqual(doc.layers.map(l=>l.effect.render.params.density),[1.75,1.435,1.435])
  assert.deepEqual(presetToCreativeDoc({...state,main:false}).layers,[smoke,motes])
  smoke.transform.position[1]=7
  smoke.effect.palette[0]='#ffffff'
  assert.equal(motes.transform.position[1],.4)
  assert.equal(base.effect.palette[0],state.colors[0])
  assert.deepEqual(state,initial)
  const repaired=ensureCreativeComposition({...doc,layers:[base,{as:'smoke',mod:true}]})
  assert.equal(repaired.layers[1].effect.render.params.density,1.75)
  assert.equal(repaired.layers[1].effect.render.kind,'smoke')
})

test('decomposed blocks preserve the parent window, sibling names and solo labels',()=>{
  const record=byId.get(627)
  const breakdown=breakdownOf(record)
  for(const part of breakdown.components){
    const solo=buildSoloPartDocument(record,part.partId)
    assert.equal(solo.part.label,part.label)
  }
  const blocks=presetToCreativeDoc(record.id,{mode:'blocks'})
  const target=createPresetLayer(record.id,{at:[.2,.7],position:[1,2,3],rotation:[.1,.2,.3],scale:1.5})
  const sibling={...createPresetLayer(3),as:blocks.layers[0].as}
  const original={level:'composition',layers:[sibling,target]}
  const copy=structuredClone(original)
  const expanded=unpackLayerToBlocks(original,target.as)
  assert.deepEqual(original,copy)
  assert.equal(expanded.layers.length,blocks.layers.length+1)
  assert.equal(new Set(expanded.layers.map(l=>l.as)).size,expanded.layers.length)
  for(const layer of expanded.layers.slice(1)){
    assert.ok(layer.at[0]>=.2&&layer.at[1]<=.7)
    assert.deepEqual(layer.transform.rotation,[.1,.2,.3])
    assert.equal(layer.transform.position[0],1)
    assert.equal(layer.transform.position[2],3)
  }
})
