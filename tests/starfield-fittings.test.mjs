import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,equip,install,load,persist,quote,resetCareer,storageKey} from '../src/starfield/campaign.js'
import {levels,outfit,shipFor,systems,weapons,yard} from '../src/starfield/catalog.js'
import {bayLimit,calibrationSteps,factoryBay,overhaul,rebate,supportPrices} from '../src/starfield/shipyard.js'
import {readiness} from '../src/starfield/readiness.js'
import {SAVE_KEY} from '../src/survival/storage.js'

const funding=()=>campaign({credits:1e7,cleared:systems.length})
const reload=save=>campaign(JSON.parse(JSON.stringify(save)))
function complete(save){
  for(const [part,steps] of Object.entries(levels)){
    while(save.tech[part]<steps.length)assert.ok(equip(save,'tech',part))
  }
}

test('migrate a shared kit to existing hulls once and never transfer purchases to the next hull',()=>{
  const save=campaign({ship:'caldera',ships:['caldera'],credits:1e6,cleared:6,tech:{field:2},crew:{helm:324},
    unlocked:{beam:1},fitted:{beam:1},cores:['stellar'],core:'stellar'})
  assert.equal(save.berths.shrike.tech.field,2)
  assert.ok(equip(save,'tech','field'))
  assert.ok(equip(save,'hangar',1))
  assert.ok(equip(save,'flak',1))
  assert.ok(install(save,0,'torpedo',1))
  assert.ok(install(save,1,null))
  const flagship=outfit(save)
  assert.equal(flagship.loadout.length,2)
  assert.equal(flagship.loadout[0].grade,1)
  assert.ok(equip(save,'ship','shrike'))
  assert.equal(save.tech.field,2)
  assert.equal(save.core,'stellar')
  assert.equal(save.fitted.beam,1)
  assert.equal(save.unlocked.torpedo,0)
  assert.equal(save.hangar,0)
  assert.equal(save.flak,0)
  const fresh=reload(save)
  assert.deepEqual(outfit(fresh,'caldera'),flagship)
  assert.ok(equip(fresh,'ship','meridian'))
  assert.equal(fresh.core,'flux')
  assert.equal(fresh.tech.field,0)
  assert.equal(fresh.fitted.beam,0)
  assert.equal(fresh.hangar,2)
  assert.equal(fresh.crew.helm,324)
  assert.ok(equip(fresh,'ship','caldera'))
  assert.deepEqual(outfit(reload(fresh)),flagship)
})

test('the ninth upgrade returns the actual spend and a ship consumes at most half its price',()=>{
  const save=funding(),before=save.credits
  const bill=overhaul(shipFor(save.ship),save)
  assert.equal(bill.steps,9)
  complete(save)
  assert.equal(save.fund,bill.total)
  assert.equal(before-save.credits,bill.total)
  assert.equal(equip(save,'tech','drive'),false)
  const next=yard[1]
  assert.equal(rebate(save,next),Math.floor(next.price/2))
  const due=quote(save,'ship',next.key)
  assert.ok(equip(save,'ship',next.key))
  assert.equal(save.credits,before-bill.total-due)
  const balance=save.fund
  assert.equal(balance,bill.total-next.price+due)
  assert.ok(equip(save,'ship',yard[0].key))
  assert.ok(equip(save,'ship',next.key))
  assert.equal(save.fund,balance)
  complete(save)
  const final=save.fund
  assert.ok(equip(save,'ship','meridian'))
  assert.equal(save.fund,Math.max(0,final-Math.floor(shipFor('meridian').price/2)))
  assert.deepEqual(reload(save),save)
})

test('each ship can buy its supported bay and defense ranks one at a time, disable and re-equip for free',()=>{
  const save=funding()
  for(const model of yard){
    assert.ok(equip(save,'ship',model.key))
    const stock=factoryBay(model)
    assert.equal(save.hangar,stock)
    for(const part of ['hangar','flak']){
      const cap=part==='hangar'?bayLimit(model):supportPrices.flak.length
      for(const bad of [NaN,.25,-1,cap+1,save[part]+2,'1']){
        const before=structuredClone(save)
        assert.equal(equip(save,part,bad),false)
        assert.deepEqual(save,before)
      }
      while(save[part]<cap){
        assert.equal(quote(save,part,save[part]+1),supportPrices[part][save[part]])
        assert.ok(equip(save,part,save[part]+1))
      }
      const credits=save.credits
      assert.ok(equip(save,part,0))
      assert.equal(outfit(save)[part],0)
      assert.ok(equip(save,part,cap))
      assert.equal(save.credits,credits)
    }
    const ship=outfit(reload(save))
    assert.equal(ship.wings,3*bayLimit(model))
    assert.equal(ship.flak,3)
    assert.ok(ship.idle>0&&ship.gross>ship.output)
  }
  assert.equal(outfit(save).wings,24)
})

test('an unaffordable refit is atomic, inventory is per ship and slots keep independent grades',()=>{
  const save=campaign({cleared:4,credits:weapons.beam[1].price-1})
  const before=structuredClone(save)
  assert.equal(install(save,0,'beam',1),false)
  assert.equal(install(save,1,'broadside',1),false)
  assert.deepEqual(save,before)
  save.credits++
  assert.ok(install(save,0,'beam',1))
  assert.equal(save.credits,0)
  assert.deepEqual(outfit(save).loadout.map(g=>g.grade),[1])
  assert.equal(install(save,1,'beam',1),false)
  save.credits=weapons.beam[1].price
  assert.ok(install(save,1,'beam',1))
  assert.equal(save.credits,0)
  assert.deepEqual(outfit(reload(save)).loadout.map(g=>g.grade),[1,1])
})

test('veteran ranks require the first circuit and nine upgrades, stop at ten and stay on one ship',()=>{
  const save=funding()
  assert.equal(quote(save,'calibration'),null)
  save.cleared--
  complete(save)
  assert.equal(equip(save,'calibration'),false)
  save.cleared++
  const before=outfit(save),grant=save.fund
  assert.equal(calibrationSteps.length,10)
  for(const cost of calibrationSteps){
    assert.equal(quote(save,'calibration'),cost)
    assert.ok(equip(save,'calibration'))
  }
  assert.equal(save.fund,grant)
  assert.equal(equip(save,'calibration'),false)
  const veteran=outfit(reload(save))
  assert.ok(readiness(veteran)>readiness(before))
  assert.ok(Math.abs(veteran.gross/before.gross-1.15)<1e-8)
  assert.ok(Math.abs(veteran.hp-before.hp*1.1)<1)
  equip(save,'ship','kestrel')
  assert.equal(save.calibration,0)
  equip(save,'ship','shrike')
  assert.deepEqual(outfit(reload(save)),veteran)
})

test('reset preserves preferences and the Survival slot, even when storage is denied',ctx=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const rows=new Map([[SAVE_KEY,'survival']])
  const disk={getItem:k=>rows.get(k),setItem:(k,v)=>rows.set(k,v)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:disk})
  ctx.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  const save=campaign({graphics:'eco',sound:false,cleared:8,patrol:71,credits:98765,crew:{helm:451}})
  assert.ok(equip(save,'ship','eclipse'))
  assert.ok(persist(save))
  const set=disk.setItem
  disk.setItem=()=>{throw Error('write denied')}
  assert.equal(resetCareer(save),false)
  assert.deepEqual(load(),save)
  assert.equal(save.ship,'eclipse')
  disk.setItem=set
  assert.ok(resetCareer(save))
  assert.deepEqual(save,campaign({graphics:'eco',sound:false}))
  assert.deepEqual(load(),save)
  assert.equal(rows.size,2)
  assert.ok(rows.has(storageKey))
  assert.equal(rows.get(SAVE_KEY),'survival')
})
