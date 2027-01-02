import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {createCombat} from '../src/combat/runtime.js'
import {meteorPoint,meteorRadius} from '../src/combat/meteor.js'

for(const variant of ['fall','comet','cataclysm']){
  test('meteor '+variant+' follows its sampled trajectory and rewinds without accumulating drift',t=>{
    const take=createCombat({type:'meteor',variant,count:1,seed:55,enemies:4})
    t.after(()=>take.dispose())
    const [e]=take.plan.events
    const [beat]=take.plan.beats
    const root=take.group.getObjectByName('Meteor invocation')
    const body:RenderNode=root.getObjectByName('Spell mass')
    const debris:RenderNode=root.getObjectByName('Meteor fragments')
    const point=time=>meteorPoint(e,time,new T.Vector3())
    const dt=e.strike-e.launch
    assert.deepEqual(point(e.launch).toArray(),e.origin.toArray())
    assert.ok(point(e.strike).distanceTo(e.landing)<1e-6)
    assert.ok(point(e.launch+dt*.5).y>(e.origin.y+e.landing.y)*.5)
    assert.equal(body.geometry.instanceCount,variant==='cataclysm'?7:1)
    take.update((beat.ready+beat.release)/2)
    // The caster is at work, then the sky opens before anything comes out of it.
    assert.ok(take.group.getObjectByName('Spell charge').visible)
    take.update(e.launch-.1)
    assert.ok(root.getObjectByName('Gate in the sky').visible)
    const sample=time=>{
      take.update(time)
      const u=body.material.uniforms
      const center=new T.Vector3().copy(u.uHead.value[0])
      assert.ok(center.distanceTo(point(time))<1e-6)
      assert.ok(root.getObjectByName('Meteor wake').visible)
      assert.ok(debris.count>0)
      return [u.uHead.value.map(v=>v.toArray()),debris.instanceMatrix.array.slice(0,debris.count*16)]
    }
    const before=sample(e.launch+dt*.7)
    take.update(e.strike+.22)
    assert.ok(debris.count>32)
    take.update(take.duration)
    assert.equal(root.visible,false)
    assert.deepEqual(sample(e.launch+dt*.7),before)
  })
}

test('the meteor stops above an intact dome and never descends toward the defenders after impact',t=>{
  const take=createCombat({type:'meteor',variant:'cataclysm',enemies:4,protector:1,fortitude:12})
  t.after(()=>take.dispose())
  const [e]=take.plan.events,field=take.plan.groupWard
  assert.ok(e.groupWard)
  assert.ok(Math.abs(e.landing.distanceTo(field.center)-field.radius)<1e-6)
  const center=meteorPoint(e,e.strike,new T.Vector3())
  assert.ok(center.y-e.landing.y>=meteorRadius(e))
  assert.ok(center.distanceTo(meteorPoint(e,e.strike+.5,new T.Vector3()))<1e-6)
  take.update(e.strike)
  const head=(take.group.getObjectByName('Spell mass') as RenderNode).material.uniforms.uHead.value[0]
  assert.ok(new T.Vector3().copy(head).distanceTo(center)<1e-6)
})
