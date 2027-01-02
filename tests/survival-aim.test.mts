import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceAbilities} from '../src/survival/abilities.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {createRun,simulate} from '../src/survival/simulation.js'
import {clipPeak} from '../src/actors/clips.js'
import {attacks,clipTime} from '../src/survival/primary.js'
import {rebuild} from '../src/survival/progression.js'
import {computeMagicArrowPlan} from '../src/survival/stats.js'
import {shootArrows,moveProjectiles} from '../src/survival/projectiles.js'
import {aimGuide,castTarget} from '../src/survival/targeting.js'
import {triggerUltimate,advanceUltimate} from '../src/survival/ultimate.js'
import {flightClock,angelImpact,falcon} from '../src/survival/ultimateFx/flight.js'
import {forEachMeteor} from '../src/survival/ultimateFx/meteorPlan.js'

test('the Ranger starts with twin arrows without giving other spells a global multiplier',()=>{
  const r=createRun({arena:false,heroId:'ranger'})
  Object.assign(r.weapons,{orb:1,meteor:1})
  rebuild(r)
  assert.equal(r.profiles.bolt.count,2)
  assert.equal(r.profiles.orb.count,1)
  assert.equal(r.profiles.meteor.count,1)
  r.tuning.orb={count:1}
  r.passives.echo_duplicator=1
  rebuild(r)
  assert.equal(r.profiles.bolt.count,3)
  assert.equal(r.profiles.orb.count,3)
  assert.equal(r.profiles.meteor.count,2)
})

test('every extra arrow gradually increases the actual manual fan while the centre follows the cursor',()=>{
  const r=createRun({arena:false,heroId:'ranger'})
  Object.assign(r.input,{tx:1,tz:0,hasPointer:true})
  r.aimAngle=Math.PI/2
  let prior=0
  for(let n=1;n<=12;n++){
    const p={...r.profiles.bolt,count:n,volley:computeMagicArrowPlan(n)}
    const width=p.volley.at(-1).fanOffset*360/Math.PI
    if(n>1)assert.ok(width>prior&&width-prior<5.55)
    if(n===2)assert.ok(width<=4)
    prior=width
    shootArrows(r,p,castTarget(r,'bolt',p))
    moveProjectiles(r,.3)
    const shots=r.magicArrows.map(a=>Math.atan2(-a.z,a.x))
    assert.equal(shots.length,n)
    for(let i=0;i<n;i++){
      assert.ok(Math.abs(shots[i]-p.volley[i].fanOffset)<1e-5)
      assert.ok(Math.abs(shots[i]+shots[n-i-1])<1e-5)
    }
    r.magicArrows.length=0
  }
  assert.ok(prior>40&&prior<60)
})

test('the release frame follows the authored pose and cannot fire before a target arrives',()=>{
  for(const heroId of ['mage','ranger','witch']){
    const r=createRun({heroId,arena:false}),id=r.hero.startWeapon
    const p=r.profiles[id]
    assert.ok(Math.abs(clipTime(id,p.release/p.motion)-clipPeak(attacks[id].clip))<.00001)
    r.cooldowns[id]=0
    if(heroId!=='witch'){
      advanceAbilities(r,1/60)
      assert.equal(r.basic,null)
    }
    Object.assign(r.input,{hasPointer:true,tx:6,tz:0})
    for(let i=0;i<100&& !r.basic?.fired;i++)simulate(r,1/120)
    assert.ok(r.basic.fired&&r.basic.age>=p.release&&r.basic.age<p.release+.009)
    assert.equal(r.fireOrbs.length+r.magicArrows.length+Number(r.reap.active),p.count)
  }
})

test('pointer controls the primary while a purchased slash attacks its own nearest target',()=>{
  const r=createRun({heroId:'mage',arena:false})
  Object.assign(r.input,{tx:15,tz:0,hasPointer:true})
  const enemy=spawnEnemy(r,'zombie',-2,0)
  enemy.stun=8
  r.weapons.slash=1
  rebuild(r)
  r.cooldowns.slash=.01
  for(let i=0;i<30;i++)simulate(r,.016)
  assert.ok(r.swings[0].angle<0&&r.aimAngle>0)
  r.walls.push({x:4,z:0,height:1.8,hx:1,hz:2})
  const end=aimGuide(r,'orb',r.profiles.orb,{})
  assert.ok(end.x<3&&end.x>2.5)
})

test('the full Falcon flight locks its landing, carries the hero and launches defeated enemies only once',()=>{
  const r=createRun({arena:false,ultimateId:'angel'})
  Object.assign(r.input,{hasPointer:true,tx:8,tz:0})
  r.ultimaCharge=100
  const victim=spawnEnemy(r,'slime',8,.2)
  triggerUltimate(r)
  assert.equal(falcon.wingPitch,29)
  assert.equal(falcon.wingMotion,'falcon')
  assert.equal(flightClock(angelImpact),r.cast.flight.angel.contact)
  r.input.tx=-10
  advanceUltimate(r,angelImpact+.1)
  assert.ok(r.x>6&&r.x<8)
  assert.equal(victim.hp,0)
  assert.equal(r.falling.length,1)
  assert.equal(r.kills,1)
  for(let i=0;i<120;i++)simulate(r,1/60)
  assert.equal(r.falling.length,0)
  assert.equal(r.kills,1)
  assert.equal(r.cast,null)
})

test('each meteor lands once at its modelled centre regardless of the frame interval',()=>{
  for(const dt of [.008,.016,.045,.18]){
    const r=createRun({ultimateId:'meteors',arena:false})
    r.ultimateLevel=5
    rebuild(r)
    const expected=[],actual=[]
    r.fx={windup(){},blast(){},ultimate(){},crater(x,z,radius){actual.push([x,z,radius])}}
    r.ultimaCharge=100
    triggerUltimate(r)
    forEachMeteor(r.cast,(x,z,size)=>expected.push([x,z,2.1*size]))
    while(r.cast)advanceUltimate(r,dt)
    assert.deepEqual(actual.sort(),expected.sort())
  }
})
