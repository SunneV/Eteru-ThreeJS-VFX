import test from 'node:test'
import assert from 'node:assert/strict'
import {createQualityController} from '../src/survival/quality.js'
import {meadowRadii} from '../src/survival/grass.js'
import {PACKED_ROOTS,TILE_CELLS} from '../src/survival/grassShader.js'

test('a single shader hitch is isolated while recurring slow frames reduce detail',()=>{
  const tier=createQualityController()
  for(let n=0;n<60;n++)tier.sample(1/60)
  tier.sample(.32)
  assert.equal(tier.lod,2)
  for(let n=0;n<80;n++)tier.sample(n%5===0?.033:.01)
  assert.equal(tier.lod,1)
  for(let n=0;n<80;n++)tier.sample(1/35)
  assert.equal(tier.lod,0)
})

test('an unsuccessful recovery backs off and an explicit choice stays locked',()=>{
  const tier=createQualityController(1)
  const feed=(count,seconds)=>{for(let n=0;n<count;n++)tier.sample(seconds)}
  feed(7*60,1/60)
  assert.equal(tier.lod,2)
  for(let n=0;n<50&&tier.lod===2;n++)tier.sample(1/35)
  assert.equal(tier.lod,1)
  feed(7*60,1/60)
  assert.equal(tier.lod,1)
  feed(8*60,1/60)
  assert.equal(tier.lod,2)
  tier.set('high')
  feed(150,1/28)
  assert.equal(tier.lod,2)
  assert.ok(Math.abs(tier.fps-28)<.01)
})

test('the meadow extends beyond twice the former horizon with no double roots',()=>{
  assert.equal(PACKED_ROOTS+(TILE_CELLS/2)**2,TILE_CELLS**2)
  for(const [lod,old] of [17,22,28].entries()){
    const rings=meadowRadii[lod]
    assert.ok(rings.at(-1)>=2*old)
    assert.ok(rings.every((radius,i)=>i===0||radius>rings[i-1]))
  }
})
