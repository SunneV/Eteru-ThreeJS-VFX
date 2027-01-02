import test from 'node:test'
import assert from 'node:assert/strict'
import {rockOrder} from '../src/starfield/instruments.js'
import {PerspectiveCamera,Vector3} from 'three'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {facing} from '../src/starfield/tactics.js'
import {campaign} from '../src/starfield/campaign.js'
import {pickStone,stoneReadout,stoneTarget} from '../src/starfield/rockAim.js'
import {collisionCourse,rockSight} from '../src/starfield/rockSight.js'

const point=(x,y=0,z=0)=>({x,y,z})
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b)

function lane(...radii){
  const b=battleFor(campaign({auto:false}),0)
  const [pilot,hostile]=b.units
  Object.assign(pilot,{x:0,velocity:0,throttle:0})
  Object.assign(hostile,{x:28,y:0,z:0,gate:Infinity})
  b.rocks=radii.map((radius,id)=>({id,x:12+6*id,y:0,z:0,radius,hp:6,spin:0}))
  return {b,pilot,hostile,gun:pilot.spec.loadout[0]}
}

test('clicking the near face leads a moving asteroid, preserves the course and spends one charge per burst',()=>{
  const {b,pilot,gun}=lane(.4)
  Object.assign(b.rocks[0],{spin:.05,phase:1.6,vz:.34,stone:true})
  const selection=pickStone(b,point(0),point(24))
  assert.equal(selection.rock,0)
  assert.ok(Math.hypot(...Object.values<number>(selection.offset))<.4)
  const preview=stoneReadout(b,0,selection)
  assert.ok(preview.retained>0&&preview.retained<1)
  assert.ok(preview.mark.z>0)
  assert.equal(preview.issue,'')
  const initial=pilot.energy
  assert.ok(command(b,'excavate',{...selection,slot:0}))
  eq(initial-pilot.energy,gun.energy)
  eq(b.practice.energy,gun.energy)
  assert.equal(b.rockImpacts.length,1)
  assert.equal(b.rocks[0].cuts,undefined)
  eq(b.events[0].pierces[0].retained,preview.retained)
  assert.equal(stoneReadout(b,0,selection).issue,'reload')
  assert.equal(command(b,'excavate',{...selection,slot:0}),false)
  for(let i=0;i<60;i++)tick(b,1/60)
  assert.equal(b.events.filter(e=>e.type==='shot').length,3)
  assert.equal(b.events.filter(e=>e.type==='rockHit').length,1)
  const hits=b.events.filter(e=>e.type==='hit')
  eq(hits[0].power,preview.retained)
  assert.ok(hits[1].power===1&&hits[2].power===1)
  assert.equal(b.course,0)
  eq(b.practice.energy,gun.energy)
})

test('the sight includes every obstruction and the measured result of pending hits',()=>{
  for(const size of [.2,1.8]){
    const {b}=lane(.2,size)
    const preview=stoneReadout(b,0,{rock:1})
    assert.equal(b.rockImpacts,undefined)
    assert.ok(command(b,'excavate',{rock:1,slot:0}))
    const [fired]=b.events
    assert.deepEqual(b.rockImpacts.map(e=>e.rock),[0,1])
    if(size===.2){
      eq(fired.pierces[1].retained,preview.retained)
      assert.ok(preview.retained>0&&preview.retained<fired.pierces[0].retained)
      const later=stoneReadout(b,0,{rock:1})
      eq(later.retained,1)
      eq(later.thickness,0)
    }else{
      assert.equal(preview.retained,0)
      assert.equal(fired.rock,1)
      assert.equal(b.pending.length,0)
    }
  }
})

test('invalid, unpowered, out of arc and unavailable stone shots do not deduct energy',()=>{
  const {b,pilot,gun}=lane(1)
  const request={rock:0,slot:0}
  const submit=()=>command(b,'excavate',request)
  const initial=pilot.energy
  assert.equal(command(b,'excavate',{rock:0,slot:1}),false)
  assert.equal(command(b,'excavate',{slot:0}),false)
  assert.equal(stoneTarget(b,{rock:0,offset:point(1.1)},gun),null)
  assert.equal(stoneTarget(b,{rock:0,offset:point(NaN)},gun),null)
  for(const [x,issue] of [[-12,'turn'],[gun.range+2,'far']]){
    b.rocks[0].x=x
    assert.equal(submit(),false)
    assert.equal(stoneReadout(b,0,request).issue,issue)
  }
  b.rocks[0].x=12
  eq(pilot.energy,initial)
  pilot.energy=0
  assert.equal(submit(),false)
  assert.equal(stoneReadout(b,0,request).issue,'power')
  b.rocks[0].hp=0
  assert.equal(stoneReadout(b,0,request),null)
  assert.equal(submit(),false)
  assert.equal(b.events.length,0)
})

test('a contact outside battery range cannot be hit by ordering a nearby rock shot',()=>{
  const {b,gun,hostile}=lane(.35)
  hostile.x=gun.range+.5
  assert.ok(command(b,'excavate',{rock:0,slot:0}))
  assert.equal(b.pending.length,0)
  assert.ok(b.events[0].miss)
})

test('a nearer hull caps pointer depth and a visible tunnel exposes the farther stone',()=>{
  const {b}=lane(1,2)
  const camera=new PerspectiveCamera(38,1,.05,480)
  camera.lookAt(new Vector3(20,0,0))
  camera.updateMatrixWorld()
  const sight=rockSight(null,{camera})
  sight.draw({...b,rocks:[]},0,600,600,1)
  assert.equal(sight.pick(b,300,300,10),null)
  assert.equal(sight.pick(b,300,300,12).value.rock,0)
  b.rocks[0].cuts=[{ax:-1,ay:0,az:0,bx:1,by:0,bz:0,r:.23}]
  assert.equal(sight.pick(b,300,300,12),null)
  assert.equal(sight.pick(b,300,300).value.rock,1)
  assert.equal(sight.pick(b,10,10),null)
})

test('the helm warns only about an approaching solid on a reachable height and heading',()=>{
  const {b,pilot}=lane(2,2)
  assert.equal(collisionCourse(b),null)
  pilot.velocity=3
  const warning=collisionCourse(b)
  assert.equal(warning.rock.id,0)
  assert.ok(warning.t>2&&warning.t<4)
  b.rocks[0].y=5
  b.rocks[1].vx=4
  assert.equal(collisionCourse(b),null)
  b.rocks[1].vx=-2
  assert.equal(collisionCourse(b).rock.id,1)
  b.rocks[1].hp=0
  assert.equal(collisionCourse(b),null)
})

test('an angled manual hit follows the exposed side of the target instead of the center line',()=>{
  const {b,hostile}=lane(.54)
  hostile.z=1.39
  assert.ok(command(b,'excavate',{slot:0,rock:0}))
  const [round]=b.events
  assert.equal(facing(hostile,round.origin),0)
  assert.equal(facing(hostile,round.directEnd),1)
  const [bow,side]=hostile.sectors
  for(let i=0;i<24;i++)tick(b,1/60)
  const hit=b.events.find(e=>e.type==='hit')
  assert.equal(hit.side,1)
  assert.equal(hostile.sectors[0],bow)
  assert.ok(hostile.sectors[1]<side)
  assert.equal(hit.origin,round.origin)
})

test('normal fire checks all the way to the shield on a wide carrier',()=>{
  const {b,hostile}=lane(.9)
  Object.assign(hostile,{x:29,key:'eclipse',heading:Math.PI,radius:7.857})
  b.rocks[0].x=22.3
  assert.ok(command(b,'fire',0))
  const [shot]=b.events
  assert.equal(shot.rock,0)
  assert.ok(shot.miss.x>21.39&&shot.miss.x<21.41)
  assert.equal(b.rockImpacts.length,1)
  assert.equal(b.pending.length,0)
})

test('a later automatic round remembers the open channel without spending power there',()=>{
  const {b}=lane(.42)
  assert.ok(command(b,'fire',0))
  for(let i=0;i<25;i++)tick(b,1/60)
  const [lead,second,third]=b.events.filter(event=>event.type==='shot')
  assert.equal(lead.pierces.length,1)
  for(const round of [second,third]){
    assert.ok(round.directSpan[0]<round.directSpan[1]&&round.directEnd.x>20)
    assert.equal(round.directContact,undefined)
    assert.equal(round.pierces,undefined)
    assert.equal(round.power,1)
  }
})

test('the sight explains the correction, range and actual reload seconds at the current speed',()=>{
  const {b,gun,pilot}=lane(1)
  const rock=b.rocks[0],read=()=>stoneReadout(b,0,{rock:0})
  const excess=gun.mounts[0].half+Math.PI/18+.0001
  for(const direction of [-1,1]){
    rock.z=rock.x*Math.tan(excess)*direction
    const hint=read()
    assert.equal(hint.issue,'turn')
    assert.equal(hint.turn,11*direction)
    assert.ok(rockOrder(hint).endsWith((direction>0?'↷':'↶')+' 11°'))
  }
  rock.z=0
  rock.x=gun.range+2
  assert.ok(rockOrder(read()).endsWith(gun.min+'–'+gun.range+' km'))
  rock.x=12
  pilot.wait[gun.id]=1.25
  assert.ok(rockOrder(read(),.5).endsWith('2.5 s'))
  assert.ok(rockOrder(read(),.25).endsWith('5.0 s'))
  pilot.wait[gun.id]=0
  pilot.energy=gun.energy-3.1
  assert.equal(read().energy,4)
})
