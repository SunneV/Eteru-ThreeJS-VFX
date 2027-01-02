import type {ScreenPoint} from '../src/core/frameTypes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {actionRange,craneAngle} from '../src/starfield/framing.js'
import {campaign} from '../src/starfield/campaign.js'
import {pilotRig} from '../src/starfield/thrusters.js'
import {coverAngle} from '../src/starfield/pursuit.js'
import {angleTo,wrap} from '../src/starfield/tactics.js'

function setup(key='shrike'){
  const lens=director(),battle=battleFor(campaign({ship:key,ships:[key]}),0)
  lens.resize(1920,1080,{x:180,y:0,width:1740,height:1080})
  const [pilot,enemy]=battle.units
  pilot.x=pilot.z=enemy.z=0
  enemy.x=33
  pilot.velocity=pilot.spec.speed
  lens.tactical(battle,0,0)
  return {lens,battle,pilot,enemy}
}

test('banking creates room ahead of the bow and releases it after the rudder centres',()=>{
  const {lens,battle,pilot}=setup()
  const pos:ScreenPoint={},camera=lens.camera
  const distance=camera.position.distanceTo(pilot)
  const origin=camera.position.clone()
  const dt=1/60
  for(let i=0;i<60;i++){
    pilot.turn=.48
    pilot.heading+=pilot.turn*dt
    pilot.x+=Math.cos(pilot.heading)*pilot.velocity*dt
    pilot.z+=Math.sin(pilot.heading)*pilot.velocity*dt
    battle.time+=dt
    lens.tactical(battle,dt,0)
    if(!i)assert.ok(camera.position.distanceTo(origin)<pilot.velocity*dt*.2)
  }
  lens.project(pilot.x,pilot.y,pilot.z,pos)
  assert.ok(pos.x<1015&&pos.x>865)
  const lag=wrap(pilot.heading+Math.PI-angleTo(pilot,camera.position))
  assert.ok(lag>.09&&lag<.3)
  assert.ok(camera.position.distanceTo(pilot)>distance)
  const direction=camera.getWorldDirection(new T.Vector3())
  assert.ok(Math.abs(wrap(Math.atan2(-direction.x,-direction.z)-lens.yaw))<1e-8)
  pilot.turn=0
  for(let i=0;i<150;i++){
    battle.time+=dt
    lens.tactical(battle,dt,0)
  }
  lens.project(pilot.x,pilot.y,pilot.z,pos)
  assert.ok(Math.abs(pos.x-1050)<.1)
  assert.ok(Math.abs(camera.position.distanceTo(pilot)-distance)<.01)
})

test('the pursuit arm follows the same accelerating turn at 30 and 120 Hz',()=>{
  function fly(fps,key){
    const {lens,battle,pilot}=setup(key)
    for(let i=1;i<=fps*2;i++){
      const t=battle.time=i/fps
      pilot.turn=.46*Math.sin(t*2)
      pilot.heading=.23*(1-Math.cos(t*2))
      pilot.x=t*3
      pilot.z=.7*t*t
      pilot.y=.6*Math.sin(t*3)
      pilot.velocity=pilot.spec.speed*(.8+.2*Math.cos(t*3))
      lens.tactical(battle,1/fps,0)
    }
    return lens.camera
  }
  for(const key of ['shrike','eclipse','meridian','monolith']){
    const a=fly(30,key),b=fly(120,key)
    assert.ok(a.position.distanceTo(b.position)<.03,key)
    assert.ok(a.quaternion.angleTo(b.quaternion)<.001,key)
    assert.ok(Math.abs(a.fov-b.fov)<.01,key)
  }
})

test('a forward lock leads a crossing target without chasing an aft contact',()=>{
  const {lens,battle,enemy}=setup()
  battle.acquired=true
  enemy.heading=Math.PI*.5
  enemy.velocity=3.2
  const initial=lens.yaw
  for(let i=0;i<90;i++)lens.tactical(battle,1/60,0)
  assert.ok(lens.yaw<initial-.008)
  const locked=lens.yaw
  enemy.x=-30
  enemy.z=11
  lens.tactical(battle,0,0)
  assert.equal(lens.yaw,locked)
  for(let i=0;i<90;i++)lens.tactical(battle,1/60,0)
  assert.ok(Math.abs(lens.yaw-initial)<.0001)
})

test('the stern can clear an optical obstruction while keeping physical cover visible',()=>{
  const {pilot,enemy}=setup()
  pilot.x=-20
  enemy.x=31
  enemy.z=-17.5
  const rock={x:-12.5,y:3.9,z:-9.46,radius:3.7,hp:3}
  const adjust=()=>coverAngle(pilot,enemy,[rock],-Math.PI/2,18,5,1.6)
  const before=adjust()
  assert.ok(before>.19&&before<.3)
  const target=new T.Vector3().copy(enemy),at=new T.Vector3().copy(rock)
  const eye=new T.Vector3(pilot.x-18*Math.cos(before),5,18*Math.sin(before))
  const nearest=new T.Line3(eye,target).closestPointToPoint(at,true,new T.Vector3())
  assert.ok(nearest.distanceTo(at)>rock.radius)
  rock.hp=0
  assert.equal(adjust(),0)
  rock.hp=1
  rock.y=0
  rock.z=-3
  assert.equal(adjust(),0)
})

test('the helm clears a rock straight ahead without hopping across the stern as it drifts',()=>{
  const pilot={x:-20,y:0,z:0,heading:0},foe={x:24,y:0,z:0,hp:3}
  const rock={x:-9,y:4.7,z:0,radius:2.5,hp:3}
  const move=(side,width=1.58)=>coverAngle(pilot,foe,[rock],-Math.PI/2,24,10,width,side)
  const offset=move(0)
  assert.ok(Math.abs(offset)>.25&&Math.abs(offset)<.3)
  const eye=new T.Vector3(pilot.x-24*Math.cos(offset),10,24*Math.sin(offset))
  const line=new T.Line3(eye,new T.Vector3().copy(foe)),at=new T.Vector3().copy(rock)
  assert.ok(line.closestPointToPoint(at,true,new T.Vector3()).distanceTo(at)>rock.radius)
  for(const z of [-.25,.25,-.1,.1]){
    rock.z=z
    assert.ok(move(offset)*offset>0)
    assert.ok(move(-offset)*offset<0)
    assert.ok(Math.abs(move(offset,.31))<.13)
  }
  rock.y=0
  assert.equal(move(offset),0)
})

test('a broadside rises to reveal either ship and keeps its projected width on a narrow deck',()=>{
  const units=[{x:-18,y:0,z:0,radius:5},{x:18,y:0,z:0,radius:4}]
  const center=new T.Vector3(),rock={x:9,y:3,z:30,radius:3,hp:3}
  const battle={units,rocks:[rock],target:1}
  const tilt=.1,arm=60
  const lift=()=>craneAngle(battle,center,0,tilt,arm)
  const target=lift()
  assert.ok(target>.1&&target<=.24)
  rock.x=-9
  assert.equal(lift(),target)
  rock.z=-30
  assert.equal(lift(),0)
  rock.z=30
  rock.hp=0
  assert.equal(lift(),0)
  const narrow=actionRange(36,0,9,0,tilt+target,.38,.9)
  const wide=actionRange(36,0,9,0,tilt+target,1.58,.9)
  assert.ok(narrow>3*wide)
})

test('a full zoom eases in, holds real capital hulls in frame and resets on the chart',t=>{
  for(const key of ['aerie','rampart','eclipse','meridian','monolith']){
    const {lens,battle,pilot,enemy}=setup(key)
    const ship=buildShip(new T.Scene(),key,false,pilotRig(key))
    t.after(()=>disposeTree(ship.group))
    const geometry=ship.armor.geometry.attributes.position
    enemy.x=17
    const before=lens.camera.fov
    lens.scale(10)
    lens.tactical(battle,1/60,0)
    assert.ok(Math.abs(lens.camera.fov-before)<.05)
    for(let i=0;i<150;i++)lens.tactical(battle,1/60,0)
    assert.ok(lens.camera.fov>=30&&lens.camera.fov<before-3)
    const pos:ScreenPoint={}
    for(let i=0;i<geometry.count;i++){
      lens.project(geometry.getX(i),geometry.getY(i),geometry.getZ(i),pos)
      assert.ok(pos.visible&&pos.x>180&&pos.x<1920&&pos.y>0&&pos.y<1080,key)
    }
    lens.project(pilot.x,pilot.y,pilot.z,pos)
    assert.ok(lens.world(pos.x,pos.y,pilot.y).distanceTo(pilot)<1e-6)
    lens.chart()
    lens.tactical(battle,1/60,0)
    assert.equal(lens.camera.fov,36)
    assert.equal(lens.zoom,1)
  }
})
