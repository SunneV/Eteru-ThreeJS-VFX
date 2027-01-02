import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRun,simulate} from '../src/survival/simulation.js'
import {createSurvivalCamera} from '../src/survival/camera.js'
import {createHeroActor} from '../src/survival/heroes.js'
import {leaveHall,approachChapter,crossing,gateAxis,hallAxis,hallYaw,passageTime,riftCues} from '../src/survival/passage.js'
import {makeThresholdCamera} from '../src/survival/passageRift.js'

function enter(){
  const r=createRun({seed:82})
  const events=[]
  r.fx={cue:id=>events.push(id)}
  leaveHall(r,{aimAngle:hallYaw-.23,airTime:3.1},'glacier')
  return {r,events}
}

test('the hero crosses a physical threshold with the wave clock, input and cooldowns suspended',()=>{
  const {r,events}=enter()
  r.input.x=1
  const c=r.entry
  const cooldown=r.cooldowns.slash
  assert.equal(c.stage.id,'graveyard')
  assert.equal(c.x,hallAxis)
  simulate(r,.1)
  approachChapter(r,.84)
  assert.ok(c.narrow>.96&&c.open===0)
  approachChapter(r,.42)
  assert.ok(c.look<-.43&&c.turn<.26)
  approachChapter(r,crossing-c.age)
  assert.ok(c.open>.99)
  assert.ok(Math.abs(c.x-gateAxis)<1e-8)
  assert.ok(c.v>2.5)
  approachChapter(r,4.97-c.age)
  assert.ok(c.look>0&&c.x===0&&c.open>.99)
  approachChapter(r,passageTime-c.age)
  assert.deepEqual(events,Object.keys(riftCues))
  assert.equal(r.entry,null)
  assert.equal(r.elapsed,0)
  assert.equal(r.cooldowns.slash,cooldown)
  assert.equal(r.x,0)
  assert.equal(r.stepTime,0)
})

test('camera moves through the slit before orbiting and meets normal play without a cut',()=>{
  for(const [w,h,zoom] of [[1440,810,12],[390,844,27],[2560,1080,36]]){
    const {r}=enter(),rig=createSurvivalCamera()
    rig.resize(w,h)
    rig.setZoom(zoom)
    rig.reset(r,'play')
    const eye=rig.camera.position
    let sign=-1,flips=0,last
    const frames=Math.ceil(passageTime*120)
    for(let i=0;i<frames;i++){
      const c=r.entry
      const dt=1/120
      approachChapter(r,dt)
      rig.update(r,dt,'play',false)
      const side=Math.sign(eye.x+eye.z-2*gateAxis)
      if(side!==sign){
        assert.ok(c.open>.999&&c.age>crossing)
        assert.ok(Math.abs(eye.x-eye.z)<.35)
        flips++
        sign=side
      }
      if(c.age>.64&&c.age<1.08){
        const p=rig.project(c.x,1.76,c.z)
        assert.ok(Math.abs(p.x/w-.5)<.065&&Math.abs(p.y/h-.5)<.081)
      }
      if(last)assert.ok(last.distanceTo(eye)<.52)
      last=eye.clone()
    }
    assert.equal(flips,1)
    assert.equal(r.entry,null)
    const m=rig.camera.matrixWorld.clone()
    rig.update(r,1/60,'play',false)
    assert.deepEqual(rig.camera.matrixWorld,m)
  }
})

test('the portal lens clips opposite foreground geometry in both directions',()=>{
  const threshold=makeThresholdCamera()
  const camera=new T.PerspectiveCamera(54,16/9,.18,155)
  for(const outside of [true,false]){
    const s=outside?1:-1
    camera.position.set(gateAxis+3*s,1.5,gateAxis+3*s)
    camera.lookAt(gateAxis,1.5,gateAxis)
    camera.updateMatrixWorld()
    const prior=camera.projectionMatrix.clone()
    const view=threshold(camera,outside)
    const depth=d=>new T.Vector3(gateAxis+d*s,1.5,gateAxis+d*s).project(view).z
    assert.ok(depth(.5)<-1)
    assert.ok(Math.abs(depth(0)+1)<.00001)
    assert.ok(depth(-2)>-1&&depth(-2)<1)
    assert.deepEqual(camera.projectionMatrix,prior)
  }
})

test('the close-up scowl overrides idle blinks and restores each hero’s original eye shape',t=>{
  for(const id of ['knight','mage','witch','phantom']){
    const actor=createHeroActor(new T.Group(),id)
    t.after(()=>actor.dispose())
    const lid=(actor.rig.group.getObjectByName('eye_L_glow') as RenderNode).geometry.attributes.position
    const pose={dt:.016,x:0,z:0,elapsed:1}
    actor.update(pose)
    const opening=()=>lid.getY(19)-lid.getY(18)
    const angle=()=>lid.getY(37)-lid.getY(1)
    const rest=opening(),tilt=angle()
    const {r}=enter()
    approachChapter(r,.85)
    actor.update({...pose,entry:r.entry,elapsed:3.15})
    assert.ok(opening()<rest*.62&&opening()>rest*.26)
    assert.ok(angle()>tilt+.026)
    actor.update(pose)
    assert.equal(opening(),rest)
    assert.equal(angle(),tilt)
  }
})
