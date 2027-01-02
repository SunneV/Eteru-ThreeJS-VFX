import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {byId} from '../src/catalog/collection.js'
import {createCombat} from '../src/combat/runtime.js'
import {disposeTree} from '../src/engine/engine.js'
import {frostSolo} from '../src/reactions/frost.js'
import {cutsSolo,bladeScar,crossing} from '../src/reactions/cuts.js'

const base={count:3,seed:179,enemies:1,defenses:['shatter']}
const combo={...base,type:'slash',variant:'chain',motion:'dash',skin:'eclipse'}
const ice={...base,type:'wave',variant:'direct',skin:'ice'}

test('cuts follow the swept blade in receiver space and converge at the surface crossing',()=>{
  const path=Array.from({length:37},(_,i)=>({
    base:new T.Vector3((i-18)/20,0,-1),
    tip:new T.Vector3((i-18)/20,0,1)
  }))
  const beat={path,cutStart:0,cutEnd:1,tilt:0}
  const hit={event:{contact:.5},rotation:new T.Quaternion(),point:new T.Vector3(),uv:new T.Vector2()}
  const horizontal=bladeScar(beat,hit,1)
  assert.ok(horizontal.direction.distanceTo(new T.Vector2(1,0))<1e-6)
  hit.rotation.setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2)
  const vertical=bladeScar(beat,hit,1)
  assert.ok(vertical.direction.distanceTo(new T.Vector2(0,-1))<1e-6)
  horizontal.centre.set(0,.1)
  vertical.centre.set(.2,0)
  assert.ok(crossing(horizontal,vertical,.5).distanceTo(new T.Vector2(.2,.1))<1e-6)
  assert.deepEqual(crossing(horizontal,vertical,.05),vertical.centre)
})

test('shatter keeps two distinct scars on the original moving panel through a seek',()=>{
  const take=createCombat(combo)
  try{
    const panel=take.group.getObjectByName('Barrier pane')
    const guard:RenderNode=take.group.getObjectByName('Etched guard')
    const [first,second,third]=take.plan.events
    const u=guard.material.uniforms
    take.update(first.contact+.12)
    assert.equal(guard.visible,true)
    assert.ok(u.priorAge.value<0)
    const initial=u.lineA.value.clone()
    take.update(second.contact+.04)
    assert.deepEqual(u.lineB.value,initial)
    assert.ok(!u.lineA.value.equals(initial))
    const spark=take.group.getObjectByName('Tangential parry sparks')
    const point=spark.position.clone()
    take.update(third.contact)
    assert.equal(guard.visible,false)
    assert.ok(third.damage>0)
    take.update(first.contact-.01)
    assert.equal(guard.visible,false)
    assert.equal(spark.visible,false)
    take.update(second.contact+.04)
    assert.deepEqual(spark.position,point)
    assert.deepEqual(u.lineB.value,initial)
    assert.equal(first.damage+second.damage,0)
  }finally{take.dispose()}
})

test('ice chips appear only on confirmed breaks of a previously frozen receiver',()=>{
  for(const settings of [ice as typeof ice & {protector?:number},{...ice,protector:1,fortitude:2,shell:'tide'}]){
    const take=createCombat(settings)
    try{
      const films=take.group.children.filter(o=>o.name==='Frost contact')
      const film=films.find((o:RenderNode)=>!!o.material.uniforms.sphere.value===!!settings.protector)
      const chips=take.group.getObjectByName('Broken rime')
      const [a,b]=take.plan.events
      take.update(a.contact-.1)
      assert.equal(film.visible,false)
      take.update(a.contact+.2)
      assert.equal(film.visible,true)
      assert.equal(films.filter(o=>o.visible).length,1)
      assert.equal(chips.visible,false)
      assert.ok(film.position.distanceTo(a.end)<.11)
      const delay=settings.protector?
        Math.max(0,a.end.distanceTo(b.end)/take.plan.groupWard.radius-.22)/3.48*(take.plan.config.fractureMs/1000):0
      if(delay>0){
        take.update(b.contact+delay*.5)
        assert.equal(chips.visible,false)
        assert.equal(film.visible,true)
      }
      take.update(b.contact+delay+.17)
      assert.equal(chips.visible,true)
      assert.equal(film.visible,false)
      take.update(a.contact+.3)
      assert.equal(chips.visible,false)
      assert.equal(film.visible,true)
    }finally{take.dispose()}
  }
  for(const variant of [{...ice,defenses:['ward']},{...ice,power:'heavy'}]){
    const take=createCombat(variant)
    try{assert.equal(take.group.getObjectByName('Broken rime'),undefined)}finally{take.dispose()}
  }
})

test('a second impact elsewhere on the dome leaves the first frozen patch in place',()=>{
  const take=createCombat({...ice,seed:731,protector:1,fortitude:4,count:4,enemies:3,shell:'tide'})
  try{
    const patches=take.group.children.filter(o=>o.name==='Frost contact')
    const [first,second]=take.plan.events
    take.update(second.contact+.24)
    assert.ok(patches.some(p=>p.visible&&p.position.distanceTo(first.end)<1e-5))
    assert.ok(patches.some(p=>p.visible&&p.position.distanceTo(second.end)<1e-5))
    take.update(first.contact+.24)
    assert.equal(patches.filter(p=>p.visible).length,1)
  }finally{take.dispose()}
})

test('missed attacks and bare targets never allocate receiver effects',()=>{
  for(const variant of [combo,ice]){
    const take=createCombat({...variant,enemies:2,defenses:['evade','hit']})
    try{
      for(const name of ['Frost contact','Broken rime','Etched guard','Tangential parry sparks'])
        assert.equal(take.group.getObjectByName(name),undefined)
    }finally{take.dispose()}
  }
})

test('compact preserves collisions and cut direction while reducing chips and sparks',()=>{
  for(const [settings,label] of [[combo,'Tangential parry sparks'],[ice,'Broken rime']] as const){
    const full=createCombat(settings),low=createCombat({...settings,compact:true})
    try{
      const contacts=take=>take.plan.events.map(e=>[e.contact,e.end.toArray(),e.damage,e.absorbed])
      assert.deepEqual(contacts(full),contacts(low))
      const [a,b]=[full,low].map(take=>{
        take.update(take.plan.events[1].contact+.07)
        return take.group.getObjectByName(label)
      })
      assert.ok((a as RenderNode).geometry.instanceCount>(b as RenderNode).geometry.instanceCount)
      assert.deepEqual(a.position,b.position)
      assert.deepEqual((a as RenderNode).material.uniforms.direction?.value,(b as RenderNode).material.uniforms.direction?.value)
    }finally{full.dispose();low.dispose()}
  }
})

test('solo profiles seek absolutely, preserve controls and dispose the added geometry',()=>{
  for(const compact of [false,true]){
    const group=new T.Group()
    const wave=frostSolo(group,{...byId.get(476),seed:127,lod:compact?2:0,freezeAt:.63,freezeX:.73})
    const cut=cutsSolo(group,{...byId.get(317),seed:135,lod:compact?2:0,guardSurface:'steel'})
    const crest:RenderNode=group.getObjectByName('Frozen crest')
    const parry:RenderNode=group.getObjectByName('Etched guard')
    const u=crest.material.uniforms
    wave(2);cut(1.75)
    assert.equal(u.start.value,.63)
    assert.equal(u.origin.value,.73)
    assert.equal(parry.material.uniforms.steel.value,1)
    const first=[u.t.value,parry.material.uniforms.age.value]
    wave(1);cut(.1)
    assert.equal(parry.visible,false)
    wave(2);cut(1.75)
    assert.deepEqual([u.t.value,parry.material.uniforms.age.value],first)
    const resources=new Set()
    group.traverse((o:RenderNode)=>{if(o.isMesh)for(const resource of [o.geometry,o.material]){
      resources.add(resource)
      resource.addEventListener('dispose',()=>resources.delete(resource))
    }})
    disposeTree(group)
    assert.equal(resources.size,0)
  }
})
