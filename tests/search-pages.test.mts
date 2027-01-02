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

test('one cached text result serves disjoint pages without leaking selection or array mutations',()=>{
  const rows=Array.from({length:65540},(_,i)=>({id:i,name:'torch',family:i,role:i%2?'odd':'even'}))
  const idx=createSearchIndex(rows,{getTaxonomy:e=>e,getText:e=>e.name})
  const page=idx.page({query:'torch'},500,3)
  page.items.length=0
  assert.equal(page.total,rows.length)
  assert.deepEqual(idx.page({query:'TORCH'},0,3).items,rows.slice(0,3))
  assert.deepEqual(idx.page({query:'torch'},500,3).items,rows.slice(500,503))
  assert.deepEqual(idx.page({query:'torch'},65533,10).items,rows.slice(65533))
  assert.deepEqual(idx.page({query:'torch'},90000,10),{items:[],total:rows.length})
  assert.deepEqual(idx.page({query:'torch'},12,0),{items:[],total:rows.length})
  assert.deepEqual(idx.page({query:'torch',indices:[5,1,1]},0,2).items,[rows[5],rows[1]])
  assert.deepEqual(idx.page({query:'torch',filters:{role:'odd'}},0,2).items,[rows[1],rows[3]])
  assert.equal(idx.search({query:'torch',predicate:e=>e.id===7})[0],rows[7])
  assert.equal(idx.page({query:'torch'},1,1).items[0],rows[1])
  assert.equal(idx.search({query:'torch'}).length,rows.length)
})

test('mixed codes keep digits, non-Latin characters and punctuation in the final match',()=>{
  const rows=['béam-17火','beam18火','be am17火','beam17水','beam19火','21火a','21火b']
    .map((name,i)=>({name,id:100+i,family:Math.floor(i/2)}))
  const idx=createSearchIndex(rows,{getTaxonomy:e=>e,getText:e=>e.name})
  const initial=idx.page({},1,2)
  assert.deepEqual(initial,{items:[rows[2],rows[4]],total:4})
  initial.items.reverse()
  assert.deepEqual(idx.page({},0,2).items,[rows[0],rows[2]])
  assert.deepEqual(idx.search({query:'beam17火'}),[rows[0]])
  assert.deepEqual(idx.search({query:'BEAM 18火'}),[rows[1]])
  assert.deepEqual(idx.search({query:'beam17水'}),[rows[3]])
  assert.deepEqual(idx.search({query:'21火b'}),[rows[6]])
  assert.deepEqual(idx.search({query:'火'}),[rows[0],rows[2],rows[4],rows[6]])
  assert.deepEqual(idx.search({query:'beam18水'}),[])
  assert.deepEqual(idx.page({},2,3).items,[rows[4],rows[6]])
})

test('sampled triples retain exact matches before, at and after the sample boundary',()=>{
  const rows=Array.from({length:65571},(_,i)=>({
    id:i,family:Math.floor(i/2),role:i%2?'shield':'strike',
    name:i>=32768&&i%19===0?'xyz ice17水':i%16===0||i===32767?'ice ring':'ic ce ring'
  }))
  const idx=createSearchIndex(rows,{getText:e=>e.name,getTaxonomy:e=>e})
  for(const query of ['ice','ice17水','ic ce','ice ring','xyz','ce ring','xyz ice','ice17','ring']){
    const words=query.split(' ')
    const exact=rows.filter(e=>words.every(w=>e.name.includes(w)))
    assert.deepEqual(idx.search({query,deduplicate:false}).map(e=>e.id),exact.map(e=>e.id))
    const expected=exact.filter((e,i)=>e.family!==exact[i-1]?.family)
    assert.deepEqual(idx.page({query},31,39),{items:expected.slice(31,70),total:expected.length})
    assert.deepEqual(idx.search({query,filters:{role:'shield'}}),exact.filter(e=>e.role==='shield'))
  }
})
