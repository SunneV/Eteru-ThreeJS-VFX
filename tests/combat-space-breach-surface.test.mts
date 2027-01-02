import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {temper} from '../src/combat/space/temper.js'
import {panorama} from '../src/combat/space/panorama.js'

const plan={rate:.83,config:{force:100,seed:845}}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)

function fixture(live=true){
  const skin=temper(),anchors=[],damage=[]
  const baseUnit={damage,destroyed:Infinity,capacity:344}
  const unit:typeof baseUnit & {hullRatio?:number}=baseUnit
  if(live)Object.assign(unit,{hullRatio:1,livePose:{}})
  for(let i=0;i<10;i++){
    anchors.push(new T.Vector3((i-5)*.527,.219,0))
    damage.push({contact:Infinity,index:i,battery:0,seed:i*1305,weapon:'beam',extent:1,
      normal:new T.Vector3(0,1,0),direction:new T.Vector3(3,-1,4)})
  }
  skin.trim.hullSize.value.set(5,1.8,2.1)
  const update=skin.prepare(panorama(513),plan,unit,[{anchors}])
  const shader={...T.ShaderLib.standard,uniforms:{}}
  skin.bind(shader)
  const uniforms=shader.uniforms as {
    woundCount:T.IUniform<number>
    breaches:T.IUniform<T.Vector4[]>
    breachFace:T.IUniform<T.Vector4[]>
    breachAxis:T.IUniform<T.Vector4[]>
    breachState:T.IUniform<T.Vector4[]>
  }
  return {unit,damage,anchors,update,shader,...uniforms}
}

test('live impacts retain all ten anchors after a wrap, ignoring future records on rewind',()=>{
  const {damage,anchors,update,woundCount,breaches,shader}=fixture()
  assert.match(shader.fragmentShader,/uniform vec4 breaches\[10\]/)
  damage.forEach((s,i)=>s.contact=i+1)
  update(9.7)
  assert.equal(woundCount.value,9)
  update(11)
  assert.equal(woundCount.value,10)
  damage[0].contact=13
  anchors[0].set(-1.11,.07,.002)
  update(14)
  assert.equal(woundCount.value,10)
  assert.deepEqual(breaches.value[0].toArray(),[...anchors[0].toArray(),plan.rate])
  update(3)
  assert.equal(woundCount.value,2)
  assert.deepEqual(breaches.value[0].toArray(),[...anchors[2].toArray(),0])
  update(0)
  assert.equal(woundCount.value,0)
})

test('repair cools the glow and closes the interior without changing the anchored footprint',()=>{
  const {damage,unit,update,woundCount,breaches,breachFace,breachState}=fixture()
  const hit=damage[0]
  hit.contact=1
  update(31)
  const late=breachState.value[0].y
  const face=breachFace.value[0].clone(),location=breaches.value[0].clone()
  assert.ok(late>.3)
  unit.hullRatio=.19
  update(31)
  assert.ok(breachState.value[0].y>late)
  hit.intensity=.22
  update(31)
  assert.ok(breachState.value[0].y<late)
  hit.intensity=0
  update(31)
  assert.equal(woundCount.value,1)
  assert.deepEqual(breaches.value[0],location)
  assert.deepEqual(breachFace.value[0],face)
  assert.deepEqual(breachState.value[0].toArray().slice(0,3),[0,0,0])
})

test('each family has its own profile in the physical tangent plane',()=>{
  const {damage,update,breachAxis,breachFace}=fixture()
  const hit=damage[4],families=new Set()
  hit.contact=.4
  for(const name of ['pulse','beam','rail','torpedo','ion','broadside','collision']){
    hit.weapon=name
    update(4)
    const axis=breachAxis.value[0]
    near(axis.x,.6)
    near(axis.z,.8)
    near(axis.y,0)
    families.add(Math.floor(axis.w))
  }
  assert.equal(families.size,7)
  const diameter=2/breachFace.value[0].w
  hit.extent=2.2
  update(4)
  near(2/breachFace.value[0].w,diameter*2.2)
})

test('the cinematic fallback keeps its six-slot budget and a stable basis without a shot ray',()=>{
  const {damage,anchors,update,breachFace,breachAxis,breachState,shader,unit}=fixture(false)
  const hit=damage[2]
  assert.match(shader.fragmentShader,/uniform vec4 breaches\[6\]/)
  hit.contact=1
  delete hit.normal
  delete hit.direction
  delete hit.weapon
  anchors[2].set(0,0,0)
  update(6)
  const state=breachState.value[0].clone(),axis=breachAxis.value[0].clone()
  const v=new T.Vector3().copy(breachFace.value[0])
  const u=new T.Vector3().copy(axis)
  near(u.length(),1)
  near(v.length(),1)
  near(v.dot(u),0)
  unit.hullRatio=1
  update(10)
  update(6)
  assert.deepEqual(breachState.value[0],state)
  assert.deepEqual(breachAxis.value[0],axis)
})
