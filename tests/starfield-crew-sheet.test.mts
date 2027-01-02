import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {campaign,install} from '../src/starfield/campaign.js'
import {outfit} from '../src/starfield/catalog.js'
import {battleFor} from '../src/starfield/battle.js'
import {accuracy,accuracyLimit} from '../src/starfield/accuracy.js'
import {milestones,stations} from '../src/starfield/crew.js'
import {crewRatings} from '../src/starfield/crewRatings.js'
import {dutyList} from '../src/starfield/crewSheet.js'
import {repairMeter} from '../src/starfield/damage.js'
import {firepower} from '../src/starfield/firepower.js'
import {limits,repairHull,selectMode} from '../src/starfield/power.js'
import {combatRate} from '../src/starfield/voyage.js'
import {label} from '../src/starfield/instruments.js'

const crew={helm:224,gunnery:23800,shields:1224,reactor:1724,repair:2224}
const captain=()=>campaign({ship:'meridian',ships:['meridian'],sockets:7,core:'stellar',
  cores:['stellar'],cleared:8,patrol:504,credits:1e6,tech:{field:3,drive:3,armor:3},
  defenses:2,flak:2,bays:5,hangar:5,calibration:5,fieldType:'redoubt',fields:['redoubt'],crew})
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected)

test('crew comparisons keep the actual equipment and every physical mount without mutating the career',()=>{
  const save=captain()
  assert.ok(install(save,11,'zenith',1))
  const before=structuredClone(save),ship=outfit(save),bare=outfit({...save,crew:null})
  const {values:v,batteries,ranks}=crewRatings(save,ship)
  assert.deepEqual(v.shield,[108,bare.shield,ship.shield])
  assert.deepEqual(v.reflect,[0,0,ship.training.reflect*100])
  assert.deepEqual(v.surge,[0,0,ship.training.surge*100])
  assert.deepEqual(v.net.slice(1),[bare.output*combatRate,ship.output*combatRate])
  assert.equal(v.load[2],ship.idle*combatRate)
  near(v.weapons[2]+v.support[2],v.load[2])
  assert.ok(v.rest[2]>v.rest[1]&&v.rest[1]>v.rest[0]&&v.full[2]<v.rest[2])
  assert.equal(ranks.gunnery.level,milestones.length)
  assert.equal(ranks.gunnery.xp,milestones.at(-1))
  assert.equal(batteries.at(-1).gun.slot,11)
  assert.equal(batteries.at(-1).accuracy[2],accuracyLimit)
  for(const row of batteries){
    const gun=row.gun
    assert.deepEqual(row.cycle.slice(1),[firepower(bare,gun).seconds,firepower(ship,gun).seconds])
    assert.deepEqual(row.accuracy,[accuracy(ship,gun).base,accuracy(bare,gun).total,accuracy(ship,gun).total])
  }
  assert.deepEqual(save,before)
})

test('in-flight repair estimates, power allocation and drive faults match the simulation',()=>{
  const save=captain(),unit=battleFor(save,0).units[0]
  selectMode(unit,'red')
  unit.faults={drive:6,reactor:8,[unit.spec.loadout[0].id]:7}
  unit.repair.focus='drive'
  unit.repair.manual=true
  unit.hp=unit.spec.hp*.6
  const snapshot=structuredClone(unit)
  const {repairs,batteries,values:v}=crewRatings(save,unit.spec,unit)
  assert.deepEqual(unit,snapshot)
  assert.equal(repairs.length,3)
  for(const {key,seconds} of repairs){
    near(seconds[2],repairMeter(unit,key,combatRate).seconds)
    assert.ok(seconds[2]<seconds[1])
  }
  assert.equal(batteries[0].issue,'fault')
  const slow=crewRatings(save,unit.spec,unit,combatRate/2)
  near(slow.values.hull[2],v.hull[2]/2)
  near(slow.batteries[0].cycle[2],batteries[0].cycle[2]*2)
  near(slow.repairs[0].seconds[2],repairs[0].seconds[2]*2)
  near(batteries[1].cycle[2],firepower(unit.spec,unit.spec.loadout[1],unit).seconds)
  near(v.rest[2],limits({...unit,velocity:0}).turn*combatRate)
  near(v.net[2],unit.spec.output*limits(unit).output*combatRate)
  const hp=unit.hp
  repairHull(unit,.1)
  near((unit.hp-hp)*combatRate/.1,v.hull[2])
})

test('every post exposes rank, XP and the active comparison even on a disarmed ship',()=>{
  for(const save of [campaign(),captain()]){
    const empty=save.ship==='shrike'
    if(empty)assert.ok(install(save,0,null))
    const {document}=parseHTML(dutyList(save,outfit(save)))
    for(const key of stations){
      const post=document.querySelector('[data-post="'+key+'"]')
      assert.ok(post.querySelector('.sf-skill-rank').textContent.includes(label('xp')))
      assert.ok(post.querySelector('.sf-training i'))
      if(empty&&key==='gunnery'){
        assert.ok(post.textContent.includes(label('needGun')))
        assert.ok(!post.querySelector('summary'))
      }else{
        assert.ok(post.querySelector('summary'))
        assert.ok(post.querySelector('table').textContent.includes(label('withCrew')))
      }
    }
  }
})
