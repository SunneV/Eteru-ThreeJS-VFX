import assert from 'node:assert/strict'
import test from 'node:test'
import {createSearchIndex} from '../src/catalog/search.js'
import type {SearchOptions} from '../src/catalog/search.js'

const items=Array.from({length:139},(_,i)=>({
  id:i+1,name:['fire ice','fi ir re','earth','fî-re wind','火山','ice'][i%6],
  family:Math.floor(i/3),role:i%2?'shield':'strike',scale:i%3?'medium':'large'
}))
const options={getTaxonomy:(entry:typeof items[number])=>entry,getText:(entry:typeof items[number])=>entry.name}
const index=createSearchIndex(items,options)

test('page boundaries preserve ordering, verification, exact totals and group selection',()=>{
  const queries:SearchOptions<typeof items[number]>[]=[
    {},{query:'fire'},{query:'fire wind'},{query:'火山'},{query:'absent'},{query:'#33'},
    {filters:{size:'large'}},{filters:{scale:'medium',role:'shield'}},
    {query:'fire',filters:{role:'strike'},predicate:row=>row.id%5!==0},
    {query:'fi',indices:new Int32Array([78,3,3,1,0,66,34,136,18])},
    {query:'fire',deduplicate:false},{deduplicate:false,indices:[3,3,8,2,4]},
    {query:'fire',filters:{role:'invented'}}
  ]
  for(const query of queries){
    const full=index.search(query)
    for(const start of [0,1,4,12,1000])for(const limit of [0,1,3,40]){
      assert.deepEqual(index.page(query,start,limit),{items:full.slice(start,start+limit),total:full.length})
    }
  }
  assert.deepEqual(index.search({query:'fi',indices:[3,3,1,0,66]}).map(x=>x.id),[4,2,67])
  assert.equal(index.page({query:'fire',filters:{size:'large'}},0,3).total,47)
})

test('repeated reads and nested predicates have isolated family marks and result arrays',()=>{
  const expected=index.search({query:'fire'})
  const result=index.search({query:'fire',predicate:()=>{
    assert.ok(index.search({query:'earth'}).length)
    return true
  }})
  assert.deepEqual(result,expected)
  const all=index.search()
  const count=all.length
  all.length=0
  assert.equal(index.search().length,count)
  assert.equal(index.page({},1,3).total,count)
  assert.throws(()=>index.search({predicate(){throw Error('interrupt')}}),/interrupt/)
  assert.deepEqual(index.search({query:'fire'}),expected)
})

test('facet codes widen past 255 and 65535 without silently aliasing earlier entries',()=>{
  const rows=Array.from({length:65539},(_,i)=>({id:i,name:'ash',role:i%257,collection:i,family:i}))
  const idx=createSearchIndex(rows,{getTaxonomy:e=>e,getText:e=>e.name})
  for(const k of [0,255,256,65535,65536,65538]){
    assert.deepEqual(idx.search({filters:{collection:k}}),[rows[k]])
    assert.deepEqual(idx.search({query:'ash',filters:{collection:k,role:k%257}}),[rows[k]])
  }
  assert.equal(idx.familyCount,rows.length)
  assert.equal(idx.search({filters:{role:256}}).length,Math.floor(rows.length/257))
  for(let i=0;i<32;i++)idx.search({filters:{collection:i}})
  assert.deepEqual(idx.search({filters:{collection:65536}}),[rows[65536]])
})

test('dense, sparse and duplicate ids retain the first occurrence and type',()=>{
  const rows=[0,1,1,20000000,'1','named',-3].map((id,i)=>({id,name:'item '+i,family:i}))
  const idx=createSearchIndex(rows,{getTaxonomy:e=>e})
  assert.deepEqual(idx.search({query:'#1'}),[rows[1]])
  assert.deepEqual(idx.search({query:'0'}),[rows[0]])
  assert.deepEqual(idx.search({query:'#20000000'}),[rows[3]])
  assert.equal(idx.indexOf('1'),4)
  assert.equal(idx.indexOf(-3),6)
  assert.equal(idx.indexOf(2),undefined)
})
