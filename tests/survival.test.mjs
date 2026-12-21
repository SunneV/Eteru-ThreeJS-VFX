import test from 'node:test'
import assert from 'node:assert/strict'
import {CHEST_TYPES,ENEMIES,HEROES,PASSIVES,PICKUP_CATEGORIES,SHIELD_LEVELS,SLASH_UPGRADES,STAGES,UPGRADE_TIERS,WEAPONS,WAVES,getHero,waveForTime} from '../src/survival/data.js'
import {STAT_META,applyUpgradeChoice,computeGarlicProfile,computeMagicArrowPlan,computeShieldProfile,computeSlashProfile,computeStats,emptySlashState,isWithinShieldArc,rollBarrierBoost,rollEliteChestRewards,rollLevelUpChoices,rollUpgradeTier} from '../src/survival/stats.js'
import {ICONS,renderIcon} from '../src/survival/icons.js'
import {addSurvivalCoins,loadSurvivalSave,resetSurvivalSave,spendSurvivalCoins} from '../src/survival/storage.js'
import * as T from 'three'
import {createRealPhysicsCape} from '../src/survival/capePhysics.js'
import {startupRoute} from '../src/ui/editorStartup.js'

test('Survival catalog starts with only Knight and Graveyard unlocked, slash only, no shield at start',()=>{
  const unlockedHeroes=HEROES.filter(h=>h.unlocked)
  const unlockedStages=STAGES.filter(s=>s.unlocked)
  assert.deepEqual(unlockedHeroes.map(h=>h.id),['knight'])
  assert.deepEqual(unlockedStages.map(s=>s.id),['graveyard'])

  const knight=getHero('knight')
  assert.equal(knight.startWeapon,'slash')
  assert.equal(knight.baseStats.maxHp,10)
  assert.equal(computeStats(knight.baseStats).maxHp,10)
  assert.equal(knight.baseStats.dashCharges,1)
  assert.equal(ENEMIES.bat.damage,1)
  assert.equal(ENEMIES.zombie.damage,1)
  assert.ok(WEAPONS.shield_parry,'shield_parry should exist as an unlockable ability')
  assert.notEqual(knight.startWeapon,'shield_parry')

  // Wave 1 contains only the weakest tier-1 enemies.
  assert.deepEqual(WAVES[0].pool,['bat','zombie'])
  for(const id of WAVES[0].pool){
    assert.equal(ENEMIES[id].tier,1)
  }
  assert.equal(waveForTime(0).index,1)

  // Exactly 3 chest types and 2 pickup categories.
  assert.deepEqual(Object.keys(CHEST_TYPES).sort(),['barrier','elite','gold'])
  assert.deepEqual(Object.keys(PICKUP_CATEGORIES).sort(),['coin','run'])

  // Classic Vampire Survivors passives are present.
  for(const key of ['iron_band','quick_tome','silver_wings','lucky_clover','vital_heart','warden_plate','soul_magnet','scholar_crown','gilded_mask','crimson_candelabra','echo_duplicator']){
    assert.ok(PASSIVES[key],'missing passive '+key)
  }
})

test('computeStats aggregates passives, dash milestones, luck, moveSpeed and attackSpeed',()=>{
  const base=getHero('knight').baseStats
  const stats=computeStats(base,{
    iron_band:2,
    quick_tome:2,
    silver_wings:4,
    lucky_clover:3,
    gilded_mask:2,
    echo_duplicator:1
  })
  assert.ok(Math.abs(stats.might-1.30)<1e-6)
  assert.ok(Math.abs(stats.attackSpeed-1.28)<1e-6)
  assert.ok(stats.cooldownPct>0.2)
  assert.ok(stats.moveSpeed>base.moveSpeed*1.4)
  assert.equal(stats.dashCharges,3) // 1 base + milestone at Lv2 + milestone at Lv4
  assert.ok(Math.abs(stats.luck-0.55)<1e-6)
  assert.ok(Math.abs(stats.greed-1.50)<1e-6)
  assert.equal(stats.amount,1)
  assert.equal(stats.pierce,1)
  for(const meta of STAT_META){
    assert.equal(typeof meta.fmt(stats[meta.key]),'string')
  }
})

test('Level-up draft offers unlockable shield, barrier chest omits duplicate shield, elite chest scales with luck',()=>{
  const fresh={weapons:{slash:1},passives:{},evolved:{}}
  const choices=rollLevelUpChoices(fresh,3,{rng:()=>0.4,luck:0.5})
  assert.equal(choices.length,3)

  const shieldOwned={weapons:{slash:1,shield_parry:1},passives:{},evolved:{}}
  for(let i=0;i<10;i++){
    const boost=rollBarrierBoost(shieldOwned,()=>i/10)
    assert.notEqual(boost.id,'unlock_shield')
  }

  const jackpot=rollEliteChestRewards(fresh,{luck:1.0,greed:1.5},{rng:()=>0.01})
  assert.equal(jackpot.rollCount,5)
  assert.ok(jackpot.bonusCoins>40)
})

test('Survival persistent coin wallet starts at 0 and guards against negative balance',()=>{
  resetSurvivalSave()
  assert.equal(loadSurvivalSave().coins,0)
  addSurvivalCoins(12)
  assert.equal(loadSurvivalSave().coins,12)
  const fail=spendSurvivalCoins(20)
  assert.equal(fail.ok,false)
  assert.equal(loadSurvivalSave().coins,12)
  const ok=spendSurvivalCoins(7)
  assert.equal(ok.ok,true)
  assert.equal(loadSurvivalSave().coins,5)
  resetSurvivalSave()
})

test('startupRoute supports direct ?survival=1 route',()=>{
  assert.deepEqual(startupRoute(new URLSearchParams('survival=1'),{hashDoc:false,reviewing:false,home:true}),{type:'survival'})
})

test('Eteru Slash starts at 60° / 3.6m / 1 strike and scales modularly with Angle, Reach, Size, Speed, Count and Traits',()=>{
  const run={weapons:{slash:1},passives:{},evolved:{},slash:emptySlashState(),stats:computeStats(getHero('knight').baseStats)}
  const base=computeSlashProfile(run)
  assert.equal(base.name,'Eteru Slash')
  assert.equal(base.angleDeg,60)
  assert.equal(base.range,3.6)
  assert.equal(base.strikes,1)
  assert.deepEqual(Object.keys(base.traits),[])

  applyUpgradeChoice(run,{optionType:'slash_upgrade',delta:{angleDeg:24}})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',delta:{rangeBonus:1.2}})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',delta:{sizeMult:0.35,damageMult:0.3}})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',delta:{speedMult:0.4}})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',delta:{extraStrikes:2}})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',traitId:'aether_wave',powerGain:1.1})
  applyUpgradeChoice(run,{optionType:'slash_upgrade',traitId:'frost_edge',powerGain:0.5})

  const up=computeSlashProfile(run)
  assert.equal(up.angleDeg,84)
  assert.ok(Math.abs(up.range-4.8)<1e-6)
  assert.ok(up.sizeMult>base.sizeMult)
  assert.ok(up.cooldown<base.cooldown)
  assert.equal(up.strikes,3)
  assert.equal(up.traits.aether_wave.rank,1)
  assert.equal(up.traits.frost_edge.rank,1)
  assert.ok(SLASH_UPGRADES.aether_wave && SLASH_UPGRADES.vortex_draw && SLASH_UPGRADES.storm_arc)
})

test('Luck strictly improves rolled upgrade tier distribution and Eteru Slash appears in 3-card drafts',()=>{
  let lowRankSum=0,highRankSum=0
  const samples=400
  for(let i=0;i<samples;i++){
    const u=(i+0.5)/samples
    lowRankSum+=rollUpgradeTier(0.0,'common',()=>u).rank
    highRankSum+=rollUpgradeTier(1.5,'common',()=>u).rank
  }
  assert.ok(highRankSum>lowRankSum*1.8,`expected higher luck to roll stronger tiers: ${highRankSum} vs ${lowRankSum}`)

  const run={weapons:{slash:1},passives:{},evolved:{},slash:emptySlashState(),stats:computeStats(getHero('knight').baseStats)}
  const draft=rollLevelUpChoices(run,3,{rng:()=>0.35,luck:0.8})
  assert.equal(draft.length,3)
  assert.ok(draft.some(c=>c.optionType==='slash_upgrade'),'expected at least 1 Eteru Slash card in 3-card draft')
  for(const c of draft){
    assert.ok(UPGRADE_TIERS[c.rarity],'expected valid tier rarity on card: '+c.rarity)
  }
})

test('Aegis Shield levels scale from 30°/2 hits to 360°/5 hits and isWithinShieldArc checks facing cone',()=>{
  assert.deepEqual(SHIELD_LEVELS.map(s=>[s.angleDeg,s.maxHits]),[[30,2],[60,3],[180,4],[360,5]])

  const locked=computeShieldProfile({weapons:{slash:1},stats:{cooldownMult:1}})
  assert.equal(locked.unlocked,false)
  assert.equal(locked.angleDeg,0)
  assert.equal(locked.maxHits,0)

  const lv1=computeShieldProfile({weapons:{slash:1,shield_parry:1},stats:{cooldownMult:1}})
  assert.equal(lv1.unlocked,true)
  assert.equal(lv1.angleDeg,30)
  assert.equal(lv1.maxHits,2)

  const lv2=computeShieldProfile({weapons:{slash:1,shield_parry:2},stats:{cooldownMult:1}})
  assert.equal(lv2.angleDeg,60)
  assert.equal(lv2.maxHits,3)

  const lv3=computeShieldProfile({weapons:{slash:1,shield_parry:3},stats:{cooldownMult:1}})
  assert.equal(lv3.angleDeg,180)
  assert.equal(lv3.maxHits,4)

  const lv4=computeShieldProfile({weapons:{slash:1,shield_parry:4},stats:{cooldownMult:1}})
  assert.equal(lv4.angleDeg,360)
  assert.equal(lv4.maxHits,5)

  // Aiming along +Z (aimAngle = 0)
  assert.equal(isWithinShieldArc(30,0,0,3),true)
  assert.equal(isWithinShieldArc(30,0,2,0),false)
  assert.equal(isWithinShieldArc(30,0,0,-3),false)

  assert.equal(isWithinShieldArc(60,0,1,2),true)
  assert.equal(isWithinShieldArc(60,0,3,1),false)

  assert.equal(isWithinShieldArc(180,0,2,0.5),true)
  assert.equal(isWithinShieldArc(180,0,0,-2),false)

  assert.equal(isWithinShieldArc(360,0,0,-3),true)
  assert.equal(isWithinShieldArc(360,0,-3,0),true)
  assert.equal(isWithinShieldArc(0,0,0,3),false)
})

test('createRealPhysicsCape pins high at neck, trails behind movement, enforces floor clearance and disposes cleanly',()=>{
  const scene=new T.Scene()
  const torso=new T.Group()
  const head=new T.Group()
  torso.position.set(0,0,0)
  head.position.set(0,1.24,0)
  scene.add(torso,head)

  const cape=createRealPhysicsCape(scene)
  cape.reset(torso)
  const posAttr=cape.group.children[0].geometry.attributes.position
  const nx=11,ny=12

  // Top center pin attaches high near neck collar (y > 0.88).
  const centerPinY=posAttr.getY(5)
  assert.ok(centerPinY>0.88,`expected high neck collar pin y > 0.88, got ${centerPinY}`)

  // Move Knight forward (+Z) and run physics steps: hem must trail behind in -Z!
  for(let step=1;step<=18;step++){
    torso.position.set(0,0,step*0.12)
    head.position.set(0,1.24,step*0.12)
    cape.update(0.016,step*0.016,torso,head,0,7.5,true)
  }

  let hemZSum=0
  for(let i=0;i<nx;i++){
    const k=(ny-1)*nx+i
    hemZSum+=posAttr.getZ(k)
  }
  const hemZAvg=hemZSum/nx
  assert.ok(hemZAvg<torso.position.z-0.35,`expected cape hem to trail behind moving Knight (hemZ=${hemZAvg.toFixed(2)}, torsoZ=${torso.position.z.toFixed(2)})`)

  // All vertices must stay finite and above floor clearance (y >= 0.14).
  for(let k=0;k<posAttr.count;k++){
    const x=posAttr.getX(k),y=posAttr.getY(k),z=posAttr.getZ(k)
    assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z),'cape vertex must be finite')
    assert.ok(y>=0.139,`expected floor clearance y >= 0.14, got ${y}`)
  }

  cape.dispose()
  assert.equal(scene.children.includes(cape.group),false)
})

test('Magic Arrow parabolic multi-cone plan, Garlic Pulse scaling, and full SVG icon coverage',()=>{
  assert.equal(WEAPONS.bolt.name,'Magic Arrow')
  assert.equal(WEAPONS.bolt.baseDamage,1.5)
  assert.equal(WEAPONS.aura.name,'Garlic Pulse')

  const single=computeMagicArrowPlan(1,0.5)
  assert.equal(single.length,1)
  assert.equal(single[0].fanOffset,0)
  assert.ok(single[0].arcHeight>1.0)

  const volley=computeMagicArrowPlan(4,0)
  assert.equal(volley.length,4)
  const uniqueAngles=new Set(volley.map(p=>p.fanOffset.toFixed(3)))
  assert.equal(uniqueAngles.size,4,'each arrow in volley should launch in a distinct cone angle')
  assert.ok(volley[0].fanOffset<0&&volley[3].fanOffset>0,'fan should be symmetric around target bearing')
  assert.ok(Math.abs(volley[0].fanOffset+volley[3].fanOffset)<1e-6)
  for(const a of volley)assert.ok(a.arcHeight>=1.5,'multi-cone arrows need elevated parabolic apex')

  const lockedG=computeGarlicProfile({weapons:{slash:1},stats:{area:1,cooldownMult:1}})
  assert.equal(lockedG.unlocked,false)
  assert.equal(lockedG.range,0)
  const g1=computeGarlicProfile({weapons:{slash:1,aura:1},stats:{area:1,cooldownMult:1}})
  const g4=computeGarlicProfile({weapons:{slash:1,aura:4},stats:{area:1.2,cooldownMult:0.85}})
  assert.equal(g1.unlocked,true)
  assert.ok(g4.range>g1.range)
  assert.ok(g4.cooldown<g1.cooldown)
  assert.ok(g4.damage>g1.damage)

  // Every weapon, slash upgrade/trait, and passive must have a dedicated inline SVG icon.
  for(const id of [...Object.keys(WEAPONS),...Object.keys(SLASH_UPGRADES),...Object.keys(PASSIVES)]){
    assert.ok(ICONS[id],`missing SVG icon for ${id}`)
    const markup=renderIcon(id,'testCls')
    assert.ok(markup.includes('<svg')&&markup.includes('testCls'),`invalid SVG markup for ${id}`)
  }
})
