import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {lotus} from '../src/effects/classic/lotus.js'
import {petalsPerCycle,petalCycles} from '../src/effects/classic/lotusShaders.js'
import {lookup} from '../src/catalog/identity.js'

const recipe={seed:721,duration:2.3,loop:true,density:1,turbulence:1,lod:0,colors:['#a51842','#f04b7c','#ffc7b8']}
function build(patch={}){
  const group=new T.Group(),update=lotus(group,{...recipe,...patch})
  const part=name=>group.children.find(o=>o.name===name)
  return {group,update,part,uniforms:(part('Crown') as RenderNode).material.uniforms}
}

test('Lotus of Light selects the bloom through data',()=>{
  const record=lookup(721)
  assert.equal(record.lotusBloom,true)
  assert.deepEqual(record.mods,[])
  assert.equal(record.duration,2.3)
})

test('a petal takes the place of the one born a cycle earlier',()=>{
  const {seat,trait}=(build().part('Crown') as RenderNode).geometry.attributes
  assert.equal(seat.count,petalsPerCycle*(petalCycles+1))
  for(let i=0;i+petalsPerCycle<seat.count;i++){
    const j=i+petalsPerCycle
    assert.equal(seat.getY(j),seat.getY(i))
    assert.equal(seat.getZ(j)-seat.getZ(i),petalsPerCycle)
    for(let c=0;c<4;c++)assert.equal(trait.getComponent(j,c),trait.getComponent(i,c))
  }
})

test('the loop closes and seeking keeps no state',()=>{
  const {update,uniforms}=build()
  update(.7);const first=uniforms.phase.value
  update(2.1);update(.7+2.3*4)
  assert.ok(Math.abs(uniforms.phase.value-first)<1e-9)
  assert.equal(uniforms.grow.value,1)
  assert.equal(uniforms.wilt.value,0)
})

test('a single take grows from a bud and wilts at the end',()=>{
  const {update,uniforms}=build({loop:false})
  update(0);assert.ok(uniforms.grow.value<.1)
  update(1.3);assert.equal(uniforms.grow.value,1);assert.equal(uniforms.wilt.value,0)
  update(2.3);assert.equal(uniforms.wilt.value,1)
})

test('distant levels keep every petal on a coarser grid',()=>{
  const near=(build().part('Crown') as RenderNode).geometry,far=(build({lod:2}).part('Crown') as RenderNode).geometry
  assert.equal(far.instanceCount,near.instanceCount)
  assert.deepEqual([...far.attributes.seat.array],[...near.attributes.seat.array])
  assert.ok(far.index.count*3<near.index.count)
})
