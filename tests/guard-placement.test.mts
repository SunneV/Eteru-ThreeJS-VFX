import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {actionPlan} from '../src/api/actions.js'
import {createActionPreview} from '../src/actors/preview.js'
import {createActor} from '../src/actors/rig.js'
import {createVFX} from '../src/engine/engine.js'

function visitVertices(node,check){
  const point=new T.Vector3()
  node.traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.name.includes('shadow'))return
    const pos=mesh.geometry.attributes.position
    for(let i=0;i<pos.count;i++)check(point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld))
  })
}
function setup(t,id,overrides={}){
  const s={...defaultState(id),quality:'high',style:'cinematic',lod:0,...overrides}
  const binding=actionPlan(s,'auto')
  const preview=createActionPreview(binding,s)
  const fx=createVFX(s),light=new T.PointLight()
  t.after(()=>{preview.dispose();fx.dispose()})
  function step(phase){
    light.intensity=10
    fx.update(phase*s.duration)
    preview.update(phase,fx,light)
    fx.group.updateMatrixWorld(true)
    preview.group.updateMatrixWorld(true)
  }
  return {s,binding,preview,actor:preview.actor,fx,light,step}
}

test('wall, disc and curved shield keep every caster vertex on the defended side',t=>{
  for(const [id,rear] of [[4501,-.18],[4503,-.18],[4528,-1.08],[804,0],[824,-1.37]]){
    const {actor,s,step,fx,light}=setup(t,id,{scale:1.35,girth:1.18,height:.33})
    for(const phase of [.42,.91,.08,.42]){
      step(phase)
      let front=-Infinity
      visitVertices(actor.group,p=>{front=Math.max(front,p.z)})
      assert.ok(front<rear*s.scale*s.size*s.girth,'clearance for '+id+' at '+phase)
      assert.deepEqual(fx.group.position.toArray(),[0,0,0],'the hand cannot drag a world-space shield')
      assert.ok(light.position.distanceTo(new T.Vector3().fromArray(actor.getSocket('head')))>s.scale)
    }
  }
})

test('tiny domes contain the staff and the narrowest shell keeps hands clear through a seek',t=>{
  for(const [id,overrides] of [[4761,{size:.45,stretch:.7,girth:.85}],[4514,{}],[4526,{}]] as const){
    const s={...defaultState(id),...overrides}
    const actor=createActor(actionPlan(s,'auto'))
    t.after(()=>actor.dispose())
    for(const p of [.36,.78,.9,0,.1,.36]){
      actor.update(p,1)
      actor.group.updateMatrixWorld(true)
      let margin=Infinity
      visitVertices(actor.group,v=>{
        const x=v.x/(s.size*s.girth),z=v.z/(s.size*s.girth),y=v.y/(s.size*s.stretch)
        if(id===4761)margin=Math.min(margin,3.62-Math.hypot(x,y-.105,z))
        else{
          // Test the inner engraving, slightly smaller than the outer shell.
          const h=(y-2.71)/.972+2.71
          const radius=id===4514?.82+1.86*((h-.14)/5.1*2-1)**2:.72+2.99*(Math.asin((h-.07)/4.36)/2.12)**3
          margin=Math.min(margin,radius-Math.hypot(x/.972,z/.935))
        }
      })
      assert.ok(margin>0,id+' margin '+margin+' at '+p)
    }
  }
})

test('guard glass tests opaque depth without writing depth into the transparent gaps',t=>{
  const {s,step,fx}=setup(t,4502)
  const skin:RenderNode=fx.group.getObjectByName('Rigid contact surface')
  const inlay=fx.group.getObjectByName('Subsurface inlay')
  const solo=skin.material.blending
  step(.42)
  assert.ok(inlay.renderOrder<skin.renderOrder)
  assert.equal(skin.material.depthWrite,false)
  assert.equal(skin.material.depthTest,true)
  assert.equal(skin.material.blending,T.NormalBlending)
  fx.update(s.duration*.4)
  assert.equal(skin.material.blending,solo,'a solo render must restore its original look')
})

test('a parry faces forward, clears the head and registers the effect on the shield boss',t=>{
  const {s,actor,step,fx}=setup(t,317)
  const shield=actor.group.getObjectByName('weapon_shield')
  for(const phase of [.28,.47,.03,.91,.28]){
    step(phase)
    const head=new T.Vector3().fromArray(actor.getSocket('head'))
    const normal=new T.Vector3(0,0,1).transformDirection(shield.matrixWorld)
    assert.ok(normal.z>.9)
    const boss=shield.localToWorld(new T.Vector3(0,.04,.1625))
    const core=fx.group.children[0].localToWorld(new T.Vector3(0,1.94,0))
    assert.ok(boss.distanceTo(core)<1e-6,'ring follows the raised boss')
    let clearance=Infinity
    visitVertices(shield,p=>{clearance=Math.min(clearance,p.distanceTo(head))})
    assert.ok(clearance>.24*s.scale)
  }
})
