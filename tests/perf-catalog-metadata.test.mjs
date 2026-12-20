import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,effects} from '../src/catalog/collection.js'
import {facetsOf,taxonomyOf,summaryOf} from '../src/catalog/taxonomy.js'
import {cards,filters,queryCards} from '../src/catalog/groups.js'

test('classification skips contact solving until a description is requested',()=>{
  let reads=0
  const draft={
    ...byId.get(4),duration:4,energy:1,loop:false,cine:null,
    get contacts(){
      reads++
      return [{at:.25,type:'splash',power:1}]
    }
  }
  const facets=facetsOf(draft)
  assert.equal(facets.playback,'once')
  assert.equal(facets.type,taxonomyOf(byId.get(4)).type)
  assert.equal(reads,0)
  assert.match(summaryOf(draft),/One-shot · 4\.0s · Splash 1\.0s$/)
  assert.equal(reads,1)
  assert.equal(taxonomyOf(draft).summary,summaryOf(draft))
  assert.equal(reads,1)
})

test('filters and a later summary agree for every published record and preserve card order',()=>{
  const results=queryCards(filters())
  assert.deepEqual(results.map(e=>e.id),cards.map(e=>e.id))
  results.reverse()
  assert.deepEqual(queryCards(filters()).map(e=>e.id),cards.map(e=>e.id))
  for(const entry of effects){
    const facets={...facetsOf(entry)}
    const summary=summaryOf(entry)
    assert.equal(summary.split(' · ').length,7)
    assert.deepEqual(taxonomyOf(entry),{...facets,summary})
    assert.equal(facetsOf(entry).family,facets.family)
  }
})

test('a summary for a draft does not replace playback or contact text of its published preset',()=>{
  const original=byId.get(4)
  const initial=summaryOf(original)
  const still={...original,shieldMode:'still'}
  const loop={...original,loop:true,contacts:[],cine:null,duration:6,energy:1}
  assert.equal(facetsOf(still).playback,'still')
  assert.equal(facetsOf(loop).playback,'loop')
  assert.match(summaryOf(still),/Static · 0\.0s · Static field$/)
  assert.match(summaryOf(loop),/Loop · 6\.0s · Continuous$/)
  assert.equal(summaryOf(original),initial)
})

test('asking for the description does not change a filter record retained by the index',()=>{
  const entry={...byId.get(4)}
  const fields=facetsOf(entry)
  const before=Object.keys(fields)
  const full=taxonomyOf(entry)
  assert.equal(typeof full.summary,'string')
  assert.deepEqual(Object.keys(fields),before)
  assert.equal('summary' in facetsOf(entry),false)
  assert.equal(taxonomyOf(entry),full)
})

test('unpublished drafts with the same temporary id retain their own classification',()=>{
  const id=Number.MAX_SAFE_INTEGER
  assert.equal(byId.has(id),false)
  const first={...byId.get(4),id,inspiration:'Draft A'}
  const second={...byId.get(4),id,inspiration:'Draft B'}
  assert.equal(facetsOf(first).collection,'Draft A')
  assert.equal(facetsOf(second).collection,'Draft B')
  assert.equal(taxonomyOf(first).collection,'Draft A')
})
