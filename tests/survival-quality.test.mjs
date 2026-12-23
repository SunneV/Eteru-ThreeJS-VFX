import test from 'node:test'
import assert from 'node:assert/strict'
import {HANDHELD,createQualityController} from '../src/survival/quality.js'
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
  const tier=createQualityController({start:1})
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

test('a phone starts light, sheds pixels below Low and never climbs to High by itself',()=>{
  const tier=createQualityController(HANDHELD)
  const feed=(count,seconds)=>{for(let n=0;n<count;n++)tier.sample(seconds)}
  const at=()=>[tier.lod,tier.relief]
  assert.deepEqual(at(),[0,0])
  // Somewhat slow is one step after half a second, half the rate is two.
  feed(28,1/45)
  assert.deepEqual(at(),[0,1])
  tier.set('auto')
  feed(200,1/30)
  assert.deepEqual(at(),[0,2])
  // What failed once waits longer each time instead of failing again soon.
  feed(60*15,1/60)
  assert.deepEqual(at(),[0,2])
  feed(60*300,1/60)
  assert.deepEqual(at(),[1,0])
  tier.set('high')
  assert.equal(tier.lod,2)
  tier.set('auto')
  assert.equal(tier.lod,1)
  tier.set('low')
  assert.deepEqual(at(),[0,1])
  feed(60,1/40)
  assert.deepEqual(at(),[0,2])
  feed(60*300,1/60)
  assert.deepEqual(at(),[0,1])
  const desk=createQualityController()
  desk.set('low')
  assert.deepEqual([desk.lod,desk.relief],[0,0])
})

test('the meadow extends beyond twice the former horizon with no double roots',()=>{
  assert.equal(PACKED_ROOTS+(TILE_CELLS/2)**2,TILE_CELLS**2)
  for(const [lod,old] of [17,22,28].entries()){
    const rings=meadowRadii[lod]
    assert.ok(rings.at(-1)>=2*old)
    assert.ok(rings.every((radius,i)=>i===0||radius>rings[i-1]))
  }
})
