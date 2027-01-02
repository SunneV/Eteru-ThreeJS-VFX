import test from 'node:test'
import assert from 'node:assert/strict'
import {arsenal} from '../src/starfield/arsenal.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {armQuote,campaign,equip,install} from '../src/starfield/campaign.js'
import {outfit} from '../src/starfield/catalog.js'
import {standbyDraw} from '../src/starfield/crew.js'

function titan(clears=512){
  return campaign({ship:'meridian',ships:['meridian'],credits:1e6,cleared:8,patrol:clears-8})
}

test('the first large and extra-large blueprints open on their advertised contracts',()=>{
  for(const [size,at] of [['L',12],['XL',24]] as const){
    const first=Object.values(arsenal).map(([gun])=>gun).filter(g=>g.size===size).sort((a,b)=>a.at-b.at)[0]
    assert.equal(first.at,at)
    assert.equal(armQuote(titan(at-1),0,first.model),null)
    assert.equal(armQuote(titan(at),0,first.model),first.price)
    assert.equal(armQuote(titan(at),0,first.model,1),null)
  }
  for(const [mk1,mk2] of Object.values(arsenal)){
    assert.ok(mk2.energy>mk1.energy&&mk2.delay>mk1.delay,mk1.model)
    assert.ok(mk2.shield>mk1.shield&&mk2.hull>mk1.hull,mk1.model)
    assert.ok(standbyDraw(mk2)>standbyDraw(mk1),mk1.model)
  }
})

test('the largest batteries draw most of their power at the trigger and still cost power at rest',()=>{
  const save=titan()
  assert.ok(equip(save,'core','stellar'))
  for(const [slot,key] of ['daybreak','bastille','erebus','nadir','sunfall'].entries())
    assert.ok(install(save,slot,key,1))
  const full=outfit(save)
  assert.ok(full.output>full.gross*.4)
  assert.ok(full.loadout.every(g=>g.energy<=full.capacity))
  assert.ok(install(save,2,null))
  const spare=outfit(save)
  assert.ok(spare.output>full.output)
  assert.ok(Math.abs(spare.output-full.output-standbyDraw(arsenal.erebus[1]))<1e-8)
})

function duel(heavy='daybreak'){
  const save=titan()
  assert.ok(equip(save,'core','stellar'))
  assert.ok(equip(save,'hangar',0))
  for(const [slot,key] of [heavy,null,null,null,'rook'].entries())
    assert.ok(install(save,slot,key,slot===0?1:0))
  const battle=battleFor(save,0),[ship,foe]=battle.units
  const [first,second]=ship.spec.loadout
  ship.wait[first.id]=ship.wait[second.id]=0
  ship.energy=25
  foe.x=ship.x+26
  foe.z=ship.z
  command(battle,'stop')
  return {battle,ship,foe,first,second}
}

const shot=b=>b.events.find(e=>e.type==='shot'&&!e.source&&!e.wing&&!e.ricochet)

test('a ready XL battery gets a turn even when a cheap weapon could fire immediately',()=>{
  for(const dt of [1/60,1/30,.1]){
    const {battle,ship,first}=duel()
    const reserve=ship.spec.capacity*.1
    assert.ok(command(battle,'reserve',10))
    ship.energy+=reserve
    tick(battle,dt)
    assert.equal(shot(battle),undefined)
    for(let i=0;i<5/dt&&!shot(battle);i++)tick(battle,dt)
    assert.equal(shot(battle)?.station,first.id)
    assert.ok(ship.energy>=reserve)
  }
})

test('unreachable, disabled and obstructed weapons never block a cheaper automatic shot',()=>{
  for(const reason of ['reserve','capacity','disabled','fault','reload','near','angle']){
    const {battle,ship,foe,first,second}=duel('longbow')
    if(reason==='reserve'){
      command(battle,'reserve',80)
      ship.energy=ship.spec.capacity
    }
    if(reason==='capacity')ship.spec.capacity=60
    if(reason==='disabled')command(battle,'bankAuto',0)
    if(reason==='fault')ship.faults[first.id]=3
    if(reason==='reload')ship.wait[first.id]=3
    if(reason==='near')foe.x=ship.x+12
    if(reason==='angle')foe.z=ship.z+13
    tick(battle,1/60)
    assert.equal(shot(battle)?.station,second.id,reason)
  }
})

test('a manual shot overrides automatic saving, and a new bearing releases the charge',()=>{
  for(const manual of [true,false]){
    const {battle,ship,foe,second}=duel()
    tick(battle,1/60)
    assert.equal(shot(battle),undefined)
    if(manual)assert.ok(command(battle,'fire',1))
    else{
      foe.z=ship.z+13
      tick(battle,1/60)
    }
    assert.equal(shot(battle)?.station,second.id)
  }
})
