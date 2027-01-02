import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {blockRound,debrisField,moveRocks} from '../src/starfield/obstacles.js'

const steps=[.1,1/60,1/120]
const target={x:20,y:0,z:0,radius:2}
const shot=(weapon='pulse',flight=1,serial=1)=>{const value={
  origin:{x:0,y:0,z:0},source:0,target:1,power:1,time:0,weapon,flight,serial
};return value as typeof value & {rock?:number,miss?:{x:number,y:number,z:number}}}
const rock=(x,changes={})=>({x,y:0,z:0,vx:0,vz:0,hp:3,radius:1,...changes})
const field=(...rocks)=>{const value={time:0,events:[],rocks:rocks.map((r,id)=>({...r,id}))};return value as typeof value & {rockImpacts?:unknown[]}}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)

function advance(battle,seconds,dt,step=tick){
  for(let i=0;i<Math.round(seconds/dt);i++)step(battle,dt)
}

function drift(battle,dt){
  battle.time+=dt
  moveRocks(battle,dt)
}

test('seeded belts have stable collision IDs, clear entry lanes and no intersecting bodies',()=>{
  for(const seed of [0,1431,91271])for(let index=0;index<8;index++){
    const rocks=debrisField(seed,index)
    assert.deepEqual(rocks,debrisField(seed,index))
    assert.ok(rocks.length)
    for(const [i,r] of rocks.entries()){
      assert.equal(r.id,i)
      assert.ok(r.radius>0&&r.hp>0&&Math.abs(r.z)>r.radius)
      for(const other of rocks.slice(0,i)){
        assert.ok(Math.hypot(r.x-other.x,r.z-other.z)>r.radius+other.radius)
      }
    }
  }
})

test('the first live surface wins regardless of list order or distance to the center',()=>{
  const near=rock(9,{radius:3}),far=rock(8)
  for(const pair of [[near,far],[far,near]]){
    const battle=field(rock(2,{hp:0}),rock(4,{y:2}),...pair),event=shot()
    assert.ok(blockRound(battle,event,target))
    assert.equal(battle.rocks[event.rock].x,near.x)
    assert.deepEqual(event.miss,{x:6,y:0,z:0})
    close(event.flight,.3)
    assert.equal(battle.rockImpacts.length,1)
  }
  const event=shot(),battle=field(rock(19.5),rock(24))
  assert.equal(blockRound(battle,event,target),false)
  assert.deepEqual(event,shot())
  assert.ok(!battle.rockImpacts?.length)
})

test('a missed shot follows its own endpoint, even beyond the ship shield',()=>{
  const baseEvent={...shot(),miss:{x:0,z:20}},event:typeof baseEvent & {rock?:number}=baseEvent,battle=field(rock(5),rock(0,{z:19.5}))
  assert.ok(blockRound(battle,event,target))
  assert.equal(event.rock,1)
  close(event.miss.z,18.5)
  const wide={...shot(),miss:{x:0,z:-20}}
  assert.equal(blockRound(battle,wide,target),false)
  assert.deepEqual(wide.miss,{x:0,z:-20})
})

test('swept cover crosses the flight path between samples without tunnelling',()=>{
  for(const dt of steps){
    const battle=field(rock(10,{z:4,vz:-8})),event=shot()
    assert.ok(blockRound(battle,event,target))
    close(event.flight,.5-1/Math.hypot(20,8))
    close(event.miss.x,20*event.flight)
    for(let i=0;i<Math.round(1/dt);i++){
      drift(battle,dt)
      assert.equal(battle.rocks[0].hp,battle.time<event.flight?3:2)
    }
    close(battle.rocks[0].z,-4)
    assert.equal(battle.events.length,1)
    assert.equal(battle.events[0].type,'rockHit')
    assert.equal(battle.events[0].broken,false)
  }
})

test('impact order uses contact time and serial, never frame size or launch order',()=>{
  for(const dt of steps)for(const heavy of ['rail','torpedo']){
    const battle=field(rock(11,{hp:4}))
    for(const event of [shot(heavy,.36,3),shot('pulse',.24,2),shot('pulse',.24,1)]){
      assert.ok(blockRound(battle,event,target))
    }
    assert.equal(blockRound(battle,shot('pulse',.95,4),target),false)
    advance(battle,.6,dt,drift)
    assert.deepEqual(battle.events.map(e=>[e.serial,e.strength,e.broken]),[[1,1,false],[2,1,false],[3,2,true]])
    assert.equal(battle.rockImpacts.length,0)
    assert.equal(battle.rocks[0].hp,0)
    assert.equal(blockRound(battle,shot(),target),false)
  }
})

test('a later round skips only the rock predicted to break before its arrival',()=>{
  const battle=field(rock(6,{hp:2}),rock(12))
  const first=shot('rail',.5),later=shot('pulse',1,2)
  assert.ok(blockRound(battle,first,target))
  assert.ok(blockRound(battle,later,target))
  assert.equal(first.rock,0)
  assert.equal(later.rock,1)
  close(later.flight,.55)
  advance(battle,.6,.1,drift)
  assert.deepEqual(battle.rocks.map(r=>r.hp),[0,2])
})

test('a missile overtaken by a faster lethal round detonates in debris only once',()=>{
  for(const dt of steps){
    const battle=field(rock(11,{hp:2}))
    assert.ok(blockRound(battle,shot('torpedo',.9),target))
    advance(battle,.1,dt,drift)
    assert.ok(blockRound(battle,{...shot('rail',.3,2),time:battle.time},target))
    advance(battle,.7,dt,drift)
    assert.deepEqual(battle.events.map(e=>[e.type,e.serial]),[['rockHit',2],['debrisHit',1]])
    assert.equal(battle.rocks[0].hp,0)
    assert.equal(battle.rockImpacts.length,0)
  }
})

test('a dodged enemy rail shot fragments a rock along the missed heading',()=>{
  for(const dt of steps){
    const battle=battleFor(campaign({auto:false,cleared:2}),2)
    const [ship,enemy]=battle.units,shields=ship.sectors.slice()
    const gun=enemy.spec.loadout.find(g=>g.key==='rail')
    enemy.lock={gun,at:0,seconds:2.55,x:ship.x,y:0,z:10}
    battle.rocks=[rock(-12,{id:0,z:6,radius:2,hp:2})]
    advance(battle,.8,dt)
    assert.deepEqual(battle.events.map(e=>e.type),['shot','rockHit'])
    assert.equal(battle.events[1].broken,true)
    assert.equal(battle.pending.length,0)
    assert.deepEqual(ship.sectors,shields)
    assert.equal(battle.practice.blocks,0)
  }
})

test('a rock entering the return path absorbs the ricochet without hurting the shooter',()=>{
  for(const dt of steps){
    const battle=battleFor(campaign({auto:false}),0)
    const [ship,enemy]=battle.units,shields=enemy.sectors.slice()
    ship.spec.training.reflect=1
    enemy.x=ship.x+28
    enemy.wait.pulse=0
    battle.rocks=[rock(-8,{id:0,z:.92,vz:-.58,radius:.45,hp:1})]
    tick(battle,dt)
    enemy.gate=Infinity
    advance(battle,2.2,dt)
    const bounce=battle.events.find(e=>e.ricochet)
    assert.equal(bounce.rock,0)
    assert.equal(battle.events.find(e=>e.type==='rockHit').serial,bounce.serial)
    assert.equal(battle.events.find(e=>e.type==='hit').ability,'reflect')
    assert.deepEqual(enemy.sectors,shields)
    assert.equal(battle.practice.hits,0)
  }
})

test('the first battery breaks cover and the second can fire through the future breach',()=>{
  for(const dt of steps){
    const battle=battleFor(campaign({auto:false,racks:{shrike:['pulse','beam']}}),0)
    const [ship,enemy]=battle.units,shields=enemy.sectors.slice()
    enemy.x=ship.x+24
    enemy.gate=Infinity
    battle.rocks=[rock(ship.x+15,{id:0,radius:1.75,hp:1})]
    assert.ok(command(battle,'fire',0))
    assert.equal(battle.pending.length,0)
    const round=battle.events[0]
    assert.equal(round.rock,0)
    assert.notEqual(round.origin.x,ship.x)
    close(Math.hypot(round.miss.x-battle.rocks[0].x,round.miss.y,round.miss.z),1.75)
    advance(battle,.4,dt)
    assert.deepEqual(enemy.sectors,shields)
    assert.equal(battle.practice.hits,0)
    assert.equal(battle.rocks[0].hp,1)
    assert.ok(command(battle,'fire',1))
    assert.equal(battle.pending.length,1)
    advance(battle,1,dt)
    assert.deepEqual(battle.events.map(e=>e.type),['shot','shot','rockHit','hit'])
    assert.equal(battle.events[2].broken,true)
    assert.equal(battle.events[3].serial,battle.events[1].serial)
    assert.equal(battle.practice.hits,1)
    assert.ok(enemy.sectors.some((value,i)=>value<shields[i]))
  }
})
