import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {spiritCatalog} from '../src/packs/spirit/catalog.js'
import {spirit} from '../src/packs/spirit/index.js'

const recipe=spiritCatalog().find(r=>r.id===2891)

function sample(seed,lod=0){
  const scene=new Group(),update=spirit(scene,{...recipe,seed,lod})
  try{
    const [mantle,lotus,vault]=scene.children
    const {root,bend,tip}=(mantle as RenderNode).geometry.attributes
    for(const a of [root,bend,tip]){
      assert.equal(a.count,104)
      assert.ok(a.array.every(Number.isFinite))
    }
    for(let i=0;i<root.count;i+=2){
      assert.equal(root.getW(i),-1)
      assert.equal(root.getW(i+1),1)
      assert.equal(tip.getY(i),tip.getY(i+1))
    }
    assert.equal((lotus as RenderNode).geometry.instanceCount,62)
    const uniforms=(vault as RenderNode).material.uniforms
    const capture=phase=>{
      update(phase*recipe.duration,.25,-.1)
      return [mantle.visible,lotus.visible,vault.visible,uniforms.phase.value,uniforms.clock.value]
    }
    const mid=capture(.57)
    assert.deepEqual(mid.slice(0,3),[true,true,true])
    assert.deepEqual(capture(0).slice(0,3),[false,false,false])
    assert.deepEqual(capture(.94).slice(0,3),[true,true,false])
    assert.deepEqual(capture(.57),mid)
    const rain=uniforms.rain.value
    assert.equal(rain.length,3)
    let last=.5
    for(const {x,y,z,w} of rain){
      assert.ok(Math.abs((x*x+z*z)/2.69**2+((y-.14)/4.57)**2-1)<1e-6)
      assert.ok(w>last&&w<.73)
      last=w
    }
    return {shape:[tip.array,(lotus as RenderNode).geometry.attributes.petal.array,rain],faces:(mantle as RenderNode).geometry.index.count}
  }finally{disposeTree(scene)}
}

test('Feather Sanctuary keeps the feather pairs, bloom and exact contact points through seek and LOD',()=>{
  const base=sample(recipe.id),coarse=sample(recipe.id,3)
  assert.ok(coarse.faces<base.faces/4)
  assert.deepEqual(coarse.shape,base.shape)
})

test('Feather Sanctuary rerolls the bloom, mantle and each contact deterministically',()=>{
  const base=sample(0),replay=sample(0),next=sample(4294967295)
  assert.deepEqual(base,replay)
  for(const [i,feature] of base.shape.entries())assert.notDeepEqual(feature,next.shape[i])
})
