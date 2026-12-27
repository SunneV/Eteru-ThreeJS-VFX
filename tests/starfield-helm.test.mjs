import test from 'node:test'
import assert from 'node:assert/strict'
import {approaching,beginApproach} from '../src/starfield/approach.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {systems,yard} from '../src/starfield/catalog.js'
import {navigate} from '../src/starfield/flight.js'
import {limits} from '../src/starfield/power.js'
import {degrees,distance,wrap} from '../src/starfield/tactics.js'
import {clockRate,combatRate,initial,prepareRoute} from '../src/starfield/voyage.js'

const fixture=(ship,index=0)=>campaign({ship,ships:[ship],cleared:index})

function turnTime(key,throttle,from,to,hz){
  const battle=battleFor(fixture(key),0)
  const [pilot,foe]=battle.units
  foe.hp=0
  Object.assign(pilot,{x:0,z:0,velocity:limits(pilot).speed*throttle,heading:from})
  assert.ok(command(battle,'speed',throttle))
  assert.ok(command(battle,'course',to))
  let gap=wrap(to-from),reached=0
  for(let n=1;n<=hz*22;n++){
    const heading=pilot.heading
    navigate(battle,1/hz)
    const change=wrap(pilot.heading-heading)
    assert.ok(Math.abs(change)<=limits(pilot).turn*degrees/hz+1e-8)
    assert.ok(change*gap>=-1e-10)
    const next=wrap(to-pilot.heading)
    assert.ok(Math.abs(next)<=Math.abs(gap)+1e-9)
    assert.ok(next*gap>=-1e-10)
    gap=next
    if(!reached&&Math.abs(gap)<.01)reached=n
    if(reached&&n>reached+hz)break
  }
  assert.ok(reached>0,key+' missed the ordered heading')
  assert.ok(Math.abs(gap)<1e-8)
  assert.equal(pilot.turn,0)
  return reached/hz/combatRate
}

test('half turns brake without overshoot and agree across simulation rates and the angle seam',()=>{
  for(const key of ['shrike','meridian']){
    const idle=turnTime(key,0,0,Math.PI,60)
    const full=turnTime(key,1,0,Math.PI,60)
    assert.ok(full>idle*1.5)
    assert.ok(key==='shrike'?idle>=6&&full<=12:idle>=16.5&&full<=33)
    for(const hz of [30,120]){
      assert.ok(Math.abs(turnTime(key,1,0,-Math.PI,hz)-full)<.15)
      for(const hand of [-1,1]){
        const from=hand*179*degrees
        assert.ok(turnTime(key,0,from,-from,hz)<idle*.2)
      }
    }
  }
})

test('cutting thrust tightens the turn only as the ship actually slows down',()=>{
  const battle=battleFor(fixture('meridian'),0),pilot=battle.units[0]
  pilot.velocity=limits(pilot).speed
  const top=limits(pilot)
  command(battle,'stop')
  assert.equal(limits(pilot).turn,top.turn)
  navigate(battle,.1)
  assert.ok(pilot.velocity<top.speed&&pilot.velocity>top.speed*.85)
  assert.ok(limits(pilot).turn>top.turn&&limits(pilot).turn<top.turn*1.15)
  for(let i=0;i<60;i++)navigate(battle,.1)
  assert.ok(limits(pilot).turn>top.turn*1.55)
  assert.ok(pilot.velocity<top.speed*.01)
})

test('every campaign arrival closes a real gap before combat without a position jump or early shot',()=>{
  for(const {key} of yard)for(const [index] of systems.entries()){
    const state=initial(fixture(key,index))
    const battle=state.battle=prepareRoute(state)
    const [pilot,...foes]=battle.units
    assert.ok(approaching(battle))
    assert.ok(foes.every(foe=>distance(pilot,foe)>=55-1e-8))
    assert.equal(clockRate(state),1)
    const start=pilot.x
    assert.equal(beginApproach(battle),battle)
    assert.equal(pilot.x,start)
    let wall=0,rate=1
    while(approaching(battle)&&wall<11){
      const before=battle.units.map(unit=>({x:unit.x,z:unit.z,speed:limits(unit).speed}))
      const dt=rate/30
      tick(battle,dt)
      wall+=1/30
      for(const [id,unit] of battle.units.entries()){
        assert.ok(distance(before[id],unit)<=before[id].speed*dt+1e-8)
      }
      if(approaching(battle)){
        // A manual course can clip a drifting stone before weapons go live.
        assert.ok(battle.events.every(event=>event.type==='collision'))
        assert.equal(battle.serial,battle.events.length)
      }
      const next=clockRate(state)
      assert.ok(next<=rate&&next>=combatRate&&next>=rate-.04)
      rate=next
    }
    assert.ok(wall>=6&&wall<=10,key+' at '+index+' took '+wall)
    assert.equal(rate,combatRate)
    assert.ok(pilot.x>start)
    const end=pilot.x
    beginApproach(battle)
    assert.equal(pilot.x,end)
    assert.ok(!approaching(battle))
  }
})

test('the approach is opt-in and accepts a new course and throttle on the first frame',()=>{
  const battle=battleFor(fixture('shrike'),0),[pilot,foe]=battle.units
  assert.ok(!approaching(battle))
  assert.ok(distance(pilot,foe)<55)
  beginApproach(battle)
  const speed=pilot.velocity
  assert.ok(command(battle,'course',-Math.PI/2))
  assert.ok(command(battle,'speed',.2))
  tick(battle,1/60)
  assert.ok(approaching(battle))
  assert.ok(pilot.heading<0&&pilot.velocity<speed)
})
