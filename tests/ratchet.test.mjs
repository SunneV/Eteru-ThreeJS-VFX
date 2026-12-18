import test from 'node:test'
import assert from 'node:assert/strict'
import {judge,measure,metrics,readCeilings} from '../scripts/ratchet.mjs'

// Central kind checks, ID literals, inline images, GLSL helper copies and
// unchecked record keys may only go down. See scripts/ratchet.mjs.
test('architecture ratchet: no metric rises above its recorded ceiling',async()=>{
  const ceilings=readCeilings()
  for(const r of judge(await measure(),ceilings)){
    assert.ok(r.key in ceilings,'Record a ceiling for '+r.key+': node scripts/ratchet.mjs --lower')
    assert.ok(r.value<=r.ceiling,r.key+' rose to '+r.value+' (ceiling '+r.ceiling+'): '+metrics[r.key])
  }
})
