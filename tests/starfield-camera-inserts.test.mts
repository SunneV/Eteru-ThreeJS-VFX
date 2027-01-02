import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {battleFor} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {campaign} from '../src/starfield/campaign.js'
import {breakingHull,wreckShot,wreckView} from '../src/starfield/framing.js'

function encounter(){
  const battle=battleFor(campaign({cleared:7}),7)
  const [pilot,capital,escort,other]=battle.units
  battle.time=12
  battle.target=2
  battle.rocks=[]
  Object.assign(pilot,{x:-25,z:4})
  Object.assign(capital,{x:10,z:-10,hp:0,velocity:0,deadAt:12,flashAt:14})
  Object.assign(escort,{x:18,z:15})
  const lens=director()
  lens.resize(1920,1080,{x:0,y:0,width:1920,height:1080})
  return {battle,pilot,capital,escort,other,lens}
}

test('cinema holds a nonfinal reactor through a change in pursuit and then returns to the live pair',()=>{
  const {battle,pilot,capital,escort,lens}=encounter()
  lens.toggle()
  let previous
  for(let i=0;i<165;i++){
    battle.time=12+i/60
    pilot.heading=i*.14
    lens.tactical(battle,1/60,0)
    const p=lens.project(capital.x,0,capital.z,{})
    assert.ok(p.visible&&Math.abs(p.x-960)<1&&Math.abs(p.y-540)<1)
    if(previous)assert.ok(previous.distanceTo(lens.camera.position)<.86)
    previous=lens.camera.position.clone()
  }
  assert.equal(battle.target,2)
  battle.time=14.9
  lens.tactical(battle,1/60,0)
  const mid=lens.project((escort.x+pilot.x)/2,0,(escort.z+pilot.z)/2,{})
  assert.ok(mid.visible&&Math.abs(mid.x-960)<1&&Math.abs(mid.y-540)<1)
  assert.equal(breakingHull(battle,capital),null)
})

test('returning to the helm interrupts a cinematic insert, and the final defeat always takes precedence',()=>{
  const {battle,pilot,capital,escort,lens}=encounter()
  const chase=director()
  chase.resize(1920,1080,{x:0,y:0,width:1920,height:1080})
  lens.toggle()
  lens.tactical(battle,1/60,0)
  lens.toggle()
  lens.tactical(battle,1/60,0)
  chase.tactical(battle,1/60,0)
  assert.ok(lens.camera.position.distanceTo(chase.camera.position)<1e-6)
  lens.toggle()
  lens.tactical(battle,1/60,0)
  Object.assign(escort,{hp:0,deadAt:12.04,flashAt:12.48})
  battle.time=12.05
  assert.equal(breakingHull(battle,capital),capital)
  battle.done='lost'
  Object.assign(pilot,{hp:0,deadAt:12.05,flashAt:12.42})
  lens.tactical(battle,1/60,0)
  const p=lens.project(pilot.x,pilot.y,pilot.z,{})
  assert.ok(p.visible&&Math.abs(p.x-960)<1&&Math.abs(p.y-540)<1)
})

test('cinema chooses the clear side of a wreck before the cut and ignores broken cover',()=>{
  const {battle,pilot,capital}=encounter()
  const view=()=>wreckView(capital,pilot,battle,1)
  const a=view(),point=new Vector3()
  const {yaw,tilt}=wreckShot(capital,a,battle.time,point)
  const rock={x:point.x+14*Math.sin(yaw)*Math.cos(tilt),y:point.y+14*Math.sin(tilt),
    z:point.z+14*Math.cos(yaw)*Math.cos(tilt),radius:3,hp:1}
  battle.rocks=[rock]
  assert.equal(view().side,-a.side)
  rock.hp=0
  assert.deepEqual(view(),a)
})
