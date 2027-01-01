import test from 'node:test'
import assert from 'node:assert/strict'
import {records as animals} from '../src/packs/insects/list.js'
import {records as plants} from '../src/packs/meadow/list.js'
import * as insects from '../scripts/insect-review/catalogue.js'
import * as meadow from '../scripts/insect-review/plants.js'
import {closeUp} from '../scripts/insect-review/macro.js'
import {cueKey,validSeed,studyLink,readLink} from '../scripts/insect-review/links.js'

test('each study has four actions and six detail cues inside its own cycle',()=>{
  for(const [book,records] of [[insects,animals],[meadow,plants]]){
    const labels=book.collection.flatMap(row=>row.slice(1)).map(([,form])=>form).filter(Boolean)
    assert.deepEqual(labels.sort(),records.map(r=>r.form).sort())
    for(const {form,duration} of records){
      const page=book.pages[form]
      const keys=new Set()
      assert.equal(page.phases[0][0],0)
      let last=-1
      for(const [at] of page.phases){
        assert.ok(at>last&&at<duration)
        last=at
      }
      for(const group of ['motions','moments']){
        assert.equal(page[group].length,group==='moments'?6:4)
        for(const [word,at] of page[group]){
          const key=cueKey(group,word)
          assert.ok(!keys.has(key)&&key.length>0&&at>=0&&at<duration)
          keys.add(key)
        }
      }
      if(book===insects)for(const action of ['start','ladowanie','lot','chodzenie'])assert.ok(keys.has(action))
    }
  }
})

test('macro framing mirrors with the seed and stays reversible throughout each take',()=>{
  for(const {form,duration} of [...animals,...plants]){
    const left=closeUp(form,{direction:-1}),right=closeUp(form,{direction:1})
    let closest=1
    for(let i=0;i<100;i++){
      const t=duration*i/100
      const a={eye:[0,0,1],aim:[0,0,0]},b=structuredClone(a)
      left(t,a)
      right(t,b)
      const depth=a.eye[2]-a.aim[2]
      assert.ok(depth>.23&&depth<1.002)
      closest=Math.min(closest,depth)
      assert.ok(Math.abs(a.aim[0]+b.aim[0])<1e-8)
      assert.equal(a.aim[2],b.aim[2])
      const c={eye:[0,0,1],aim:[0,0,0]}
      left(0,b)
      left(t,c)
      assert.deepEqual(c,a)
    }
    assert.ok(closest<.68)
  }
})

test('portrait framing protects the sides of each tracked insect and preserves the plant lenses',()=>{
  for(const {form,duration,fit} of [...animals,...plants]){
    const follow=closeUp(form,{direction:1})
    for(let i=0;i<100;i++){
      const frame={eye:[0,0,1],aim:[0,0,0],fitLens:fit}
      follow(i*duration/100,frame)
      assert.ok(frame.fitLens>=fit)
      if(!insects.pages[form])assert.equal(frame.fitLens,fit)
      else if(frame.eye[2]-frame.aim[2]<.7)assert.ok(frame.fitLens>=1.75)
    }
  }
})

test('links preserve the exact seed, load, view count and selected action',()=>{
  assert.equal(studyLink(5189,0,1,false),'#5189/0/1')
  assert.equal(studyLink(5189,7,1,true),'#5189/7/1/2')
  assert.equal(cueKey('motions','Lot pyłku'),'lot-pylku')
  assert.equal(cueKey('moments','Dwie smugi'),'detal-dwie-smugi')
  for(const paired of [true,false])for(const seed of [0,4294967295]){
    const link=studyLink(5192,seed,.4,paired,'lot-pylku')
    assert.deepEqual(readLink(link),[5192,seed,.4,paired?2:1,'lot-pylku'])
    assert.ok(validSeed(seed))
  }
  for(const seed of [undefined,NaN,-1,.1,4294967296])assert.ok(!validSeed(seed))
  assert.equal(readLink('#5189//1')[1],undefined)
})
