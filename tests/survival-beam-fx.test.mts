import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {flightRenderer} from '../src/combat/flight.js'
import {disposeTree} from '../src/core/dispose.js'
import {MAX_BEAMS,MAX_WAVES} from '../src/survival/arena.js'
import {createBeamFx} from '../src/survival/beamFx.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
const beam=id=>({id,ax:-3,az:2,bx:4,bz:5,radius:.35,age:.31,duration:.85,level:3,tick:.17,next:.39})
const wave=id=>{const value={id,x:3,z:-2,angle:.54,radius:2.4,arcRad:2.65,vx:4,vz:6,life:.94,age:.22,level:4};return value as typeof value & {evolved?:boolean,source?:string}}

function fixture(t){
  const scene=new T.Scene(),fx=createBeamFx(scene)
  t.after(()=>fx.dispose())
  function visible(name?){
    const result=[]
    scene.traverseVisible((node:RenderNode)=>{
      if(name?node.name===name:node.isMesh)result.push(node)
    })
    return result
  }
  return {scene,fx,visible}
}

test('recorded Combat channels retain their original resolution, pulse frequency and hold',t=>{
  for(const compact of [false,true]){
    const root=new T.Group()
    t.after(()=>disposeTree(root))
    const colors=Array.from({length:6},()=>new T.Color())
    const flight=flightRenderer(root,{type:'beam',variant:'pulse',compact,seed:186},colors,0,()=>{})
    const shot={launch:0,contact:0,flight:0,hold:1,radius:.7,variant:'pulse',seed:123,roll:0,curve:0,
      origin:new T.Vector3(),end:new T.Vector3(0,0,9),heading:new T.Vector3(0,0,1),side:new T.Vector3(1,0,0)}
    const body=root.getObjectByName('Energy volume')
    for(const time of [0,.16,.28,.59]){
      flight.update(time,shot,null,shot.origin)
      const width=.65+.64*(.5+.5*Math.cos(time*Math.PI*6))**3
      close(body.scale.x,shot.radius*.57*width)
      const count=2*((compact?16:36)+1)
      assert.equal(root.children.filter((n:RenderNode)=>n.geometry.attributes.position.count===count).length,2)
    }
    flight.update(shot.hold,shot,null,shot.origin)
    assert.equal(body.visible,false)
  }
})

test('recorded cross waves keep their parabolic tips and opposing 0.83 radian planes',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const colors=Array.from({length:6},()=>new T.Color())
  const flight=flightRenderer(root,{type:'wave',wave:'cross',compact:true,seed:2611},colors,0,()=>{})
  const shot={launch:0,contact:1,flight:1,hold:0,radius:1,variant:'direct',seed:2611,roll:0,curve:0,
    origin:new T.Vector3(0,2,0),end:new T.Vector3(0,2,8),heading:new T.Vector3(0,0,1),side:new T.Vector3(1,0,0)}
  flight.update(.5,shot,{},shot.origin)
  const ribbons=root.children.filter((n:RenderNode)=>n.geometry.attributes.position.count===34)
  assert.equal(ribbons.length,4)
  for(const i of [0,2]){
    const tip=(ribbons[i] as RenderNode).geometry.attributes.position
    close(tip.getX(1),-1.55*Math.cos(.83))
    close(tip.getY(1),2+(i===0?-1:1)*1.55*Math.sin(.83))
    close(tip.getZ(1),4-1.55*.73)
  }
})

test('live beam uses both world anchors, follows moving endpoints and pulses on damage ticks',t=>{
  const {fx,visible}=fixture(t)
  const b=beam(5),run={beams:[b]}
  b.next=b.age+b.tick
  fx.sync(run,2)
  const body=visible('Energy volume').find(n=>n.material.uniforms.form.value===2)
  const start=new T.Vector3(b.ax,1.15,b.az)
  const end=new T.Vector3(b.bx,.83,b.bz)
  close(body.scale.z,start.distanceTo(end)/2)
  close(body.position.distanceTo(start.clone().lerp(end,.5)),0)
  const peak=body.scale.x
  b.next=b.age+b.tick*.5
  b.bx+=1.3
  fx.sync(run,2)
  close(body.scale.x,peak*.65/1.29)
  close(body.position.x,(b.bx+b.ax)/2)
  const ribbon=visible().find(n=>n.geometry.attributes.position.count===146)
  const snapshot=ribbon.geometry.attributes.position.array.slice()
  fx.sync(run,2)
  assert.deepEqual(ribbon.geometry.attributes.position.array,snapshot)
  b.radius*=2
  fx.sync(run,2)
  close(body.scale.x,peak*2*.65/1.29)
  b.age=b.duration
  fx.sync(run,2)
  assert.equal(visible().length,0)
})

test('crescent edges and crossing cuts project onto the active weapon sector at every LOD',t=>{
  const {fx,visible}=fixture(t)
  const w=wave(6)
  for(const lod of [2,0,1]){
    for(const evolved of [true,false]){
      w.evolved=evolved
      w.source=evolved?'wave':'slash'
      fx.sync({aetherWaves:[w]},lod)
      const edge=visible('Blade edge')[0]
      assert.equal(edge.material.uniforms.edge.value.getHexString(),evolved?'e598ff':'ff9960')
      const a=edge.geometry.attributes.position
      for(let i=1;i<a.count;i+=2){
        const angle=w.angle+((i-1)/(a.count-2)-.5)*w.arcRad
        close(a.getX(i),w.x+Math.sin(angle)*w.radius)
        close(a.getZ(i),w.z+Math.cos(angle)*w.radius)
        assert.ok(a.getY(i)>0)
      }
      const mid=a.count/2-1
      close(Math.hypot(a.getX(mid)-w.x,a.getZ(mid)-w.z),w.radius*.52)
      assert.equal(visible('Energy volume').length,lod?(evolved?2:1):0)
      if(evolved){
        const second=visible(lod?'Blade wake 2':'Blade wake 1')[0]
        const b=second.geometry.attributes.position
        assert.ok(Math.abs(a.getY(1)-b.getY(1))>.5)
      }
    }
  }
})

test('maximum concurrent beams and waves retain every attack and release the entire pool on restart',t=>{
  const {scene,fx,visible}=fixture(t)
  const run={
    beams:Array.from({length:MAX_BEAMS},(_,i)=>({...beam(i),evolved:true})),
    aetherWaves:Array.from({length:MAX_WAVES},(_,i)=>({...wave(i),source:'wave',evolved:true}))
  }
  const resources=new Set<DisposeSource>()
  scene.traverse((n:RenderNode)=>{
    if(n.isMesh)resources.add(n.geometry).add(n.material)
    if(n.isInstancedMesh)resources.add(n as import('three').InstancedMesh)
  })
  let released=0
  for(const resource of resources)resource.addEventListener('dispose',()=>released++)
  for(const lod of [2,0,1,2]){
    fx.sync(run,lod)
    assert.equal(visible('Beam channel').length,MAX_BEAMS)
    assert.equal(visible('Blade edge').length,MAX_WAVES)
    assert.equal(visible('Energy volume').length,lod*4)
    for(const mesh of visible()){
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      if(mesh.isInstancedMesh)assert.ok(mesh.count<=mesh.instanceMatrix.count)
    }
  }
  fx.reset()
  assert.equal(visible().length,0)
  const b=beam(1)
  b.ax=b.bx
  b.az=b.bz
  fx.sync({beams:[b]},2)
  assert.equal(visible().length,0)
  fx.dispose()
  fx.dispose()
  assert.equal(scene.children.length,0)
  assert.equal(released,resources.size)
})
