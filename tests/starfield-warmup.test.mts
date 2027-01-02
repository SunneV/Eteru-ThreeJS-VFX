import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {firstDraw} from '../src/starfield/firstDraw.js'
import {ordnanceTypes} from '../src/starfield/discharge.js'

function setup(){
  const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera()
  scene.add(root,new T.PointLight(0xffaa44))
  root.name='Starfield ordnance'
  const [short,long]=Array.from(ordnanceTypes.keys())
  const units=[{spec:{loadout:[{fx:short,range:10},{fx:long,range:45}]}}]
  const add=fx=>{
    const mesh=new T.Mesh(new T.InstancedBufferGeometry(),new T.ShaderMaterial())
    mesh.geometry.instanceCount=0
    mesh.material.uniforms={age:{value:-1},travel:{value:.64},shape:{value:ordnanceTypes.get(fx).variant}}
    mesh.visible=false
    root.add(mesh)
    return mesh
  }
  add(short)
  const round=add(long),second=add(long)
  second.material=round.material
  const viewport=new T.Vector4(0,0,800,400),initial=viewport.clone(),calls=[]
  const renderer={
    autoClear:true,
    properties:{get:()=>({})},
    getContext:()=>({getExtension:()=>({}),getParameter:()=>'ANGLE (SwiftShader)'}),
    getViewport:out=>out.copy(viewport),
    setViewport:(x,y,w,h)=>x.isVector4?viewport.copy(x):viewport.set(x,y,w,h),
    render:(probe,lens)=>{
      const proxy=probe.children.find(child=>child.isMesh)
      calls.push(proxy.material)
      assert.equal(lens,camera)
      assert.equal(proxy.geometry.instanceCount,1)
      assert.notEqual(proxy.material.uniforms.age.value,-1)
      assert.equal(renderer.autoClear,false)
      assert.ok(viewport.z<initial.z)
    }
  }
  const verify=()=>{
    assert.equal(renderer.autoClear,true)
    assert.deepEqual(viewport,initial)
    assert.equal(round.material.uniforms.age.value,-1)
    assert.equal(round.geometry.instanceCount,0)
    assert.equal(round.parent,root)
    assert.equal(round.visible,false)
  }
  const prepare=()=>firstDraw(renderer,{level:'eco'},scene,root,units)
  return {renderer,camera,round,calls,prepare,verify}
}

test('software warmup never inspects a medium or high renderer or draws on hardware',()=>{
  for(const level of ['medium','high'])assert.equal(firstDraw(null,{level}),undefined)
  const {renderer,prepare}=setup()
  renderer.getContext=()=>({getExtension:()=>({}),getParameter:()=>'NVIDIA'})
  assert.equal(prepare(),undefined)
  renderer.getContext=()=>({getExtension:()=>null,getParameter:()=>null})
  assert.equal(prepare(),undefined)
})

test('warmup issues one delayed draw per long-range material and restores flight state',()=>{
  const {prepare,camera,round,calls,verify}=setup()
  const step=prepare()
  const battle={time:0,approach:8}
  for(let i=0;i<8;i++)assert.equal(step(camera,3,battle),true)
  for(let i=0;i<24;i++)assert.equal(step(camera,.6,battle),true)
  for(let i=0;i<24;i++)assert.equal(step(camera,0,battle),true)
  assert.equal(calls.length,0)
  battle.time=1
  for(let i=0;i<128&&step(camera,0,battle);i++)verify()
  assert.deepEqual(calls,[round.material])
  verify()
})

test('ending approach cancels the remaining queue',()=>{
  const {prepare,camera,calls,verify}=setup()
  const step=prepare()
  assert.equal(step(camera,0,{time:8,approach:0}),false)
  assert.equal(calls.length,0)
  verify()
})

test('an aborted draw restores viewport, clear state, geometry and shader uniforms',()=>{
  const {prepare,camera,renderer,verify}=setup()
  renderer.render=()=>{throw Error('interrupted')}
  const step=prepare()
  assert.throws(()=>{for(let i=0;i<128;i++)step(camera,2,{time:0})},/interrupted/)
  verify()
})
