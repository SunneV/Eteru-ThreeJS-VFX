import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {campaign,settle} from '../src/starfield/campaign.js'
import {systems,weapons} from '../src/starfield/catalog.js'
import {available,campaignTours,clearedIn,currentTour,payout,posting} from '../src/starfield/patrol.js'
import {battleFor} from '../src/starfield/battle.js'
import {duty,milestones,stations,training} from '../src/starfield/crew.js'
import {enemyCourse} from '../src/starfield/doctrine.js'
import {initial,prepareRoute,voyage} from '../src/starfield/voyage.js'
import {map} from '../src/starfield/briefing.js'

const span=systems.length
const career=()=>campaign({cleared:span,patrol:14})
const ranks=level=>Object.fromEntries(stations.map(key=>[key,milestones[level-1]]))

test('512 contracts unlock in order, carry over after a reload and lead to unbounded patrols',()=>{
  let save=campaign()
  assert.equal(campaignTours*span,512)
  for(let i=0;i<campaignTours*span+span*2;i++){
    const expected=Math.floor(i/span),slot=i%span
    const {index,tour}=initial(save)
    assert.equal(tour,expected)
    assert.equal(index,slot)
    assert.ok(available(save,index,tour))
    assert.ok(!available(save,index+1,tour))
    assert.ok(!available(save,0,tour+1))
    const battle=battleFor(save,index,tour)
    const reward=payout(save,index,tour)
    assert.equal(settle(save,battle),0)
    battle.done='won'
    assert.equal(settle(save,battle),reward)
    assert.equal(settle(save,battle),0)
    assert.equal(save.wins,i+1)
    assert.equal(save.cleared+save.patrol,i+1)
    assert.ok(payout(save,index,tour)<reward)
    save=campaign(JSON.parse(JSON.stringify(save)))
  }
  assert.equal(currentTour(save),campaignTours+2)
  assert.ok(available(save,0,0))
  assert.equal(clearedIn(save,0),span)
  assert.ok(available(save,7,9))
  const prior=save.patrol
  const replay=battleFor(save,7,9)
  replay.done='won'
  assert.ok(settle(save,replay)>0)
  assert.equal(save.patrol,prior)
  assert.ok(save.wins>save.patrol+span)
})

test('replays keep the advertised fleet, its hardpoints and projectile effects while the debris seed can change',()=>{
  const save=career(),base=structuredClone(systems)
  const variants=new Set(),payloads=new Set()
  for(let tour=1;tour<campaignTours;tour++)for(let index=0;index<span;index++){
    const system=posting(index,tour)
    assert.deepEqual(system,posting(index,tour))
    variants.add(system.variant)
    assert.ok([2,3].includes(system.foes.length))
    for(const unit of system.foes){
      for(const gun of unit.loadout){
        payloads.add(gun.grade)
        assert.equal(gun.fx,weapons[gun.key][gun.grade].fx)
        assert.ok(gun.mounts.every(m=>m.pivot))
        assert.deepEqual(gun.mounts,unit.slots[gun.slot].mounts)
        assert.ok(gun.range>gun.min&&gun.energy<=unit.capacity)
      }
    }
  }
  assert.deepEqual(systems,base)
  assert.equal(variants.size,5)
  assert.equal(payloads.size,2)
  const first=battleFor(save,6,2)
  first.done='won'
  settle(save,first)
  const replay=battleFor(save,6,2)
  assert.notEqual(first.seed,replay.seed)
  assert.deepEqual(first.units.slice(1).map(u=>u.spec),replay.units.slice(1).map(u=>u.spec))
})

test('a late patrol splits its two escorts across opposite flanks, then both return to their firing runs',()=>{
  const save=campaign({cleared:span,patrol:69})
  const battle=battleFor(save,1,7)
  const [pilot,,a,b]=battle.units
  for(const escort of [a,b]){
    Object.assign(escort,{x:pilot.x+34,z:pilot.z})
    const axis=enemyCourse(escort,pilot,battle)
    assert.equal(escort.throttle,.94)
    assert.ok(Math.abs(Math.sin(axis))>.8)
    escort.course=axis
  }
  assert.ok(Math.sin(a.course)*Math.sin(b.course)<0)
  battle.time=14
  for(const escort of [a,b]){
    const axis=enemyCourse(escort,pilot,battle)
    assert.ok(Math.cos(axis)<-.9)
  }
  assert.ok(systems.every(s=>s.foes.every(foe=>!foe.pincer)))
})

test('forged routes cannot skip previous circuits or pay on a defeated attempt',()=>{
  const save=career()
  for(const value of [-1,1.3,NaN,Infinity,'0',3]){
    assert.throws(()=>Reflect.apply(battleFor,undefined,[save,0,value]),/Unavailable/)
    assert.equal(settle(save,{done:'won',tour:value,index:0}),0)
  }
  for(const index of [7,9,-1,null,.5])assert.equal(available(save,index,2),false)
  const battle=battleFor(save,6,2)
  const before=structuredClone(save)
  battle.done='lost'
  assert.equal(settle(save,battle),0)
  assert.deepEqual(save,before)
  assert.equal(campaign({cleared:0,patrol:999}).patrol,0)
})

test('crew progression preserves the first eight ranks, is strictly increasing and capped at rank 100',()=>{
  assert.equal(milestones.length,100)
  assert.deepEqual(milestones.slice(0,8),[0,32,78,139,220,324,452,606])
  for(let i=1;i<=100;i++){
    const crew=ranks(i)
    for(const role of stations)assert.equal(duty(crew,role).level,i)
    if(i>1){
      assert.ok(milestones[i-1]>milestones[i-2])
      for(const key of stations)assert.ok(training(crew)[key]>training(ranks(i-1))[key])
    }
  }
  const cap=campaign({crew:Object.fromEntries(stations.map(key=>[key,999999]))})
  assert.deepEqual(cap.crew,ranks(100))
  const skilled=training(cap.crew)
  assert.ok(skilled.reflect+skilled.surge<.4)
  for(const key of stations){
    const status=duty(cap.crew,key,99)
    assert.equal(status.next,undefined)
    assert.equal(status.progress,1)
  }
})

test('the chart swaps the prepared formation by contract and keeps all worlds accessible after the last patrol',()=>{
  const save=campaign({cleared:span,patrol:span*(campaignTours-1)})
  const state=initial(save)
  const travel=voyage({state,draw(){},audio:{play(){}},commit(){}})
  travel.action('view','map')
  const first=prepareRoute(state)
  assert.equal(first.tour,campaignTours)
  const doc=parseHTML('<main>'+map(state)+'</main>').document
  assert.equal(doc.querySelectorAll('canvas[data-briefing]').length,first.units.length-1)
  assert.equal(doc.querySelectorAll('.sf-world').length,8)
  assert.ok(doc.querySelector('.sf-ledger b').textContent.includes('512'))
  travel.action('system',7)
  assert.equal(prepareRoute(state),null)
  travel.action('tour',0)
  assert.equal(state.index,7)
  const earlier=prepareRoute(state)
  assert.notEqual(earlier,first)
  assert.equal(earlier.tour,0)
  travel.action('tour',campaignTours)
  assert.equal(state.index,0)
  assert.notEqual(prepareRoute(state),earlier)
})
