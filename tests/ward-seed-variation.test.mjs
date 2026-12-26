import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import '../src/runtime.js'
import {get,settings} from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {createRenderer} from '../mcp/render/browser.mjs'

const wards=[3836,3986,4270,4403,4406,4412,4422,4423,4429,4439,4448,4451,4460,4471,4481,4485,4489,4493,
  4641,4642,4645,4653,4662,4761,4762,4763,4764,4765,4766,4857,4859]

// Compare the designed surfaces, not the incidental particle stream or
// changing clock. Copy only the live part of each reusable draw buffer.
function detail(group,kind){
  const mesh=name=>group.getObjectByName(name)
  if(kind==='breath'){
    const {position,record}=mesh('Spirit · 7').geometry.attributes
    const shape=[]
    for(let i=0;i<position.count;i+=2){
      const start=record.getY(i)
      if(start>=.379&&start<.52)shape.push(position.getY(i))
    }
    return {shape,anchor:[]}
  }
  if(kind==='ritual'){
    let ward
    group.traverse(o=>{if(o.geometry?.attributes.ribbon)ward=o})
    const {position}=ward.geometry.attributes
    return {shape:[...position.array.slice(-102)],anchor:ward.material.uniforms.inscription.value.toArray()}
  }
  if(kind==='tempest'){
    const shell=mesh('Biome · flow').geometry.attributes
    return {shape:[...shell.position.array.slice(0,90)],anchor:mesh('Tempest · kernel').material.uniforms.course.value.toArray()}
  }
  if(kind==='babylon'){
    let gate
    group.traverse(o=>{if(o.geometry?.attributes.gateInfo)gate=o})
    const {attributes,drawRange}=gate.geometry
    return {shape:[...attributes.position.array.slice(0,3*drawRange.count)],anchor:gate.material.uniforms.center.value.toArray()}
  }
  if(kind==='siege'){
    const {a0,a1,a2}=mesh('Guided plasma and braided wakes').geometry.attributes
    return {shape:[...a2.array],anchor:[...a0.array,...a1.array]}
  }
  if(kind==='aureole'){
    const {inlay,hitA,hitB}=mesh('Aureole / Laminated light').material.uniforms
    return {shape:inlay?.value.toArray()??[],anchor:[...hitA.value.toArray(),...hitB.value.toArray()]}
  }
  const {count,instanceMatrix}=mesh('crystal')
  return {shape:[...instanceMatrix.array.slice(0,count*16)],anchor:[]}
}

function draw(id,seed=id,lod=0){
  const s={...defaultState(id),seed,lod}
  const fx=createVFX(s)
  try{
    const snapshot=()=>{
      fx.update(.61*fx.duration)
      const frame=detail(fx.group,s.kind)
      assert.ok([...frame.shape,...frame.anchor].every(Number.isFinite),String(id))
      return frame
    }
    const a=snapshot()
    fx.update(.93*fx.duration)
    fx.update(.2*fx.duration)
    assert.deepEqual(snapshot(),a,'rewind '+id)
    return a
  }finally{fx.dispose()}
}

test('rerolls reshape the ward or its engraving while preserving contacts and deterministic replay',()=>{
  for(const id of wards){
    const original=draw(id),next=draw(id,id+1),again=draw(id,id+1)
    assert.deepEqual(next,again,'recreate '+id)
    assert.deepEqual(next.anchor,original.anchor,'contact '+id)
    assert.notDeepEqual(next.shape,original.shape,'structure '+id)
    assert.notDeepEqual(draw(id,id+2).shape,next.shape,'second reroll '+id)
  }
})

test('coarse views keep anchors at both seed limits and unrelated firing patterns retain their geometry',()=>{
  for(const id of [3836,3986,4270,4403,4412,4460,4641,4653,4662,4761,4764,4857,4859]){
    const a=draw(id,0,3),b=draw(id,4294967295,3)
    assert.deepEqual(a.anchor,b.anchor,String(id))
    assert.notDeepEqual(a.shape,b.shape,String(id))
  }
  for(const id of [4643,4644,4661])assert.deepEqual(draw(id,51),draw(id),String(id))
})

test('WebGL: regenerated wards change visibly and replay to the same image',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const renderer=createRenderer({root:process.cwd(),profiles:process.env.VFX_BROWSER_PROFILES||path.resolve('build','ward-seed-profiles')})
  t.after(()=>renderer.close())
  const cases=[[3836,.49],[3986,.43],[4270,.59],[4422,.61],[4460,.61],[4641,.55],
    [4653,.67],[4662,.55],[4763,.59],[4764,.37],[4857,.48],[4859,.61]]
  for(const [id,phase] of cases){
    const {state:s}=await settings(await get(id))
    const times=[phase,.27,phase].map(f=>f*s.duration/(s.energy*s.rate))
    const render=seed=>renderer.render({settings:{...s,mood:'none',viewMode:'normal',seed},times,width:256,height:160,transparent:true})
    const [original]=await render(id)
    const [next,,repeat]=await render(id+1)
    let signal=0,delta=0,drift=0
    for(let i=0;i<original.data.length;i++){
      if(i%4===3)continue
      signal+=original.data[i]
      delta+=Math.abs(next.data[i]-original.data[i])
      drift+=Math.abs(next.data[i]-repeat.data[i])
    }
    const report=JSON.stringify({id,signal,delta,drift})
    assert.ok(signal>10000&&delta>.035*signal,report)
    assert.ok(drift<.003*signal,report)
  }
  for(const id of [2891,3836]){
    const {state:s}=await settings(await get(id))
    const {frames,errors}=await renderer.look({settings:s,duration:s.duration/(s.rate*s.energy)})
    assert.deepEqual(errors,[])
    const maxWhite=Math.max(...frames.map(f=>f.white))
    assert.ok(maxWhite<.06,JSON.stringify({id,maxWhite}))
  }
})
