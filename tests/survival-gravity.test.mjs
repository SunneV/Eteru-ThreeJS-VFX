import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {triggerUltimate} from '../src/survival/ultimate.js'
import {gatherEnemies} from '../src/survival/gravity.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {raiseWard} from '../src/survival/enemyWard.js'

function measure(fps){
  const r=createRun({arena:false,ultimateId:'gravity'})
  r.ultimaCharge=100
  assert.ok(triggerUltimate(r))
  const c=r.cast
  const d=c.radius*.86
  const basic=spawnEnemy(r,'zombie',d,0)
  const locked=spawnEnemy(r,'bat',0,-d)
  const blocked=spawnEnemy(r,'skeleton',0,d)
  const out=spawnEnemy(r,'skeleton',c.radius+.01,0)
  const elite=spawnEnemy(r,'elite_oracle',-d,0)
  raiseWard(locked,20)
  r.walls.push({x:0,z:d*.83,hx:1.9,hz:.18,height:2})
  while(c.age<c.impact){
    const t=c.age
    c.age+=1/fps
    gatherEnemies(r,c,t)
  }
  assert.ok(c.duration>c.impact&&basic.x<d&&basic.x>1)
  assert.equal(locked.z,-d)
  assert.equal(elite.x,-d)
  assert.equal(out.x,c.radius+.01)
  assert.ok(blocked.z>=d*.83+.18)
  return [basic.x,blocked.z]
}

test('Gravity Hammer pulls at a fixed rate before impact and respects walls, wards and elites',()=>{
  const slow=measure(30),fast=measure(144)
  for(const i of [0,1])assert.ok(Math.abs(slow[i]-fast[i])<1e-6)
})
