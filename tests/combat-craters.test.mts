import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCombat} from '../src/combat/runtime.js'
import {makeFloor} from '../src/engine/soundstage.js'
import {disposeTree} from '../src/engine/engine.js'

function fixture(t,input){
  const result=createCombat({type:'wave',power:'heavy',count:1,enemies:1,seed:731,...input})
  t.after(()=>result.dispose())
  return result
}

test('only heavy unguarded hits can cut the studio floor',t=>{
  for(const input of [{power:'normal'},{defenses:['guard']},{defenses:['ward']},{defenses:['evade']}]){
    const combat=fixture(t,input)
    combat.update(combat.plan.events[0].contact+.23)
    assert.equal(combat.group.getObjectByName('Impact terrain'),undefined)
    assert.equal(combat.group.userData.craterCuts,undefined)
  }
})

test('a floor opening sits under the actual contact with a recessed centre and broken lip',t=>{
  const combat=fixture(t,{type:'slash',colors:['#391a0b','#de4401','#ff850c','#ffffef']})
  const floor=makeFloor(new T.PointLight())
  t.after(()=>disposeTree(floor))
  const {end,contact}=combat.plan.events[0]
  const cuts=combat.group.userData.craterCuts
  const basin:RenderNode=combat.group.getObjectByName('Fractured basin')
  const fault:RenderNode=combat.group.getObjectByName('Radiating fractures')
  const radius=t=>{
    combat.update(contact+t)
    floor.userData.update('studio',contact+t,cuts)
    return Math.sqrt(floor.material.uniforms.craterCuts.value[0].z)
  }
  assert.equal(radius(-.01),0)
  const small=radius(.055),early=fault.material.uniforms.reach.value
  assert.ok(small>0)
  const size=radius(.52)
  assert.ok(size>small)
  assert.ok(fault.material.uniforms.reach.value>early)
  assert.equal(fault.material.uniforms.tint.value.getHexString(),'de4401')
  assert.equal(cuts[0].x,end.x)
  assert.equal(cuts[0].y,end.z)
  const v=new T.Vector3(),attr=basin.geometry.attributes.position
  let low=Infinity,high=-Infinity
  for(let i=0;i<attr.count;i++){
    basin.localToWorld(v.fromBufferAttribute(attr,i))
    low=Math.min(low,v.y);high=Math.max(high,v.y)
  }
  assert.ok(low<floor.position.y-.28)
  assert.ok(high>floor.position.y+.09)
  // Every ray through the hole hits real terrain, including its outer seam.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  for(let i=0;i<48;i++){
    const angle=i*2*Math.PI/48
    for(const ratio of [.1,.56,.999]){
      ray.ray.origin.set(end.x+Math.sin(angle)*size*ratio,2,end.z+Math.cos(angle)*size*ratio)
      const hit=ray.intersectObject(basin,false)[0]
      assert.ok(hit,'missing crater geometry')
      if(ratio>.99)assert.ok(hit.point.y>=floor.position.y,'rim fails to cover the opening')
    }
  }
  floor.userData.update('studio',0)
  assert.equal(floor.material.uniforms.craterCount.value,0,'regular studio must have no residual cuts')
})

test('a full 6 x 24 volley pools stones and deepens four persistent, seekable basins',t=>{
  const combat=fixture(t,{type:'volley',aim:'cycle',shots:24,count:6,enemies:4,force:180})
  const {group,plan}=combat
  const cuts=group.userData.craterCuts
  assert.equal(plan.events.length,144)
  assert.equal(cuts.length,4)
  const rocks:RenderNode=group.getObjectByName('Ejected basalt')
  const shadows=group.getObjectByName('Basalt contact shadows')
  const root=group.getObjectByName('Impact terrain')
  let draws=0
  root.traverse((node:RenderNode)=>{if(node.isMesh)draws++})
  assert.ok(draws<=10)
  assert.ok(rocks.instanceMatrix.count<300,'pool should depend on overlaps, not all shots')
  function snapshot(at){
    combat.update(at)
    assert.equal(rocks.count,shadows.count)
    assert.ok(rocks.count<=rocks.instanceMatrix.count)
    return {cuts:cuts.map(v=>v.toArray()),count:rocks.count,rocks:rocks.instanceMatrix.array.slice(0,16*rocks.count)}
  }
  const firstHit=plan.events[0].contact
  const early=snapshot(firstHit+.24)
  const late=snapshot(plan.events.at(-1).contact+.27)
  assert.ok(late.cuts[0][2]>early.cuts[0][2])
  assert.ok(late.cuts.every(a=>a[2]>0))
  assert.ok(late.rocks.every(Number.isFinite))
  const before=snapshot(firstHit-.01)
  assert.ok(before.cuts.every(a=>a[2]===0))
  assert.equal(before.count,0)
  assert.equal(root.visible,false)
  assert.deepEqual(snapshot(firstHit+.24),early)
  assert.deepEqual(snapshot(plan.events.at(-1).contact+.27),late)
})

test('a stone leaves the impact radially under gravity while a neighbouring ward stays intact',t=>{
  const combat=fixture(t,{type:'orb',count:2,enemies:2,defenses:['ward','hit']})
  const {group,plan}=combat
  const [blocked,strike]=plan.events
  const cuts=group.userData.craterCuts
  assert.equal(cuts.length,1)
  combat.update(blocked.contact+.3)
  assert.equal(cuts[0].z,0)
  const rocks:RenderNode=group.getObjectByName('Ejected basalt')
  const point=dt=>{
    combat.update(strike.contact+dt)
    const matrix=new T.Matrix4()
    rocks.getMatrixAt(0,matrix)
    return new T.Vector3().setFromMatrixPosition(matrix)
  }
  const a=point(.08),b=point(.12),c=point(.16)
  const radial=p=>Math.hypot(p.x-strike.end.x,p.z-strike.end.z)
  assert.ok(radial(a)<radial(b)&&radial(b)<radial(c))
  assert.ok(b.y>a.y)
  assert.ok(Math.abs((c.y-2*b.y+a.y)/.04**2+11.4)<.001)
})
