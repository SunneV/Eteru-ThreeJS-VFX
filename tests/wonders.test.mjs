import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {cameraOf,runtimeOf} from '../src/core/registry.js'
import * as words from '../src/i18n/en/seedPlan.js'
import {wonders} from '../src/packs/wonders/list.js'
import {forms} from '../src/packs/wonders/forms/index.js'

const first=4951,seeds=Array.from({length:60},(_,i)=>i*7919+3)
const stateOf=(i,patch)=>({...defaultState(first+i),...patch})
const {render}=runtimeOf('wonder')
// What a take is made of: a plan of its parts, their data and their numbers.
function built(state){
  const root=new Group(),tick=render(root,state),meshes=[]
  tick(state.duration*.3,0,0)
  root.traverse(o=>{if(o.isMesh)meshes.push(o)})
  const vertices=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count*(m.geometry.instanceCount<1e9?m.geometry.instanceCount??1:1),0)
  const numbers=u=>typeof u==='number'?+u.toFixed(5):ArrayBuffer.isView(u)||Array.isArray(u)?Array.from(u,numbers):u?.isColor?u.getHex():u?.isVector4||u?.isVector3||u?.isVector2?u.toArray():null
  const print=meshes.map(m=>[m.name,m.geometry.instanceCount<1e9?m.geometry.instanceCount:1,
    ...['seat','trait'].map(k=>m.geometry.attributes[k]?Array.from(m.geometry.attributes[k].array.slice(0,400),x=>+x.toFixed(4)).join():''),
    JSON.stringify(Object.entries(m.material.uniforms??{}).map(([k,v])=>[k,numbers(v.value)]))])
  const out={draws:meshes.length,vertices,print:JSON.stringify(print),light:JSON.stringify(root.userData.light),names:meshes.map(m=>m.name)}
  tick.dispose()
  return out
}

test('every wonder has its own form, words and moments',()=>{
  assert.equal(new Set(wonders.map(w=>w.form)).size,wonders.length)
  assert.deepEqual(Object.keys(forms).sort(),wonders.map(w=>w.form).sort())
  for(const w of wonders){
    assert.ok(w.name.length>90&&w.name.split('. ').length===2,w.short+' needs two sentences')
    assert.ok(w.duration>=7&&w.duration<=12,w.short)
    assert.deepEqual(w.phases.map(p=>p[0]),[...w.phases.map(p=>p[0])].sort((a,b)=>a-b),w.short)
    // The blow has a run-up and leaves time for what follows.
    const [blow]=[...w.hits].sort((a,b)=>b[1]-a[1])
    assert.ok(blow[0]>w.duration*.2&&blow[0]<w.duration*.8,w.short+' blow at '+blow[0])
  }
})

for(const [i,w] of wonders.entries())test(w.short+': few draws, real levels of detail, a seed that decides',()=>{
  const near=built(stateOf(i,{lod:0})),far=built(stateOf(i,{lod:2}))
  assert.ok(near.draws>0&&near.draws<=16,near.draws+' draws: '+near.names.join(', '))
  assert.ok(near.vertices<260000,near.vertices+' vertices')
  // The black hole is a card of marched light: it costs steps, not corners.
  assert.ok(far.vertices<near.vertices*.4||near.vertices<15000,far.vertices+' of '+near.vertices)
  assert.equal(built(stateOf(i,{lod:0})).print,near.print,'the same seed builds the same take')
  const others=seeds.slice(0,6).map(seed=>built(stateOf(i,{lod:2,seed})).print)
  assert.equal(new Set(others).size,others.length)
})

test('the seed changes what the editor says it changes',async()=>{
  const known=JSON.stringify(words)
  for(const w of wonders){
    const {plan}=await import('../src/packs/wonders/forms/'+w.form+'.js'),plans=seeds.concat(seeds.map(s=>s*13+1),seeds.map(s=>s*31+7)).map(plan)
    assert.ok(Object.keys(w.seed).length>=5,w.short)
    for(const [key,claim] of Object.entries(w.seed)){
      const values=plans.map(p=>p[key]),who=w.short+' '+key
      assert.ok(known.includes('"'+key+'"'),who+' has no words')
      assert.ok(values.every(v=>v!==undefined),who+' is missing from the plan')
      if(claim===true)assert.ok(new Set(values.map(v=>JSON.stringify(v))).size>1,who)
      else if(Array.isArray(claim)){
        assert.ok(Math.min(...values)>=claim[0]&&Math.max(...values)<=claim[1],who)
        assert.ok(Math.max(...values)-Math.min(...values)>=(claim[1]-claim[0])*.9,who)
      }else assert.deepEqual([...new Set(values)].sort((a,b)=>a-b),Array.from({length:claim},(_,i)=>i),who)
    }
  }
})

test('a wonder jumps back to the same picture and frees what it built',()=>{
  for(const [i,w] of wonders.entries()){
    const state=stateOf(i,{lod:2}),root=new Group(),tick=render(root,state),light=()=>JSON.stringify(root.userData.light)
    const [blow]=[...w.hits].sort((a,b)=>b[1]-a[1])
    tick(blow[0]+.1);const before=light()
    assert.notEqual(before,'null',w.short+' lights the stage at its blow')
    tick(w.duration*.98);tick(blow[0]+.1)
    assert.equal(light(),before,w.short)
    tick.dispose()
  }
})

test('the camera keeps ten metres of stage and never stands in the ground',()=>{
  for(const [i,w] of wonders.entries()){
    const camera=cameraOf(stateOf(i))
    for(const p of [0,.2,.45,.7,1]){
      const {eye,aim,lens,half}=camera.frame(stateOf(i),p)
      assert.ok([...eye,...aim,lens,half].every(Number.isFinite)&&eye[1]>1&&half>2,w.short+' '+p)
    }
  }
})

test('a phone held upright shows a wonder from the same place, through a wider lens',()=>{
  for(const [i,w] of wonders.entries()){
    const frame=cameraOf(stateOf(i)).frame(stateOf(i),.5)
    assert.equal(frame.fitAspect,undefined,w.short+' would back into the hills')
    assert.ok(frame.fitLens>=1&&frame.fitLens<=1.4,w.short)
  }
})
