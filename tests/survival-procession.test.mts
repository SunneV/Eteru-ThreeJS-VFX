import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {raiseWard} from '../src/survival/enemyWard.js'
import {crown,advanceCrowns} from '../src/survival/volleys/crown.js'
import {advanceEnemies} from '../src/survival/encounters.js'
import {rebuild} from '../src/survival/progression.js'

function court(){
  const r=createRun({heroId:'regent',arena:false})
  const add=(x,z=0,type='skeleton')=>{
    const e=spawnEnemy(r,type,x,z)
    e.maxHp=e.hp=1000
    return e
  }
  return {r,add,p:r.profiles.moon_crown}
}

test('a controlled bearer charges once through each victim then hands off to a living heir',()=>{
  const {r,p,add}=court()
  const a=add(2),b=add(4),d=add(4.32,.62),wall=add(7)
  raiseWard(wall,350)
  a.windup=.12
  a.action='fan'
  crown(r,p,a)
  const c=r.crowns[0]
  assert.equal(p.orders,2)
  assert.ok(c.marching&&a.commanded)
  assert.equal(a.action,null)
  assert.equal(a.windup,0)
  advanceEnemies(r,.012)
  assert.equal(a.x,2)
  let switched=false,hit=false
  for(let i=0;i<150;i++){
    advanceCrowns(r,.016)
    if(c.leg===1&&c.ramHits&&!hit){
      assert.ok(b.hp<1000||d.hp<1000)
      hit=true
    }
    if(!switched&&c.leg===2){
      switched=true
      assert.ok(!a.commanded&&c.target.commanded)
      assert.ok(c.target===b||c.target===d)
      assert.equal(c.visited.size,2)
      assert.ok(c.fromX>4)
      assert.equal(c.time,0)
      assert.ok(c.struck.size===0)
    }
  }
  assert.ok(switched&&hit)
  assert.ok(b.hp<1000&&d.hp<1000)
  assert.ok(r.enemies.every(e=>!e.commanded))
  assert.equal(r.crowns.length,0)
})

test('a stopped charge stays on the near side of a tomb and cannot pass through it',()=>{
  const {r,p,add}=court()
  const carrier=add(1),foe=add(4.2)
  r.walls.push({x:2.6,z:0,hx:.32,hz:1,height:3})
  crown(r,p,carrier)
  const c=r.crowns[0]
  assert.ok(c.wall)
  for(let n=0;n<40;n++)advanceCrowns(r,.025)
  assert.ok(carrier.x<2.6-.32&&!carrier.commanded)
  assert.equal(c.visited.size,1)
  assert.equal(foe.x,4.2)
})

test('a fallen bearer releases the crown and a shielded heir only yields shards',()=>{
  const {r,p,add}=court()
  const taken=add(2),next=add(4)
  raiseWard(next,400)
  crown(r,p,taken)
  taken.hp=0
  advanceCrowns(r,.02)
  const c=r.crowns[0]
  assert.equal(c.target,next)
  assert.ok(!c.marching&&!taken.commanded&&!next.commanded)
  advanceCrowns(r,p.windup+.01)
  assert.ok(next.ward<400&&r.wardBlades.length>0)
  assert.equal(next.x,4)
  const boss=add(1,3,'boss_count')
  boss.ward=0
  crown(r,p,boss)
  assert.ok(!boss.commanded)
})

test('only the Regent commands carriers and his evolution supports longer chains',()=>{
  const {r,p}=court()
  r.weapons.moon_crown=5
  r.evolved.moon_crown=true
  rebuild(r)
  assert.ok(r.profiles.moon_crown.orders>p.orders)
  const other=createRun({arena:false})
  other.weapons.moon_crown=4
  rebuild(other)
  assert.ok(!other.profiles.moon_crown.orders)
})
