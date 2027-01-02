import assert from 'node:assert/strict'
import test from 'node:test'
import {buildIndexData} from '../scripts/indexData.mjs'
import {createIndexClient} from '../src/catalog/indexClient.js'
import {postingWindow} from '../src/catalog/postings.js'

const entries=Array.from({length:4000},(_,i)=>({
  id:i+1,key:'fixture:'+i,name:i%2?'fire beam':'fire wind',seconds:1,
  tags:i%100===1?['scattered']:[],family:'group'+Math.floor(i/4)
}))
const data=buildIndexData(entries,{shardSize:100})

test('scattered results from many shards need only a manifest and one bucket',async()=>{
  const reads:string[]=[]
  const client=createIndexClient({fetchJson:file=>{
    reads.push(file)
    return JSON.parse(data.files.get(file)!)
  }})
  const first=await client.search('scattered')
  assert.equal(first.total,40)
  assert.deepEqual(first.items.map(e=>e.id),Array.from({length:40},(_,i)=>i*100+2))
  assert.equal(reads.length,2)
  assert.ok(reads[1].startsWith('buckets/'))
  const next=await client.search('BEAM scattered beam',{offset:17,limit:4})
  assert.deepEqual(next,{total:40,items:first.items.slice(17,21)})
  assert.equal(reads.filter(r=>r.startsWith('shards/')).length,0)
  assert.equal((await client.search('constructor')).total,0)
})

test('old indexes without inline rows, concurrent readers and LRU eviction preserve results',async()=>{
  const old=buildIndexData(entries,{shardSize:100,sparseCards:false})
  const calls=new Map<string,number>()
  let active=0,peak=0
  const client=createIndexClient({maxShards:2,fetchJson:async file=>{
    calls.set(file,1+(calls.get(file)??0))
    peak=Math.max(peak,++active)
    await new Promise<void>(resolve=>setImmediate(resolve))
    active--
    return JSON.parse(old.files.get(file)!)
  }})
  const [a,b]=await Promise.all([client.search('scattered'),client.search('scattered')])
  assert.deepEqual(a,b)
  assert.equal(a.items.length,40)
  assert.equal(calls.size,42)
  assert.ok([...calls.values()].every(count=>count===1))
  assert.ok(peak<=6)
  assert.equal((await client.search('#2')).items[0].id,2)
  assert.equal(calls.get('shards/s000.json'),2)
  assert.deepEqual(await client.search('',{offset:3999,limit:8}),{
    total:4000,items:(await client.search('#4000')).items
  })
  assert.deepEqual(await client.search('scattered',{offset:40}),{total:40,items:[]})
})

test('lookups also work for sparse ids in nonmonotonic and overlapping shard ranges',async()=>{
  const unsorted=buildIndexData([12,36,19,3,121,7].map(id=>({id,name:'ink'})),{shardSize:2})
  const client=createIndexClient({fetchJson:key=>JSON.parse(unsorted.files.get(key)!)})
  for(const id of [12,36,19,3,121,7])assert.equal((await client.search('#'+id)).items[0].id,id)
  assert.deepEqual(await client.search('#120'),{total:0,items:[]})
  assert.throws(()=>buildIndexData([],{shardSize:0}),RangeError)
  assert.throws(()=>buildIndexData([],{shardSize:-1}),RangeError)
})

test('streamed intersections match a full scan for every page and leave deltas intact',()=>{
  let seed=414
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const indices=Array.from({length:157},(_,i)=>i)
  for(let n=0;n<200;n++){
    const columns=Array.from({length:1+(n%5)},()=>indices.filter(()=>random()<.58))
    const expected=indices.filter(i=>columns.every(col=>col.includes(i)))
    const lists=columns.map(col=>col.map((row,j)=>row-(col[j-1]??0)))
    const before=structuredClone(lists)
    for(const offset of [0,1,7,90])for(const limit of [0,1,12,100]){
      assert.deepEqual(postingWindow(lists,offset,limit),{rows:expected.slice(offset,offset+limit),total:expected.length})
    }
    assert.deepEqual(lists,before)
  }
})
