import test from 'node:test'
import assert from 'node:assert/strict'
import {firepower} from '../src/starfield/firepower.js'
import {campaign,equip,install} from '../src/starfield/campaign.js'
import {battleFor,tick} from '../src/starfield/battle.js'
import {arsenal} from '../src/starfield/arsenal.js'
import {outfit} from '../src/starfield/catalog.js'
import {selectMode} from '../src/starfield/power.js'
import {combatRate} from '../src/starfield/voyage.js'
import {cycle} from '../src/starfield/tactics.js'

const dt=1/120
const career=()=>campaign({ship:'meridian',ships:['meridian'],credits:1e6,cleared:8,patrol:504})
function lane(name,index=-1,mode='yellow'){
  const enemy=index>=0
  const save=enemy||arsenal[name][0].size==='S'?campaign({credits:1e6,cleared:8}):career()
  if(save.ship==='meridian')equip(save,'core','stellar')
  equip(save,'hangar',0)
  if(!enemy)install(save,arsenal[name][0].family==='broadside'?2:0,name)
  const battle=battleFor(save,enemy?index:0)
  battle.units.length=2
  battle.auto=!enemy
  battle.rocks=[]
  const shooter=battle.units[Number(enemy)],target=battle.units[Number(!enemy)]
  const gun=shooter.spec.loadout.find(g=>g.model===name)
  shooter.spec={...shooter.spec,loadout:[gun]}
  shooter.wait[gun.id]=0
  shooter.scanned=60
  selectMode(shooter,mode)
  target.gate=Infinity
  const angle=gun.mounts[0].center
  const station={x:0,z:0,turn:0,heading:0,velocity:0,throttle:0}
  const distance=Math.min(38,gun.range-1)
  const mark={...station,x:distance*Math.cos(angle),z:distance*Math.sin(angle)}
  return {battle,gun,shooter,target,station,mark}
}

const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)

test('each trigger uses the full salvo and shares one capacitor between opposite barrels',()=>{
  const {shooter}=lane('rook')
  const ship=shooter.spec
  for(const gun of Object.values(arsenal).flat()){
    const preview=firepower(ship,gun)
    const live=firepower(ship,gun,shooter)
    assert.equal(preview,live)
    eq(live.seconds,cycle(shooter,gun)/combatRate)
    eq(live.nominal.shield*live.seconds,gun.shield)
    eq(live.nominal.hull*live.seconds,gun.hull)
    assert.equal(live.issue,gun.energy>ship.capacity?'weakCore':'')
    assert.equal(live.hull,live.issue?0:live.nominal.hull)
  }
})

test('generator, crew, power and faults explain the whole change in both damage channels',()=>{
  const save=campaign({credits:1e6})
  const base=outfit(save),gun=base.loadout[0]
  assert.ok(equip(save,'core','stellar'))
  const upgraded=outfit(save)
  save.crew.gunnery=606
  const unit=battleFor(save,0).units[0]
  selectMode(unit,'red')
  const final=firepower(unit.spec,gun,unit)
  assert.equal(final,firepower(unit.spec,gun,unit))
  for(const key of ['shield','hull']){
    eq(final.base[key],gun[key]*combatRate/gun.delay)
    eq(final.base[key]+final.generator[key],gun[key]*combatRate/(gun.delay*upgraded.cycle))
    eq(final.crew[key],(final.base[key]+final.generator[key])*(unit.spec.training.gunnery-1))
    eq(final[key],final.base[key]+final.generator[key]+final.crew[key]+final.routing[key])
    eq(final[key],gun[key]*combatRate/cycle(unit,gun))
  }
  unit.energy=0
  unit.faults.reactor=3
  assert.equal(firepower(unit.spec,gun,unit),final)
  unit.faults[gun.id]=3
  const disabled=firepower(unit.spec,gun,unit)
  assert.equal(disabled.issue,'fault')
  assert.equal(disabled.shield,0)
  assert.equal(disabled.hull,0)
  assert.deepEqual(disabled.nominal,final.nominal)
  eq(disabled.fault.hull,-final.hull)
  delete unit.faults[gun.id]
  eq(firepower(unit.spec,gun,unit,combatRate/2).shield,final.shield/2)
  selectMode(unit,'green')
  assert.ok(firepower(unit.spec,gun,unit).shield<final.shield)
  const heavy=firepower(base,arsenal.daybreak[1])
  eq(heavy.capacity.hull,-heavy.nominal.hull)
})

test('an opponent cannot expose a cached weapon rating after the scan expires',()=>{
  const {shooter,gun}=lane('rail',2)
  const read=()=>firepower(shooter.spec,gun,shooter)
  assert.ok(read().hull>0)
  shooter.scanned=0
  assert.equal(read(),null)
  shooter.scanned=4
  assert.ok(read().shield>0)
})

test('actual trigger intervals and both types of damage match the rating within a step per timer',()=>{
  const cases=[['rook',-1,'yellow'],['flicker',-1,'red'],['avalon',-1,'green'],
    ['rail',2,'red'],['torpedo',5,'red'],['pulse',0,'red']] as const
  for(const [name,index,mode] of cases)for(const shield of [true,false]){
    const {battle,gun,shooter,target,station,mark}=lane(name,index,mode)
    target.shields=shield
    target.sectors.fill(1e5)
    target.hp=1e6
    const rating=firepower(shooter.spec,gun,shooter)
    const shots=[],hits=[]
    for(let n=0;n<2400&&shots.length<2;n++){
      // Isolate cadence from maneuvering and energy starvation.
      Object.assign(shooter,station)
      Object.assign(target,mark)
      shooter.energy=shooter.spec.capacity
      tick(battle,dt)
      for(const event of battle.events){
        if(event.type==='shot'&&event.source===shooter.id&&!event.round)shots.push(event)
        if(event.type==='hit'&&event.source===shooter.id)hits.push(event)
      }
      battle.events.length=0
    }
    assert.equal(shots.length,2,name)
    assert.equal(hits.length,gun.burst,name)
    const elapsed=(shots[1].time-shots[0].time)/combatRate
    const steps=['torpedo','rail'].includes(gun.key)&&shooter.id?2:1
    assert.ok(Math.abs(elapsed-rating.seconds)<=steps*dt/combatRate+1e-8,name)
    const damage=hits.reduce((sum,e)=>sum+(shield?e.absorbed:e.damage),0)
    eq(damage,rating.seconds*(shield?rating.shield:rating.hull))
  }
})
