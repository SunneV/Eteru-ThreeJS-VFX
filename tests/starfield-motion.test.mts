import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {formation} from '../src/starfield/formation.js'
import {shipMotion} from '../src/starfield/shipMotion.js'

function pilot(ship='shrike',heading=0){
  const [unit]=battleFor(campaign({ship,ships:[ship]}),0).units
  unit.heading=heading
  unit.velocity=unit.spec.speed
  unit.throttle=1
  const group=new T.Group()
  function thrust(){}
  thrust.mesh={}
  const motion=shipMotion({group,thrust,power(){}},unit)
  motion.pose(0,true,0)
  const local=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(group.quaternion).add(group.position)
  return {unit,group,local,...motion}
}

function roll(ship,heading,side,event,hz=60){
  const {unit,group,local,pose,impulse}=pilot(ship,heading)
  const snapshot=structuredClone(unit)
  impulse(event,local(0,0,45*side))
  for(let i=1;i<=hz/10;i++)pose(i/hz,true,1/hz)
  assert.deepEqual(unit,snapshot)
  assert.equal(group.position.x,unit.x)
  assert.equal(group.position.z,unit.z)
  return new T.Euler().setFromQuaternion(group.quaternion,'YXZ').x
}

test('a broadside rolls away from the contact, with mass and shield absorption limiting travel',()=>{
  const strike={type:'hit',damage:30}
  const light=roll('shrike',0,1,strike)
  assert.ok(light<-.08&&light>-.2)
  assert.ok(Math.abs(roll('shrike',1.22,-1,strike)+light)<1e-8)
  assert.ok(Math.abs(roll('monolith',0,1,strike))<Math.abs(light)*.5)
  const blocked=roll('shrike',0,1,{type:'hit',damage:0,absorbed:30})
  assert.ok(blocked<0&&blocked>light*.5)
  for(const hz of [20,30,120,240])assert.ok(Math.abs(roll('shrike',0,1,strike,hz)-light)<1e-8)
})

test('opposite sockets kick in opposite directions and a fighter launch leaves the carrier level',()=>{
  function kick(side,weapon,extra?){
    const {group,local,impulse,pose}=pilot()
    impulse({type:'shot',weapon,...extra},local(40,0,0),local(1,.4,side*.8))
    const first=group.quaternion.clone()
    pose(0,true,0)
    assert.ok(group.quaternion.angleTo(first)<1e-7)
    pose(.08,true,.08)
    return new T.Euler().setFromQuaternion(group.quaternion,'YXZ').y
  }
  const rail=kick(1,'rail')
  assert.ok(rail<-.02)
  assert.ok(Math.abs(rail+kick(-1,'rail'))<1e-8)
  assert.ok(Math.abs(kick(1,'beam'))<Math.abs(rail)*.3)
  assert.equal(Math.abs(kick(1,'torpedo',{wing:true})),0)
  assert.equal(Math.abs(kick(1,'beam',{ricochet:true})),0)
})

test('simultaneous hits stay bounded, settle on long frames and reset on rewind',()=>{
  const {pose,group,impulse,local}=pilot()
  const reference=pilot()
  const fire=()=>impulse({type:'hit',damage:70},local(0,0,30))
  for(let i=0;i<100;i++)fire()
  pose(.08,true,.08)
  const roll=new T.Euler().setFromQuaternion(group.quaternion,'YXZ').x
  assert.ok(roll>-.23&&roll<-.1)
  pose(2,true,1.92)
  reference.pose(2,true,2)
  assert.ok(group.quaternion.angleTo(reference.group.quaternion)<1e-6)
  fire()
  pose(0,true,.016)
  assert.ok(group.quaternion.angleTo(new T.Quaternion())<1e-7)
})

test('a change in actual speed pitches the bow and a sustained reduced speed settles it',()=>{
  const braking=pilot(),steady=pilot()
  function pitchGap(time,dt){
    for(const ship of [braking,steady])ship.pose(time,true,dt)
    const nose=ship=>new T.Vector3(1,0,0).applyQuaternion(ship.group.quaternion).y
    return nose(braking)-nose(steady)
  }
  braking.unit.velocity*=.6
  assert.ok(pitchGap(.1,.1)<-.03)
  assert.ok(Math.abs(pitchGap(1,.9))<.001)
  braking.unit.velocity=braking.unit.spec.speed
  assert.ok(pitchGap(1.1,.1)>.03)
})

test('fighters clear the hull on opposite levels and keep their orientation through stern passes and recall',t=>{
  const battle=battleFor(campaign({ship:'aerie',ships:['aerie']}),0)
  const fleet=formation(new T.Scene(),battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const {wing,unit}=fleet.actors[0]
  const previous=wing.fighters.map(()=>new T.Quaternion())
  const baseFoe={x:44,z:0,y:1.6,rise:3}
  const foe:typeof baseFoe & {deadAt?:number}=baseFoe
  for(const deadAt of [Infinity,.43]){
    unit.wingTime=0
    foe.deadAt=deadAt
    for(let n=0;n<720;n++){
      const time=n/120
      wing.update(time,foe)
      for(const [i,{group}] of wing.fighters.entries()){
        if(!group.visible)continue
        const age=time-i*.105
        if(age>.01)assert.ok(previous[i].angleTo(group.quaternion)<.08)
        if(Math.abs(age-2.75)<.005)assert.ok((group.position.y-foe.y)*(i%2?-1:1)>foe.rise)
        previous[i].copy(group.quaternion)
      }
    }
  }
})

test('moving a target never rewrites the trail behind its pursuer or across a new launch',t=>{
  const battle=battleFor(campaign({ship:'aerie',ships:['aerie']}),0)
  const fleet=formation(new T.Scene(),battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const {wing,unit}=fleet.actors[0]
  const [plane]=wing.fighters
  const p=new T.Vector3(),q=new T.Quaternion()
  unit.wingTime=0
  wing.update(1,{x:40,z:0})
  const position=plane.group.position.clone(),orientation=plane.group.quaternion.clone()
  wing.update(1.05,{x:42,z:-3})
  plane.thrust.sample(1,p,q)
  assert.ok(p.distanceTo(position)<1e-7&&q.angleTo(orientation)<1e-7)
  unit.wingTime=6
  wing.update(6.1,{x:-20,z:0})
  plane.thrust.sample(6,p,q)
  assert.ok(p.distanceTo(plane.group.position)<1e-7)
})
