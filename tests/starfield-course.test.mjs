import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../src/combat/space/classes.js'
import {clearLanes} from '../src/starfield/avoidance.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {campaign} from '../src/starfield/campaign.js'
import {systems,yard} from '../src/starfield/catalog.js'
import {angleTo,distance,wrap} from '../src/starfield/tactics.js'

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
  const lens=director(),pos={}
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
    assert.ok(Math.abs(wrap(rear-ship.heading-Math.PI))<.08)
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
