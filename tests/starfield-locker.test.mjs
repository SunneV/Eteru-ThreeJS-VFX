import test from 'node:test'
import assert from 'node:assert/strict'
import {armQuote,campaign,equip,install} from '../src/starfield/campaign.js'
import {outfit} from '../src/starfield/catalog.js'
import {spareCopies} from '../src/starfield/locker.js'
import {readiness} from '../src/starfield/readiness.js'
import {armory} from '../src/starfield/refit.js'
import {label} from '../src/starfield/instruments.js'

const restore=save=>campaign(JSON.parse(JSON.stringify(save)))
const oldStarter={revision:8,credits:55,unlocked:{beam:1,rail:1},fitted:{beam:1}}

test('a saved wing-first Shrike keeps the standard loadout, old marks and unmounted purchases',()=>{
  const save=campaign(oldStarter)
  assert.deepEqual(save.racks.shrike,['beam','pulse'])
  assert.deepEqual(save.grades.shrike,[1,0])
  assert.equal(armQuote(save,1,'beam',1),null)
  assert.equal(armQuote(save,1,'rail',1),0)
  assert.equal(spareCopies(save,'beam',1),0)
  assert.equal(spareCopies(save,'rail',1),1)
  assert.ok(install(save,1,'rail',1))
  assert.equal(save.credits,55)
  assert.deepEqual(restore(save),save)
  assert.deepEqual(outfit(save).loadout.map(({model,grade})=>[model,grade]),[['beam',1],['rail',1]])
})

test('old custom mounts keep their side and grade exactly once, including empty slots',()=>{
  for(const wing of [null,'beam','pulse','torpedo']){
    for(const bow of [null,'beam','rail']){
      const save=campaign({...oldStarter,racks:{shrike:[wing,bow]},grades:{shrike:[+(wing==='beam'),+!!bow]}})
      assert.deepEqual(save.racks.shrike,[bow,wing])
      assert.deepEqual(save.grades.shrike,[+!!bow,+(wing==='beam')])
      assert.deepEqual(restore(restore(save)),save)
      if(wing===bow&&bow==='beam')assert.deepEqual(save.stock.beam,[0,2])
    }
  }
})

test('the legacy inactive berth is migrated under its own licence without buying another copy',()=>{
  const save=campaign({revision:5,ship:'caldera',ships:['caldera'],credits:32,
    berths:{shrike:oldStarter},racks:{shrike:['beam','beam']},grades:{shrike:[1,1]}})
  assert.equal(spareCopies(save,'beam',1),0)
  assert.ok(equip(save,'ship','shrike'))
  assert.deepEqual(save.stock.beam,[0,2])
  assert.equal(save.credits,32)
  assert.ok(install(save,1,null))
  assert.equal(spareCopies(save,'beam',1),1)
  assert.ok(install(save,1,'beam',1))
  assert.deepEqual(restore(save),save)
  assert.ok(equip(save,'ship','caldera'))
  assert.deepEqual(save.stock.beam,[1,0])
  assert.equal(save.credits,32)
})

test('damaged data cannot duplicate new purchases or skip research',()=>{
  const save=campaign({stock:{rook:[1,6],gannet:[2,0],nail:[1,1],pulse:[-2,0],unknown:[7,7]},
    fields:['standard','prow','script','other'],fieldType:'script',racks:{shrike:['rook','rook']}})
  assert.deepEqual(save.stock,{rook:[1,0]})
  assert.deepEqual(save.fields,['standard'])
  assert.equal(save.fieldType,'standard')
  assert.deepEqual(save.racks.shrike,['rook',null])
  assert.equal(armQuote(save,1,'rook'),155)
  assert.deepEqual(restore(save),save)
  const missing=campaign({stock:{rook:[2,0]},ships:['manta']})
  assert.equal(missing.berths.manta.stock.rook,undefined)
})

test('a gun beyond maximum charge does not inflate the power rating, even in port',()=>{
  const save=campaign({ships:['meridian'],ship:'meridian',cleared:8,patrol:504,core:'arc',credits:1e6})
  assert.ok(install(save,0,'vulcan',1))
  const model=outfit(save)
  const gun=model.loadout[0]
  assert.ok(gun.energy>model.capacity)
  assert.equal(readiness(model),readiness({...model,loadout:model.loadout.slice(1)}))
  const render=tab=>armory({save,tab,bank:'vulcan',sample:1,rack:0})
  assert.ok(render('arm').includes(label('weakCore')))
  assert.ok(render('core').includes(label('weakCore')))
  assert.ok(equip(save,'core','stellar'))
  assert.ok(outfit(save).capacity>=gun.energy)
  assert.ok(!render('arm').includes(label('weakCore')))
  assert.ok(readiness(outfit(save))>readiness(model))
})
