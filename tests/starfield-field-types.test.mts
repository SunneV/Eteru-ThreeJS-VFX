import test from 'node:test'
import assert from 'node:assert/strict'
import {spaceFields} from '../src/packs/space/catalog.js'
import {battleFor,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {outfit} from '../src/starfield/catalog.js'
import {applyField,fieldTypes} from '../src/starfield/fieldTypes.js'
import {pilot} from '../src/starfield/flight.js'
import {limits} from '../src/starfield/power.js'
import {impact,powerTick,sectorAngle} from '../src/starfield/tactics.js'

const hull={...outfit(campaign()),shield:100,capacity:100,output:0}
const ship=key=>pilot(applyField(hull,key),0,1)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)

function hit(unit,key,side=0,shield=10,family?){
  const angle=unit.heading+side*sectorAngle
  const from={x:unit.x+20*Math.cos(angle),z:unit.z+20*Math.sin(angle)}
  return impact(unit,from,{key,family,shield,hull:20},1)
}

test('all doctrines have catalog fields and the standard fallback preserves each original upgrade',()=>{
  assert.equal(fieldTypes.length,15)
  assert.equal(new Set(fieldTypes.map(f=>f.key)).size,fieldTypes.length)
  assert.equal(new Set(fieldTypes.map(f=>f.fx)).size,fieldTypes.length)
  for(const [i,f] of fieldTypes.entries()){
    if(!i)continue
    assert.ok(f.at>fieldTypes[i-1].at&&f.price>fieldTypes[i-1].price)
    assert.ok(![5017,5019,5024,5062].includes(f.fx))
    assert.ok(spaceFields.some(row=>row.id===f.fx))
    const unit=ship(f.key)
    assert.equal(unit.spec.fieldId,f.fx)
    assert.equal(unit.sectors.length,6)
    assert.ok(unit.sectors.every(value=>value===Math.round(hull.shield*f.capacity)))
  }
  for(const fieldId of [5017,5019,5024,5062]){
    const base=Object.freeze({...hull,fieldId})
    for(const key of [undefined,'unknown','standard']){
      assert.deepEqual(applyField(base,key),{...base,fieldType:'standard'})
    }
  }
})

test('the bow rotates with all six sectors instead of following a fixed world direction',()=>{
  const unit=ship('prow')
  unit.heading=2.83
  for(const [side,pressure] of [5.5,8,13.5,13.5,13.5,8].entries()){
    const result=hit(unit,'beam',side)
    assert.equal(result.side,side)
    near(result.absorbed,pressure)
    near(unit.sectors[side],100-pressure)
  }
})

test('kinetic, ion and radiant defenses recognize new ammunition by family and legacy keys',()=>{
  for(const family of ['rail','torpedo','broadside']){
    near(hit(ship('redoubt'),family).absorbed,6.4)
    near(hit(ship('aurora'),'rocket',0,10,family).absorbed,12.8)
  }
  for(const family of ['beam','pulse'])near(hit(ship('aurora'),family).absorbed,6)
  near(hit(ship('polar'),'beam').absorbed,14)
  near(hit(ship('redoubt'),'pulse',0,10,'ion').absorbed,13.5)
  const unit=ship('redoubt')
  unit.sectors[0]=3.2
  near(hit(unit,'rail').damage,10)
})

test('the polar field returns only absorbed ion pressure and cannot overfill the reactor',()=>{
  const unit=ship('polar')
  unit.energy=20
  near(hit(unit,'ion').absorbed,4.6)
  near(unit.energy,21.15)
  unit.sectors[0]=2
  assert.ok(hit(unit,'arc',0,10,'ion').broken)
  near(unit.energy,21.65)
  unit.energy=99.9
  hit(unit,'ion',1)
  assert.equal(unit.energy,100)
})

test('the net shares only with neighbors, respects their floor and counts spill once',()=>{
  const unit=ship('net')
  unit.sectors[0]=10
  unit.sectors[5]=15.5
  unit.cool[5]=7
  const result=hit(unit,'pulse',0,40)
  assert.deepEqual(unit.sectors,[0,82,90,90,90,13.5])
  assert.deepEqual(unit.cool,[7.2,4.7,0,0,0,7])
  near(result.absorbed,20)
  near(result.damage,10)
  assert.ok(result.broken)
  assert.equal(hit(unit,'pulse').damage,20)
  assert.deepEqual(unit.sectors,[0,82,90,90,90,13.5])
})

test('the horizon spends only unreserved energy, up to 40 percent of incoming pressure',()=>{
  const unit=ship('horizon')
  unit.reserve=20
  unit.energy=64
  assert.equal(hit(unit,'pulse',0,40).damage,0)
  near(unit.energy,32)
  near(unit.sectors[0],62)
  unit.sectors[0]=8
  const result=hit(unit,'beam',0,40)
  near(result.damage,13)
  near(unit.energy,20)
  hit(unit,'ion',1,20)
  near(unit.energy,20)
  near(unit.sectors[1],66)
})

test('a damaged starter reactor keeps its full reserve when the horizon takes an oversized hit',()=>{
  const base=outfit(campaign())
  assert.equal(base.core,'arc')
  for(const reserve of [0,20,73,100]){
    const unit=pilot(applyField(base,'horizon'),0,1)
    unit.faults.reactor=6
    unit.reserve=reserve
    const floor=unit.spec.capacity*reserve/100
    unit.energy=Math.min(unit.spec.capacity,floor+1.5)
    const surplus=unit.energy-floor
    const result=hit(unit,'ion',0,200)
    near(unit.energy,floor)
    near(result.absorbed,unit.spec.shield+surplus*.5)
    hit(unit,'rail',1,200)
    near(unit.energy,floor)
  }
})

test('regeneration rate, delay and energy cost obey the same power budget at 10 and 120 Hz',()=>{
  for(const [key,rate,cost] of [['standard',1,.5],['redoubt',.68,.5],['tide',1.75,.675],['horizon',.8,.5]] as const){
    for(const hz of [10,120]){
      const unit=ship(key)
      hit(unit,'beam')
      near(unit.cool[0],key==='tide'?2.35:4.7)
      unit.sectors[0]=0
      unit.cool[0]=0
      unit.energy=100
      for(let i=0;i<hz;i++)powerTick(unit,1/hz)
      const gain=unit.spec.shield*.067*(.12+.251*unit.routing[1])*rate
      near(unit.sectors[0],gain)
      near(unit.energy,100-cost*gain)
      near(limits(unit).fieldCost,cost)
      unit.energy=.001
      powerTick(unit,.1)
      near(unit.energy,0)
      near(unit.sectors[0],gain+.001/cost)
    }
  }
})

test('no field protects an exposed sector or changes unshielded damage',()=>{
  for(const {key} of fieldTypes)for(const offline of [true,false]){
    const unit=ship(key)
    unit.shields=!offline
    if(!offline)unit.sectors[0]=0
    const charges=[...unit.sectors]
    unit.energy=67
    for(const family of ['beam','ion','torpedo']){
      const result=hit(unit,family)
      assert.equal(result.shield,false)
      assert.equal(result.absorbed,0)
      assert.equal(result.damage,20)
    }
    assert.deepEqual(unit.sectors,charges)
    assert.equal(unit.energy,67)
  }
})

test('the crown spends ten energy on the fourth direct hit and never reflects a ricochet',()=>{
  for(const [reserve,ricochet,expected] of [[0,false,true],[95,false,false],[0,true,false]] as const){
    const battle=battleFor(campaign({auto:false}),0)
    battle.rocks=[]
    const unit=battle.units[0]=ship('crown'),enemy=battle.units[1]
    unit.reserve=reserve
    enemy.gate=Infinity
    const gun=enemy.spec.loadout[0]
    for(let n=0;n<4;n++){
      const event={source:1,target:0,serial:++battle.serial,id:gun.fx,weapon:gun.key,power:.1,
        origin:{x:enemy.x,y:0,z:0},ricochet:n===3&&ricochet}
      battle.pending.push({at:0,event,gun})
    }
    tick(battle,1/60)
    const hits=battle.events.filter(e=>e.type==='hit')
    assert.equal(hits.length,4)
    assert.equal(hits.filter(e=>e.ability==='reflect').length,Number(expected))
    assert.equal(battle.pending.length,Number(expected))
    near(unit.energy,expected?90:100)
    if(expected){
      assert.ok(battle.pending[0].event.ricochet)
      assert.equal(battle.pending[0].event.target,enemy.id)
    }
  }
})
