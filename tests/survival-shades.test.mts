import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {moonstep,advanceLunar} from '../src/survival/volleys/lunar.js'
import {activeShades,advanceShades,leaveShade} from '../src/survival/volleys/shades.js'
import {createPreview} from '../src/survival/preview.js'

function phantom(level=1,evolved=false){
  const r=createRun({heroId:'phantom',arena:false})
  r.weapons.moonstep=level
  r.evolved.moonstep=evolved
  rebuild(r)
  r.stats.critChance=0
  return r
}

function put(r,x,z=0){
  leaveShade(r,{x,z,launch:.25,target:{x:x+2,z},p:r.profiles.moonstep})
}

test('Moonstep begins with one shade and expands one slot at a time even with global extra projectiles',()=>{
  for(const [rank,ascended,expected] of [[1,false,1],[2,false,2],[3,false,2],[4,false,3],[6,false,4],[6,true,5]] as const){
    const r=phantom(rank,ascended)
    r.passives.echo_duplicator=1
    r.tuning.moonstep={count:3}
    rebuild(r)
    const p=r.profiles.moonstep
    assert.equal(p.traps,expected)
    const mark=spawnEnemy(r,'zombie',11,0)
    moonstep(r,p,mark)
    assert.equal(r.lunar.length,p.count)
    assert.equal(activeShades(r),expected)
  }
})

test('shades explode independently, once each, including on a swept contact',()=>{
  const r=phantom(6,true)
  for(let i=0;i<5;i++)put(r,8*i)
  advanceShades(r,.65)
  assert.equal(activeShades(r),5)
  for(let j=0;j<5;j++){
    const e=spawnEnemy(r,'zombie',8*j,.1)
    e.hp=e.maxHp=100
    e.prevX=8*j-3.1;e.prevZ=.1
    advanceShades(r,1/60)
    assert.equal(e.hp,100)
    assert.equal(activeShades(r),4-j)
    advanceShades(r,.11)
    assert.ok(e.hp<100)
    advanceShades(r,.4)
    assert.equal(r.score.moonstep.hits,j+1)
  }
  assert.equal(r.shades.length,0)
})

test('the oldest trap burns out quietly and solid walls block the trigger',()=>{
  const r=phantom()
  put(r,-4)
  advanceShades(r,.57)
  put(r,2)
  advanceShades(r,.51)
  assert.equal(r.shades.length,1)
  assert.equal(r.shades[0].x,2)
  r.walls.push({x:2.48,z:0,height:1.75,hx:.12,hz:.66})
  const e=spawnEnemy(r,'zombie',2.93,0)
  advanceShades(r,.6)
  assert.equal(activeShades(r),1)
  assert.equal(e.hp,e.maxHp)
  for(let i=0;i<160;i++)advanceLunar(r,.05)
  assert.equal(r.shades.length,0)
  assert.equal(r.score.moonstep,undefined)
})

test('a secondary Moonstep has a spectral archer, not the Phantom trap passive',()=>{
  const r=createRun({heroId:'knight',arena:false})
  r.weapons.moonstep=3
  rebuild(r)
  put(r,0)
  const e=spawnEnemy(r,'zombie',.1,0)
  for(let i=0;i<45;i++)advanceShades(r,1/60)
  assert.equal(e.hp,e.maxHp)
  assert.equal(r.shades.length,0)
})

test('the actual Moonstep rehearsal shows an enemy detonating an armed shade',()=>{
  const r=phantom()
  const demo=createPreview(r,{target:'moonstep'},{})
  let detonated=false
  for(let i=0;i<145;i++){
    demo.step(1/60)
    if(demo.run.shades.some(s=>s.detonated))detonated=true
  }
  assert.ok(detonated)
  assert.equal(r.shades.length,0)
})
