import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {byId} from '../src/catalog/collection.js'
import {disposeTree} from '../src/engine/engine.js'
import {rainField,routeThroughWater} from '../src/reactions/conductionField.js'
import {conductionSolo} from '../src/reactions/conduction.js'
import {shoreSectors,waterWeight} from '../src/reactions/shoreMask.js'
import {shoreSolo} from '../src/reactions/shore.js'
import {createCombat} from '../src/combat/runtime.js'

function fight(t,input){
  const take=createCombat({seed:179,count:1,...input})
  t.after(()=>take.dispose())
  return take
}

test('charged rain follows connected cells only and the dry gap stops the branch',()=>{
  for(const seed of [0,518,1731,99177]){
    for(const mode of ['island','strip','split']){
      const mask=rainField(mode,seed)
      const route=routeThroughWater(mask)
      assert.deepEqual(route[0],[4,16])
      for(const [x,z] of route)assert.ok(mask[x+32*z]>=.5)
      if(mode==='split')assert.ok(route.every(([x])=>x<16))
      else assert.deepEqual(route.at(-1),[28,16])
      if(mode==='island')assert.ok(route.some(([x,z])=>Math.abs(x-16)<=1&&Math.abs(z-16)>3))
    }
    assert.deepEqual(routeThroughWater(rainField('dry',seed)),[])
  }
})

test('the rain leader has identical anchors in compact, rewinds and disposes its field',()=>{
  const results=[]
  for(const lod of [0,2]){
    const group=new T.Group(),r={...byId.get(518),lod,seed:518}
    const step=conductionSolo(group,r)
    const bolt:RenderNode=group.getObjectByName('Rain leader')
    const water:RenderNode=group.getObjectByName('Conductive waterline')
    assert.ok(water&&bolt)
    const field=water.material.uniforms.field.value
    let disposed=0
    field.addEventListener('dispose',()=>disposed++)
    step(r.duration*.36)
    const snapshot=()=>[bolt.visible,water.material.uniforms.age.value,water.material.uniforms.clock.value]
    const before=snapshot()
    assert.ok(bolt.visible)
    step(r.duration*.86)
    assert.ok(!bolt.visible)
    step(r.duration*.36)
    assert.deepEqual(snapshot(),before)
    const positions=bolt.geometry.getAttribute('position')
    results.push({path:positions.array.slice(0,41*6),vertices:positions.count,size:field.image.width})
    disposeTree(group)
    assert.equal(disposed,1)
  }
  assert.deepEqual(results[0].path,results[1].path)
  assert.ok(results[0].vertices>results[1].vertices)
  assert.ok(results[0].size>results[1].size)
})

test('chain lightning grounds only confirmed hits and never changes the damage plan',t=>{
  const config={type:'lightning',variant:'chain',enemies:4,defenses:['hit','ward','hit','evade']}
  const summary=take=>take.plan.events.map(e=>[e.contact,e.target,e.damage,e.absorbed,e.end.toArray()])
  const wet=fight(t,config)
  const dry=fight(t,{...config,wetPath:'dry'})
  const compact=fight(t,{...config,compact:true})
  const expected=summary(wet)
  for(const e of wet.plan.events){
    const find=take=>take.group.getObjectByName('Ground current '+e.id)
    assert.equal(!!find(dry),false)
    assert.equal(!!find(wet),e.damage>0)
    assert.equal(!!find(compact),e.damage>0)
    if(!e.damage)continue
    const site=find(wet)
    wet.update(e.contact+.12)
    assert.equal(site.visible,true)
    assert.equal(site.position.x,e.end.x)
    assert.equal(site.position.z,e.end.z)
    wet.update(0)
    assert.equal(site.visible,false)
  }
  for(const take of [wet,dry,compact])assert.deepEqual(summary(take),expected)
})

test('the coastline splits one impact, keeps complementary weights and has no dry curtain',()=>{
  for(const compact of [false,true]){
    const sectors=shoreSectors(0,compact)
    assert.equal(sectors.length,compact?4:16)
    assert.ok(sectors.every(s=>s.wet+s.dry===1))
    assert.ok(sectors.some(s=>s.wet===1)&&sectors.some(s=>s.dry===1))
    for(const shore of [-1,0,1]){
      const group=new T.Group()
      const r={...byId.get(4601),seed:4601,lod:compact?2:0,shore}
      const step=shoreSolo(group,r)
      const curtain:RenderNode=group.getObjectByName('Shore crown')
      const mist=group.getObjectByName('Salt spray and steam')
      assert.equal(!!curtain,shore>-1)
      assert.equal(!!mist,shore>-1&&!compact)
      if(curtain){
        const hit=r.duration*r.cine.hit
        step(hit+.32)
        assert.ok(curtain.visible)
        assert.equal(curtain.geometry.instanceCount,sectors.length)
        step(hit-.1)
        assert.ok(!curtain.visible)
      }
      disposeTree(group)
    }
  }
})

test('a comet cannot eject stones from open water or leave a shoreline contact under a dome',t=>{
  const config={type:'meteor',variant:'comet',enemies:3}
  for(const shore of [-1,0,1]){
    const take=fight(t,{...config,shore})
    const [e]=take.plan.events
    const sheet=take.group.getObjectByName('Shore crown')
    const chips:RenderNode=take.group.getObjectByName('Meteor fragments')
    const site=take.group.getObjectByName('Shoreline impact')
    take.update(e.strike+.22)
    assert.equal(!!sheet?.visible,shore>-1)
    if(site){
      assert.equal(site.position.x,e.landing.x)
      assert.equal(site.position.z,e.landing.z)
    }
    if(shore===1){
      assert.equal(chips.count,0)
      assert.equal(take.group.userData.craterCuts,undefined)
    }else{
      assert.ok(chips.count>0)
      const matrix=new T.Matrix4(),p=new T.Vector3()
      for(let i=0;i<chips.count;i++){
        chips.getMatrixAt(i,matrix)
        p.setFromMatrixPosition(matrix).sub(e.landing)
        const r=.77/Math.hypot(p.x,p.z)
        assert.ok(waterWeight(r*p.x,r*p.z,shore)<1)
      }
    }
    take.update(0)
    if(site)assert.ok(!site.visible)
  }
  const blocked=fight(t,{...config,protector:1,fortitude:30,shore:1})
  assert.ok(blocked.plan.events[0].groupWard)
  assert.equal(blocked.group.getObjectByName('Shoreline impact'),undefined)
})

test('successive comets use their own downrange directions after arbitrary seeks',t=>{
  const take=fight(t,{type:'meteor',variant:'comet',count:2,enemies:1})
  const water:RenderNode=take.group.getObjectByName('Shore crown')
  const [a,b]=take.plan.events
  for(const e of [b,a,b]){
    take.update(e.strike+.31)
    const axis=new T.Vector2(e.landing.x-e.origin.x,e.landing.z-e.origin.z).normalize()
    assert.ok(axis.distanceTo(water.material.uniforms.momentum.value)<1e-6)
  }
})
