import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import * as T from 'three'
import {effects,byId} from '../src/catalog/collection.js'
import {motionAt,createDirector,strike} from '../src/engine/director.js'
import {sampleTime} from '../src/engine/clock.js'
import {createVFX} from '../src/engine/engine.js'

test('animation sampling is independent of display refresh',()=>{
  assert.equal(sampleTime({cadence:'12',hz:144},.124),1/12)
  assert.equal(sampleTime({cadence:'native',style:'toon'},.124),.124)
  assert.equal(sampleTime({cadence:'auto',style:'toon'},.124),1/15)
  assert.equal(sampleTime({cadence:'auto',style:'cinematic'},.124),.124)
})
test('camera follows the impact time without accumulating drift',()=>{
  const s={...byId.get(1209),seed:1209,shot:'auto',shake:.7,smoothing:.6,travel:.8}
  const age=s.duration*strike(s)+.05
  const pose=motionAt(s,age)
  assert.ok(pose.hit>0&&pose.zoom>0)
  assert.equal(motionAt({...s,shake:0},age).hit,0)
  assert.equal(motionAt({...s,shot:'fixed'},age).zoom,1)
  assert.deepEqual(pose,motionAt(s,age))
  const cam=new T.PerspectiveCamera(),target=new T.Vector3(0,2.68,0)
  cam.position.set(1,4,13);cam.lookAt(target)
  const position=cam.position.clone(),quaternion=cam.quaternion.clone()
  const direct=createDirector(cam)
  assert.throws(()=>direct(s,age,target,()=>{assert.ok(position.distanceTo(cam.position)>.02);throw Error('interrupted')}),/interrupted/)
  assert.deepEqual(cam.position,position)
  assert.deepEqual(cam.quaternion.toArray(),quaternion.toArray())
})
test('all 40 barriers have a rigid shell with animated light and an explicit still mode',()=>{
  for(const s of effects.filter(e=>e.kind==='bastion')){
    const cfg={...s,rate:1,height:0,scale:1,density:1,style:'cinematic',seed:s.id,shot:'auto',wind:18,gusts:.8,direction:80}
    const fx=createVFX({...cfg,shieldMode:'still'})
    function sample(t){
      fx.update(t,[18,-14])
      const result=[]
      fx.group.updateMatrixWorld()
      fx.group.traverse((o:RenderNode)=>{
        if(o.material)result.push(o.matrixWorld.toArray(),JSON.stringify(o.material.uniforms))
      })
      return result
    }
    assert.deepEqual(sample(.1),sample(3.21))
    assert.deepEqual(motionAt(cfg,.7),motionAt(cfg,2.1))
    fx.dispose()
    const animated=createVFX(cfg)
    function shell(t){
      animated.update(t,[18,-14])
      let shell
      animated.group.traverse((o:RenderNode)=>{if(!shell&&o.geometry)shell=o})
      return {points:shell.geometry.attributes.position.array.slice(),light:shell.material.uniforms.clock.value}
    }
    const a=shell(.45),b=shell(2.28)
    assert.deepEqual(a.points,b.points)
    assert.notEqual(a.light,b.light)
    animated.dispose()
    const active=createVFX({...cfg,shieldMode:'impact'})
    active.update(cfg.duration*.6)
    let hit
    active.group.traverse((o:RenderNode)=>{if(o.material)hit=o.material.uniforms.hit.value})
    assert.ok(hit>0)
    active.dispose()
  }
})
test('legacy hex shields keep their original orientation during gusts',()=>{
  const preset=byId.get(802)
  assert.equal(preset.shieldMode,'impact')
  const s={...preset,shieldMode:'still'}
  const fx=createVFX({...s,seed:802,style:'cinematic',height:0,density:1,scale:1,rate:1,turbulence:1})
  const sample=(t,w)=>{
    fx.update(t,w)
    fx.group.updateMatrixWorld()
    const pose=[]
    fx.group.traverse((o:RenderNode)=>pose.push(o.matrixWorld.toArray(),o.material?.uniforms?.tm?.value))
    return pose
  }
  assert.deepEqual(sample(.1,[0,0]),sample(2.49,[15,15]))
  fx.dispose()
})
