import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/starfield/campaign.js'
import {outfit} from '../src/starfield/catalog.js'
import {applyField,fieldTypes} from '../src/starfield/fieldTypes.js'
import {pilot} from '../src/starfield/flight.js'
import {impact,reinforce,sectorAngle} from '../src/starfield/tactics.js'

const stock={...outfit(campaign()),shield:100}
const ship=key=>pilot(applyField(stock,key),0,1)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)

function hit(unit,family='pulse',side=0,strength=10){
  const angle=unit.heading+side*sectorAngle
  const from={x:unit.x+25*Math.cos(angle),z:unit.z+25*Math.sin(angle)}
  return impact(unit,from,{key:'variant',family,shield:strength,hull:20},1)
}

test('veteran options span the mid and late patrols without a duplicate field',()=>{
  const late=fieldTypes.slice(-6)
  assert.deepEqual(late.map(f=>f.at),[80,104,128,160,200,256])
  assert.ok(late.every(f=>f.price>6000))
  assert.equal(new Set(late.map(f=>f.fx)).size,late.length)
})

test('the sail responds to actual motion and caps the benefit at rated speed',()=>{
  const unit=ship('sail')
  for(const [speed,expected] of [[0,12],[.5,9.25],[1,6.5],[1.35,6.5]]){
    unit.velocity=unit.spec.speed*speed
    unit.throttle=speed?0:1
    near(hit(unit).absorbed,expected)
  }
})

test('cryo plating can be restored by reinforcement and fractures independently on each side',()=>{
  const unit=ship('cryo')
  near(hit(unit).absorbed,4)
  near(hit(unit).absorbed,11.5)
  near(hit(unit,'pulse',5).absorbed,4)
  assert.ok(reinforce(unit,0))
  near(hit(unit).absorbed,4)
})

test('scarab scales intercept torpedo families but expose the ship to rail fire',()=>{
  const unit=ship('scarab')
  near(hit(unit,'torpedo').absorbed,2.8)
  near(hit(unit,'rail').absorbed,13.2)
  near(hit(unit,'broadside').absorbed,10)
})

test('the storm charges neighboring sectors from the actual impact and never revives or drains them',()=>{
  const unit=ship('tempest')
  unit.sectors=[100,93,0,94,0,120]
  hit(unit,'ion',0,80)
  near(unit.sectors[1],113)
  near(unit.sectors[5],120)
  const blow=hit(unit,'ion',0,80)
  assert.ok(blow.broken)
  near(blow.absorbed,20)
  near(unit.sectors[1],115)
  near(unit.sectors[5],120)
  hit(unit,'beam',3)
  assert.equal(unit.sectors[2],0)
  assert.equal(unit.sectors[4],0)
  unit.sectors[5]=20
  hit(unit,'beam',0)
  assert.equal(unit.sectors[5],20)
})

test('each garden sector grows back once after overflow, with no rescue from a lethal shot',()=>{
  const unit=ship('garden')
  for(let side=0;side<6;side++){
    unit.sectors[side]=5
    const first=hit(unit,'rail',side)
    assert.ok(first.broken)
    near(first.damage,10)
    near(unit.sectors[side],.35*unit.spec.shield)
    const second=hit(unit,'rail',side,.35*unit.spec.shield)
    assert.ok(second.broken)
    assert.equal(unit.sectors[side],0)
  }
  const last=ship('garden')
  last.hp=1
  last.sectors[0]=1
  hit(last)
  assert.equal(last.hp,0)
  assert.equal(last.sectors[0],0)
})

test('glyphs remember only the last family to hit each active sector',()=>{
  const unit=ship('script')
  near(hit(unit,'beam').absorbed,11.5)
  near(hit(unit,'beam').absorbed,5)
  near(hit(unit,'beam',1).absorbed,11.5)
  near(hit(unit,'ion').absorbed,11.5)
  unit.shields=false
  assert.equal(hit(unit,'beam').absorbed,0)
  unit.shields=true
  near(hit(unit,'ion').absorbed,5)
  near(hit(unit,'beam',1).absorbed,5)
})
