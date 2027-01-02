import test from 'node:test'
import assert from 'node:assert/strict'
// The studio reads the code of an effect when somebody opens it. Do not import
// src/runtime.js here: it brings every pack at once and hides a missing one.
import {ensureKinds,isKindLoaded} from '../src/loaders.js'
import {allKinds,kindsOf,packKeyForKind,runtimeOf} from '../src/core/registry.js'
import {effects} from '../src/catalog/collection.js'

test('shader strings exported alongside a runtime stay opaque to the lazy loader',async()=>{
  await ensureKinds(['butterflies'])
  assert.equal(isKindLoaded('butterflies'),true)
  assert.equal(typeof runtimeOf('butterflies').render,'function')
})

test('the studio can load the code of every effect in the library',async()=>{
  const used=[...new Set(effects.flatMap(kindsOf))],missing=[]
  for(const kind of used){
    await ensureKinds([kind])
    if(!isKindLoaded(kind))missing.push(kind+' of '+packKeyForKind(kind))
  }
  assert.deepEqual(missing,[],'no loader in src/loaders.js')
  assert.ok(used.length>50)
  for(const kind of ['wonder','gift','midnight','wish','yearfire','firewords','countryflag','spacefield','spaceweapon'])assert.equal(typeof runtimeOf(kind).render,'function')
})

test('a module with one kind brings the renderer of that kind',async()=>{
  const {makeTemplate}=await import('../scripts/assets.mjs')
  for(const [kind,part] of [['wonder','evergreen'],['gift','lidWay'],['midnight','wishOf'],['wish','wishOf'],['yearfire','wishOf'],['firewords','Smoke behind the letters'],['countryflag','flagOfSparks'],['archmage','Dawnlance'],['spacefield','Reactive armour'],['spaceweapon','Ionised wake']])assert.ok((await makeTemplate([kind])).includes(part),kind)
})
