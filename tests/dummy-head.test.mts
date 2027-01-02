import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createActor,sampleSocket} from '../src/actors/rig.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'

const actorSpec=(clip,from,to)=>({
  as:'dusk_mage',rotation:[.21,1.3,-.17],scale:1.75,
  rig:{type:'archmage_dusk',weapon:'crystal_staff',cloak:false,
    motions:[{clip,at:[0,1],from,to,yaw:1.3}]}
})
const world=node=>node.getWorldPosition(new Vector3())
function near(actual,expected,label){
  const delta=new Vector3().fromArray(actual).distanceTo(expected)
  assert.ok(delta<1e-7,label+' differs by '+delta)
}

test('extreme dives, leans and rolls keep the head socket and eyes on the rendered dummy',t=>{
  for(const [clip,from,to] of [
    ['beam_duck_evade',[0,0,0],[0,0,0]],
    ['aerial_inferno_dive',[-8,14,0],[17,0,-8]],
    ['dodge_roll_counter',[6,0,2],[-7,1,16]],
    ['stagger_knockback',[0,1,0],[-13,0,-12]]
  ]){
    const spec=actorSpec(clip,from,to),duration=1.6
    const actor=createActor(spec,{duration})
    t.after(()=>actor.dispose())
    const head:RenderNode=actor.group.getObjectByName('dummy_head')
    const torso:RenderNode=actor.group.getObjectByName('dummy_torso')
    torso.geometry.computeBoundingBox()
    for(const time of [0,.013,.37,.8,1.52,1.6,.8]){
      actor.update(time)
      const center=world(head)
      near(actor.getSocket('head'),center,clip+' live')
      near(actor.sampleSocket('head',time),center,clip+' sampled')
      near(sampleSocket(spec,'head',time,duration),center,clip+' standalone')
      near(actor.sampleSocketOffset('head',[0,0,0]),center,clip+' camera')
      const apex=torso.localToWorld(new Vector3(0,torso.geometry.boundingBox.max.y,0))
      const axis=apex.clone().sub(world(torso)).normalize()
      const expected=apex.addScaledVector(axis,(head.geometry.parameters.radius+.012)*spec.scale)
      near(center.toArray(),expected,clip+' head clearance')
      for(const eye of ['eye_L','eye_R']){
        const mesh:RenderNode=actor.group.getObjectByName(eye+'_glow')
        const point=mesh.localToWorld(new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0))
        near(actor.getSocket(eye),point,clip+' '+eye)
        near(actor.sampleSocket(eye,time),point,clip+' sampled '+eye)
      }
    }
  }
})

test('absolute time and duration control velocity and hover even at an identical clip phase',t=>{
  const spec=actorSpec('dash_forward',[0,0,0],[4,0,1])
  const actor=createActor(spec)
  t.after(()=>actor.dispose())
  const head=actor.group.getObjectByName('dummy_head')
  actor.update(1,2)
  const original=world(head)
  const fast=actor.sampleSocket('head')
  const slow=actor.sampleSocket('head',5,10)
  assert.ok(new Vector3().fromArray(fast).distanceTo(new Vector3().fromArray(slow))>.02)
  near(fast,original,'current duration')
  near(slow,new Vector3().fromArray(sampleSocket(spec,'head',5,10)),'slower playback')
  actor.sampleBlade(.17,new Vector3(),new Vector3())
  actor.sampleSocket('hand_L',1.8)
  near(actor.sampleSocket('head',1,2),original,'after a blade and hand sample')
  near(actor.getSocket('head'),original,'sampling did not move the mesh')
  for(const time of [5,10,10.6,10.2,0,5]){
    const before=actor.sampleSocket('head',time,10)
    actor.update(time,10)
    near(before,world(head),'seek at '+time)
    near(actor.sampleSocket('head'),world(head),'implicit duration at '+time)
  }
  actor.update(1,2)
  near(actor.getSocket('head'),original,'seek back to the original pose')
})

test('camera aim, eye offset and VFX anchors track the visible head across a time warp',t=>{
  const spec=actorSpec('aerial_glide_chase',[0,2,0],[8,6,-5])
  const offset=[.35,.2,2]
  const schedule=compileScene({
    duration:5,actors:[spec],timeWarp:[{at:[0,.5],rate:.4},{at:[.5,1],rate:1.6}],
    shots:[{at:[0,1],aim:spec.as+'.head',eyeAnchor:spec.as+'.head',eye:offset}]
  })
  const scene=instantiateScene(schedule,{createActor})
  t.after(()=>scene.dispose())
  const mage=scene.group.getObjectByName(spec.as),mesh=mage.getObjectByName('dummy_head')
  for(const time of [4.1,.4,2.5,0,5,.4]){
    const camera=scene.getCamera(time)
    scene.update(time)
    const center=world(mesh)
    const eye=new Vector3().fromArray(offset).applyAxisAngle(new Vector3(0,1,0),mage.rotation.y).add(center)
    near(camera.aim,center,'camera aim')
    near(camera.eye,eye,'camera eye')
    near(scene.anchors.get(spec.as+'.head'),center,'live VFX anchor')
    near(scene.anchors.sample(spec.as+'.head',schedule.displayToSim(time)),center,'sampled VFX anchor')
  }
})
