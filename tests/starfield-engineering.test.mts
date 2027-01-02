import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/starfield/campaign.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {cycle,facing,powerTick} from '../src/starfield/tactics.js'
import {collapse,isCapital} from '../src/combat/space/finale.js'
import {canScan,scanEnergy,scanIssue} from '../src/starfield/commands.js'
import {feeds,limits} from '../src/starfield/power.js'
import {lockWeapon,release} from '../src/starfield/targeting.js'

function encounter(index=0,auto=false,ship='caldera'){
  const battle=battleFor(campaign({ship,ships:[ship],cleared:index,auto}),index)
  const [pilot,enemy]=battle.units
  Object.assign(pilot,{x:0,z:0,velocity:0,throttle:0})
  Object.assign(enemy,{x:25,z:0,velocity:0})
  return {battle,pilot,enemy,issue:(key,value?)=>command(battle,key,value)}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' != '+b)

test('routing preserves the twelve feeds, accumulated charge and each bus limit',()=>{
  const {pilot,issue}=encounter()
  const gun=pilot.spec.loadout[0]
  pilot.wait[gun.key]=cycle(pilot,gun)*.51
  for(const index of [1,2,0,2,1,0])for(const amount of [1,8,2,7,5]){
    assert.ok(issue('power',{index,amount}))
    assert.equal(pilot.routing[index],amount)
    assert.equal(pilot.routing.reduce((a,b)=>a+b),feeds)
    assert.ok(pilot.routing.every(n=>n>0&&n<=8))
    near(pilot.wait[gun.key]/cycle(pilot,gun),.51)
  }
  for(const pair of [[0,0],[1,9],[3,4],[-1,1],[0,2.7],['1',4]]){
    assert.ok(!issue('power',{index:pair[0],amount:pair[1]}))
  }
  issue('alert','green')
  const drive=limits(pilot)
  pilot.velocity=drive.speed
  assert.ok(drive.turn>limits(pilot).turn)
  issue('alert','red')
  assert.ok(limits(pilot).speed<drive.speed)
  assert.ok(limits(pilot).cycle<drive.cycle)
  near(pilot.wait[gun.key]/cycle(pilot,gun),.51)
})

test('repair crews respect the threshold, finite stores, reserve and cancellation of manual orders',()=>{
  const {pilot,issue}=encounter()
  const {repair,spec}=pilot,initial=repair.stock
  assert.equal(issue('repair'),false)
  for(const key of ['threshold','reserve'])for(const n of [-1,101,.01,NaN])assert.ok(!issue(key,n))
  pilot.hp=spec.hp*.4
  issue('threshold',0)
  powerTick(pilot,.5)
  near(pilot.hp,spec.hp*.4)
  issue('threshold',50);issue('reserve',100)
  pilot.energy=0
  powerTick(pilot,.5)
  assert.equal(repair.live,false)
  issue('reserve',0)
  powerTick(pilot,.5)
  assert.ok(repair.live)
  assert.ok(pilot.energy<.5*spec.output*limits(pilot).output*2)
  for(let n=0;n<100;n++)powerTick(pilot,.1)
  near(pilot.hp,spec.hp*.5)
  near(initial-repair.stock,spec.hp*.1)
  assert.ok(issue('repair'))
  powerTick(pilot,.5)
  assert.ok(repair.manual&&repair.live)
  assert.ok(issue('repair'))
  powerTick(pilot,.1)
  assert.equal(repair.live,false)
  issue('repair')
  for(let n=0;n<200;n++)powerTick(pilot,.1)
  near(pilot.hp,spec.hp*.4+initial)
  assert.equal(repair.stock,0)
  assert.equal(issue('repair'),false)
  assert.equal(repair.manual,false)
})

test('a facing shield blocks scans without spending power even if another sector is gone',()=>{
  const {battle,pilot,enemy,issue}=encounter()
  const side=facing(enemy,pilot)
  enemy.sectors[(side+1)%6]=0
  const charge=pilot.energy
  assert.ok(!issue('scan')&&!canScan(pilot,enemy))
  near(charge,pilot.energy)
  enemy.sectors[side]=0
  assert.ok(issue('scan'))
  assert.equal(battle.sweep.id,enemy.id)
  assert.equal(pilot.energy,charge-12)
  assert.ok(!issue('scan'))
  powerTick(enemy,12);powerTick(pilot,12)
  assert.equal(enemy.scanned,0)
  assert.ok(!issue('scan'))
  enemy.shields=false
  assert.ok(issue('scan'))
})

test('the order display distinguishes a blocked sector, depleted capacitor and a busy scanner',()=>{
  const {pilot,enemy,issue}=encounter()
  pilot.energy=scanEnergy-1
  assert.equal(scanIssue(pilot,enemy),'scanBlocked')
  enemy.sectors[facing(enemy,pilot)]=0
  assert.equal(scanIssue(pilot,enemy),'power')
  assert.ok(!issue('scan'))
  pilot.energy=scanEnergy
  assert.equal(scanIssue(pilot,enemy),'')
  assert.ok(issue('scan'))
  assert.equal(scanIssue(pilot,enemy),'reload')
  assert.equal(pilot.energy,0)
})

test('a destroyed target finishes its reactor sequence once, even after the last kill',()=>{
  for(const index of [0,2]){
    const {pilot,enemy,battle,issue}=encounter(index)
    enemy.shields=false
    enemy.hp=1
    assert.ok(issue('fire',0))
    for(let i=0;i<60&&!battle.done;i++)tick(battle,.03)
    assert.equal(battle.done,'won')
    const at=enemy.deadAt+collapse(enemy.key)
    assert.equal(enemy.flashAt,at)
    assert.ok(battle.finishAt>at+1.5)
    for(let i=0;i<110;i++)tick(battle,i%2?.014:.069)
    const sequence=battle.events.filter(e=>['reactor','inhale','debris'].includes(e.type))
    const expected=isCapital(enemy.key)?['inhale','reactor','debris']:['reactor','debris']
    assert.deepEqual(sequence.map(e=>e.type),expected)
    assert.ok(sequence.every(e=>e.target===enemy.id))
    near(sequence.at(-2).time,at)
    near(sequence.at(-1).time,at+.48)
    assert.equal(pilot.hp,pilot.spec.hp)
  }
})

test('overcharged shields do not spend a second reinforcement when already full',()=>{
  const {pilot,issue}=encounter()
  assert.ok(issue('reinforce',0))
  powerTick(pilot,5)
  const charge=pilot.energy
  assert.equal(issue('reinforce',0),false)
  near(charge,pilot.energy)
  assert.equal(pilot.boost,0)
})

test('auto fire honors individual banks and a protected capacitor, manual shots can use it',()=>{
  const {pilot,battle,issue}=encounter(0,true)
  assert.ok(issue('reserve',100))
  tick(battle,.03)
  assert.equal(battle.serial,0)
  issue('reserve',0)
  issue('bankAuto',0)
  assert.equal(issue('bankAuto',18),false)
  tick(battle,.04)
  assert.equal(battle.serial,0)
  for(let n=0;n<20;n++)tick(battle,.05)
  const shots=battle.events.filter(e=>e.type==='shot'&&!e.source)
  assert.ok(shots.length)
  assert.ok(shots.every(s=>s.weapon!=='beam'))
  issue('reserve',100)
  pilot.gate=0
  assert.ok(issue('fire',0))
  assert.equal(battle.events.at(-1).weapon,'beam')
})

test('a coordinated volley holds auto fire, staggers the release and checks the arc again after a turn',()=>{
  const {pilot,battle,issue}=encounter(0,true)
  assert.ok(issue('volley'))
  assert.ok(battle.volley.at>=.55)
  const delay=battle.volley.at
  while(battle.time<delay-.02)tick(battle,1/60)
  assert.equal(battle.serial,0)
  while(battle.time<1)tick(battle,1/60)
  const shots=battle.events.filter(e=>e.type==='shot'&&!e.source)
  assert.equal(shots.length,2)
  assert.ok(shots[1].time-shots[0].time>=.31)
  pilot.heading=Math.PI
  issue('course',Math.PI)
  for(let n=0;n<25;n++)tick(battle,1/60)
  assert.equal(battle.volley,null)
  assert.equal(battle.events.filter(e=>e.type==='shot'&&!e.source).length,2)
  assert.equal(issue('volley'),false)
})

test('a charged rail does not hit a ship that crossed behind it or cleared its vertical path',()=>{
  for(const offset of [{x:41},{y:10}]){
    const {pilot,battle,enemy}=encounter(2)
    const gun=enemy.spec.loadout.find(g=>g.key==='rail')
    assert.ok(lockWeapon(battle,enemy,pilot,gun))
    Object.assign(pilot,offset)
    const shot=release(enemy,pilot,enemy.lock.at)
    assert.ok(shot.endpoint)
    near(shot.endpoint.y,0)
  }
})
