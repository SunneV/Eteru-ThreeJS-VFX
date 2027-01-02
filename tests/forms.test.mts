import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import '../src/runtime.js'
import * as built from '../src/effects/formRuntime.js'
import {accents,redraws} from '../src/catalog/authored.js'
import {byId,durationFor,effects} from '../src/catalog/collection.js'
import {formOfVersion,redrawnIds,versionOf,versionsOf,withVersion} from '../src/catalog/versions.js'
import {forms,formNames} from '../src/core/forms.js'
import {isKindLoaded,kindsOf,formOf} from '../src/core/registry.js'
import {createVFX} from '../src/engine/engine.js'
import {configFor} from '../scripts/golden/run.mjs'
import {english} from './fixtures/seedPlan.mjs'

const effectsFolder=new URL('../src/effects/',import.meta.url)
const formFiles=readdirSync(new URL('forms/',effectsFolder))
const files=formFiles.filter(f=>f.endsWith('.ts')).map(f=>f.slice(0,-3)).sort()
const modules=await Promise.all(formNames.map(async name=>[name,await import(new URL('forms/'+name+'.js',effectsFolder).href)]))
const settled=effects.filter(e=>e.form)
// Every form with its presets: those that open with it and those that offer
// it as a further version.
const authored=Object.fromEntries(Object.entries<number[]>(redraws.reduce((all,list)=>({...all,...list}),{})).map(([name,ids])=>[name,[...ids]]))
for(const e of settled)(authored[e.form]??=[]).push(e.id)
const seeds=Array.from({length:400},(_,i)=>i*7919+13)
const newest=id=>withVersion(byId.get(id),versionsOf(id).at(-1))
const drawn=(id,patch={},lod=0,record=newest(id))=>{
  const fx=createVFX({...configFor(record,'cinematic'),...patch})
  if(lod)fx.setLOD(lod)
  const meshes=[]
  fx.group.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  // A real explosion or flame of the library inside a form counts as one part.
  const layers=new Set(),own=meshes.filter(m=>{let o=m;while(o&&o.name!=='Layer')o=o.parent;if(o)layers.add(o);return !o})
  const vertices=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count*(m.geometry.instanceCount??1),0)
  const build=meshes.map(m=>[m.name,m.geometry.instanceCount,Object.keys(m.geometry.attributes).filter(k=>['seat','trait'].includes(k)).map(k=>[...m.geometry.attributes[k].array])])
  return {fx,meshes,own,layers,vertices,build:JSON.stringify(build)}
}

test('names, files, runtime and presets agree',()=>{
  assert.deepEqual(formFiles.filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort(),files)
  assert.deepEqual([...formNames].sort(),files)
  assert.deepEqual(Object.keys(built).sort(),files)
  assert.deepEqual(Object.keys(authored).sort(),files)
  assert.ok(Object.keys(accents).every(name=>files.includes(name)))
  redraws.forEach((list,i)=>{
    const ids=Object.values(list).flat()
    assert.equal(new Set(ids).size,ids.length)
    for(const [name,own] of Object.entries(list))for(const id of own){
      const state=withVersion(byId.get(id),i+2)
      assert.equal(state.form,name)
      assert.deepEqual(state.mods,byId.get(id).mods.filter(m=>accents[name]&&!accents[name].includes(m)))
      assert.ok(formOf(name)&&kindsOf(state).every(isKindLoaded))
    }
  })
})

test('a redraw that took the place of its original is the only version',()=>{
  assert.ok(settled.length)
  for(const e of settled){
    assert.deepEqual([versionsOf(e.id),versionOf(e)],[[1],1])
    assert.ok(formOf(e.form)&&kindsOf(e).every(isKindLoaded))
    assert.ok(accents[e.form]||!e.mods.length,e.form+' draws alone')
    assert.ok(Math.abs(e.duration-durationFor(e))<1e-6)
    const {form,mods}=withVersion(e,1)
    assert.deepEqual([form,mods],[e.form,e.mods])
  }
})

test('a preset opens as published and every redraw is a further version',()=>{
  for(const id of redrawnIds){
    const record=byId.get(id),own=versionsOf(id)
    assert.deepEqual([versionOf(record),own[0],own.length>1],[1,1,true])
    for(const version of own.slice(1)){
      const state=withVersion(record,version)
      assert.deepEqual([state.form,versionOf(state)],[formOfVersion(id,version),version])
      const {form,mods,shieldMode,...back}=withVersion(state,1),{mods:first,shieldMode:mode,...rest}=record
      assert.deepEqual([form,mods,shieldMode,back],[undefined,first,mode,rest])
    }
  }
  assert.deepEqual(versionsOf(1),[1])
})

for(const [name,{plan}] of modules)test(name+': the seed decides what the description says',()=>{
  const plans=seeds.map(plan),claims=forms[name]
  assert.ok(Object.keys(claims).length>=4,'at least four aspects')
  for(const [key,claim] of Object.entries<number|true|number[]>(claims)){
    assert.ok(english.includes(key),'unknown aspect '+key)
    const values=plans.map(p=>p[key])
    assert.ok(values.every(v=>v!==undefined&&!Number.isNaN(v)),key+' is missing from the plan')
    if(Array.isArray(claim)){
      assert.equal(Math.min(...values),claim[0],key)
      assert.equal(Math.max(...values),claim[1],key)
      assert.ok(claim[1]>claim[0])
    }else if(claim===true)assert.ok(new Set(values.map(v=>JSON.stringify(v))).size>1,key)
    else assert.deepEqual([...new Set(values)].sort((a,b)=>a-b),Array.from({length:claim},(_,i)=>i),key)
  }
})

for(const [name,ids] of Object.entries(authored))test(name+': few draws, real levels of detail, repeatable takes',()=>{
  const id=ids[0],near=drawn(id),far=drawn(id,{},2),again=drawn(id),other=drawn(id,{seed:4242})
  // An accent keeps the renderer of the original and adds a handful of draws
  // in a group of its own.
  const inside=m=>{for(let o=m;o;o=o.parent)if(o.name===name)return true;return false}
  const draws=near.own.filter(m=>!accents[name]||inside(m)).length
  assert.ok(draws>0&&draws<=(accents[name]?9:12),draws+' draws')
  assert.ok(near.layers.size<=3,near.layers.size+' layers')
  assert.ok(near.vertices<260000,near.vertices+' vertices')
  assert.ok(far.vertices<near.vertices*.4,far.vertices+' of '+near.vertices)
  assert.ok(far.meshes.length<=near.meshes.length)
  assert.equal(near.build,again.build)
  assert.notEqual(near.build,other.build)
  // A seed must not lead to a missing choice: that is a layer that never shows.
  const seeded=[1,2,3,5,8,13].map(seed=>drawn(id,{seed}))
  for(const {meshes} of [near,far,...seeded])for(const m of meshes)for(const [key,{array}] of Object.entries<import('three').BufferAttribute>(m.geometry.attributes))assert.ok(array.every(Number.isFinite),m.name+' '+key)
  for(const view of [near,far,again,other,...seeded])view.fx.dispose()
})
