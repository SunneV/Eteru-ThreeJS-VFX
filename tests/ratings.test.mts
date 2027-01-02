import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {ratingLines,ratingStore,readRatings} from '../mcp/ratings.mjs'

test('ratings keep a score and a note per version and answer the MCP filters',async()=>{
  const folder=await mkdtemp(path.join(tmpdir(),'vfx-ratings-'))
  try{
    const store=ratingStore(folder)
    assert.deepEqual(await store.read(),{general:'',effects:{}})
    await Promise.all([store.write({id:406,version:2,score:3}),store.write({id:406,version:2,note:'keep the beam'}),
      store.write({id:406,version:1,score:5}),store.write({general:'more sparks'})])
    const {effects}=await store.read()
    assert.deepEqual([effects[406][1].score,effects[406][2].score,effects[406][2].note],[5,3,'keep the beam'])

    const names={406:'Fire Beam',779:'Hands of the Dead',12:'Spark'},ids=[406,779]
    const about=id=>({id,name:names[id],versions:ids.includes(id)?[1,2]:[1]}),read=(filter?)=>readRatings(folder,ids,about,filter)
    const low=await read({max_score:4})
    assert.deepEqual([low.general,low.items.map(e=>e.id)],['more sparks',[406]])
    assert.match(ratingLines(low),/fx:406 · Fire Beam · V1 5 · V2 3 \(keep the beam\)/)
    assert.deepEqual((await read({unrated:true})).items.map(e=>e.id),[779])
    assert.deepEqual((await read({noted:true})).items.map(e=>e.id),[406])
    // Any other effect is listed once it has a rating.
    await store.write({id:12,version:1,score:4})
    assert.deepEqual((await read()).items.map(e=>e.id),[12,406,779])

    // Clearing both fields removes the entry.
    await store.write({id:406,version:1,score:null})
    assert.deepEqual(Object.keys((await store.read()).effects[406]),['2'])
    for(const bad of [{id:0,version:1,score:5},{id:406,version:2,score:6},{id:406,version:2,score:2.5},{id:406,version:2,note:7}])
      await assert.rejects(store.write(bad))
    assert.equal((await store.read()).effects[406][2].score,3)
  }finally{await rm(folder,{recursive:true,force:true})}
})
