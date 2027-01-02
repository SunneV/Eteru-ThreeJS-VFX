import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ACTOR_WEAPONS,buildWeaponMesh} from '../src/actors/weapons.js'
import {disposeTree} from '../src/core/dispose.js'
import {bladeCatalog,bladeContacts,playBlade,tracksCatalog} from '../src/effects/collections/catalog.js'
import {tracks} from '../src/effects/collections/tracks.js'

test('blade contacts are stable across ID and variant queries even after editing a previous result',()=>{
  let total=0
  for(const {id,variant} of bladeCatalog()){
    const first=bladeContacts({id})
    const expected=structuredClone(first)
    const second=bladeContacts({variant})
    assert.deepEqual(second,expected,'variant '+variant)
    first[0].at=-1
    second[0].power=-2
    second.push({at:0})
    assert.deepEqual(bladeContacts({id}),expected,'edited results for '+id)
    total+=expected.length
  }
  assert.equal(total,688)
})

test('catalog playback preserves positional callbacks including omitted stroke options',()=>{
  const rounds=[],slashes=[],traces=[]
  const tools={
    hit(){},
    round(...args){rounds.push(args)},
    slash(...args){slashes.push(args)},
    quad:(a,b,c)=>u=>a.map((v,i)=>v*(1-u)**2+2*u*(1-u)*b[i]+u*u*c[i]),
    trace(...args){traces.push(args)}
  }
  for(const family of [1,2,19,25,27])playBlade(family,tools)
  assert.deepEqual(rounds[0],[.043,.236,-1.67,1.67,2.52,-.72,2.89,.36])
  assert.deepEqual(slashes,[[.025,.107,-1.2,-.53,0,.117,.18],[.469,.092,2.46,.14,.13,.31]])
  assert.equal(traces.length,14)
  assert.equal(traces[0].length,4)
  assert.deepEqual(traces[0][3](0),[-1.52,2.26-1.96,0])
  assert.deepEqual(traces[2].slice(4),[0,.206])
  assert.deepEqual(traces[2][3](0),[2.65,2.4,0])
})

test('disposing a print leaves the other surface of its footprint usable',()=>{
  const [a,b]=tracksCatalog()
  const left=new T.Group(),right=new T.Group()
  const config={style:'cinematic',quality:'auto',lod:2,seed:1234}
  tracks(left,{...a,...config})
  const update=tracks(right,{...b,...config})
  const mapOf=group=>group.children[0].material.uniforms.maskMap.value
  const x=mapOf(left),y=mapOf(right)
  assert.notEqual(x,y)
  assert.deepEqual(x.image.data,y.image.data)
  let disposedLeft=0,disposedRight=0
  x.addEventListener('dispose',()=>disposedLeft++)
  y.addEventListener('dispose',()=>disposedRight++)
  disposeTree(left)
  assert.deepEqual([disposedLeft,disposedRight],[1,0])
  update(.43,.19,-.37)
  const {clock,wind}=(right.children[0] as RenderNode).material.uniforms
  assert.equal(clock.value,.43)
  assert.deepEqual(wind.value.toArray(),[.19,-.37])
  disposeTree(right)
  assert.deepEqual([disposedLeft,disposedRight],[1,1])
})

function materialsOf(group){
  const materials=new Set<import('three').Material>()
  group.traverse(o=>{if(o.material)materials.add(o.material)})
  return materials
}

test('weapon finishes are local to an actor and shared materials are released exactly once',()=>{
  for(const name of ACTOR_WEAPONS){
    const first=buildWeaponMesh(name),second=buildWeaponMesh(name)
    const a=materialsOf(first.group),b=materialsOf(second.group)
    assert.equal(a.size,b.size,name)
    assert.equal(a.size===0,name==='none',name)
    const releases=new Map()
    for(const material of a){
      assert.ok(!b.has(material),name)
      releases.set(material,0)
      material.addEventListener('dispose',()=>releases.set(material,releases.get(material)+1))
    }
    let otherReleases=0
    for(const material of b)material.addEventListener('dispose',()=>otherReleases++)
    disposeTree(first.group)
    assert.equal(otherReleases,0,name)
    for(const count of releases.values())assert.equal(count,1,name)
    disposeTree(second.group)
    assert.equal(otherReleases,b.size,name)
  }
})

test('the violet staff keeps its extra fittings for all supported color representations',()=>{
  const counts=[]
  for(const highlight of ['#c070ff',0xc070ff,new T.Color(0xc070ff),'rgb(192,112,255)','#78f0ff']){
    const {group,sockets}=buildWeaponMesh('crystal_staff',['#131020','#34394a',highlight])
    counts.push(group.children.length)
    assert.deepEqual(group.getObjectByName('staff_orb_mesh').position.toArray(),sockets.staff_orb.position.toArray())
    disposeTree(group)
  }
  for(const count of counts.slice(0,4))assert.equal(count,counts[4]+2)
})
