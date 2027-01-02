import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {wallContact} from '../src/survival/arena.js'
import {monuments,updateRuins,RUIN_SPACING,SITE_CAPACITY,SHRINE_RADIUS} from '../src/survival/districts.js'
import {hurt} from '../src/survival/damage.js'
import {tendShrine} from '../src/survival/shrine.js'

test('all districts leave connected lanes and restore the same sites across boundaries',()=>{
  const r=createRun({seed:734})
  const first=structuredClone(r.walls)
  const pool=r.sites.slice()
  const names=new Set()
  for(let ix=-9;ix<=8;ix++){
    for(let iz=-5;iz<=4;iz++){
      r.x=ix*RUIN_SPACING
      r.z=iz*RUIN_SPACING
      updateRuins(r)
      names.add(r.district)
      assert.equal(r.sites.length,SITE_CAPACITY)
      const free=r.sites.filter(w=>w.site==='tree').length
      assert.equal(r.walls.length,SITE_CAPACITY-free+r.trees.length)
      for(const [j,w] of r.sites.entries()){
        assert.equal(w,pool[j])
        assert.ok(monuments[w.site])
        assert.equal(r.walls.includes(w),w.site!=='tree')
        if(w.site==='tree')assert.ok(r.trees.some(t=>t.x===w.x&&t.z===w.z))
      }
      for(const w of r.walls){
        assert.ok(Math.abs(w.x-r.x)-w.hx>=2.4)
        assert.ok(Math.abs(w.z-r.z)-w.hz>=2.4)
      }
      for(const [x,z] of [[RUIN_SPACING,0],[0,RUIN_SPACING]]){
        assert.equal(wallContact(r.walls,r.x,0,r.z,r.x+x,0,r.z+z,1.3),Infinity)
      }
    }
  }
  assert.equal(names.size,5)
  r.x=r.z=0
  updateRuins(r)
  assert.deepEqual(r.walls,first)
})

test('a blessing consumes a site across district reloads and wave boundaries',()=>{
  const r=createRun({seed:8,ultimateId:'angel'})
  const centre=r.shrines.find(w=>Math.abs(w.x)<9&&Math.abs(w.z)<9)
  r.hp=3
  const visit=()=>{r.x=centre.x;r.z=centre.z+SHRINE_RADIUS-.5}
  visit()
  tendShrine(r,.9)
  assert.ok(r.shrineTime>0&&r.hp===3)
  r.z+=.6
  tendShrine(r,.59)
  assert.equal(r.shrineTime,0)
  visit()
  for(let i=0;i<179;i++)tendShrine(r,1/60)
  assert.equal(r.hp,3)
  assert.equal(r.blessing,null)
  tendShrine(r,1/60)
  assert.deepEqual(r.blessing,{id:centre.id,x:centre.x,z:centre.z,age:0})
  assert.equal(r.hp,5.5)
  assert.equal(r.ultimaCharge,22)
  r.x=40
  updateRuins(r)
  r.x=0
  updateRuins(r)
  visit()
  tendShrine(r,2)
  assert.equal(r.blessing,null)
  assert.equal(r.hp,5.5)
  const id=centre.id
  r.waveIndex=2
  tendShrine(r,3)
  assert.equal(r.hp,5.5)
  assert.equal(r.shrineTime,0)
  assert.ok(r.spentShrines.has(id))
  r.x=240
  updateRuins(r)
  assert.ok(!r.shrines.some(w=>w.id===id))
  const other=r.shrines[0]
  r.x=other.x;r.z=other.z+2
  tendShrine(r,3)
  assert.equal(r.hp,8)
  const third=r.shrines.find(w=>w.id!==other.id)
  r.x=third.x;r.z=third.z+2
  tendShrine(r,3)
  assert.equal(r.hp,10)
  assert.equal(r.spentShrines.size,3)
  r.x=r.z=0
  updateRuins(r)
  const again=r.shrines.find(w=>w.id===id)
  r.x=again.x;r.z=again.z+2
  tendShrine(r,6)
  assert.equal(r.sanctuary,0)
  assert.equal(r.blessing,null)
  const fresh=createRun({seed:r.seed})
  fresh.x=again.x;fresh.z=again.z+2
  tendShrine(fresh,3)
  assert.equal(fresh.sanctuary,1)
  assert.ok(fresh.spentShrines.has(id))
})

test('a ready shrine always answers, even with full life and no ultimate',()=>{
  const r=createRun({seed:8})
  const w=r.shrines[0]
  r.x=w.x;r.z=w.z+2
  tendShrine(r,.1)
  assert.equal(r.shrineAt,w.id)
  assert.ok(r.shrineTime>0)
  r.cast={}
  tendShrine(r,3)
  assert.equal(r.sanctuary,0)
  r.cast=null
  tendShrine(r,2.9)
  assert.equal(r.sanctuary,1)
  assert.equal(r.shieldHits,0)
  assert.equal(r.ultimaCharge,0)
  assert.ok(r.blessing)
  tendShrine(r,5)
  assert.equal(r.sanctuary,1)
  assert.equal(r.shrineAt,w.id)
  assert.equal(hurt(r,4,'orb',.5,.1,null,true),'protected')
  assert.equal(r.hp,r.maxHp)
  assert.equal(r.absorbed,4)
  assert.equal(r.sanctuary,0)
  r.invuln=0
  assert.equal(hurt(r,4,'orb',.5,.1,null,true),'hit')
  assert.ok(r.hp<r.maxHp)
  r.x+=8
  tendShrine(r,.1)
  assert.equal(r.shrineAt,null)
})

test('exactly one shrine appears per 3 by 3 block, separated from its neighbours',()=>{
  let origin=0
  for(let seed=1;seed<=36;seed++){
    const r=createRun({seed})
    if(r.shrines.some(w=>Math.max(Math.abs(w.x),Math.abs(w.z))<RUIN_SPACING*.5))origin++
    for(let ix=-2;ix<=2;ix++)for(let iz=-2;iz<=2;iz++){
      r.x=(ix*3+1)*RUIN_SPACING
      r.z=(iz*3+1)*RUIN_SPACING
      updateRuins(r)
      const block=r.shrines.filter(w=>Math.max(Math.abs(w.x-r.x),Math.abs(w.z-r.z))<1.5*RUIN_SPACING)
      assert.equal(block.length,1)
      const shrine=block[0]
      for(const other of r.shrines){
        if(other!==shrine)assert.ok(Math.hypot(other.x-shrine.x,other.z-shrine.z)>24)
      }
    }
  }
  assert.ok(origin>0&&origin<18)
})

test('the initial gate does not bury a chest or block a starting direction',()=>{
  const r=createRun()
  for(const item of [...r.chests,...r.enemies]){
    assert.equal(wallContact(r.walls,item.x,0,item.z,item.x,0,item.z,item.radius),Infinity)
  }
  for(const angle of [0,.5,1,1.5]){
    assert.equal(wallContact(r.walls,0,0,0,7*Math.sin(Math.PI*angle),0,7*Math.cos(Math.PI*angle),.4),Infinity)
  }
  for(let n=0;n<40;n++)simulate(r,1/60)
  assert.equal(r.shrineTime,0)
})
