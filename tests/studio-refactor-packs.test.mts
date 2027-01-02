import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {byId} from '../src/catalog/collection.js'
import {createVFX} from '../src/engine/engine.js'
import {configFor} from '../scripts/golden/run.mjs'
import {legends} from '../src/packs/legends/art/index.js'
import {gesture} from '../src/packs/gesture/renderer.js'
import {Group} from 'three'
import {gestureBuffers} from '../src/packs/gesture/buffers.js'
import {drawConflux} from '../src/packs/conflux/flat.js'

function observeOwnedResources(root,seen){
  function observe(item){
    if(!item||item.userData?.shared||seen.has(item))return
    const event={name:item.name||item.type||item.constructor.name,disposed:0}
    seen.set(item,event)
    item.addEventListener('dispose',()=>event.disposed++)
  }
  root.traverse(node=>{
    if(!node.isSprite)observe(node.geometry)
    if(node.isInstancedMesh)observe(node)
    for(const material of [node.material].flat()){
      if(!material||material.userData?.shared)continue
      observe(material)
      const uniforms=Object.values<import('three').IUniform>(material.uniforms??{}).map(u=>u.value).flat()
      for(const value of [...Object.values(material),...uniforms]){
        if(value?.isTexture&&!value.isRenderTargetTexture&&!value.renderTarget)observe(value)
      }
    }
  })
}

for(const [kind,id] of Object.entries({
  spirit:2825,gesture:3304,grimoire:3411,prism:3725,breath:3819,tempest:3903,psyche:4073,
  umbra:4107,duel:4325,tide:4542,conflux:4683,kiln:4777,atelier:4813,legends:4825
})){
  test(kind+' releases its owned geometries and materials once on eviction and final disposal',()=>{
    const preset=byId.get(id)
    assert.equal(preset.kind,kind)
    const fx=createVFX(configFor(preset,'cinematic'))
    const resources=new Map()
    try{
      for(const level of [0,2,0,3]){
        fx.setLOD(level)
        fx.update(fx.duration*.43,[.28,-.17])
        observeOwnedResources(fx.group,resources)
      }
      assert.ok(resources.size>=6)
      assert.ok([...resources.values()].some(entry=>entry.disposed===1),'evicted LOD')
    }finally{
      fx.dispose()
      fx.dispose()
    }
    const incorrect=[...resources.values()].filter(entry=>entry.disposed!==1)
    assert.deepEqual(incorrect,[],'owned objects must be released once')
  })
}

test('stroke, echo and spark buffers match their live counts at each quality level',()=>{
  const preset=byId.get(3304)
  for(const mode of [0,1,2,3])for(const lod of [0,1,2,3]){
    const {geometry,cloud}=gestureBuffers({...preset,density:1.75,seed:572},lod,mode)
    try{
      for(const target of [geometry,cloud]){
        assert.ok(target.instanceCount>0)
        for(const attribute of Object.values<import('../src/core/renderNode.js').RenderAttribute>(target.attributes)){
          if(attribute.isInstancedBufferAttribute)assert.equal(attribute.count,target.instanceCount)
          assert.ok(attribute.array.every(Number.isFinite))
        }
      }
      const copy=geometry.getAttribute('weights')
      const echoes=Array.from({length:copy.count},(_,i)=>copy.getZ(i)===3).some(Boolean)
      assert.equal(echoes,lod<2&&mode!==3)
    }finally{geometry.dispose();cloud.dispose()}
  }
  assert.throws(()=>gestureBuffers({...preset,sequence:['missing-stroke']},0,0),/Unknown stroke/)
})

test('the Canvas projection reproduces its exact path sequence after a seek',()=>{
  const state={...byId.get(4682),lod:1,seed:179,density:.7}
  const draw=progress=>{
    const commands=[]
    const ctx={globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})}
    for(const method of ['save','restore','beginPath','closePath','moveTo','lineTo','fill','stroke',
      'fillRect','translate','rotate','scale','arc'])ctx[method]=(...args)=>commands.push(method,...args)
    drawConflux(ctx,state,progress*state.duration,.36,-.24)
    return commands
  }
  const first=draw(.47)
  assert.ok(first.length>100)
  assert.notDeepEqual(draw(.72),first)
  assert.deepEqual(draw(.47),first)
})

function freeGroup(group){
  for(const {geometry,material} of group.children){geometry.dispose();material.dispose()}
}

test('the fire and moon programs only receive their authored surface types at each LOD',()=>{
  const keys=new Map()
  for(const id of [4817,4825,4821,4818,4817,4821]){
    const record=byId.get(id)
    const allowed=id===4817?[4]:id===4821?[0,3,5]:null
    const observed=new Set<number>()
    const pose=allowed?record.short:'shared'
    for(const [lod,style] of ['cinematic','natural','stylized','toon'].entries()){
      const group=new Group()
      const draw=legends(group,{...record,lod,style,density:lod%2?.3:2,seed:17+lod})
      try{
        const {geometry,material}:RenderNode=group.children[0]
        const key=material.userData.fxShaderKey
        assert.ok(key)
        if(keys.has(pose))assert.equal(key,keys.get(pose))
        else keys.set(pose,key)
        if(!allowed)continue
        const {ink}=geometry.attributes
        for(const at of [.12,.4,.55,.72,.93,.33]){
          draw(at*record.duration,.28,-1)
          for(let i=0;i<geometry.drawRange.count;i++){
            const vertex=geometry.index.getX(i)
            observed.add(ink.getZ(vertex))
          }
        }
      }finally{freeGroup(group)}
    }
    if(allowed)assert.deepEqual([...observed].sort((a,b)=>a-b),allowed)
  }
  assert.equal(new Set(keys.values()).size,3)
})

test('gesture styles share programs within a shape and LOD without sharing live uniforms',()=>{
  const signatures=new Map()
  const groups=[]
  const instances=[]
  const styles=['cinematic','natural','stylized','toon']
  try{
    for(const id of [3304,3318])for(const lod of [0,3])for(const [mode,style] of styles.entries()){
      const group=new Group()
      groups.push(group)
      const draw=gesture(group,{...byId.get(id),style,lod})
      const material=(group.children[0] as RenderNode).material
      const key=id+'-'+lod
      if(!signatures.has(key))signatures.set(key,material.userData.fxShaderKey)
      assert.equal(material.userData.fxShaderKey,signatures.get(key))
      const t=instances.length*.07
      draw(t,.13,-.41)
      instances.push({uniforms:material.uniforms,t,mode})
    }
    assert.equal(new Set(signatures.values()).size,4)
    for(const {uniforms,t,mode} of instances){
      assert.equal(uniforms.time.value,t)
      assert.equal(uniforms.style.value,mode)
    }
  }finally{for(const group of groups)freeGroup(group)}
})

test('kiln orbs share static buffers only within one effect and one level of detail',()=>{
  const record=byId.get(4777)
  const instances=[0,1].map(()=>createVFX(configFor(record,'cinematic')))
  const resources=new Map(),seen=new Set()
  try{
    for(const fx of instances)for(const lod of [0,1,2,3]){
      fx.setLOD(lod)
      fx.update(fx.duration*.41,[.4,-.17])
      const pieces=new Map()
      fx.group.traverse((obj:RenderNode)=>{
        if(!obj.geometry||!obj.name.startsWith('Kiln / '))return
        if(!pieces.has(obj.name))pieces.set(obj.name,[])
        pieces.get(obj.name).push(obj)
      })
      const local=new Set()
      for(const name of ['Backscatter','Flowing obsidian','Coronal loops','Orbiting embers']){
        const orbs=pieces.get('Kiln / '+name)
        assert.equal(orbs.length,3)
        assert.equal(new Set(orbs.map(o=>o.geometry)).size,1)
        assert.equal(new Set(orbs.map(o=>o.material)).size,3)
        const attribute=name==='Orbiting embers'?'body':'offset'
        assert.equal(new Set(orbs.map(o=>o.material.uniforms[attribute])).size,3)
        local.add(orbs[0].geometry)
      }
      assert.equal(local.size,4)
      for(const geometry of local){
        assert.ok(!seen.has(geometry))
        seen.add(geometry)
      }
      observeOwnedResources(fx.group,resources)
    }
  }finally{for(const fx of instances)fx.dispose()}
  assert.ok([...resources.values()].every(item=>item.disposed===1))
})
