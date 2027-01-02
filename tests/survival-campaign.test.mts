import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES,WEAPONS} from '../src/survival/data.js'
import {FORGE,OATHS,RELICS,rankEffect} from '../src/survival/forge.js'
import {createRun,simulate} from '../src/survival/simulation.js'
import {purchase,addSurvivalCoins,loadSurvivalSave,resetSurvivalSave,saveSurvivalSave,payout,quote,settleRun,toggleRelic} from '../src/survival/storage.js'
import {rollLevelUpChoices} from '../src/survival/rewards.js'
import {shop} from '../src/survival/shop.js'
import {skillInfo} from '../src/survival/info.js'

function clean(t){
  t.after(resetSurvivalSave)
  return resetSurvivalSave()
}

test('retreat with 100 coins costs 90, never touches the account or grants oaths twice',t=>{
  clean(t)
  addSurvivalCoins(249)
  const r=createRun()
  Object.assign(r,{runCoins:100,level:6,kills:140,elites:1,wavesCleared:2})
  assert.deepEqual(payout(r),{balance:100,penalty:90,net:10})
  assert.equal(payout({...r,runCoins:99}).net,9)
  assert.equal(payout({...r,runCoins:4}).net,0)
  assert.equal(payout({...r,bossDefeated:true}).net,100)
  const save=settleRun(r)
  assert.equal(save.coins,259)
  assert.equal(save.records.kills,0)
  assert.equal(settleRun(r).runsPlayed,1)
  assert.equal(settleRun(r).coins,259)
  const fresh=createRun()
  Object.assign(fresh,{runCoins:18,ended:true,wavesCleared:1})
  const wave=OATHS.find(o=>o.key==='waves')
  assert.equal(settleRun(fresh).coins,259+18+wave.coins)
  assert.equal(fresh.receipt.penalty,0)
  assert.equal(fresh.receipt.bonus,wave.coins)
  const again=createRun()
  Object.assign(again,{runCoins:18,hp:0,wavesCleared:1})
  assert.equal(settleRun(again).coins,259+36+wave.coins)
  assert.equal(again.receipt.bonus,0)
})

test('practice is free. Out-of-date saves retain unlocked heroes and ignore invented items',t=>{
  clean(t)
  saveSurvivalSave({coins:560,owned:['mage','dragon'],forge:{armor:3.1,unknown:1},relic:'ward',volume:1.55})
  const saved=loadSurvivalSave()
  assert.equal(saved.volume,1)
  assert.equal(saved.relic,null)
  assert.deepEqual(saved.owned,['knight','mage'])
  assert.deepEqual(saved.forge,{armor:2})
  assert.equal(quote(saved,'constructor'),null)
  assert.equal(purchase('ward').ok,false)
  const r=createRun({heroId:'witch'})
  Object.assign(r,{practice:true,ended:true,kills:1000,runCoins:1800})
  assert.deepEqual(settleRun(r),saved)
  assert.equal(r.receipt,undefined)
})

test('all forge ranks are charged once and have a measurable effect',t=>{
  clean(t)
  let balance=99999
  addSurvivalCoins(balance)
  for(const [id,def] of Object.entries(FORGE)){
    let before=createRun({forge:loadSurvivalSave().forge})
    for(const price of def.prices){
      assert.equal(quote(loadSurvivalSave(),id).cost,price)
      const {ok,save}=purchase(id)
      balance-=price
      assert.equal(ok,true)
      assert.equal(save.coins,balance)
      const after=createRun({forge:save.forge})
      const key=def.stat==='moveSpeedPct'?'moveSpeed':def.stat
      assert.notEqual(after.stats[key]??after[key],before.stats[key]??before[key],id)
      assert.ok(rankEffect(def,save.forge[id]).label,id)
      before=after
    }
    assert.equal(purchase(id).ok,false)
  }
  for(const id of Object.keys(RELICS)){
    const {save}=purchase(id)
    assert.equal(save.relic,id)
    assert.equal(purchase(id).ok,false)
    const r=createRun(save)
    if(RELICS[id].element)assert.equal(r.profiles.dash.element.id,RELICS[id].element)
    if(id==='spring')assert.equal(r.dashLevel,2)
    assert.equal(r.profiles.ultimate,undefined)
    if(id==='ward')assert.equal(r.shieldHits,2)
    assert.equal(toggleRelic(id).relic,null)
  }
  for(const name of ['heroes','offense','defense','utility','relics','oaths']){
    assert.doesNotMatch(shop(loadSurvivalSave(),name),/undefined|NaN|\[object Object\]/)
  }
})

test('the opening never interrupts the first encounter and every hero can play for free in preview',()=>{
  for(const hero of HEROES){
    const run=createRun({heroId:hero.id})
    assert.equal(run.hero.startWeapon,hero.startWeapon)
    assert.equal(run.enemies.length,2)
    const p=skillInfo(run,hero.startWeapon)
    assert.equal(p.name,WEAPONS[hero.startWeapon].name)
    assert.ok(p.metrics.Cooldown)
    for(let i=0;i<8*60;i++)simulate(run,1/60)
    assert.equal(run.modal,null)
    assert.equal(run.level,1)
    assert.ok(run.hp>0)
    assert.ok(rollLevelUpChoices(run,3,{rng:()=>.5}).length===3)
  }
})
