import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {hit} from '../src/survival/damage.js'
import {advanceEnemies} from '../src/survival/encounters.js'
import {raiseWard,hurtRadius,updateWard} from '../src/survival/enemyWard.js'
import {advanceTides,releaseTide,startTide} from '../src/survival/count.js'
import {phases} from '../src/survival/patterns.js'
import {triggerUltimate} from '../src/survival/ultimate.js'

function encounter(){
  const r=createRun({arena:false,ultimateId:'pillar'})
  r.stats.critChance=0
  const e=spawnEnemy(r,'boss_count',0,4)
  return {r,e}
}

test('the hex lattice absorbs first, transfers overkill, and regenerates only after a full break',()=>{
  const {r}=encounter()
  const e=spawnEnemy(r,'elite_oracle',3,5)
  const hp=e.hp,ward=e.ward
  assert.ok(ward>0&&hurtRadius(e)>e.radius)
  hit(r,e,'bolt',ward-1,0,1)
  assert.equal(e.hp,hp)
  assert.equal(e.ward,1)
  updateWard(r,e,12)
  assert.equal(e.ward,1)
  hit(r,e,'bolt',4,0,1)
  assert.equal(e.hp,hp-3)
  assert.equal(hurtRadius(e),e.radius)
  assert.equal(r.score.bolt.damage,ward+3)
  assert.ok(e.wardBurst>0)
  updateWard(r,e,8.48)
  assert.equal(e.ward,0)
  updateWard(r,e,.03)
  assert.equal(e.ward,ward)
  const guard=spawnEnemy(r,'elite_skeleton',0,0)
  assert.ok(guard.ward>0)
  hit(r,guard,'bolt',guard.ward,0,-1)
  updateWard(r,guard,60)
  assert.equal(guard.ward,0)
})

test('normal wards first appear on wave three and stay deterministic',()=>{
  const sample=wave=>{
    const r=createRun({arena:false,seed:173})
    r.waveIndex=wave
    return Array.from({length:64},()=>spawnEnemy(r,'skeleton',1,1).ward||0)
  }
  assert.equal(sample(2).filter(Boolean).length,0)
  assert.ok(sample(3).filter(Boolean).length>3)
  assert.deepEqual(sample(6),sample(6))
  assert.ok(sample(6).filter(Boolean).length>sample(3).filter(Boolean).length)
})

test('the Count commits to his telegraph and renews his ward once per phase',()=>{
  const {e,r}=encounter()
  assert.equal(e.ward,phases[0].ward)
  e.teleCd=0
  advanceEnemies(r,e.teleCd+.01)
  assert.equal(e.action,'hunt')
  e.hp=e.maxHp*.64
  advanceEnemies(r,.22)
  assert.equal(e.stage,0)
  advanceEnemies(r,.7)
  assert.equal(r.enemyOrbs.length,3)
  advanceEnemies(r,.01)
  assert.equal(e.stage,1)
  assert.equal(e.ward,phases[1].ward)
  hit(r,e,'slash',e.ward,0,1)
  advanceEnemies(r,.4)
  assert.equal(e.action,'tide')
  assert.equal(e.ward,0)
  const first=e.windup
  advanceEnemies(r,first)
  e.hp=e.maxHp*.3
  advanceEnemies(r,1.4)
  advanceEnemies(r,.01)
  assert.equal(e.stage,2)
  advanceEnemies(r,.4)
  assert.equal(e.action,'tide')
  assert.ok(e.windup<first)
  assert.equal(e.ward,phases[2].ward)
})

test('crossing the tide resolves exactly once, including a safe gap or an i-frame',()=>{
  for(const fps of [20,30,60,144]){
    for(const mode of ['safe','hit','immune','outside']){
      const {e,r}=encounter()
      e.stage=2
      e.teleAngle=Math.PI*.64
      startTide(e)
      releaseTide(r,e)
      const dir=e.gap+(mode==='safe'?0:e.opening+.2),d=mode==='outside'?18:7
      r.x=e.x+Math.sin(dir)*d
      r.z=e.z+Math.cos(dir)*d
      if(mode==='immune')r.invuln=.6
      const hp=r.hp
      for(let f=0;f<fps*2;f++){
        r.invuln=Math.max(0,r.invuln-1/fps)
        advanceTides(r,1/fps)
      }
      assert.equal(r.hp,mode==='hit'?hp-e.damage-1:hp)
      assert.equal(r.tides.length,0)
    }
  }
})

test('a finisher clears a tide and cracks the Count’s ward, keeping its boss damage',()=>{
  const {r,e}=encounter()
  raiseWard(e,999)
  startTide(e)
  releaseTide(r,e)
  r.ultimaCharge=100
  assert.equal(triggerUltimate(r),true)
  r.weapons={}
  const damage=r.cast.damage
  for(let i=0;i<180&&!r.cast?.hitIds.has(e.id);i++)simulate(r,1/60)
  assert.equal(e.ward,0)
  assert.equal(r.tides.length,0)
  assert.ok(Math.abs((e.maxHp-e.hp)-damage)<.011)
  assert.equal(e.stun<.45,true)
})
