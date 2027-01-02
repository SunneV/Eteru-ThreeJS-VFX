import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,tick,command} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {assignedTarget,bearingTarget} from '../src/starfield/fireControl.js'
import {jetDuration,jetRecovery,maneuver} from '../src/starfield/maneuver.js'
import {gunOrigin} from '../src/starfield/discharge.js'
import {bearing,obstruction} from '../src/starfield/tactics.js'

function actionFixture(){
  const key='meridian'
  const battle=battleFor(campaign({ship:key,ships:[key],cleared:8,auto:false}),6)
  const [hero,bow,starboard,aft]=battle.units
  battle.rocks=[]
  for(const [i,unit] of battle.units.entries()){
    Object.assign(unit,{x:[0,31,0,-34][i],z:i===2?38:0,y:0,velocity:0,throttle:0,heading:i?Math.PI:0,gate:i?999:0})
    for(const gun of unit.spec.loadout)unit.wait[gun.id]=0
  }
  return {battle,hero,bow,starboard,aft,guns:hero.spec.loadout}
}

const shots=b=>b.events.filter(event=>event.type==='shot'&&event.source===0)
function step(b,count,dt=.01){
  for(let i=0;i<count;i++)tick(b,dt)
}

test('planning keeps the tactical clock, rounds, rocks, crew and capacitor frozen until release',()=>{
  const {battle,hero,bow}=actionFixture()
  battle.rocks.push({id:0,x:24,z:40,y:0,hp:3,radius:2,vx:.05,vz:-.1})
  assert.ok(command(battle,'fire',0))
  assert.ok(battle.pending.length)
  assert.ok(command(battle,'planning'))
  assert.ok(command(battle,'course',.8))
  assert.ok(command(battle,'speed',1))
  assert.ok(command(battle,'reinforce',4))
  assert.ok(command(battle,'fire',1))
  assert.equal(command(battle,'fire',0),false)
  assert.equal(command(battle,'scan'),false)
  const frozen=structuredClone(battle)
  step(battle,160,.08)
  assert.deepEqual(structuredClone(battle),frozen)
  assert.ok(command(battle,'planning'))
  step(battle,42)
  assert.ok(hero.sectors[4]>hero.spec.shield)
  assert.ok(hero.heading>0&&hero.velocity>0)
  assert.ok(battle.rocks[0].x>24)
  assert.equal(battle.orders.length,0)
  assert.deepEqual(shots(battle).map(e=>[e.target,e.station]),[[bow.id,'beam'],[bow.id,'rail']])
})

test('queued manual shots retain the original contact and respect the shared firing gate',()=>{
  const {battle,hero,bow,starboard}=actionFixture()
  assert.ok(command(battle,'planning'))
  assert.ok(command(battle,'fire',0))
  assert.ok(command(battle,'target',starboard.id))
  assert.ok(command(battle,'fire',2))
  assert.equal(command(battle,'fire',1),false)
  assert.equal(hero.energy,hero.spec.capacity)
  assert.ok(command(battle,'planning'))
  tick(battle,.02)
  assert.equal(shots(battle)[0].target,bow.id)
  assert.equal(battle.orders.length,1)
  step(battle,40)
  const [first,second]=shots(battle)
  assert.ok(second.time-first.time>=.31)
  assert.equal(second.target,starboard.id)
  assert.equal(battle.target,starboard.id)
  assert.equal(battle.orders.length,0)
})

test('duplicate orders cancel, new orders replace, and clearing a plan also cancels the volley',()=>{
  const {battle,bow,aft}=actionFixture()
  bow.shields=false
  command(battle,'planning')
  for(const [name,value] of [['fire',4],['scan'],['reinforce',1]]){
    assert.ok(command(battle,name,value))
    assert.ok(command(battle,name,value))
    assert.equal(battle.orders.length,0)
  }
  assert.ok(command(battle,'fire',4))
  command(battle,'target',aft.id)
  assert.ok(command(battle,'fire',4))
  assert.deepEqual(battle.orders.map(o=>o.target),[aft.id])
  assert.ok(command(battle,'volley'))
  assert.ok(command(battle,'clearOrders'))
  command(battle,'planning')
  step(battle,44)
  assert.deepEqual(shots(battle),[])
  assert.equal(battle.practice.energy,0)
})

test('lost contacts, restored shields and insufficient energy invalidate queued actions on release',()=>{
  const {battle,hero,bow,starboard}=actionFixture()
  bow.sectors.fill(0)
  command(battle,'planning')
  assert.ok(command(battle,'scan'))
  assert.ok(command(battle,'fire',0))
  command(battle,'target',starboard.id)
  assert.ok(command(battle,'fire',2))
  starboard.hp=0
  battle.target=bow.id
  bow.sectors.fill(bow.spec.shield)
  hero.energy=1
  command(battle,'planning')
  tick(battle,.01)
  assert.equal(bow.scanned,0)
  assert.equal(battle.orders.length,0)
  assert.deepEqual(shots(battle),[])
})

test('one ship fires a volley through distinct physical arcs without replacing the priority target',()=>{
  const {battle,hero,bow,starboard,guns}=actionFixture()
  assert.equal(obstruction(hero,bow,guns[2]),'turn')
  assert.equal(command(battle,'fire',2),false)
  assert.ok(command(battle,'volley'))
  step(battle,175)
  assert.deepEqual(shots(battle).map(s=>s.target),[bow.id,bow.id,starboard.id,bow.id,bow.id])
  assert.equal(battle.target,bow.id)
  assert.equal(battle.practice.energy,guns.reduce((n,g)=>n+g.energy,0))
  assert.equal(battle.volley,null)
})

test('automatic fire finds a rear solution outside the minimum range and obeys held feeds',()=>{
  const {battle,hero,bow,aft,guns}=actionFixture()
  const tube=guns[4]
  bow.x=tube.min-1
  assert.equal(obstruction(hero,bow,tube),'near')
  assert.equal(bearingTarget(battle,hero,tube,bow),aft)
  assert.ok(command(battle,'auto'))
  for(let i=0;i<guns.length;i++)command(battle,'bankAuto',i)
  step(battle,30)
  assert.equal(shots(battle).length,0)
  command(battle,'bankAuto',4)
  tick(battle,.02)
  const [shot]=shots(battle)
  assert.equal(shot.target,aft.id)
  assert.equal(shot.tube,1)
  assert.equal(battle.target,bow.id)
})

test('automatic target selection sees solid cover at the trigger, direct orders can drill through it',()=>{
  const {battle,hero,bow,aft,guns}=actionFixture()
  const tube=guns[4]
  battle.rocks.push({id:0,x:16,y:0,z:0,vx:0,vz:0,hp:3,radius:4.5})
  assert.equal(bearingTarget(battle,hero,tube,bow),bow)
  assert.equal(bearingTarget(battle,hero,tube,bow,true),aft)
  assert.equal(battle.rockImpacts,undefined)
  assert.ok(command(battle,'fire',4))
  const [shot]=shots(battle)
  assert.equal(shot.target,bow.id)
  assert.equal(shot.rock,0)
  assert.equal(battle.rockImpacts.length,1)
  assert.equal(battle.pending.length,0)
  aft.hp=0
  assert.equal(bearingTarget(battle,hero,tube,bow,true),bow)
})

test('turn jets require a sustained request and cannot be held or reversed to bypass recovery',()=>{
  const {hero}=actionFixture()
  const hold=(amount,seconds)=>{
    for(let i=0;i<Math.round(seconds*100);i++)maneuver(hero,amount,.01)
  }
  hold(.65,1)
  hold(-1,.1)
  assert.equal(hero.jetWait,0)
  hold(-1,.3)
  assert.equal(hero.jetTurn,-1)
  assert.equal(hero.boost,0)
  hold(1,.32)
  assert.equal(hero.jetTurn,0)
  hold(0,jetDuration+jetRecovery)
  hold(1,.4)
  assert.equal(hero.jetTurn,1)
  hold(1,jetDuration+jetRecovery+2)
  assert.equal(hero.jetWait,0)
  assert.equal(hero.jetTurn,0)
  hero.faults.drive=2
  hold(0,.1)
  hold(1,.6)
  assert.equal(hero.jetTurn,0)
})

test('a linked shot remains aligned with the drilled opening as the target moves across the far side',()=>{
  const {battle,hero,bow,guns}=actionFixture()
  battle.rocks.push({id:0,x:16,y:0,z:0,vx:0,vz:0,hp:3,radius:.6})
  assert.ok(command(battle,'fire',0))
  const [shot]=shots(battle)
  const entry=shot.pierces[0].entry
  assert.ok(entry.x>hero.x&&entry.x<bow.x)
  assert.equal(shot.miss,undefined)
  bow.z=7
  for(let i=0;i<60&&battle.pending.length;i++)tick(battle,.01)
  const hit=battle.events.find(e=>e.type==='hit'&&e.serial===shot.serial)
  assert.ok(hit.power>0&&hit.power<shot.power)
  const muzzle=aim=>gunOrigin(hero,guns[0],bearing(hero,aim),shot.tube,hit.time-shot.time)
  assert.deepEqual(hit.origin,muzzle(entry))
  assert.notDeepEqual(hit.origin,muzzle(bow))
})

test('direct orders keep their bearings and a coordinated salvo can finish after the lead contact is lost',()=>{
  const {battle,hero,bow,starboard,aft}=actionFixture()
  command(battle,'planning')
  command(battle,'fire',4)
  command(battle,'target',aft.id)
  assert.equal(assignedTarget(battle,4,aft),bow)
  command(battle,'clearOrders')
  assert.equal(assignedTarget(battle,4,aft),null)
  command(battle,'target',bow.id)
  command(battle,'volley')
  command(battle,'planning')
  tick(battle,.03)
  assert.equal(shots(battle)[0].target,bow.id)
  assert.equal(assignedTarget(battle,2,bow),starboard)
  bow.hp=0
  battle.target=starboard.id
  step(battle,110)
  assert.ok(shots(battle).some(s=>s.target===starboard.id&&s.station==='broadside'))
  assert.ok(shots(battle).some(s=>s.target===aft.id&&s.station==='torpedo'))
  assert.equal(battle.target,starboard.id)
  assert.equal(battle.volley,null)
  assert.ok(hero.energy<hero.spec.capacity)
})
