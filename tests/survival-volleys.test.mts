import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createRun} from '../src/survival/simulation.js'
import {raiseWard} from '../src/survival/enemyWard.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {castTarget} from '../src/survival/targeting.js'
import {advanceAbilities} from '../src/survival/abilities.js'
import {prepareDash,releaseDash} from '../src/survival/movement.js'
import {createSkyFx} from '../src/survival/skyFx.js'
import {cleave,advanceFurrows} from '../src/survival/volleys/furrows.js'
import {rain,advanceRain} from '../src/survival/volleys/amber.js'
import {crown,advanceCrowns} from '../src/survival/volleys/crown.js'
import {moonstep,advanceLunar} from '../src/survival/volleys/lunar.js'

const ids=['furrows','amber','moon_crown','moonstep']
function stage(ids,rank=1){
  const run=createRun({arena:false,seed:921})
  run.weapons=Object.fromEntries(ids.map(id=>[id,rank]))
  rebuild(run)
  run.stats.critChance=0
  return run
}

function dummy(run,x,z){
  const e=spawnEnemy(run,'skeleton',x,z)
  e.hp=e.maxHp=100
  return e
}

function advance(run,step,seconds,rate=60){
  for(let i=0;i<Math.round(rate*seconds);i++){
    step(run,1/rate)
    run.elapsed+=1/rate
  }
}

test('Crescent Furrows forks only after contact and cannot revisit a sibling target',()=>{
  const r=stage(['furrows'])
  const first=dummy(r,0,3),left=dummy(r,-2,4),right=dummy(r,2,4)
  cleave(r,r.profiles.furrows,first)
  advance(r,advanceFurrows,.12)
  assert.equal(first.hp,100)
  assert.equal(r.furrows.length,1)
  advance(r,advanceFurrows,.17)
  assert.ok(first.hp<100)
  assert.equal(left.hp,100)
  assert.equal(r.furrows.filter(b=>b.depth===1).length,2)
  advance(r,advanceFurrows,1)
  assert.equal(r.score.furrows.hits,3)
  assert.ok(left.hp<100&&right.hp<100)
  assert.equal(r.furrows.length,0)
  r.walls.push({x:0,z:1.55,hx:1,hz:.15,height:1.3})
  cleave(r,r.profiles.furrows,first)
  advance(r,advanceFurrows,1.3)
  assert.equal(r.score.furrows.hits,3)
})

test('Amber Rain roots its pools to the floor and slows enemies arriving after the hit',()=>{
  const r=stage(['amber']),first=dummy(r,2,0)
  rain(r,r.profiles.amber,first)
  advance(r,advanceRain,1.34)
  assert.equal(r.amber.length,4)
  const late=dummy(r,2,0)
  advance(r,advanceRain,.12)
  assert.equal(late.hp,100)
  assert.equal(late.slowMult,r.profiles.amber.slowMult)
  advance(r,advanceRain,2)
  assert.equal(r.amber.length,0)
  r.walls.push({x:2,z:0,hx:3,hz:3,height:2.4})
  rain(r,r.profiles.amber,late)
  advance(r,advanceRain,1.44)
  assert.equal(r.amber.length,0)
  assert.equal(late.hp,100)
})

test('Moon Crown favours a ward, ramps successive contacts and transfers unused gems',()=>{
  const r=stage(['moon_crown']),p=r.profiles.moon_crown
  const weak=dummy(r,0,2),elite=dummy(r,3,0)
  raiseWard(elite,30)
  assert.equal(castTarget(r,'moon_crown',p),elite)
  crown(r,p,elite)
  advance(r,advanceCrowns,1.6)
  assert.equal(r.score.moon_crown.hits,4)
  assert.ok(elite.ward<30-p.breaker*p.count*p.damage)
  elite.ward=0
  elite.hp=.15
  crown(r,{...p,interval:.36},elite)
  advance(r,advanceCrowns,2.4)
  assert.equal(elite.hp,0)
  assert.ok(weak.hp<100)
  assert.equal(r.crowns.length,0)
})

test('Moonstep adds one echo on an actual dash within the window and never moves the player on cast',()=>{
  for(const [timing,count] of [[.18,3],[.85,2]]){
    const r=stage(['moonstep'])
    const enemy=dummy(r,4,0)
    moonstep(r,r.profiles.moonstep,enemy)
    advance(r,advanceLunar,timing)
    assert.equal(r.x,0)
    assert.equal(r.z,0)
    assert.equal(prepareDash(r),true)
    assert.equal(releaseDash(r),true)
    advance(r,advanceLunar,1.77)
    assert.equal(r.score.moonstep.hits,count)
    assert.ok(enemy.stun>0)
    assert.equal(r.afterimage,null)
  }
})

test('Every volley contributes its own damage, opens its own sigil and respects collision walls',()=>{
  for(const id of ids){
    const r=stage([id])
    const enemy=dummy(r,0,4)
    advance(r,advanceAbilities,1/6)
    assert.ok(r.sigils[id].charge>0,id)
    advance(r,advanceAbilities,1.8)
    assert.ok(enemy.hp<100,id)
    assert.ok(r.score[id].hits>0,id)
    assert.deepEqual(Object.keys(r.score),[id])
  }
})

test('A full evolved volley stays finite and fits the instance budgets at every LOD',()=>{
  const scene=new Scene(),fx=createSkyFx(scene)
  const r=stage(ids,6)
  for(const id of ids){
    r.evolved[id]=true
    r.tuning[id]={count:3,haste:.72,scale:.63}
  }
  r.bonusStats.amount=2
  r.bonusStats.attackSpeed=2.3
  rebuild(r)
  for(let i=0;i<100;i++){
    const a=2.399*i,d=3+(i%7)
    const e=dummy(r,Math.sin(a)*d,Math.cos(a)*d)
    e.hp=e.maxHp=5000
  }
  for(let i=0;i<230;i++){
    advance(r,advanceAbilities,1/30,30)
    fx.sync(r,i%3)
    scene.traverseVisible((mesh:RenderNode)=>{
      if(!mesh.isInstancedMesh)return
      assert.ok(mesh.count<=mesh.instanceMatrix.count,mesh.name)
      assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite),mesh.name)
    })
  }
  for(const id of ids)assert.ok(r.score[id]?.hits>0,id)
  fx.dispose()
})
