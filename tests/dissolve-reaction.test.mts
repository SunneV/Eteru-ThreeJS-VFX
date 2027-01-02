import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCombat} from '../src/combat/runtime.js'
import {createActor} from '../src/actors/rig.js'
import {disposeTree} from '../src/engine/engine.js'
import {dissolveSolo} from '../src/reactions/dissolve.js'
import {bakeCut,sampleSurface} from '../src/reactions/dissolveSurface.js'

function uniforms(mesh){
  const shader={...T.ShaderLib.toon,uniforms:{} as Record<string,import('three').IUniform>}
  mesh.material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/cutGap<0/)
  return shader.uniforms
}

test('disintegration clips every part of the rig and keeps the same surface points in Compact',t=>{
  const sample=lod=>{
    const group=new T.Group()
    const update=dissolveSolo(group,{duration:2.4,seed:977,lod,colors:['#ffd271']})
    t.after(()=>disposeTree(group))
    const rig=group.getObjectByName('Dissolve subject')
    const flakes:RenderNode=group.getObjectByName('Surface flakes')
    const mask=uniforms(rig.getObjectByName('dummy_torso'))
    for(const name of ['dummy_torso_ink','dummy_head','eye_L_glow','dummy_hand_R','dummy_physics_cape','weapon_katana']){
      const part=rig.getObjectByName(name)
      let checked=0
      part.traverse((o:RenderNode)=>{
        if(!o.isMesh)return
        assert.equal(uniforms(o).uCutPlane,mask.uCutPlane)
        checked++
      })
      assert.ok(checked,name)
    }
    update(.26*2.4)
    assert.equal(rig.visible,true)
    assert.equal(flakes.visible,true)
    const plane=mask.uCutPlane.value.clone()
    assert.ok(plane.length()>0)
    update(.5*2.4)
    assert.equal(rig.visible,false)
    assert.equal(flakes.visible,true)
    assert.equal(Boolean(group.getObjectByName('Portal threads')),lod<2)
    update(.95*2.4)
    assert.equal(rig.visible,true)
    assert.equal(flakes.visible,false)
    update(.26*2.4)
    assert.deepEqual(mask.uCutPlane.value,plane)
    return flakes.geometry.attributes.anchor
  }
  const full=sample(0),reduced=sample(2)
  assert.equal(full.count,2*384)
  assert.equal(reduced.count,2*64)
  for(const s of [0,1]){
    const f=s*384*4,c=s*64*4
    assert.deepEqual(full.array.slice(f,f+64*4),reduced.array.slice(c,c+64*4))
  }
})

test('baked launch positions follow the moving triangle at detachment and never cross the portal gap',t=>{
  const rig=createActor({rig:{weapon:'katana',style:'mage',cloak:true}})
  t.after(()=>rig.dispose())
  const pose=u=>{
    rig.update(u*2,2)
    rig.group.position.x=u<.5?-4+u:4+u
    rig.group.updateMatrixWorld(true)
  }
  pose(.28)
  const samples=sampleSurface(rig.group,64,977)
  const {anchors}=bakeCut(rig,samples,64,pose)
  for(const [mesh,points] of samples){
    const {i,a,b,c,u,v,w}=points[0]
    for(const side of [0,1]){
      const index=(i+side*64)*4,time=anchors[index+3]
      assert.ok(side?time>=.58&&time<=.86:time>=.14&&time<=.42)
      pose(time)
      const point=k=>new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,k)
      const source=point(a).multiplyScalar(u).addScaledVector(point(b),v).addScaledVector(point(c),w)
        .applyMatrix4(mesh.matrixWorld)
      assert.ok(source.distanceTo(new T.Vector3().fromArray(anchors,index))<.035,mesh.name)
    }
  }
})

test('teleport and blink hide the complete rig between cuts without scaling it or perturbing impacts',t=>{
  for(const [type,motion] of [['slash','teleport'],['beam','blink'],['bow','teleport']]){
    const setup={type,motion,enemies:2,count:2,seed:17}
    const take=createCombat(setup)
    const compact=createCombat({...setup,compact:true})
    t.after(()=>{take.dispose();compact.dispose()})
    const hero=take.cast.hero.rig.group
    const torso=uniforms(hero.getObjectByName('dummy_torso'))
    const other=take.cast.opponents[0].torso
    assert.equal(other.material.onBeforeCompile,T.Material.prototype.onBeforeCompile)
    assert.deepEqual(take.plan.events.map(e=>[e.contact,e.end,e.damage]),compact.plan.events.map(e=>[e.contact,e.end,e.damage]))
    const frames=take.plan.beats.map(b=>b.start+.31*(b.ready-b.start))
    const read=time=>{
      take.update(time)
      const flakes:RenderNode=take.group.getObjectByName('Surface flakes')
      return [torso.uCutPlane.value.toArray(),...flakes.geometry.attributes.anchor.array]
    }
    const before=read(frames[0])
    assert.notDeepEqual(read(frames[1]),before)
    for(const b of take.plan.beats){
      take.update(b.start+.5*(b.ready-b.start))
      assert.equal(hero.visible,false)
      assert.equal(hero.scale.x,1)
      take.update(b.release)
      assert.equal(hero.visible,true)
      assert.equal(take.group.getObjectByName('Surface flakes').visible,false)
    }
    assert.deepEqual(read(frames[0]),before)
  }
})
