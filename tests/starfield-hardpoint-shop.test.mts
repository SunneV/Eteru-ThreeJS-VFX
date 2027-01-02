import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,equip,install} from '../src/starfield/campaign.js'
import {outfit,socketStatus} from '../src/starfield/catalog.js'
import {copyOrder,fitCopy} from '../src/starfield/gunCopy.js'
import {battleFor,tick} from '../src/starfield/battle.js'
import {getWingStatus} from '../src/starfield/squadrons.js'
import {controls} from '../src/starfield/controls.js'

const captain=(ship='shrike',options={})=>campaign({ship,ships:[ship],cleared:8,patrol:276,credits:500000,...options})

test('duplicating an upgraded gun takes a spare before buying another and preserves both marks',()=>{
  const save=captain()
  assert.equal(install(save,0,'rook',1),true)
  const first=copyOrder(save,0)
  assert.equal(first.slot,1)
  assert.equal(first.frame,0)
  assert.equal(first.gun.grade,1)
  assert.ok(first.cost>0)
  assert.equal(fitCopy(save,0,first.ticket),1)
  assert.deepEqual(save.grades.shrike,[1,1])
  assert.equal(install(save,1,null),true)
  const spare=copyOrder(save,0)
  assert.equal(spare.price,0)
  const budget=save.credits
  assert.equal(fitCopy(save,0,first.ticket),null)
  assert.equal(fitCopy(save,0,spare.ticket),1)
  assert.equal(save.credits,budget)
  assert.deepEqual(save.stock.rook,[1,2])
  assert.deepEqual(campaign(save),save)
})

test('buying the gun and a new mount is a single guarded operation, even on a double click',()=>{
  const save=captain()
  assert.equal(copyOrder(save,1),null)
  assert.equal(copyOrder(save,22),null)
  assert.ok(install(save,1,'rook'))
  const offer=copyOrder(save,0)
  assert.equal(offer.frame,socketStatus(save).price)
  assert.equal(offer.price,offer.frame+offer.cost)
  save.credits=offer.price-1
  const before=structuredClone(save)
  assert.equal(fitCopy(save,0,offer.ticket),null)
  assert.deepEqual(save,before)
  save.credits++
  assert.equal(fitCopy(save,1,offer.ticket),null)
  assert.equal(fitCopy(save,0,offer.ticket),2)
  assert.equal(save.credits,0)
  assert.equal(save.sockets,1)
  save.credits=1e6
  assert.equal(fitCopy(save,0,offer.ticket),null)
  assert.equal(save.sockets,1)
  assert.deepEqual(save.racks.shrike,['rook','rook','rook'])
  assert.deepEqual(campaign(save),save)
})

test('an undersized mount cannot be silently replaced and a blocked feed consumes neither a slot nor credit',()=>{
  const bomber=captain('manta')
  assert.ok(install(bomber,1,'gannet'))
  assert.equal(copyOrder(bomber,1),null)
  const save=captain('kestrel')
  for(const slot of [2,3])assert.equal(fitCopy(save,0,copyOrder(save,0).ticket),slot)
  const order=copyOrder(save,0),before=structuredClone(save)
  assert.equal(order.ready,false)
  assert.ok(order.power.shortage>0)
  assert.equal(fitCopy(save,0,order.ticket),null)
  assert.deepEqual(save,before)
  assert.ok(equip(save,'core','stellar'))
  assert.equal(fitCopy(save,0,copyOrder(save,0).ticket),4)
  assert.equal(copyOrder(save,0),null)
})

function flagship(){
  const save=captain('meridian',{sockets:7,core:'stellar',cores:['stellar'],crew:{reactor:24000},
    tech:{armor:3,field:3,drive:3},calibration:10,bays:8,hangar:8,auto:false})
  for(let i=5;i<12;i++)assert.ok(install(save,i,'rook'))
  return campaign(save)
}

test('eight flight decks launch 24 different pilots while every refitted battery has a separate clock',()=>{
  const battle=battleFor(flagship(),0)
  const [player,foe]=battle.units
  battle.rocks=[]
  player.sortie=0
  foe.x=player.x+36
  foe.gate=Infinity
  assert.equal(new Set(player.spec.loadout.map(gun=>gun.id)).size,12)
  assert.equal(player.spec.wings,24)
  for(let i=0;i<240;i++)tick(battle,1/60)
  assert.equal(getWingStatus(player).airborne,24)
  for(let i=0;i<240;i++)tick(battle,1/60)
  const sorties=battle.events.filter(e=>e.type==='shot'&&e.wing&&e.source===0)
  assert.equal(sorties.length,8)
  assert.deepEqual(sorties.flatMap(e=>e.fighters),Array.from({length:24},(_,i)=>i))
  assert.equal(getWingStatus(player).airborne,0)
  for(const gun of player.spec.loadout)assert.ok(Number.isFinite(player.wait[gun.id]))
})

test('keyboard firing addresses physical racks 10–12 and keeps empty sockets silent',t=>{
  const save=flagship()
  assert.ok(install(save,1,null))
  assert.ok(install(save,10,null))
  const state={battle:battleFor(save,0)},actions=[]
  const old=globalThis.window
  Object.assign(globalThis,{window:new EventTarget()})
  t.after(()=>{
    if(old===undefined)delete globalThis.window
    else globalThis.window=old
  })
  const input=controls({root:new EventTarget(),stage:{},state,action:(...args)=>actions.push(args)})
  t.after(()=>input.dispose())
  const keys=['Digit1','Digit2','Digit0','Minus','Equal']
  for(const code of keys)input.key({code,preventDefault(){}})
  const model=outfit(save)
  assert.deepEqual(actions.map(([key,index])=>[key,model.loadout[index].slot]),[['fire',0],['fire',9],['fire',11]])
})
