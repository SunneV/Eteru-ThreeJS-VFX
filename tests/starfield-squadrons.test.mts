import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {battleFor,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {pilot} from '../src/starfield/flight.js'
import {formation} from '../src/starfield/formation.js'
import {flakLevels,getWingStatus,rebuildSeconds} from '../src/starfield/squadrons.js'

function encounter(wings,flak,gap=36){
  const save=campaign({ship:'aerie',ships:['aerie'],auto:false})
  const battle=battleFor(save,0)
  battle.rocks=[]
  const [carrier,escort]=battle.units.map(({spec},id)=>pilot({...spec,wings:id?0:wings,flak:id?flak:0},id,1))
  battle.units=[carrier,escort]
  carrier.sortie=0
  escort.x=carrier.x+gap
  escort.gate=Infinity
  return battle
}

function run(battle,seconds){
  while(battle.time+1e-8<seconds)tick(battle,1/60)
  return battle.events
}

test('five sections leave paired catapults in order and bring every surviving pilot home',()=>{
  const battle=encounter(15,0),[carrier]=battle.units
  assert.equal(getWingStatus(carrier).ready,15)
  run(battle,1.6)
  assert.equal(getWingStatus(carrier).airborne,15)
  const shots=run(battle,7.9).filter(e=>e.type==='shot'&&e.wing)
  assert.equal(shots.length,5)
  assert.deepEqual(shots.flatMap(e=>e.fighters),Array.from({length:15},(_,i)=>i))
  assert.ok(shots.every(e=>e.source===0&&e.target===1&&e.power>0&&e.flight>0))
  assert.ok(shots.every((e,i)=>!i||e.time-shots[i-1].time>.28))
  assert.equal(getWingStatus(carrier).ready,15)
  assert.equal(getWingStatus(carrier).lost,0)
})

test('interceptors consume power, use a physical port and remove only the lost pilot’s share',()=>{
  const battle=encounter(3,3,18),[carrier,escort]=battle.units
  const {energy,delay,range}=flakLevels[3]
  const before=escort.energy
  tick(battle,1/60)
  assert.equal(escort.energy,before-energy)
  assert.equal(getWingStatus(escort).reload,0)
  const strikes=run(battle,5).filter(e=>e.type==='flak')
  assert.equal(strikes.length,6)
  for(const [i,event] of strikes.entries()){
    assert.equal(event.source,1)
    assert.equal(event.target,0)
    assert.ok(escort.ports[event.port])
    assert.ok(new Vector3().copy(event.origin).distanceTo(event.point)<=range)
    assert.equal(event.kill,i%2===1)
    if(i)assert.ok(event.time-strikes[i-1].time>=delay-1e-8)
  }
  const shot=battle.events.find(e=>e.wing)
  assert.deepEqual(shot.fighters,[1,2])
  assert.ok(Math.abs(shot.power-.95*2/3)<1e-8)
  assert.equal(getWingStatus(carrier).lost,3)
  assert.equal(getWingStatus(carrier).airborne,0)
})

test('a single fabrication line rebuilds in order and waits for a new launch',()=>{
  const battle=encounter(3,3,18),[carrier]=battle.units
  const first=run(battle,5).find(e=>e.kill)
  carrier.sortie=Infinity
  run(battle,first.time+rebuildSeconds/2)
  assert.ok(Math.abs(getWingStatus(carrier).rebuild-.5)<1e-8)
  for(let n=1;n<=3;n++){
    run(battle,first.time+n*rebuildSeconds)
    const {ready,airborne,lost,rebuild}=getWingStatus(carrier)
    assert.deepEqual([ready,airborne,lost],[n,0,3-n])
    assert.ok(rebuild<1e-8)
  }
  carrier.sortie=0
  tick(battle,1/60)
  assert.equal(getWingStatus(carrier).airborne,1)
  assert.equal(battle.events.filter(e=>e.type==='launch').length,2)
})

test('an auxiliary respects reserve, reactor faults and cover without burning a main weapon',()=>{
  const battle=encounter(3,3,18),[carrier,defender]=battle.units
  defender.reserve=100
  run(battle,.08)
  assert.ok(!battle.events.some(e=>e.type==='flak'))
  defender.reserve=0
  defender.faults.reactor=.5
  run(battle,.17)
  assert.ok(!battle.events.some(e=>e.type==='flak'))
  delete defender.faults.reactor
  const x=(carrier.x+defender.x)/2
  battle.rocks.push({id:0,x,y:0,z:0,vx:0,vz:0,hp:3,radius:2.4})
  tick(battle,1/60)
  const first=battle.events.find(e=>e.type==='flak')
  assert.equal(first.rock,0)
  assert.ok(first.miss)
  assert.ok(carrier.hangar.planes.every(p=>p.hp===2))
  assert.equal(defender.gate,Infinity)
  assert.equal(battle.pending.length,0)
})

test('a player battery engages only airborne hostiles, even while main guns are silent',()=>{
  const battle=encounter(3,0,25)
  const [pilotHull,enemy]=battle.units
  const player=pilot({...pilotHull.spec,flak:1},0,1)
  const hostile=pilot({...enemy.spec,wings:4},1,1)
  player.sortie=hostile.sortie=0
  hostile.gate=Infinity
  battle.units=[player,hostile]
  run(battle,.9)
  assert.ok(!battle.events.some(e=>e.type==='flak'))
  const copy=structuredClone(battle)
  const records=run(battle,7)
  assert.deepEqual(records,run(copy,7))
  const flak=records.filter(e=>e.type==='flak')
  assert.ok(flak.some(e=>e.kill))
  assert.ok(flak.every(e=>e.source===0&&e.target===1))
  assert.equal(getWingStatus(player).lost,0)
  assert.equal(getWingStatus(hostile).capacity,4)
  assert.ok(!records.some(e=>e.type==='shot'&&!e.wing))
})

test('a large wing batches all three layers and removes each lost engine and rack on the hit tick',t=>{
  const battle=encounter(15,3,18),[carrier]=battle.units
  const scene=new Scene()
  const fleet=formation(scene,battle.units,0,battle,{level:'low',density:.58})
  t.after(()=>fleet.dispose())
  const {wing}=fleet.actors[0]
  const layers=['armor','lights','launchers'].map(name=>scene.getObjectByName('Strike wing · '+name))
  const sparks:RenderNode=scene.getObjectByName('Ion spray and incandescent fragments')
  const ports=scene.getObjectByName('Point defense')
  assert.ok(layers.every((layer:RenderNode)=>layer.isInstancedMesh))
  assert.equal(ports.count,battle.units[1].ports.length)
  let losses=0
  for(let i=0;i<148;i++){
    tick(battle,1/60)
    fleet.update(battle.time,1/60,battle.events)
    const {airborne}=getWingStatus(carrier)
    for(const layer of layers)assert.equal(layer.count,airborne)
    for(const event of battle.events){
      if(event.type!=='flak')continue
      assert.ok(sparks.visible&&sparks.geometry.instanceCount>2)
      const fighter=wing.fighters[event.slot]
      if(event.kill){
        losses++
        assert.ok(!fighter.group.visible&&!fighter.thrust.mesh.visible)
        assert.equal(wing.muzzle(event.slot,new Vector3()),null)
      }else assert.ok(fighter.group.position.distanceTo(event.point)<.65)
    }
    battle.events.length=0
  }
  assert.ok(losses>0)
  wing.hide()
  assert.ok(layers.every(layer=>!layer.visible&&layer.count===0))
  fleet.dispose()
  assert.equal(scene.children.length,0)
})
