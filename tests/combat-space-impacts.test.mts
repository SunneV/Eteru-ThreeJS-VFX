import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {fleetImpacts} from '../src/combat/space/impactStrips.js'
import {deployments} from '../src/combat/space/plan.js'

const fleet={type:'space',tactic:'line',entry:'rift',attacker:'aureole',leftWing:['heron','solstice','meridian'],
  defender:'crucible',rightWing:['rivet','anvil','aerie'],response:'break',distance:46,salvos:2,
  weaponId:5040,fieldId:5017,returnFire:true,counterWeaponId:5036,counterFieldId:5026,screen:8,seed:731}
const layers=['Contact star','Pressure waves','Expanding fragments']
const whole=Object.assign(new T.Frustum(),{intersectsSphere:()=>true}),none=Object.assign(new T.Frustum(),{intersectsSphere:()=>false})

function checkStrip(batch,owners,seen){
  const g=batch.geometry,a=g.attributes
  const frames=batch.material.uniforms.impactView.value
  let row=0
  for(const mesh of owners){
    const u=mesh.material.uniforms
    if(!mesh.intersectsFrustum(whole)||u.since.value<0)continue
    for(let i=0;i<mesh.geometry.instanceCount;i++,row++){
      const slot=batch.name.endsWith('Contact star')?i:batch.name.endsWith('Pressure waves')?i>>1:i%u.count.value
      const pos=u.count.value>1?u.shockSites.value[slot]:u.epicentre.value
      const frame=a.sourceFrame.getX(row)
      seen.add(frame)
      if(i===0)assert.deepEqual(frames[frame].elements,mesh.matrixWorld.elements)
      assert.equal(a.sourceFrame.getY(row),u.count.value)
      assert.equal(a.siteClock.getX(row),Math.fround(pos.x))
      assert.equal(a.siteClock.getW(row),Math.fround(u.since.value))
      assert.equal(a.lightGain.getY(row),Math.fround(u.hue.value.g))
      assert.equal(a.darkDelay.getW(row),Math.fround(u.delay.value))
      assert.equal(a.lane.getZ(row),mesh.geometry.attributes.lane.getZ(i))
    }
  }
  assert.equal(g.instanceCount,row)
}

test('world and hull strikes retain each lane, camera frame and colour across seeks',t=>{
  const take=createSpaceCombat(fleet),root=take.group
  t.after(()=>take.dispose())
  const camera=new T.PerspectiveCamera(),seen=new Set()
  root.rotation.set(.03,-.27,.1)
  root.position.set(1,2,-3)
  const batches=layers.map(name=>root.getObjectByName('Fleet · '+name))
  const sources=layers.map(name=>{
    const list=[]
    root.traverse(m=>{if(m.name===name)list.push(m)})
    return list
  })
  function frame(n){
    take.update((n+.5)*take.duration/18)
    root.updateMatrixWorld()
    return batches.map((batch:RenderNode,i)=>{
      if(!batch.visible)return []
      Reflect.apply(batch.onBeforeRender,batch,[null,null,camera])
      const active=sources[i].filter(mesh=>{
        for(let o=mesh.parent;o!==root;o=o.parent)if(!o.visible)return false
        const u=mesh.material.uniforms
        return u.since.value<1.46+(u.count.value-1)*u.delay.value
      })
      const before=batch.intersectsFrustum(whole)
      assert.equal(batch.intersectsFrustum(none),false)
      assert.equal(batch.geometry.instanceCount,0)
      assert.equal(batch.intersectsFrustum(whole),before)
      checkStrip(batch,active,seen)
      const {data}=batch.geometry.attributes.lane
      return data.array.slice(0,batch.geometry.instanceCount*data.stride)
    })
  }
  const first=frame(11)
  assert.ok(first.every(buffer=>buffer.length>0))
  frame(14)
  frame(1)
  assert.deepEqual(frame(11),first)
  take.recolor(['#050515','#9caf74','#ffffe0'])
  assert.notDeepEqual(frame(11),first)
  assert.ok(seen.has(0)&&seen.size>2)
})

test('the three shared impact passes release their resources exactly once',()=>{
  const take=createSpaceCombat({...fleet,compact:true})
  const released=[]
  for(const name of layers){
    const mesh:RenderNode=take.group.getObjectByName('Fleet · '+name)
    assert.equal(mesh.material.blending,T.AdditiveBlending)
    assert.equal(mesh.material.forceSinglePass,true)
    for(const obj of [mesh.geometry,mesh.material])obj.addEventListener('dispose',()=>released.push(obj))
  }
  take.dispose()
  take.dispose()
  assert.equal(released.length,6)
  assert.equal(new Set(released).size,6)
})

test('a short duel keeps its original passes and a non-additive strip cannot enter the batch',t=>{
  const take=createSpaceCombat({...deployments.duel,salvos:1,returnFire:false})
  t.after(()=>take.dispose())
  const root=take.group
  assert.ok(take.ships.packets.length<4)
  assert.equal(root.getObjectByName('Fleet · Contact star'),undefined)
  const flash:RenderNode=root.getObjectByName('Contact star')
  const before=flash.visible
  flash.material.blending=T.NormalBlending
  assert.equal(fleetImpacts(root,take.ships.actors),null)
  assert.equal(flash.visible,before)
  assert.equal(root.getObjectByName('Fleet · Pressure waves'),undefined)
})
