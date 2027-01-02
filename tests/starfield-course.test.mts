import type {ScreenPoint} from '../src/core/frameTypes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,MeshBasicMaterial} from 'three'
import {classes} from '../src/combat/space/classes.js'
import {clearLanes} from '../src/starfield/avoidance.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {pilot} from '../src/starfield/flight.js'
import {campaign} from '../src/starfield/campaign.js'
import {outfit,systems,yard} from '../src/starfield/catalog.js'
import {angleTo,canReinforce,distance,reinforce,reinforceCost,wrap} from '../src/starfield/tactics.js'
import {pickSector} from '../src/starfield/sectorRings.js'

const fixture=(key,index=7)=>battleFor(campaign({ship:key,ships:[key],cleared:index}),index)
const breadth=(ship,angle)=>{
  const [length,,beam]=classes[ship.key].radii
  const side=angle-ship.heading
  return Math.hypot(length*Math.cos(side),beam*Math.sin(side))
}

function crossing(ships,opposed){
  const step=1/60
  for(const [i,ship] of ships.entries()){
    ship.heading=i*(opposed?Math.PI:Math.PI*.5)
    ship.x=-Math.cos(ship.heading)*48
    ship.z=-Math.sin(ship.heading)*48
    ship.velocity=opposed?ship.spec.speed*1.35:3
  }
  let clearance=Infinity
  const duration=opposed?156/(ships[0].velocity+ships[1].velocity):32
  for(let t=0;t<duration;t+=step){
    for(const u of ships){
      u.x+=Math.cos(u.heading)*u.velocity*step
      u.z+=Math.sin(u.heading)*u.velocity*step
    }
    clearLanes(ships,step)
    for(let i=0;i<ships.length;i++)for(let j=0;j<i;j++){
      const a=ships[i],b=ships[j],angle=angleTo(a,b)
      if(distance(a,b)>breadth(a,angle)+breadth(b,angle))continue
      clearance=Math.min(clearance,Math.abs(a.y-b.y)/(a.rise+b.rise))
    }
  }
  assert.ok(clearance>=1&&Number.isFinite(clearance),ships.map(u=>u.key)+' · '+clearance)
  assert.ok(ships.every(u=>Math.abs(u.y)<.01))
}

test('head-on passages clear both envelopes without lateral displacement or course changes',()=>{
  let count=0
  for(const {key} of yard)for(const [index] of systems.entries()){
    const [ship,...others]=fixture(key,index).units
    for(const enemy of others){
      crossing([ship,enemy],true)
      assert.ok(Math.abs(ship.z)<1e-8&&Math.abs(enemy.z)<1e-8)
      assert.equal(ship.heading,0)
      count++
    }
  }
  assert.equal(count,176)
})

test('intersecting three- and four-ship lanes maintain all pair clearances simultaneously',()=>{
  let count=0
  for(const {key} of yard)for(const [index,system] of systems.entries()){
    if(system.foes.length<2)continue
    crossing(fixture(key,index).units,false)
    count++
  }
  assert.equal(count,66)
})

test('the first battle view is astern and can follow a continuous turn through the angle seam',()=>{
  const lens=director(),pos:ScreenPoint={}
  assert.equal(lens.chasing,true)
  const scene=fixture('shrike',0),[ship]=scene.units
  lens.resize(1920,1080,{x:0,y:110,width:1920,height:755,side:330})
  let last
  for(let frame=0;frame<760;frame++){
    ship.heading=wrap(frame*.009)
    ship.y=Math.sin(frame*.02)*4
    lens.tactical(scene,1/60,0)
    const cam=lens.camera.position
    const rear=angleTo(ship,cam)
    // The pursuit boom trails the hull through a committed turn.
    const lag=wrap(ship.heading+Math.PI-rear)
    assert.ok(lag>=-1e-6&&lag<.125,'heading lag '+lag)
    if(frame>80)assert.ok(lag>.085,'camera did not trail the helm')
    if(last!=null)assert.ok(Math.abs(wrap(rear-last))<.02)
    assert.ok(cam.y>ship.y)
    last=rear
    lens.project(ship.x,ship.y,ship.z,pos)
    assert.ok(pos.visible&&Math.abs(pos.x-960)<1&&pos.y>560&&pos.y<740)
    const world=lens.world(pos.x,pos.y,ship.y)
    assert.ok(distance(world,ship)<.001)
  }
  lens.chart();assert.ok(lens.overview)
  lens.toggle();assert.ok(lens.cinema)
  lens.reset();assert.ok(lens.chasing)
})

test('a captain controls throttle independently of pursuit and can stop or turn back',()=>{
  const battle=fixture('kestrel',0),ship=battle.units[0]
  assert.equal(battle.cruise,false)
  assert.ok(command(battle,'speed',1))
  assert.ok(command(battle,'course',-Math.PI/2))
  for(let n=0;n<180;n++)tick(battle,1/60)
  assert.ok(ship.heading<-.8&&ship.z<0&&ship.velocity>4)
  assert.ok(command(battle,'track'))
  assert.ok(command(battle,'stop'))
  for(let n=0;n<240;n++)tick(battle,1/60)
  assert.ok(ship.velocity<.02)
  assert.ok(!battle.cruise&&ship.throttle===0)
})

test('a shifted bridge aims continuously through the horizon and respects hull occlusion',()=>{
  const lens=director(),pos:ScreenPoint={}
  lens.resize(1920,1080,{x:330,y:0,width:1590,height:1080,side:330})
  const ship={x:0,y:0,z:0}
  lens.camera.position.set(-20,5,0)
  lens.camera.lookAt(0,3,0)
  lens.camera.updateMatrixWorld()
  for(const z of [-8,0,9]){
    lens.project(12,5.1,z,pos)
    const sky=lens.courseAt(ship,pos.x,pos.y,-1)
    assert.equal(sky.range,96)
    assert.ok(Math.abs(sky.heading-Math.atan2(z,32))<1e-8)
    lens.project(12,-1,z,pos)
    const grid=lens.courseAt(ship,pos.x,pos.y,-1)
    assert.ok(Math.abs(grid.heading-Math.atan2(z,12))<1e-8)
    assert.ok(Math.abs(grid.range-Math.hypot(z,12))<1e-8)
  }
  const armor=new Mesh(new BoxGeometry(2,5,2),new MeshBasicMaterial())
  for(const x of [4,-4,4]){
    lens.project(x,-1,0,pos)
    assert.equal(lens.occluded(armor,pos.x,pos.y,-1),x>0)
  }
  armor.material.dispose()
  armor.geometry.dispose()
})

test('only visible shield lines and affordable actions can take precedence over a course',()=>{
  const segments=[10,55,67].map((y,i)=>[0,90].map(x=>({x,y,visible:i!==2})))
  assert.equal(pickSector(segments,45,16,7),0)
  assert.equal(pickSector(segments,45,20,7),-1)
  assert.equal(pickSector(segments,45,20,14),0)
  assert.equal(pickSector(segments,15,67,7),-1)
  assert.equal(pickSector(segments,102,55,7),-1)
  assert.equal(pickSector(segments,90,55,7),1)
  const ship=fixture('shrike',0).units[0]
  ship.energy=reinforceCost-1
  assert.equal(canReinforce(ship,2),false)
  ship.energy=2*reinforceCost
  assert.ok(reinforce(ship,2))
  assert.equal(canReinforce(ship,4),false)
  ship.boost=0
  assert.equal(canReinforce(ship,2),false)
  assert.equal(canReinforce(ship,4),true)
  ship.shields=false
  assert.equal(canReinforce(ship,4),false)
})

test('a final aft hit keeps the wreck visible through the reactor pulse on every hull',()=>{
  const players=yard.map(s=>outfit(campaign(),s.key))
  const keys=new Map([...players,...systems.flatMap(s=>s.foes)].map(s=>[s.key,s]))
  assert.equal(keys.size,23)
  for(const [w,h] of [[1920,1080],[390,844]]){
    for(const spec of keys.values()){
      const lens=director(),pos:ScreenPoint={}
      lens.resize(w,h,{x:0,y:0,width:w,height:h})
      const b=fixture('manta',0),hero=b.units[0],victim=pilot(spec,1,1)
      b.units[1]=victim
      hero.x=0;victim.x=-40;victim.heading=0
      lens.tactical(b,1/60,0)
      lens.project(victim.x,0,0,pos)
      assert.ok(!pos.visible||pos.y>h,spec.key+' · '+pos.y)
      b.done='won';victim.hp=0;victim.deadAt=0;victim.flashAt=1.2
      for(let n=0;n<165;n++){
        b.time=n/60
        lens.tactical(b,1/60,0)
        const x=victim.x+victim.velocity*b.time*.35
        lens.project(x,0,0,pos)
        assert.ok(pos.visible&&Math.abs(pos.x/w-.5)<.055&&Math.abs(pos.y/h-.5)<.055,spec.key)
        for(const y of [victim.rise,-victim.rise]){
          lens.project(x,y,0,pos)
          assert.ok(pos.visible&&pos.y>0&&pos.y<h,spec.key)
        }
      }
    }
  }
})

test('a clear, close forward kill stays with the captain',()=>{
  const b=fixture('caldera',2),[hero,victim]=b.units
  const lens=director()
  lens.resize(1920,1080,{x:0,y:0,width:1920,height:1080})
  victim.x=hero.x+21
  lens.tactical(b,1/60,0)
  const before=lens.camera.position.clone()
  b.done='won';victim.hp=0;victim.deadAt=0;victim.flashAt=1.5
  lens.tactical(b,1/60,0)
  assert.ok(lens.camera.position.distanceTo(before)<.01)
})
