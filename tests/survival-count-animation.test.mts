import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Line3,PerspectiveCamera,Vector3} from 'three'
import {createRun} from '../src/survival/simulation.js'
import {castTime,phases} from '../src/survival/patterns.js'
import {advanceArrival,inviteCount,roarAt} from '../src/survival/count/arrival.js'
import {arrivalTime,roarFrame} from '../src/survival/count/timing.js'
import {createFamily} from '../src/survival/enemies/rig.js'
import {gestureState,sampleGesture} from '../src/survival/count/pose.js'
import {createCountStage} from '../src/survival/count/gate.js'
import {rest,strikes} from '../src/survival/count/stances.js'
import {createScytheWake,edgeX,edgeZ} from '../src/survival/count/scythe.js'
import {disposeTree} from '../src/core/dispose.js'

const boss='boss_count'
const actions=[...new Set(phases.flatMap(stage=>stage.patterns))]

function rig(t){
  const root=new Group(),family=createFamily(root,boss)
  t.after(()=>{family.dispose();disposeTree(root)})
  const draw=(e,time,c?)=>{
    family.draw(e,time,true,c)
    family.flush(1)
    root.updateMatrixWorld(true)
  }
  return {root,draw,actor:family.sample}
}

test('each Count move has a distinct warning and strike with contact at release',()=>{
  const pose=gestureState(),moves=new Set()
  assert.deepEqual(new Set(Object.keys(strikes)),new Set(actions))
  for(const action of actions){
    const windupMax=castTime(action,true,2)
    const e={action,windupMax,windup:windupMax,castTimer:.45}
    sampleGesture(pose,e)
    assert.deepEqual(pose.shaft,rest.shaft)
    e.windup=.27*windupMax
    sampleGesture(pose,e)
    const load=pose.shaft.slice()
    assert.equal(pose.cut,0)
    assert.ok(pose.energy>.7)
    e.windup=0
    e.castTimer=.35
    sampleGesture(pose,e)
    assert.notDeepEqual(load,pose.shaft)
    assert.equal(pose.cut,1)
    assert.equal(pose.grip,Number(action==='eclipse'||action==='dive'))
    moves.add([...load,...pose.shaft].join())
    e.castTimer=0
    sampleGesture(pose,e)
    for(const key of Object.keys(rest))assert.deepEqual(pose[key],rest[key])
    assert.equal(pose.cut,0)
  }
  assert.equal(moves.size,actions.length)
})

test('the scythe stays in the gauntlet and clear of the head across whole attacks',t=>{
  const {draw,actor}=rig(t)
  const hand=actor.getObjectByName('dummy_hand_R'),grip=actor.getObjectByName('dummy_hand_L')
  const hilt=actor.getObjectByName('weapon_hilt'),head=actor.getObjectByName('dummy_head_pivot')
  const p=new Vector3(),q=new Vector3(),last=new Vector3(),shaft=new Line3()
  for(const action of actions){
    const windupMax=castTime(action,true,2)
    for(let i=0;i<=(windupMax+.35)*60;i++){
      const time=i/60,windup=Math.max(0,windupMax-time)
      const e=Object.freeze({x:1,z:2,angle:.16,speed:1.55,stage:2,action,windupMax,windup,castTimer:.35+windupMax-time})
      draw(e,316+time)
      assert.ok(hand.getWorldPosition(p).distanceTo(hilt.getWorldPosition(q))<1e-6,action)
      shaft.start.set(0,0,-.495).applyMatrix4(hilt.matrixWorld)
      shaft.end.set(0,0,1.14).applyMatrix4(hilt.matrixWorld)
      head.getWorldPosition(p)
      assert.ok(shaft.closestPointToPoint(p,true,q).distanceTo(p)>.5,action)
      if(actor.userData.countGesture.grip===1){
        grip.getWorldPosition(p)
        assert.ok(shaft.closestPointToPoint(p,true,q).distanceTo(p)<1e-6,action)
      }
      p.set(edgeX(1),0,edgeZ(1)).applyMatrix4(hilt.matrixWorld)
      if(i)assert.ok(last.distanceTo(p)<.77,action)
      last.copy(p)
    }
  }
})

test('the Count turns around the short arc without changing a locked heading',t=>{
  const {draw,actor}=rig(t)
  const e={x:1,z:2,angle:Math.PI-.03,teleAngle:-Math.PI+.03}
  draw(e,300)
  e.angle=e.teleAngle
  const forward=new Vector3(0,0,1).applyQuaternion(actor.quaternion)
  draw(e,300+1/60)
  const after=new Vector3(0,0,1).applyQuaternion(actor.quaternion)
  assert.ok(after.angleTo(forward)<.03)
  assert.equal(e.angle,e.teleAngle)
  assert.ok(after.x>0)
})

test('the wake tracks the blade in world space, expires at low detail and resets on a gap',t=>{
  const {root,draw,actor}=rig(t)
  const wake=createScytheWake(root),mesh:RenderNode=root.getObjectByName('Scythe wake')
  const e={x:2,z:5,angle:.4,action:'shears',windupMax:1.26,windup:.06}
  for(let i=0;i<80;i++){
    e.windup=Math.max(.005,.06-i*.001)
    draw(e,310+i/180)
    wake(actor,i/180,2)
  }
  assert.ok(mesh.visible&&mesh.geometry.drawRange.count>0)
  const attributes=mesh.geometry.attributes
  const point=new Vector3().fromBufferAttribute(attributes.position,0)
  const hilt=actor.getObjectByName('weapon_hilt')
  const edge=new Vector3(edgeX(0),0,edgeZ(0)).applyMatrix4(hilt.matrixWorld)
  assert.ok(point.distanceTo(edge)<1e-5)
  assert.ok(Math.max(...attributes.uv.array.filter((_,i)=>i%2===1))>.9)
  wake(actor,.45,0)
  assert.equal(mesh.visible,false)
  wake(actor,.46,2)
  assert.equal(mesh.visible,false)
  wake(actor,.48,2)
  assert.equal(mesh.visible,true)
  wake(actor,.91,2)
  assert.equal(mesh.visible,false)
  wake(null,1,2)
  assert.equal(mesh.visible,false)
})

test('the second world borrows and returns the Count and wings, including on render failure',t=>{
  const {root:actors,draw,actor}=rig(t),run=createRun({arena:false,seed:178})
  run.elapsed=315
  assert.ok(inviteCount(run,boss))
  const root=new Group(),stage=createCountStage(root),camera=new PerspectiveCamera(38,16/9,.06,110)
  t.after(stage.dispose)
  const gate=root.getObjectByName('Meridian Door · Crimson Wing')
  const fire:RenderNode=root.getObjectByName('Meridian fire braids')
  const wings=root.getObjectByName('Crimson pinions'),parent=wings.parent
  assert.equal(fire.material.depthTest,true)
  const previous={},warmed=[]
  let target=previous,frames=0,fail=false
  const renderer={
    getDrawingBufferSize:s=>s.set(1920,1080),
    getRenderTarget:()=>target,
    setRenderTarget:v=>{target=v},
    compile(object,lens,world){
      assert.equal(lens,camera)
      assert.notEqual(target,previous)
      if(world)assert.equal(world,warmed[0])
      warmed.push(object)
    },
    render(world,lens){
      frames++
      assert.equal(lens,camera)
      assert.equal(actor.parent,world)
      assert.equal(wings.parent,world)
      assert.ok(world.getObjectByName('Causeway to the Sunken City').count>0)
      assert.notEqual(target,previous)
      if(fail)throw Error('interrupted draw')
    }
  }
  stage.prepare(renderer,camera,actor)
  assert.equal(target,previous)
  assert.equal(warmed.length,3)
  assert.equal(warmed[1],actor)
  assert.equal(warmed[2],wings)
  function frame(dt,lod=2){
    advanceArrival(run,dt)
    draw(run.boss,run.elapsed,run.arrival)
    stage.sync(renderer,camera,run,actor,lod)
    assert.equal(actor.parent,actors)
    assert.equal(wings.parent,parent)
    assert.equal(target,previous)
  }
  frame(1.46,0)
  assert.ok(gate.visible&&gate.scale.x<gate.scale.y)
  assert.equal(fire.count,12)
  frame(roarAt-1.46)
  assert.equal(run.arrival.shot,roarFrame)
  assert.ok(actor.visible&&wings.visible)
  assert.equal(fire.count,24)
  assert.equal(actor.userData.countGesture.energy,1)
  assert.equal(frames,2)
  fail=true
  assert.throws(()=>frame(.01),/interrupted draw/)
  assert.equal(actor.parent,actors)
  assert.equal(wings.parent,parent)
  assert.equal(target,previous)
  frame(arrivalTime-run.arrival.age)
  assert.equal(gate.visible,false)
  assert.equal(wings.visible,true)
})
