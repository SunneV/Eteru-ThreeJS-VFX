import test from 'node:test'
import assert from 'node:assert/strict'
import {beginApproach} from '../src/starfield/approach.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign,equip,settle} from '../src/starfield/campaign.js'
import {enemyCourse} from '../src/starfield/doctrine.js'
import {angleTo,bearing,distance,facing,sectorAt} from '../src/starfield/tactics.js'
import {clockRate} from '../src/starfield/voyage.js'

function encounter(index,save=campaign({cleared:index,auto:false})){
  const battle=beginApproach(battleFor(save,index))
  assert.ok(command(battle,'track'))
  assert.ok(command(battle,'alert','red'))
  return battle
}

function advanceFrame(battle,hz){
  const dt=clockRate({battle})/hz
  const steps=Math.ceil(dt*60)
  for(let step=0;step<steps;step++)tick(battle,dt/steps)
  battle.events.length=0
}

test('the opening attack leaves a reaction window, banks away and returns to fire',()=>{
  const run=wins=>{
    const battle=encounter(0,campaign({auto:false,wins})),[ship,raider]=battle.units
    let first=0,turned=false,returned=false,closest=Infinity
    for(let n=0;n<60*30;n++){
      const before={x:raider.x,z:raider.z}
      tick(battle,1/60)
      assert.ok(distance(before,raider)<=raider.spec.speed/60)
      if(Math.abs(bearing(raider,ship))>1.8)turned=true
      closest=Math.min(closest,distance(ship,raider))
      for(const event of battle.events){
        if(event.type!=='shot'||event.source!==raider.id)continue
        if(!first)first=event.time
        if(turned)returned=true
      }
      battle.events.length=0
    }
    assert.ok(first>5&&returned)
    assert.ok(closest>ship.radius+raider.radius)
    return [raider.x,raider.z,raider.heading]
  }
  const first=run(0)
  assert.deepEqual(run(0),first)
  assert.notDeepEqual(run(1),first)
})

test('Talos wings cover one another from opposite flanks during the first pass',()=>{
  const battle=encounter(1),[ship,lead,escort]=battle.units
  // Measure their scheduled crossfire without a detour delaying one wing.
  battle.rocks=[]
  const cover=new Set()
  for(let n=0;n<60*27;n++){
    tick(battle,1/60)
    for(const event of battle.events){
      if(event.type!=='shot')continue
      if(event.source===escort.id&&bearing(lead,ship)<-1.6)cover.add(escort.id)
      if(event.source===lead.id&&bearing(escort,ship)>1.6)cover.add(lead.id)
    }
    battle.events.length=0
  }
  assert.deepEqual(cover,new Set([lead.id,escort.id]))
})

test('a cruiser presents its stronger forward flank and commits through the bank',()=>{
  for(const weak of [1,5]){
    const battle=encounter(3),[ship,cruiser]=battle.units
    cruiser.x=ship.x+22
    cruiser.z=ship.z
    const facing=()=>sectorAt(angleTo(cruiser,ship)-enemyCourse(cruiser,ship,battle))
    cruiser.sectors[weak]=0
    assert.equal(facing(),0)
    battle.time=8
    assert.equal(facing(),6-weak)
    cruiser.sectors[weak]=cruiser.spec.shield
    cruiser.sectors[6-weak]=0
    battle.time++
    assert.equal(facing(),6-weak)
  }
})

test('artillery banks between rail salvos and stabilizes the next firing solution',()=>{
  const battle=encounter(2),[ship,gunner]=battle.units
  let shots=0,banked=false,aligned=false
  for(let n=0;n<60*22;n++){
    tick(battle,1/60)
    for(const event of battle.events)if(event.type==='shot'&&event.weapon==='rail')shots++
    battle.events.length=0
    if(shots!==1)continue
    if(Math.abs(bearing(gunner,ship))>.75)banked=true
    if(banked&&gunner.lock&&Math.abs(bearing(gunner,gunner.lock))<.1)aligned=true
  }
  assert.ok(aligned&&shots>=2)
})

test('a fleeing ship is pursued under thrust instead of leaving gun range indefinitely',()=>{
  const battle=battleFor(campaign({auto:false}),0),[ship,raider]=battle.units
  ship.x=0
  ship.velocity=ship.spec.speed*ship.throttle
  Object.assign(raider,{x:-35,heading:0})
  for(let n=0;n<60*28;n++)tick(battle,1/60)
  assert.ok(!ship.inbound)
  assert.ok(battle.events.some(event=>event.type==='shot'&&event.source===raider.id))
})

test('twin lances on a starter Shrike clear Ilyra with tracking, red alert and one scan',()=>{
  for(const hz of [30,144]){
    const battle=encounter(0,campaign({racks:{shrike:['beam','beam']}}))
    let scanned=false
    for(let frame=0;frame<90*hz&&!battle.done;frame++){
      if(!scanned)scanned=command(battle,'scan')
      advanceFrame(battle,hz)
    }
    assert.ok(scanned)
    assert.equal(battle.done,'won',hz+' Hz')
  }
})

test('a frigate can finish the campaign by covering the exposed sector and breaking the escort first',()=>{
  const save=campaign()
  const purchases=[null,['ship','caldera'],['core','capacitor'],['tech','armor'],
    ['core','flux'],['tech','field'],null,null]
  for(const [index,order] of purchases.entries()){
    if(order)assert.ok(equip(save,...order as [string,string?]))
    const battle=encounter(index,save),ship=battle.units[0]
    if(index>=5)assert.ok(command(battle,'next'))
    let orderTime=0
    for(let frame=0;frame<60*260&&!battle.done;frame++){
      if(battle.time>=orderTime){
        const contact=battle.units[battle.target],sector=facing(ship,contact)
        if(!ship.scan&&contact.scanned<.96&&distance(ship,contact)<=39)command(battle,'scan')
        if(ship.energy>33&&ship.sectors[sector]<.63*ship.spec.shield)command(battle,'reinforce',sector)
        orderTime+=.2
      }
      advanceFrame(battle,60)
    }
    assert.equal(battle.done,'won','contract '+(index+1))
    assert.ok(settle(save,battle)>0)
  }
  assert.equal(save.ship,'caldera')
})
