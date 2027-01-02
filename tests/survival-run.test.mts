import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {advanceShield} from '../src/survival/shield.js'
import {advanceUltimate,triggerUltimate} from '../src/survival/ultimate.js'
import {prepareDash,releaseDash} from '../src/survival/movement.js'
import {nearbyGold,missingCoins} from '../src/survival/arena.js'
import {buyChest,choose,gather,rebuild,reroll} from '../src/survival/progression.js'
import {spawnChest,spawnEnemy} from '../src/survival/entities.js'
import {hit,hurt} from '../src/survival/damage.js'
import {advanceAbilities} from '../src/survival/abilities.js'
import {moveProjectiles,raiseNeedles,shootEnemy,shootFire} from '../src/survival/projectiles.js'
import {previewBuild,localChoice,skillChoice} from '../src/survival/upgrades.js'
import {rollLevelUpChoices} from '../src/survival/rewards.js'
import {WAVES,UPGRADE_TIERS} from '../src/survival/data.js'
import {intensity} from '../src/survival/encounters.js'
import {loadSurvivalSave,resetSurvivalSave,purchase,recordRunStats} from '../src/survival/storage.js'

function scene(weapons={}){
  const run=createRun({arena:false})
  run.weapons=weapons
  rebuild(run)
  return run
}

test('no hit is charged twice, layers break and grow back automatically',()=>{
  const r=scene({shield_parry:5})
  assert.equal(r.shieldLayers,2)
  const radius=r.shieldRadius
  for(let i=0;i<3;i++){
    r.invuln=0
    hurt(r,3,'Knight',0,1)
    assert.equal(hurt(r,3,'Knight',0,1),'immune')
  }
  assert.equal(r.hp,r.maxHp)
  assert.equal(r.blocks,3)
  assert.equal(r.shieldLayers,1)
  assert.ok(r.shieldRadius<radius)
  advanceShield(r,r.profiles.shield_parry.cooldown)
  assert.equal(r.shieldLayers,2)
  assert.equal(r.shieldHits,4)
  assert.equal(r.shieldRadius,radius)
})

test('one guided shot fractures two separate shells before reaching the hero',()=>{
  const r=scene({shield_parry:5})
  shootEnemy(r,{x:0,z:5,name:'Oracle',isElite:true},Math.PI,4,0.38,true)
  const ages=[]
  let before=r.shieldLayers
  for(let i=0;i<200;i++){
    simulate(r,0.016)
    if(r.shieldLayers!==before){ages.push(r.elapsed);before=r.shieldLayers}
  }
  assert.equal(ages.length,2)
  assert.ok(ages[1]-ages[0]>=0.23)
  assert.equal(r.blocks,2)
  assert.ok(r.hp<r.maxHp)
})

test('a standard orb reflects in the direction of its caster',()=>{
  const r=scene({shield_parry:1})
  shootEnemy(r,{x:0,z:2.45,name:'Caster'},Math.PI)
  for(let i=0;i<12;i++)simulate(r,0.016)
  assert.equal(r.shieldHits,1)
  assert.equal(r.enemyOrbs[0].reflected,true)
  assert.ok(r.enemyOrbs[0].vz>0)
})

test('a dash stops at a wall, rift travel lands exactly where the preview indicated',()=>{
  for(const level of [1,2,3]){
    const r=scene()
    r.dashLevel=level
    rebuild(r)
    r.walls.push({x:2,z:0,hx:0.3,hz:1.4,height:1.8})
    Object.assign(r.input,{tx:5,tz:0,hasPointer:true})
    assert.ok(prepareDash(r))
    for(let i=0;i<12;i++)simulate(r,0.016)
    const preview=r.dashPreview.bx
    assert.ok(level<3?preview<1.5:preview===5)
    assert.ok(releaseDash(r))
    for(let i=0;i<28;i++)simulate(r,0.016)
    assert.ok(Math.abs(r.x-preview)<0.02)
    assert.equal(r.dashCharges,0)
    assert.equal(prepareDash(r),false)
  }
})

test('elemental trails hit only on the trace and stop after their lifetime',()=>{
  for(const element of ['fire','earth','ice']){
    const r=scene()
    r.dashLevel=3
    r.element=element
    rebuild(r)
    r.input.x=1
    prepareDash(r)
    releaseDash(r)
    r.input.x=0
    const a=spawnEnemy(r,'zombie',4,0),b=spawnEnemy(r,'zombie',4,4)
    a.speed=b.speed=0
    for(let i=0;i<240;i++)simulate(r,0.016)
    assert.ok(a.hp<a.maxHp)
    assert.equal(b.hp,b.maxHp)
    assert.equal(r.dashes.length,0)
  }
})

test('cinematic time, contact and the damage front agree for each finisher',()=>{
  for(const id of ['angel','meteors','pillar','gravity']){
    const r=scene()
    r.ultimateId=id
    rebuild(r)
    const radius=r.profiles.ultimate.radius
    const a=spawnEnemy(r,'slime',0,1),b=spawnEnemy(r,'elite_oracle',radius-0.1,0)
    const out=spawnEnemy(r,'zombie',0,radius+0.01)
    const boss=spawnEnemy(r,'boss_count',0,4)
    r.ultimaCharge=100
    assert.ok(triggerUltimate(r))
    assert.ok(!triggerUltimate(r))
    assert.ok(advanceUltimate(r,r.cast.impact-.15)<0.1)
    assert.equal(a.hp,a.maxHp)
    advanceUltimate(r,0.25)
    assert.equal(a.hp,0)
    assert.ok(b.hp>0)
    advanceUltimate(r,0.36)
    assert.equal(b.hp,0)
    assert.equal(out.hp,out.maxHp)
    assert.ok(boss.hp>0&&boss.hp<boss.maxHp)
    assert.equal(r.score.ultimate.hits,3)
    advanceUltimate(r,r.cast.duration)
    assert.equal(r.cast,null)
  }
})

test('walls intercept the fireball before the target, even on a long step',()=>{
  const r=scene({orb:1})
  const e=spawnEnemy(r,'bat',9,0)
  r.walls.push({x:3,z:0,hx:0.3,hz:2,height:1.85})
  shootFire(r,r.profiles.orb,e)
  moveProjectiles(r,0.95)
  assert.equal(r.fireOrbs.length,0)
  assert.equal(e.hp,e.maxHp)
})

test('crystal halo locks zero, one, two or three distinct nearest enemies',()=>{
  for(let level=1;level<=4;level++){
    const r=scene({needles:level})
    for(const z of [6,4,5,3])spawnEnemy(r,'bat',0,z)
    raiseNeedles(r,r.profiles.needles)
    const targets=new Set(r.needles.map(n=>n.target?.z).filter(Boolean))
    assert.deepEqual([...targets],[3,4,5].slice(0,level-1))
  }
})

test('upgrading a single projectile skill leaves the rest untouched, global echo works for future spells',()=>{
  const r=scene({orb:1,bolt:1})
  const local=previewBuild(r,localChoice(r,'orb','count',UPGRADE_TIERS.rare))
  assert.equal(local.profiles.orb.count,2)
  assert.equal(local.profiles.bolt.count,1)
  assert.equal(r.profiles.orb.count,1)
  const global=previewBuild(local,skillChoice(local,'echo_duplicator',UPGRADE_TIERS.legendary))
  const next=previewBuild(global,skillChoice(global,'meteor',UPGRADE_TIERS.common))
  assert.equal(next.profiles.bolt.count,2)
  assert.equal(next.profiles.meteor.count,2)
  assert.equal(next.profiles.orb.count,3)
})

test('global echo requires an independent rare ticket even with maximum luck',()=>{
  const r=scene({orb:1})
  const all=rollLevelUpChoices(r,100,{luck:2.5,rng:()=>0.999})
  assert.equal(all.some(c=>c.id==='echo_duplicator'),false)
  const rare=rollLevelUpChoices(r,3,{global:true})
  assert.equal(rare[0].scope,'global')
})

test('gold prompt and purchase agree at the exact price and ignore other chest types',()=>{
  const r=scene({slash:1})
  const far=spawnChest(r,'gold',2.55,0)
  const near=spawnChest(r,'gold',1.2,0)
  spawnChest(r,'barrier',.3,0)
  assert.equal(nearbyGold(r),near)
  r.runCoins=near.cost-1
  assert.equal(missingCoins(r,near),1)
  assert.ok(!buyChest(r))
  assert.equal(r.spent,0)
  r.runCoins++
  assert.equal(missingCoins(r,near),0)
  assert.ok(buyChest(r))
  assert.equal(r.runCoins,0)
  assert.equal(r.spent,near.cost)
  assert.equal(nearbyGold(r),far)
  r.x=-.1
  assert.equal(nearbyGold(r),null)
})

test('shuriken spin independently of travel and line up with the mist on both tracks',()=>{
  const r=scene({orbit:5})
  const profile=r.profiles.orbit
  profile.evolved=true
  profile.count=7
  const forces=[]
  r.mist={emitRotor:(...args)=>forces.push(args)}
  advanceAbilities(r,1/60)
  const phase=r.orbit.map(b=>b.spin)
  forces.length=0
  advanceAbilities(r,1/60)
  assert.equal(forces.length,7)
  for(const [i,b] of r.orbit.entries()){
    const [x,z,,,size,speed]=forces[i]
    assert.equal(x,r.x+Math.cos(b.angle)*b.radius)
    assert.equal(z,r.z+Math.sin(b.angle)*b.radius)
    assert.equal(size,b.size)
    assert.equal(Math.sign(speed),b.inner?-1:1)
    assert.equal(Math.sign(b.spin-phase[i]),Math.sign(speed))
  }
})

test('extra XP queues a second reward, gold cannot replace an open draft',()=>{
  const r=scene({slash:1})
  r.xp=100
  r.runCoins=60
  const chest=spawnChest(r,'gold',0,0)
  gather(r,1/60)
  assert.equal(r.level,2)
  assert.ok(!buyChest(r))
  assert.equal(chest.opened,false)
  assert.ok(reroll(r,0))
  assert.ok(r.modal.choices.every(c=>!r.banished.has(c.key)))
  assert.ok(choose(r,0))
  assert.equal(choose(r,0),false)
  gather(r,1/60)
  assert.equal(r.level,2)
  assert.equal(r.modal,null)
  r.elapsed+=3.5
  gather(r,1/60)
  assert.equal(r.level,3)
  assert.ok(r.modal)
  choose(r,1)
  assert.ok(buyChest(r))
  assert.ok(r.modal.choices.every(c=>UPGRADE_TIERS[c.rarity].rank>=2))
})

test('wallet and permanent unlocks survive reload, repeat purchases are rejected',()=>{
  resetSurvivalSave()
  assert.equal(purchase('mage').ok,false)
  recordRunStats({runCoins:1080})
  assert.ok(purchase('mage').ok)
  assert.equal(purchase('mage').ok,false)
  assert.ok(purchase('vitality').ok)
  const saved=loadSurvivalSave()
  assert.deepEqual(saved.owned,['knight','mage'])
  assert.equal(saved.coins,0)
  const next=createRun({heroId:saved.selectedHero,forge:saved.forge})
  assert.equal(next.maxHp,9)
  resetSurvivalSave()
})

test('wave pressure rises then falls and every regular wave leaves a breather',()=>{
  for(const w of WAVES.slice(0,-1)){
    assert.equal(intensity(w,w.start),0)
    assert.ok(intensity(w,(w.start+w.end)/2)>0.88)
    assert.ok(intensity(w,w.end-2)<0.02)
  }
})

test('evolved attacks, storm jumps and simultaneous effects run within fixed limits',()=>{
  const r=scene({slash:8,shield_parry:8,bolt:8,orb:8,needles:6,lightning:8,aura:8,meteor:8,orbit:8})
  for(const key in r.weapons)r.evolved[key]=true
  r.slash.traits.storm_arc={power:3,rank:3}
  for(let i=0;i<128;i++)spawnEnemy(r,'zombie',i%12-6,Math.floor(i/12)-6)
  rebuild(r)
  for(let i=0;i<300;i++){
    advanceAbilities(r,1/60)
    assert.ok(r.hazards.length<=32&&r.fireOrbs.length<=8&&r.needles.length<=28)
  }
  assert.ok(r.kills>0&&r.kills<=128)
  const first=r.enemies[0]
  hit(r,first,'slash',1,0,0)
  assert.ok(Number.isFinite(r.damage))
})
