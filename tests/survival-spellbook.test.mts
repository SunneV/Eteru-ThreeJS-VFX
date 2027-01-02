import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {HEROES,MAX_WEAPON_SLOTS,ULTIMATES,UPGRADE_TIERS,WEAPONS} from '../src/survival/data.js'
import {DISCOVERY_CHANCE,SPELLS,STARTER_SPELLS,discovery,inPool} from '../src/survival/spellbook.js'
import {defaultSurvivalSave,loadSurvivalSave,purchase,quote,resetSurvivalSave,saveSurvivalSave} from '../src/survival/storage.js'
import {choose,levelUp,reroll} from '../src/survival/progression.js'
import {rollEliteChestRewards,rollLevelUpChoices,rollUltimateSeal} from '../src/survival/rewards.js'
import {applyUpgradeChoice,previewBuild,ultimateChoices} from '../src/survival/upgrades.js'
import {rewardBadge} from '../src/survival/draft.js'
import {shop} from '../src/survival/shop.js'

test('three starter attacks and Aegis, independent licences and no save migration loss',()=>{
  const spells=Object.values(SPELLS)
  assert.deepEqual(spells.map(i=>i.skill).sort(),[...Object.keys(WEAPONS),...Object.keys(ULTIMATES)].sort())
  assert.deepEqual(defaultSurvivalSave().spells,['slash','orb','bolt','shield_parry'])
  const old=saveSurvivalSave({coins:8500,owned:['witch'],bestLevel:9})
  assert.deepEqual(old.spells,STARTER_SPELLS)
  assert.deepEqual(old.owned,['knight','witch'])
  assert.equal(old.bestLevel,9)
  assert.equal(purchase('spell-slash').ok,false)
  const account=purchase('spell-moonstep').save
  assert.deepEqual(account.owned,old.owned)
  assert.ok(account.spells.includes('moonstep'))
  assert.equal(account.coins,8500-quote(old,'spell-moonstep').cost)
  assert.equal(purchase('spell-moonstep').ok,false)
  const ranger=purchase('ranger').save
  assert.ok(ranger.owned.includes('ranger'))
  assert.deepEqual(ranger.spells,account.spells)
  assert.deepEqual(loadSurvivalSave(),ranger)
  assert.deepEqual(saveSurvivalSave({...ranger,spells:['orb','meteor','meteor','unknown','__proto__']}).spells.sort(),[...STARTER_SPELLS,'meteor'].sort())
  assert.deepEqual(resetSurvivalSave().spells,STARTER_SPELLS)
  assert.equal(purchase('spell-meteors').ok,false)
  for(const item of spells){
    const html=shop(old,'spells',item.id)
    assert.match(html,new RegExp('castDemo/'+item.id))
    assert.doesNotMatch(html,/undefined|NaN/)
  }
})

test('normal drafts, chest chains and seals use the account pool plus this hero’s primary',()=>{
  for(const h of HEROES){
    const r=createRun({heroId:h.id,arena:false})
    assert.ok(inPool(r,h.startWeapon))
    for(const id of STARTER_SPELLS)assert.ok(inPool(r,id))
    const legal=c=>!['weapon','ultimate'].includes(c.optionType)||inPool(r,c.id)
    for(let i=0;i<60;i++){
      r.level=i+2
      assert.equal(rollUltimateSeal(r).id,'coins')
      assert.ok(rollLevelUpChoices(r,3,{rng:r.draftRng}).every(legal))
      assert.ok(rollEliteChestRewards(r,r.stats,{rng:r.draftRng}).rewards.every(legal))
    }
    const seal=createRun({spells:['pillar']})
    assert.deepEqual(ultimateChoices(seal,UPGRADE_TIERS.rare).map(c=>c.id),['pillar'])
  }
})

test('discovery rolls only on a fresh level and becomes an upgradable run-only spell',()=>{
  for(const last of [0,.9999]){
    const r=createRun()
    let calls=0
    r.discoveryRng=()=>calls++%2===0?0:last
    levelUp(r)
    assert.equal(calls,0)
    r.modal=null
    const list=levelUp(r)
    const item=list.find(c=>c.trial)
    assert.ok(item&&!inPool(r,item.id))
    assert.equal(item.rarity,'rare')
    assert.equal(rewardBadge(item)[1],'This run only')
    assert.equal(item.optionType,last?'ultimate':'weapon')
    assert.ok(inPool(previewBuild(r,item),item.id))
    assert.ok(!inPool(r,item.id))
    choose(r,list.indexOf(item))
    assert.ok(inPool(r,item.id))
    assert.ok(!r.spells.includes(item.id))
    assert.ok(!inPool(createRun({spells:r.spells}),item.id))
    levelUp(r)
    assert.equal(calls,4)
    reroll(r)
    assert.equal(calls,4)
    assert.ok(r.modal.choices.every(c=>!c.trial))
  }
})

test('one percent threshold, bans, full inventory and equipped ultimate constrain discovery',()=>{
  const r=createRun({ultimateId:'angel'})
  r.level=5
  assert.equal(discovery(r,()=>DISCOVERY_CHANCE),null)
  const first=discovery(r,()=>0)
  assert.ok(first)
  r.banished.add('weapon/'+first)
  assert.notEqual(discovery(r,()=>0),first)
  for(const id of Object.keys(WEAPONS).slice(0,MAX_WEAPON_SLOTS))applyUpgradeChoice(r,{optionType:'weapon',id})
  assert.equal(discovery(r,()=>0),null)
  const all=createRun({spells:Object.values(SPELLS).map(i=>i.skill)})
  all.level=12
  assert.equal(discovery(all,()=>0),null)
})
