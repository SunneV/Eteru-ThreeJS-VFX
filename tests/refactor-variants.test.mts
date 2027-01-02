import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/blocks/runtime.js'
import {createComposition} from '../src/core/compose.js'
import {sampleSceneFields} from '../src/core/sceneFields.js'
import {fieldProbe} from '../src/core/blocks.js'
import {disposeTree} from '../src/core/dispose.js'
import {effects} from '../src/catalog/collection.js'
import {magic} from '../src/effects/classic/magic.js'
import {particles} from '../src/effects/classic/particles.js'
import {storm} from '../src/effects/cinema/storm.js'
import {particleConditions,particlePresets} from '../src/effects/particleVariants.js'
import {variantId,electricCatalog} from '../src/packs/electric/catalog.js'
import {circuit} from '../src/packs/electric/circuit.js'

const colors=['#142943','#7e6553','#febbcc']
test('each physical particle variant references a catalog entry and builds a single stable expression',()=>{
  const ids=new Set(effects.map(e=>e.id))
  const used=new Set()
  for(const [name,values] of Object.entries(particlePresets)){
    assert.equal(new Set(values).size,values.length,name)
    assert.ok(values.every(id=>ids.has(id)),name)
    assert.equal(particleConditions[name],values.map(n=>'code=='+n+'.').join('||'))
    used.add(name)
  }
  assert.equal(used.size,51)
  assert.equal(particleConditions.walkDust,'code<27.')
  for(const kind of ['dust','rain','snow','motes','stars','splash','shards','flame']){
    const group=new T.Group()
    particles(group,{kind,style:'cinematic',colors})
    for(const mesh of group.children){
      const code=(mesh as RenderNode).material.vertexShader+(mesh as RenderNode).material.fragmentShader
      assert.doesNotMatch(code,/undefined|\$\{|if\((?:false|true)\)/)
    }
    disposeTree(group)
  }
})
test('electric rows keep their public ordinals, event contacts and conductor graphs',()=>{
  const catalog=electricCatalog()
  assert.equal(Object.keys(variantId).length,20)
  assert.deepEqual(Object.values(variantId),catalog.map(e=>e.variant))
  for(const e of catalog){
    const graph=circuit(e.variant)
    assert.deepEqual(graph.hits,e.contacts)
    assert.ok(graph.paths.length>0,e.short)
    assert.equal(e.id,4785+e.variant)
  }
  assert.equal(catalog[variantId.barrage].contacts.length,7)
  assert.equal(catalog[variantId.contactSpark].scaleTag,'small')
})
test('lightning updates continuous motion without re-uploading a stationary discharge',()=>{
  const group=new T.Group()
  const update=magic(group,{kind:'bolt',seed:42,colors,quadLightning:true})
  let attributes
  group.traverse((o:RenderNode)=>{if(o.geometry?.attributes.stroke)attributes=o.geometry.attributes})
  const {stroke,position}=attributes
  update(.01,.12,.43)
  const original=position.array.slice(),strength=stroke.array.slice()
  const pv=position.version,sv=stroke.version
  update(.01,.12,.43)
  assert.equal(position.version,pv)
  update(.02,.12,.43)
  assert.notDeepEqual(position.array,original)
  assert.equal(stroke.version,sv)
  update(.01,.72,.43)
  assert.notDeepEqual(position.array,original)
  assert.equal(stroke.version,sv)
  update(1/7,.12,.43)
  assert.equal(stroke.version,sv+1)
  assert.notDeepEqual(stroke.array,strength)
  update(.01,.12,.43)
  assert.deepEqual(stroke.array,strength)
  assert.deepEqual(position.array,original)
  disposeTree(group)
})
test('seed and blossom timing stay independent while sharing compiled shader sources',()=>{
  for(const [make,kind,key] of [[storm,'bolt','dischargeOffset'],[magic,'crystals','bloomRate']] as const){
    const programs=new Set(),values=new Set()
    for(const seed of [1,2,7,23]){
      const group=new T.Group()
      const duration=2.731629*seed
      make(group,{kind,seed,duration,blossomGrowth:true,colors})
      let bound=0,texture,released=0
      group.traverse((o:RenderNode)=>{
        if(!o.material)return
        const m=o.material
        texture??=m.uniforms?.fieldS?.value
        if(!(m.vertexShader+m.fragmentShader).includes(key))return
        for(let i=0;i<2;i++){
          const program={uniforms:m.uniforms}
          Reflect.apply(m.onBeforeCompile,m,[program])
          assert.notEqual(program.uniforms,m.uniforms)
          const value=program.uniforms[key].value
          assert.equal(value,key==='dischargeOffset'?+(seed*.013).toFixed(6):Math.fround(1/Math.fround(+duration.toFixed(5))))
          values.add(value)
          programs.add(m.vertexShader+m.fragmentShader+m.customProgramCacheKey())
        }
        bound++
      })
      assert.ok(bound>0,key)
      texture?.addEventListener('dispose',()=>released++)
      disposeTree(group)
      if(make===storm)assert.equal(released,1)
    }
    assert.equal(programs.size,1,key)
    assert.equal(values.size,4)
  }
})
test('camera-driven detail retains two levels, keeps exact thresholds and frees evictions',()=>{
  const kind='blk-spark-burst'
  const fx=createComposition({level:'effect',name:'test',duration:2.5,render:{kind,params:{}}})
  const group=fx.group,stage=new T.Group()
  stage.add(group)
  const first:RenderNode=group.children[0]
  let freed=0
  first.geometry.addEventListener('dispose',()=>freed++)
  fx.setDistance(14.2)
  assert.equal(fx.lod,1)
  const second=group.children[0]
  assert.notEqual(second,first)
  fx.setDistance(14.19)
  assert.equal(group.children[0],first)
  fx.setDistance(14.21)
  assert.equal(group.children[0],second)
  assert.equal(freed,0)
  fx.setDistance(15.95)
  assert.equal(fx.lod,2)
  assert.equal(freed,1)
  assert.equal(fx.group,group)
  assert.equal(group.parent,stage)
  fx.setDistance(17.8)
  assert.equal(fx.lod,3)
  fx.setLOD(1)
  fx.dispose()
  fx.dispose()
  fx.update(1)
  fx.setDistance(12)
  fx.setLOD(2)
  assert.equal(fx.group.children.length,0)
  assert.equal(freed,1)
  assert.equal(group.parent,null)
})
test('a retained composition no longer owns children or rebuilds after disposal',()=>{
  const layer={as:'sparks',effect:{level:'effect',duration:2,render:{kind:'blk-spark-burst',params:{}}}}
  const fx=createComposition({level:'composition',layers:[layer],duration:2})
  assert.equal(fx.getLayerStates().length,1)
  fx.setDistance(16)
  fx.dispose()
  fx.update(.8)
  fx.setLOD(0)
  fx.setDistance(13)
  fx.dispose()
  assert.deepEqual(fx.getLayerStates(),[])
  assert.equal(fx.previewLayers([layer]),false)
  assert.equal(fx.group.children.length,0)
})
test('field queries can reuse a caller-owned buffer without exposing mutable defaults',()=>{
  const fields:{type:string,at?:number[],direction?:number[],strength?:number,position?:number[],radius?:number,bounce?:number}[]=[
    {type:'wind',direction:[3,0,-1],strength:2},
    {type:'wind',strength:1},{type:'gravity',strength:-6},
    {type:'attractor',position:[1,1,1]},{type:'attractor',position:[0,0,1]},
    {type:'sphereCollider',position:[1,0,0]},{type:'vortex',radius:8},
    {type:'floorBounce',bounce:.94},{type:'turbulence',strength:2.43}]
  const center=(field,t)=>{assert.equal(t,.47);return field.position}
  const sample=(pos,out?)=>sampleSceneFields(fields,.1,.47,center,pos,out)
  const probe=fieldProbe({fields:sample},1.2)
  const a=probe(),snapshot=sample([0,1.2,0])
  const first=a.attractors[0],sphere=a.sphereColliders[0]
  assert.deepEqual(a,snapshot)
  assert.notEqual(snapshot.wind,a.wind)
  assert.equal(a,probe())
  assert.equal(a.attractors[0],first)
  assert.equal(a.sphereColliders[0],sphere)
  assert.deepEqual(a.wind,[7,-2])
  for(const f of fields)f.at=[.5,1]
  assert.deepEqual(probe(),{wind:[0,0],gravity:[0,-9.81,0],vortex:null,curl:null,floorBounce:null,attractors:[],sphereColliders:[]})
  assert.equal(snapshot.attractors.length,2)
})
