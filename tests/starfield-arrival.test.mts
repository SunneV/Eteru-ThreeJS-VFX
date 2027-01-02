import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {formation} from '../src/starfield/formation.js'
import {initial,createMission} from '../src/starfield/mission.js'
import {jumpLens} from '../src/starfield/jumpLens.js'
import {arrivalOpacity,ignitionLead,jumpBeat,jumpDuration,jumpCue} from '../src/starfield/transit.js'
import {jump} from '../src/starfield/jump.js'

test('jump and engine sounds fire once, on opposite sides of the dark approach',()=>{
  const state=initial(campaign()),events=[]
  const mission=createMission({state,draw(){},audio:{pause(){},play:name=>events.push(name)}})
  mission.action('proceed')
  mission.advance(4.81)
  assert.equal(state.view,'orbit')
  mission.action('proceed')
  assert.equal(state.view,'map')
  mission.action('launch')
  assert.equal(state.intro,jumpDuration)
  assert.ok(state.battle.rocks.length>0&&state.battle.time===0)
  mission.advance(0)
  mission.advance(jumpDuration-jumpCue-.04)
  assert.deepEqual(events.filter(x=>x!=='engine'),['ignition','spool'])
  mission.advance(.041)
  assert.deepEqual(events.filter(x=>x!=='engine'),['ignition','spool','jump'])
  mission.advance(jumpCue-ignitionLead-.002)
  assert.deepEqual(events.filter(x=>x!=='engine'),['ignition','spool','jump'])
  mission.advance(.012)
  mission.advance(.016)
  assert.deepEqual(events.filter(x=>x!=='engine'),['ignition','spool','jump','ignition'])
  assert.equal(state.battle.time,0)
})

function setup(t,ship){
  const scene=new T.Scene()
  const battle=battleFor(campaign({ship,ships:[ship]}),0)
  const flight=formation(scene,battle.units,0,battle)
  t.after(()=>flight.dispose())
  const hero=flight.actors[0]
  const lights=hero.group.children.find(item=>item.name.endsWith('running lights'))
  return {scene,battle,hero,gain:lights.material.uniforms.gain,update:flight.update}
}

test('the glide ends at the simulation pose, with ignition following the dark approach',t=>{
  for(const key of ['shrike','caldera','meridian']){
    const {battle,hero,update,gain}=setup(t,key)
    const snapshot=structuredClone(battle)
    const {unit,group,thrust}=hero
    const initial=new T.Vector3(unit.x,unit.y??0,unit.z)
    let before=0,previous=0
    for(let i=141;i>=0;i--){
      const left=i/60
      update(0,1/60,[],left)
      assert.ok(group.position.distanceTo(initial)<unit.radius)
      if(left>.8){
        assert.equal(thrust.motor.w,0)
        assert.equal(thrust.mesh.visible,false)
        assert.equal(gain.value,0)
      }
      if(i===41){
        assert.ok(gain.value>0)
        assert.equal(thrust.motor.w,0)
      }
      if(i===20)assert.ok(thrust.mesh.visible&&thrust.motor.w>0)
      assert.ok(Math.abs(gain.value-before)<.09)
      assert.ok(Math.abs(thrust.motor.w-previous)<.09)
      before=gain.value
      previous=thrust.motor.w
    }
    assert.ok(group.position.distanceTo(initial)<1e-8)
    assert.ok(thrust.motor.w>0)
    assert.deepEqual(battle,snapshot)
    const pose=group.quaternion.clone()
    update(0,0,[],.00001)
    assert.ok(group.position.distanceTo(initial)<.0001)
    assert.ok(group.quaternion.angleTo(pose)<.0001)
    assert.ok(Math.abs(thrust.motor.w-previous)<.0001)
  }
})

test('helm banks into the turn on both sides, with a shallower roll on a heavy hull',t=>{
  const bank=key=>{
    const {hero,update}=setup(t,key)
    const {group,unit}=hero
    const maxTurn=unit.spec.turn*Math.PI/180
    const right=new T.Vector3()
    const dip=()=>-right.set(0,0,1).applyQuaternion(group.quaternion).y
    update(0,0,[])
    unit.turn=maxTurn
    for(let i=1;i<=60;i++)update(i/60,1/60,[])
    const full=dip()
    assert.ok(full>.15&&full<.8)
    unit.turn=-maxTurn
    update(61/60,1/60,[])
    assert.ok(dip()>0&&dip()<full)
    for(let i=62;i<=120;i++)update(i/60,1/60,[])
    assert.ok(dip()<-.15)
    unit.turn=0
    for(let i=121;i<=220;i++)update(i/60,1/60,[])
    assert.ok(Math.abs(dip())<.005)
    return full
  }
  assert.ok(bank('kestrel')>bank('monolith'))
})

test('a climbing turn leaves its true nozzle history behind, including on a fast display',t=>{
  const {hero,scene,update}=setup(t,'caldera')
  const {unit,group,livePose}=hero
  unit.climb=2.8
  const p=new T.Vector3(),q=new T.Quaternion(),nose=new T.Vector3()
  let past,orientation
  for(let i=0;i<=480;i++){
    const time=i/240
    unit.x=-20+time*2
    unit.y=unit.climb*time
    unit.z=1.5*time*time
    unit.heading=.23*time
    unit.turn=.23
    update(time,1/240,[])
    if(i===360){
      past=group.position.clone()
      orientation=group.quaternion.clone()
    }
  }
  assert.ok(group.position.y>unit.y-.3&&group.position.y<unit.y+.3)
  assert.ok(nose.set(1,0,0).applyQuaternion(group.quaternion).y>.04)
  livePose.at(1.5,p,q)
  assert.ok(p.distanceTo(past)<.002)
  assert.ok(q.angleTo(orientation)<.001)
  const trails:RenderNode=scene.getObjectByName('Ion exhaust')
  const start=new T.Vector3(...hero.jets[0]).applyQuaternion(group.quaternion).add(group.position)
  assert.ok(p.fromBufferAttribute(trails.geometry.attributes.position,0).distanceTo(start)<1e-5)
  assert.equal(scene.getObjectsByProperty('name','Ion exhaust').length,1)
})

test('the jump keeps every hull vertex fixed across the orbital and battle coordinate frames',()=>{
  const actor=(x,y,z,angle)=>{
    const group=new T.Group()
    group.position.set(x,y,z)
    group.rotation.set(angle*.1,angle,.047)
    return {group,radii:new T.Vector3(4,1.2,2),unit:{radius:4,heading:-angle}}
  }
  const port=actor(16,3,7,-.85),pilot=actor(-52,-1,-11,1.04)
  for(const ratio of [16/9,9/19,1]){
    const camera=new T.PerspectiveCamera(42,ratio,.05,480)
    camera.position.set(-7,8,2)
    camera.lookAt(port.group.position)
    camera.projectionMatrix.elements[8]=.13
    camera.projectionMatrix.elements[9]=-.07
    camera.updateMatrixWorld()
    const original=camera.clone(),lens=jumpLens(camera)
    const hull=[new T.Vector3(4,0,0),new T.Vector3(-3,1,1.7),new T.Vector3(-4,0,-1.7)]
    const capture=actor=>hull.map(p=>p.clone().applyQuaternion(actor.group.quaternion)
      .add(actor.group.position).project(camera))
    const same=(a,b)=>a.forEach((p,i)=>assert.ok(p.distanceTo(b[i])<1e-6))
    const before=capture(port)
    lens.begin(port)
    lens.apply(port,jumpDuration)
    same(before,capture(port))
    const crossing=(1-jumpBeat.crossing)*jumpDuration
    lens.apply(port,crossing)
    const source=capture(port)
    camera.copy(original)
    lens.apply(pilot,crossing)
    same(source,capture(pilot))
    camera.copy(original)
    const after=capture(pilot)
    lens.apply(pilot,0)
    same(after,capture(pilot))
  }
})

test('the title waits for the destination and clears before manual control',()=>{
  const samples=Array.from({length:121},(_,i)=>arrivalOpacity(jumpDuration*(1-i/120)))
  assert.ok(samples.every(p=>p>=0&&p<=1))
  assert.ok(samples.slice(0,Math.floor(jumpBeat.open*120)).every(p=>!p))
  assert.equal(samples[80],1)
  assert.equal(samples.at(-1),0)
})

test('the corridor follows the bow, varies by system, reuses one draw and leaves no overlay',()=>{
  const scene=new T.Scene(),front=jump(scene)
  const mesh:RenderNode=scene.getObjectByName('Slipstream')
  const {time,gas,bow,origin}=mesh.material.uniforms
  const unit={x:22,y:3,z:-17,heading:Math.PI*.5,radius:5}
  assert.equal(scene.children.length,1)
  assert.equal(mesh.material.depthTest,true)
  assert.equal(mesh.material.depthWrite,false)
  front.update(jumpDuration,unit,0)
  assert.equal(time.value,0)
  assert.ok(mesh.visible&&bow.value.distanceTo(new T.Vector3(0,0,1))<1e-6)
  assert.deepEqual(origin.value.toArray(),[unit.x,unit.y,unit.z])
  const tone=gas.value.clone()
  const camera=new T.PerspectiveCamera()
  camera.position.set(-12,10,5)
  front.update(jumpDuration*(1-jumpBeat.crossing),unit,0)
  assert.ok(front.backdrop(camera)>camera.position.distanceTo(origin.value)+unit.radius*1.65)
  front.update(1.2,unit,1)
  assert.ok(!tone.equals(gas.value))
  front.update(1.2,unit,0)
  assert.ok(tone.equals(gas.value))
  front.update(.01,unit,0)
  assert.equal(front.backdrop(camera),0)
  assert.equal(mesh.visible,false)
  front.update(0)
  assert.equal(mesh.visible,false)
  let freed=0
  for(const item of [mesh.geometry,mesh.material])item.addEventListener('dispose',()=>freed++)
  front.dispose()
  front.dispose()
  front.update(2.35,unit,0)
  assert.equal(freed,2)
  assert.equal(scene.children.length,0)
})
