import test from 'node:test'
import assert from 'node:assert/strict'
import {graphicsModes,graphicsQuality} from '../src/starfield/quality.js'
import {campaign} from '../src/starfield/campaign.js'

const fast={hardwareConcurrency:8,deviceMemory:8}
const weak={hardwareConcurrency:2,deviceMemory:2}
function frames(device,total,ms){
  let changes=0
  for(let i=0;i<total;i++)if(device.sample(ms))changes++
  return changes
}

test('existing careers use automatic quality, only valid explicit modes survive reload',()=>{
  assert.equal(campaign().graphics,'auto')
  for(const name of graphicsModes)assert.equal(campaign({graphics:name}).graphics,name)
  for(const name of ['low','max','__proto__',null,{},1])assert.equal(campaign({graphics:name}).graphics,'auto')
  assert.equal(graphicsQuality('auto',weak).level,'eco')
  assert.equal(graphicsQuality('auto',{deviceMemory:4}).level,'medium')
})

test('changing a live budget reports any startup resources that require reopening the game',()=>{
  const q=graphicsQuality('auto',fast)
  assert.ok(q.antialias&&!q.pending)
  frames(q,120,100)
  assert.equal(q.pending,false)
  q.select('eco')
  assert.equal(q.level,'eco')
  assert.equal(q.skyScale,1)
  assert.equal(q.pending,true)
  q.select('high')
  assert.equal(q.pending,false)
  const eco=graphicsQuality('eco',fast)
  assert.equal(eco.skyScale,.5)
  assert.equal(eco.antialias,false)
  assert.equal(eco.pending,false)
  eco.select('high')
  assert.equal(eco.pending,true)
})

test('temporary stalls and 30 Hz remote desktops retain pixel detail',()=>{
  const q=graphicsQuality('auto',fast)
  for(let i=0;i<16;i++){
    q.sample(i%2?175:1100)
    frames(q,36,1000/30)
  }
  assert.equal(q.level,'high')
  assert.equal(q.ratio(1920,1080,1),1)
  for(const value of [0,null,Infinity,-20,NaN])assert.equal(q.sample(value),false)
})

test('sustained overload changes only the presentation budget and recovery needs spare time',()=>{
  const q=graphicsQuality('auto',fast)
  frames(q,60,55)
  assert.equal(q.level,'medium')
  assert.equal(frames(q,250,16),0)
  assert.equal(frames(q,350,16),1)
  assert.equal(q.level,'high')
  assert.equal(frames(q,140,130),2)
  assert.equal(q.level,'low')
  assert.ok(q.density<.25)
  assert.ok(q.ratio(960,540)<.65)
  assert.equal(frames(q,60,76),0)
  assert.equal(frames(q,60,17),0)
  assert.equal(frames(q,510,17),1)
  assert.equal(q.level,'eco')
})

test('manual selection stays fixed, budgets cover high DPI without blurring a small view',()=>{
  const q=graphicsQuality('auto',fast)
  let previous=0
  for(const level of ['eco','medium','high']){
    q.select(level)
    assert.equal(q.mode,level)
    assert.equal(q.level,level)
    assert.equal(frames(q,600,100),0)
    assert.equal(frames(q,600,12),0)
    assert.equal(q.ratio(320,220,1),1)
    const native=q.ratio(1920,1080,1)
    assert.ok(native>previous)
    assert.ok(native<=1)
    previous=native
    const ratio=q.ratio(3840,2160,3)
    assert.ok(ratio**2*3840*2160<=2950001)
    assert.ok(Math.abs(ratio-q.ratio(2160,3840,3))<1e-8)
  }
  q.select('auto')
  assert.equal(q.level,'high')
})
