import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {loadSurvivalSave,saveSurvivalSave,purchase,defaultSurvivalSave} from '../src/survival/storage.js'
import {spawnPickup} from '../src/survival/entities.js'
import {gather,levelUp} from '../src/survival/progression.js'
import {rollBarrierBoost} from '../src/survival/rewards.js'
import {SPELLS,STARTER_SPELLS} from '../src/survival/spellbook.js'

test('the first spell shop refunds paid Slash once and preserves real purchases',()=>{
  const old={spells:['orb','orbit','lightning','angel','slash','furrows','gravity'],coins:78,owned:['knight','mage']}
  const migrated=saveSurvivalSave(old)
  assert.equal(migrated.coins,308)
  assert.deepEqual(migrated.spells,[...STARTER_SPELLS,'furrows','gravity'])
  assert.deepEqual(migrated.owned,old.owned)
  assert.equal(saveSurvivalSave(loadSurvivalSave()).coins,308)
  assert.equal(saveSurvivalSave({...old,spells:old.spells.filter(id=>id!=='slash')}).coins,78)
  const fresh=saveSurvivalSave({...defaultSurvivalSave(),spells:old.spells,coins:12})
  assert.equal(fresh.coins,12)
  assert.ok(fresh.spells.includes('orb'))
})

test('starter spells are free and buying the Mage stays independent',()=>{
  const save=defaultSurvivalSave()
  assert.deepEqual(save.spells,['slash','orb','bolt','shield_parry'])
  assert.equal(Object.keys(SPELLS).length,19)
  saveSurvivalSave({...save,coins:1000})
  for(const id of STARTER_SPELLS)assert.equal(purchase('spell-'+id).ok,false)
  const mage=purchase('mage')
  assert.ok(mage.ok)
  assert.deepEqual(mage.save.spells,save.spells)
  assert.equal(mage.save.coins,0)
  assert.deepEqual(defaultSurvivalSave().owned,['knight'])
})

test('the second shop refunds each previously paid starter exactly once',()=>{
  const old={spellVersion:2,coins:19,spells:['slash','orb','orb','bolt','shield_parry','angel']}
  const migrated=saveSurvivalSave(old)
  assert.equal(migrated.coins,379)
  assert.equal(migrated.spellVersion,3)
  assert.deepEqual(migrated.spells,[...STARTER_SPELLS,'angel'])
  assert.equal(saveSurvivalSave(loadSurvivalSave()).coins,379)
  assert.equal(saveSurvivalSave({...old,spells:['slash','bolt']}).coins,199)
  assert.equal(saveSurvivalSave({...old,spells:['slash']}).coins,19)
})

test('unlicensed ultimate seals pay once and barrier chests can grant Aegis',()=>{
  const r=createRun({arena:false})
  spawnPickup(r,'ultima_seal',0,0)
  gather(r,.01)
  gather(r,.01)
  assert.equal(r.runCoins,25)
  assert.equal(r.ultimateId,null)
  const drops=run=>Array.from({length:100},(_,i)=>rollBarrierBoost(run,()=>i/100))
  assert.ok(drops(r).some(x=>x.grantWeapon==='shield_parry'))
  r.weapons.shield_parry=1
  assert.ok(!drops(r).some(x=>x.grantWeapon))
  saveSurvivalSave({...defaultSurvivalSave(),coins:390})
  const {save}=purchase('spell-angel')
  const upgraded=createRun({arena:false,spells:save.spells})
  assert.equal(upgraded.ultimateId,null)
  upgraded.level=4
  const gift=levelUp(upgraded).find(x=>x.target==='ultimate')
  assert.equal(gift.id,'angel')
  assert.equal(gift.rarity,'rare')
})
