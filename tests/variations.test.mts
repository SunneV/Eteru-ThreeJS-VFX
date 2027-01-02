import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {defaultState} from '../src/api/state.js'
import {effects} from '../src/catalog/collection.js'
import {controlsOf} from '../src/core/registry.js'
import {toDoc,toRecord} from '../src/core/document/adapter.js'
import {variation,varyLayer} from '../src/engine/variation.js'
import {bouquet,bouquetStats,themes} from '../src/packs/atlas/bouquet.js'
import {readVariation,variationLink,roseSelection} from '../src/ui/variation.js'

test('all catalog presets keep their default take and alternate seeds reproduce the profile',()=>{
  for(const entry of effects){
    const state=defaultState(entry.id)
    assert.equal(variation(state),null,entry.short)
    // Kinds and forms that read the seed themselves are not reshaped by the shared profile.
    if(state.form||controlsOf(state).customVariation?.(state))continue
    const a=variation({...state,seed:0}),b=variation({...state,seed:4294967295})
    assert.deepEqual(a,variation({...state,seed:0,lod:3}),entry.short)
    assert.notDeepEqual(a,b,entry.short)
    const layer=new Group(),recipe={...state}
    varyLayer(layer,recipe,a)
    assert.ok(Number.isFinite(recipe.density)&&Number.isFinite(recipe.turbulence))
    if(state.contacts?.length||state.shieldMode){
      assert.deepEqual(layer.scale.toArray(),[1,1,1])
      assert.equal(layer.rotation.y,0)
    }
  }
})

test('bouquet seeds span 384 structural combinations before placement and stay stable across rerolls',()=>{
  const keys=new Set()
  for(let n=0;n<384;n++){
    const {flowers}=bouquet(n)
    keys.add([flowers.length,flowers[0][7],flowers[0][8]].join('/'))
    assert.ok(flowers.every(f=>f.length===11&&f.every(Number.isFinite)))
  }
  assert.equal(keys.size,384)
  const expected=[[15,2,51,17],[4868,3,75,27],[2025,4,94,33],[98,5,101,38]]
  for(const [seed,roses,petals,leaves] of expected){
    const {shed}=bouquet(seed)
    assert.deepEqual(bouquetStats(seed),{roses,petals,leaves,shed})
    const first=bouquet(seed)
    assert.notDeepEqual(first,bouquet(seed+384))
    assert.deepEqual(first,bouquet(seed))
  }
})

test('seed links reproduce presets, custom palettes and independent ice motion',()=>{
  for(const theme of Object.keys(themes))for(const seed of [0,4868,4294967295]){
    const s=defaultState(4868)
    readVariation(s,new URLSearchParams({seed:String(seed),theme}))
    for(const key of Object.keys(themes.ice))assert.deepEqual(s[key],themes[theme][key])
    for(const patch of [{},roseSelection(s,'rosePart','auraPalette','ice'),
      {leafPalette:['#112233','#abcdef','#123456'],roseIce:false}]){
      Object.assign(s,patch)
      const url=new URL(variationLink(s,'http://localhost/?combat=wave#doc=old'))
      assert.equal(url.searchParams.get('seed'),String(seed))
      assert.equal(url.searchParams.has('combat'),false)
      assert.equal(url.hash,'')
      const restored=defaultState(s.id)
      readVariation(restored,url.searchParams)
      assert.deepEqual(restored,s)
      const roundTrip=toRecord(toDoc(s))
      for(const key of Object.keys(themes.ice))assert.deepEqual(roundTrip[key],s[key])
    }
  }
  const original=defaultState(4868)
  readVariation(original,new URLSearchParams('theme=constructor&seed=4294967296&leaves=bad&flame=1&aura=__proto__'))
  assert.deepEqual(original,defaultState(4868))
})
