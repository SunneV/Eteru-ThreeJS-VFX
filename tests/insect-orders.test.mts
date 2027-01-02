import test from 'node:test'
import assert from 'node:assert/strict'
import {records} from '../src/packs/insects/list.js'
import {choreographedPack} from '../src/core/choreography/catalog.js'

const catalog=choreographedPack({key:'insects',title:'Insects',records}).catalog()
test('the sixteen natural histories extend the flight shelf without reassigning saved variants',()=>{
  const original=['honeybee','ladybird','hornet','grasshopper','bumblebee','masonbee','carpenter',
    'rosechafer','stagbeetle','rhinoceros','asianhornet','yellowjacket','paperwasp','emperor',
    'demoiselle','firefly','lacewing']
  assert.deepEqual(records.slice(0,17).map(r=>r.form),original)
  for(const [i,r] of catalog.entries()){
    assert.equal(r.variant,i)
    assert.equal(r.id,(i<3?5189:5191)+i)
  }
  const stories=records.slice(17)
  assert.equal(new Set(stories.map(s=>s.form)).size,16)
  assert.equal(new Set(stories.map(s=>s.short.split(' · ')[1])).size,16)
})

test('a contact gain scales the entire event train but preserves its places and timing',()=>{
  const old=catalog.slice(0,17)
  for(const r of old)assert.equal(r.contacts.find(c=>c.type==='impact').power,1.2)
  const r=records.find(r=>r.form==='caddisfly')
  const normal=choreographedPack({key:'insects',title:'Insects',records:[{...r,contactGain:1}]}).catalog()[0]
  const close=catalog.find(c=>c.id===r.id)
  assert.equal(r.contactGain,.012)
  assert.ok(close.contacts.length>1)
  assert.deepEqual(close.contacts,normal.contacts.map(c=>({...c,power:c.power*r.contactGain})))
})
