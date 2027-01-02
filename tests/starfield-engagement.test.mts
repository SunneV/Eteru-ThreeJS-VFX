import test from 'node:test'
import assert from 'node:assert/strict'
import {beginApproach} from '../src/starfield/approach.js'
import {arsenal} from '../src/starfield/arsenal.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign,equip,install} from '../src/starfield/campaign.js'
import {navigate} from '../src/starfield/flight.js'
import {distance,obstruction} from '../src/starfield/tactics.js'

function flagship(){
  const save=campaign({ship:'meridian',ships:['meridian'],credits:1e6,cleared:8,patrol:504})
  equip(save,'core','stellar')
  return save
}

test('every installed mark opens and closes fire at the catalogued distances',()=>{
  for(const entry of Object.values(arsenal).flat()){
    const save=flagship(),slot=entry.family==='broadside'?2:0
    install(save,slot,null)
    assert.ok(install(save,slot,entry.model,entry.grade),entry.model)
    const battle=beginApproach(battleFor(save,7))
    const [ship,...foes]=battle.units
    const gun=ship.spec.loadout.find(g=>g.slot===slot)
    assert.deepEqual([gun.model,gun.grade,gun.min,gun.range],[entry.model,entry.grade,entry.min,entry.range])
    for(const foe of foes){
      assert.ok(foe.contactRange>=entry.range)
      assert.ok(distance(ship,foe)>foe.contactRange)
    }
    for(const unit of battle.units)assert.ok(Math.hypot(unit.x,unit.z)+unit.radius+27<battle.boundary)
    ship.x=0
    ship.heading=-gun.mounts[0].center
    ship.wait[gun.id]=0
    const check=x=>obstruction(ship,{x,z:ship.z,hp:1},gun)
    if(entry.min>0)assert.equal(check(entry.min-.01),'near',entry.model)
    assert.equal(check(entry.min||.01),'',entry.model)
    assert.equal(check(entry.range),'',entry.model)
    assert.equal(check(entry.range+.01),'far',entry.model)
  }
})

test('a long-range fit grows the arena without adding a long wait or obstructing arrival',()=>{
  const save=flagship()
  for(let slot=1;slot<5;slot++)install(save,slot,null)
  const arrival=(model,grade)=>{
    assert.ok(install(save,0,model,grade))
    const battle=beginApproach(battleFor(save,0))
    for(const rock of battle.rocks)for(const unit of battle.units){
      assert.ok(distance(unit,rock)>rock.radius+unit.radius)
    }
    const [pilot,foe]=battle.units
    const gap=distance(pilot,foe)
    assert.ok(Math.abs((gap-foe.contactRange)/(pilot.velocity+foe.velocity)-battle.approach)<1e-6)
    command(battle,'track')
    command(battle,'alert','red')
    for(let i=0;i<60;i++)tick(battle,.1)
    assert.ok(battle.approach>0)
    assert.ok(!battle.events.some(e=>e.type==='shot'))
    assert.ok(battle.units.every(u=>!u.inbound))
    return {gap,radius:battle.boundary}
  }
  const short=arrival('flicker',0)
  const artillery=arrival('longbow',1)
  assert.ok(artillery.gap>arsenal.longbow[1].range)
  assert.ok(artillery.gap>short.gap+80)
  assert.ok(artillery.radius>short.radius+30)
})

function checkOrbit(save,expected){
  const battle=battleFor(save,0)
  const [pilot,foe]=battle.units
  const near=Math.max(...pilot.spec.loadout.map(gun=>gun.min))
  const far=Math.min(...pilot.spec.loadout.map(gun=>gun.range))
  assert.equal(pilot.pursuitRange,expected)
  assert.ok(expected>near&&expected<far)
  // Isolate the automatic broadside against a fixed contact. The orbital
  // heading must use the same band as the pilot's speed controller.
  pilot.x=-54
  assert.ok(command(battle,'flank'))
  for(let i=0;i<2200;i++){
    battle.time+=.1
    foe.x=foe.z=foe.velocity=0
    navigate(battle,.1)
    if(i>=1900){
      const gap=distance(pilot,foe)
      assert.ok(gap>=near&&gap<=far&&Math.abs(gap-expected)<.25,save.ship+' at '+gap)
    }
  }
}

test('broadside steering stabilizes at the cruise distance for each hull',()=>{
  for(const [ship,km] of [['vesper',29],['rampart',29],['monolith',29.5],['meridian',38]]){
    checkOrbit(campaign({ship,ships:[ship],cleared:8}),km)
  }
})

test('close support and long-range guns keep their narrow common band in an orbit',()=>{
  const save=flagship()
  assert.ok(install(save,0,'zenith'))
  assert.ok(install(save,1,'flicker'))
  checkOrbit(save,30.5)
})
