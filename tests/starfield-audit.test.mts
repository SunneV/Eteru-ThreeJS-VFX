import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {systems} from '../src/starfield/catalog.js'
import {moduleHit} from '../src/starfield/damage.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {approaching,beginApproach} from '../src/starfield/approach.js'
import {bearing,cycle,distance,firingLine} from '../src/starfield/tactics.js'

function missionAt(index){
  const state=initial(campaign({cleared:index}))
  const mission=createMission({state,draw(){},notify(){},modal:key=>{state.dialog=key},
    stage:{lens:{}},audio:{play(){},pause(){}}})
  state.view='map'
  state.departure=1
  mission.action('launch')
  state.intro=0
  return {state,mission}
}

test('retry after a loss or final victory creates a fresh arrival without a second settlement',()=>{
  for(const [index,done] of [[0,'lost'],[systems.length-1,'won']]){
    const {state,mission}=missionAt(index)
    const first=state.battle
    Object.assign(first,{done,time:20,finishAt:19})
    mission.advance(.01)
    assert.equal(state.dialog,'result')
    assert.equal(state.save.wins,done==='won'?1:0)
    const settled=structuredClone(state.save)
    mission.action('retry')
    assert.notEqual(state.battle,first)
    assert.equal(state.battle.index,index)
    assert.equal(state.battle.done,null)
    assert.equal(state.battle.time,0)
    assert.equal(state.dialog,'')
    assert.ok(state.intro>0&&approaching(state.battle))
    assert.deepEqual(state.save,settled)
    assert.deepEqual(state.battle.units[0].faults,{})
  }
})

function pair(x=20){
  const battle=battleFor(campaign({auto:false,racks:{shrike:['beam','rail']}}),0)
  const [pilot,foe]=battle.units
  Object.assign(pilot,{x:0,velocity:0,throttle:0})
  foe.x=x
  pilot.wait.beam=4.8
  return {battle,pilot}
}

test('a volley rejects a faulted gun when the only other battery is inside minimum range',()=>{
  const {battle,pilot}=pair(4)
  assert.equal(moduleHit(pilot,{side:0,damage:pilot.spec.hp*.12}),'beam')
  assert.ok(!command(battle,'volley'))
  assert.equal(battle.volley,null)
})

test('a broken bank cannot hold a ready volley while waiting for its own reload',()=>{
  for(const queued of [false,true]){
    const {battle,pilot}=pair()
    assert.ok(command(battle,'shields'))
    battle.units[1].wait.pulse=0
    tick(battle,1/60)
    assert.equal(battle.pending.length,1)
    if(queued)assert.ok(command(battle,'volley')&&battle.volley.at>=4)
    for(let i=0;i<200&&!battle.events.some(e=>e.fault);i++)tick(battle,1/60)
    assert.equal(battle.events.find(e=>e.fault)?.fault,'beam')
    assert.ok(pilot.wait.beam>1.5)
    if(!queued)assert.ok(command(battle,'volley'))
    for(let i=0;i<30;i++)tick(battle,1/60)
    const shots=battle.events.filter(e=>e.type==='shot'&&!e.source)
    assert.deepEqual(shots.map(e=>e.station),['rail'])
    assert.equal(battle.volley,null)
  }
})

const playerShots=battle=>battle.events.filter(e=>e.type==='shot'&&!e.source)

test('power presets, individual feeds and the triangle reschedule an ordered shot without consuming it early',()=>{
  for(const [action,value] of [['alert','green'],['power',{index:2,amount:2}],['route',[8,2,2]]]){
    const battle=battleFor(campaign({auto:false,racks:{shrike:['pulse',null]}}),0)
    const [ship,enemy]=battle.units
    Object.assign(ship,{x:0,velocity:0,throttle:0})
    enemy.wait.pulse=100
    assert.ok(command(battle,'alert','red'))
    assert.ok(command(battle,'fire',0))
    assert.ok(command(battle,'volley'))
    const first=battle.volley.at
    assert.ok(command(battle,action,value))
    const next=battle.volley.at
    assert.ok(next>first)
    assert.equal(next,ship.wait.pulse)
    for(let i=0;i<240;i++)tick(battle,1/60)
    const shots=playerShots(battle)
    assert.equal(shots.length,2)
    assert.ok(shots[1].time>=next&&shots[1].time<next+.02)
    assert.equal(battle.volley,null)
  }
})

test('a late rail reload survives the five-second coordination window and remains cancellable',()=>{
  for(const cancel of [true,false]){
    const {battle,pilot}=pair()
    battle.units[1].wait.pulse=100
    assert.ok(command(battle,'alert','green'))
    const [,rail]=pilot.spec.loadout
    pilot.wait.rail=cycle(pilot,rail)
    pilot.wait.beam=0
    assert.ok(pilot.wait.rail>5)
    assert.ok(command(battle,'volley'))
    for(let i=0;i<310;i++)tick(battle,1/60)
    assert.deepEqual(playerShots(battle).map(s=>s.station),['beam'])
    assert.deepEqual(battle.volley.slots,[1])
    if(cancel)assert.ok(command(battle,'volley'))
    for(let i=0;i<170;i++)tick(battle,1/60)
    assert.deepEqual(playerShots(battle).map(s=>s.station),cancel?['beam']:['beam','rail'])
    assert.equal(battle.volley,null)
  }
})

test('a damaged generator can feed a volley larger than its capacitor one ready gun at a time',()=>{
  const {battle,pilot}=pair()
  battle.units[1].wait.pulse=100
  const [beam,rail]=pilot.spec.loadout
  pilot.spec.capacity=rail.energy
  pilot.energy=beam.energy
  pilot.wait.beam=pilot.wait.rail=0
  assert.equal(moduleHit(pilot,{side:2,damage:pilot.spec.hp*.12}),'reactor')
  assert.ok(command(battle,'volley'))
  tick(battle,1/60)
  assert.deepEqual(playerShots(battle).map(s=>s.station),['beam'])
  assert.deepEqual(battle.volley.slots,[1])
  for(let i=0;i<360;i++){
    tick(battle,1/60)
    assert.ok(pilot.energy>=0&&pilot.energy<=pilot.spec.capacity)
  }
  assert.deepEqual(playerShots(battle).map(s=>s.station),['beam','rail'])
  assert.equal(battle.volley,null)
})

test('holding range returns each bow or side battery to a firing solution after the first pass',()=>{
  for(const [ship,slot] of [['shrike',0],['manta',1],['kestrel',0],['vesper',2]]){
    const battle=beginApproach(battleFor(campaign({ship,ships:[ship]}),0))
    const [pilot,foe]=battle.units,gun=pilot.spec.loadout[slot]
    for(let i=0;i<battle.enabled.length;i++)if(i!==slot)command(battle,'bankAuto',i)
    assert.ok(command(battle,'holdRange',slot))
    let active=0,aimed=0
    for(let i=0;i<60*48&&!battle.done;i++){
      tick(battle,1/60)
      if(battle.time<15)continue
      active++
      const gap=distance(pilot,foe)
      if(gap>=gun.min&&gap<=gun.range&&firingLine(gun,bearing(pilot,foe)))aimed++
    }
    assert.ok(active>0&&aimed>active*.25,ship+' firing window '+aimed+'/'+active)
    assert.ok(playerShots(battle).some(s=>s.time>15&&s.station===gun.id),ship+' never fired again')
  }
})
