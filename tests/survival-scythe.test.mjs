import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRun} from '../src/survival/simulation.js'
import {advanceReap,startReap} from '../src/survival/scythe.js'
import {createScytheFx} from '../src/survival/scytheFx.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {TAU} from '../src/survival/arena.js'

function encounter(evolved,heroId='witch'){
  const r=createRun({heroId,arena:false})
  r.weapons.aura=3
  r.evolved.aura=evolved
  rebuild(r)
  r.aimAngle=2.84
  r.hp=2
  startReap(r,r.profiles.aura)
  for(let i=0;i<8;i++){
    const a=r.reap.start-TAU*(i+.5)/8
    const e=spawnEnemy(r,'zombie',Math.sin(a)*2.65,Math.cos(a)*2.65)
    e.hp=e.maxHp=100
  }
  return r
}

test('the scythe hits successive enemies once, then heals on the second contact',()=>{
  const r=encounter(false)
  const {duration}=r.profiles.aura
  advanceReap(r,duration*.08)
  assert.equal(r.score.aura.hits,1)
  assert.ok(r.enemies[0].hp<100&&r.enemies[7].hp===100)
  assert.equal(r.hp,2)
  advanceReap(r,duration*.19)
  assert.equal(r.score.aura.hits,2)
  assert.ok(r.hp>2)
  assert.ok(Math.hypot(r.enemies[0].kx,r.enemies[0].kz)>0)
  for(let i=0;i<90;i++)advanceReap(r,1/60)
  assert.equal(r.score.aura.hits,8)
  assert.equal(r.reap.active,false)
})

test('Midnight Harvest has two complete turns at all frame rates, with solid cover',()=>{
  for(const fps of [20,30,60,144]){
    const r=encounter(true)
    const target=r.enemies[1]
    r.walls=[{x:target.x*.6,z:target.z*.6,hx:.12,hz:.12,height:2}]
    for(let i=0;i<2*fps;i++)advanceReap(r,1/fps)
    assert.equal(r.score.aura.hits,14)
    assert.equal(target.hp,100)
    assert.equal(r.reap.active,false)
  }
})

test('an incantation summons a separate weapon without a primary attack or any live knight socket',t=>{
  const r=encounter(true,'knight')
  const root=new T.Group(),fx=createScytheFx(root)
  t.after(()=>fx.dispose())
  const ghost=root.getObjectByName('Summoned scythe')
  for(const lod of [2,1,0]){
    advanceReap(r,.06)
    fx.sync(r,null,null,lod)
    assert.equal(ghost.visible,true)
    assert.ok(ghost.matrixWorld.elements.every(Number.isFinite))
    assert.equal(r.basic,null)
    assert.equal(r.swings.length,0)
  }
  fx.reset()
  assert.equal(root.children[0].visible,false)
})
