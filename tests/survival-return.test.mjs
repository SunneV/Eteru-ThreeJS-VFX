import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {fireWaves,advanceWaves,returnPoint} from '../src/survival/crescent.js'
import {advanceCrowns,crown} from '../src/survival/volleys/crown.js'
import {raiseWard} from '../src/survival/enemyWard.js'
import {MAX_CRESCENTS,MAX_WAVES} from '../src/survival/arena.js'

function victim(run,x,z){
  const e=spawnEnemy(run,'zombie',x,z)
  e.maxHp=e.hp=1000
  return e
}

test('Moon Duelist returns down opposite flanks and both cuts follow the moving hero',()=>{
  for(const dt of [1/15,1/60,1/144]){
    const r=createRun({heroId:'duelist',arena:false})
    r.stats.critChance=0
    const p=r.profiles.wave
    const left=victim(r,-4.05,5.25),right=victim(r,4.05,5.25),centre=victim(r,0,5.25)
    fireWaves(r,p,{x:0,z:13})
    for(let i=0;i<200&&r.aetherWaves[0]?.returning;i++)advanceWaves(r,dt)
    assert.equal(r.aetherWaves.length,2)
    assert.equal(centre.hp,1000-p.damage)
    assert.equal(left.hp+right.hp,2000)
    const [a,b]=r.aetherWaves
    const mid=returnPoint(a,.5,{}),other=returnPoint(b,.5,{})
    assert.ok(Math.abs(mid.x)>3&&mid.x===-other.x)
    assert.equal(mid.z,other.z)
    for(let i=0;i<250&&r.aetherWaves.length;i++){
      r.x+=dt*1.35
      advanceWaves(r,dt)
    }
    assert.equal(r.aetherWaves.length,0)
    assert.ok(left.hp<1000&&left.hp===right.hp)
    assert.ok(Math.abs((a.x+Math.sin(a.angle)*a.radius*.75)-r.x)<.001)
    assert.ok(Math.abs((b.z+Math.cos(b.angle)*b.radius*.75)-r.z)<.001)
  }
})

test('an obstacle only blocks its own returning blade and secondary crescents never split',()=>{
  const r=createRun({heroId:'duelist',arena:false})
  const left=victim(r,-4.09,4.8),right=victim(r,4.09,4.8)
  r.walls.push({x:-2.8,z:8.4,hx:1.04,hz:1.4,height:1.56})
  fireWaves(r,r.profiles.wave,{x:0,z:12})
  for(let i=0;i<36;i++)advanceWaves(r,.08)
  assert.ok(right.hp<1000)
  assert.equal(left.hp,1000)
  const mage=createRun({heroId:'mage',arena:false})
  mage.weapons.wave=1
  rebuild(mage)
  fireWaves(mage,mage.profiles.wave,{x:0,z:12})
  for(let i=0;i<36;i++){
    advanceWaves(mage,.08)
    assert.ok(!mage.aetherWaves.some(w=>w.side))
  }
})

test('an entire fan can divide without exhausting the blade pool',()=>{
  const r=createRun({heroId:'duelist',arena:false})
  fireWaves(r,{...r.profiles.wave,count:MAX_CRESCENTS},{x:0,z:12})
  advanceWaves(r,1.17)
  assert.equal(r.aetherWaves.length,MAX_CRESCENTS*2)
  fireWaves(r,{...r.profiles.wave,count:MAX_CRESCENTS},{x:0,z:12})
  assert.equal(r.aetherWaves.length,MAX_WAVES)
})

test('Moon Crown is an enemy-centred well and does not move a ward bearer or the boss',()=>{
  const r=createRun({heroId:'regent',arena:false})
  const p=r.profiles.moon_crown
  const mark=victim(r,0,4)
  raiseWard(mark,1)
  const pull=victim(r,2,4),boss=victim(r,-2,4),other=victim(r,0,5)
  boss.isBoss=true
  raiseWard(other,65)
  crown(r,p,mark)
  mark.z+=.14
  advanceCrowns(r,.13)
  assert.equal(r.lunar.length,0)
  assert.equal(r.crowns[0].z,mark.z)
  assert.ok(pull.kx<0)
  assert.equal(other.kz,0)
  assert.equal(boss.kx,0)
  assert.equal(pull.hp,1000)
  advanceCrowns(r,p.windup)
  assert.equal(mark.ward,0)
  assert.ok(pull.hp<1000)
  const after=pull.hp
  advanceCrowns(r,1.5)
  assert.ok(pull.hp<after)
  assert.equal(r.crowns.length,0)
})
