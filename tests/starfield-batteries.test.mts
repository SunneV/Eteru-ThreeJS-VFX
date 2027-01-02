import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {createBatteries,fireArcs} from '../src/starfield/batteries.js'
import {sockets,stations} from '../src/starfield/sockets.js'
import {firingMount,wrap} from '../src/starfield/tactics.js'

const weapons=['beam','rail','ion','torpedo','pulse']
const loadout=(key,repeat=false)=>stations(key).map((row,i)=>{
  const type=repeat?'pulse':row.broadside?'broadside':weapons[i]
  return {...row,key:type,id:repeat&&i?'pulse:'+i:type}
})

function clearance(position,point){
  const tri=new T.Triangle(),near=new T.Vector3()
  let d=Infinity
  for(let i=0;i<position.count;i+=3){
    tri.a.fromBufferAttribute(position,i)
    tri.b.fromBufferAttribute(position,i+1)
    tri.c.fromBufferAttribute(position,i+2)
    tri.closestPointToPoint(point,near)
    d=Math.min(d,near.distanceTo(point))
  }
  return d
}

test('every hardpoint, including empty and paired slots, touches its real hull at both detail levels',()=>{
  assert.equal(Object.keys(classes).length,23)
  for(const key of Object.keys(classes))for(const compact of [false,true]){
    const {group}=buildShip(new T.Group(),key,compact)
    try{
      const positions=group.children.filter(o=>o.isMesh).map(o=>o.geometry.attributes.position)
      const weapons=loadout(key),mounts=sockets(key,weapons)
      assert.deepEqual(mounts,sockets(key,weapons.toReversed()).sort((a,b)=>a.slot-b.slot))
      assert.equal(new Set(mounts.map(m=>m.pivot.toArray().join())).size,mounts.length)
      assert.deepEqual(new Set(mounts.map(m=>m.id)),new Set(weapons.map(w=>w.id)))
      assert.equal(mounts.filter(m=>m.side).length,weapons.some(w=>w.broadside)?2:0)
      assert.ok(mounts.length<=7)
      for(const {pivot,size,emitter} of mounts){
        const distance=Math.min(...positions.map(p=>clearance(p,pivot)))
        assert.ok(distance<size*(emitter?.43:.27),key+' '+distance+' at '+pivot.toArray())
        if(['living','prism'].includes(classes[key].style))assert.equal(emitter,true)
      }
    }finally{disposeTree(group)}
  }
})

test('the battery has a single disposable draw and a separate recoil channel for each gun',()=>{
  for(const key of Object.keys(classes))for(const repeat of [true,false]){
    const group=new T.Group(),weapons=loadout(key,repeat)
    const {update,muzzle}=createBatteries(group,key,weapons)
    assert.equal(group.children.length,1)
    const {geometry,material}:RenderNode=group.children[0]
    const {position,normal,socket,travel}=geometry.attributes
    assert.ok(position.count/3<=2400)
    for(const attr of [position,normal,socket,travel]){
      assert.equal(attr.count,position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    const a=material.uniforms.bearings.value
    const base=position.array.slice()
    const out=new T.Vector3(),full=new T.Vector3()
    update(0,{})
    for(const {id:type} of weapons){
      update(0,{})
      assert.equal(muzzle(type,0,full),full)
      update(0,{[type]:1})
      assert.equal(a.filter(q=>q.z>0).length,1)
      assert.equal(muzzle(type,0,out),out)
      assert.ok(full.distanceTo(out)>1e-4,key+' '+type)
    }
    assert.deepEqual(position.array,base)
    assert.equal(muzzle('unknown',0,out),null)
    let releases=0
    for(const o of [geometry,material])o.addEventListener('dispose',()=>releases++)
    disposeTree(group)
    assert.equal(releases,2)
  }
})

// The central vertex of the luminous, closed muzzle is part of the actual
// mesh. Match its shader attributes against the public world-space output.
function barrelTip(mesh,slot){
  const {position,socket,travel}=mesh.geometry.attributes
  const mark=new T.Vector3(),pivot=new T.Vector3()
  let tip=-Infinity,kick
  for(let i=0;i<position.count;i++){
    if(socket.getW(i)!==slot||travel.getY(i)!==1)continue
    pivot.fromBufferAttribute(socket,i)
    mark.fromBufferAttribute(position,i).sub(pivot)
    if(Math.hypot(mark.y,mark.z)>1e-6)continue
    if(mark.x>tip){tip=mark.x;kick=travel.getX(i)}
  }
  assert.ok(tip>0&&kick>0)
  return {pivot,tip,kick,aim:mesh.material.uniforms.bearings.value[slot]}
}

test('aim stays within independent arcs and the visible tip matches transformed projectile origins',()=>{
  assert.deepEqual(fireArcs,{beam:84,rail:28,pulse:112,ion:64,torpedo:136,broadside:90})
  const scene=new T.Group(),world=new T.Vector3(),fromMesh=new T.Vector3()
  scene.position.set(-11,3,7)
  scene.rotation.set(.07,.61,.12)
  for(const key of Object.keys(classes)){
    const group=new T.Group(),weapons=loadout(key)
    scene.add(group)
    group.scale.set(1.7,.85,1.3)
    group.rotation.set(.12,-.72,.35)
    group.position.set(6,2,-3)
    const {update,muzzle}=createBatteries(group,key,weapons)
    const stations=sockets(key,weapons).map((g,i)=>({...g,...barrelTip(group.children[0],i+1)}))
    for(const bearing of [-Math.PI,-3,-1.7,-.31,0,.4,1.8,3,Math.PI,-1.7]){
      group.rotation.y+=.14
      update(bearing,Object.fromEntries(weapons.map(g=>[g.id,1])))
      for(const {id,slot,pivot,aim,tip,kick,center,half} of stations){
        const yaw=Math.atan2(aim.y,aim.x)
        assert.ok(Math.abs(wrap(yaw-center))<=half+1e-7)
        if(Math.abs(wrap(bearing-center))<=half)assert.ok(Math.abs(wrap(yaw-bearing))<1e-7)
        const firing=firingMount(weapons[slot],bearing,true)
        if(firing.center!==center){assert.equal(aim.z,0);continue}
        assert.equal(aim.z,1)
        muzzle(id,bearing,world)
        fromMesh.set(aim.x,0,aim.y).multiplyScalar(tip-kick*aim.z).add(pivot)
        group.localToWorld(fromMesh)
        assert.ok(world.distanceTo(fromMesh)<2e-6,key+' '+id)
      }
    }
    disposeTree(group)
  }
})

test('passing a gun from behind never snaps its carriage between opposite hard stops',()=>{
  for(const key of Object.keys(classes)){
    const group=new T.Group(),weapons=loadout(key)
    const rack=createBatteries(group,key,weapons)
    const guns=sockets(key,weapons)
    const aims=(group.children[0] as RenderNode).material.uniforms.bearings.value
    const previous=[]
    for(let i=-180;i<=180;i++){
      const bearing=i*Math.PI/180
      rack.update(bearing)
      for(const [index,gun] of guns.entries()){
        const {x,y}=aims[index+1],angle=Math.atan2(y,x)
        if(i>-180)assert.ok(Math.abs(wrap(angle-previous[index]))<.04,key+' '+gun.id)
        assert.ok(Math.abs(wrap(angle-gun.center))<=gun.half+1e-8)
        previous[index]=angle
      }
    }
    disposeTree(group)
  }
})
