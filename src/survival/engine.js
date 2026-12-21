// Core Eteru Survival simulation & WebGL2 engine.
// Uses native Eteru-ThreeJS-VFX actors (createActor), authored motion clips,
// real Combat Studio VFX (strip/seal/volume/sparks/lightning/barrierOverlay),
// scrolling GPU Navier-Stokes fluid mist, createFilm post-processing and a
// heroic 3/4 telephoto PerspectiveCamera with smooth scroll zoom.
import * as T from 'three'
import {createFilm} from '../engine/film.js'
import {CHEST_TYPES,ENEMIES,PICKUP_CATEGORIES,SLASH_UPGRADES,UPGRADE_TIERS,WEAPONS,getHero,waveForTime,xpForNextLevel} from './data.js'
import {applyUpgradeChoice,computeGarlicProfile,computeMagicArrowPlan,computeShieldProfile,computeSlashProfile,computeStats,emptyBonusStats,emptySlashState,isWithinShieldArc,rollBarrierBoost,rollEliteChestRewards,rollLevelUpChoices} from './stats.js'
import {createGraveyardWorld} from './world.js'
import {createSurvivalRenderers} from './actors.js'
import {createSurvivalFluidMist} from './fluidMist.js'
import {createSurvivalVfx} from './vfx.js'
import {loadSurvivalSave} from './storage.js'

const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v
const wrapAngle=a=>{
  while(a>Math.PI)a-=Math.PI*2
  while(a<-Math.PI)a+=Math.PI*2
  return a
}

// 3/4 isometric Combat Studio camera direction (~32.3 deg elevation).
const CAM_DIR=new T.Vector3(0.56,0.50,0.56).normalize()
const DEFAULT_ZOOM=17.5
const FILM_PRESET={
  style:'cinematic',
  exposure:1.0,
  bloom:0.72,
  saturation:1.0,
  contrast:1.02,
  vignette:0.85,
  air:0.06,
  lensBlur:0,
  quality:'auto',
  resolve:0.96
}

// Camera-side 3/4 key light so the Knight's front, crown, crest and crimson cape are crisply lit.
const SUN_OFFSET=new T.Vector3(6,12,8)
const SUN_FWD=SUN_OFFSET.clone().normalize()
const SUN_RIGHT=new T.Vector3().crossVectors(new T.Vector3(0,1,0),SUN_FWD).normalize()
const SUN_UP=new T.Vector3().crossVectors(SUN_FWD,SUN_RIGHT).normalize()
const SHADOW_TEXEL=28/1536

export function createSurvivalEngine({canvas,onEvent,onModal,onGameOver}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.NoToneMapping

  const scene=new T.Scene()
  scene.background=new T.Color(0x1b292e)
  scene.fog=new T.Fog(0x1b292e,20,64)

  const camera=new T.PerspectiveCamera(34,16/9,0.25,180)
  camera.position.copy(CAM_DIR).multiplyScalar(DEFAULT_ZOOM)
  camera.lookAt(0,0.78,0)

  // Match Combat Studio's 'studio' lighting rig (src/engine/backdrop.js).
  const sun=new T.DirectionalLight(0xffffff,1.6)
  sun.position.set(-5,10,5)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:0.5,far:42})
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=0.026
  sun.shadow.bias=-0.00038
  const hemi=new T.HemisphereLight(0xffffff,0x9898ae,1.36)
  const glow=new T.PointLight(0xffb454,0.75,7.5,1.8)
  glow.position.set(0,0.22,0)
  scene.add(sun,sun.target,hemi,glow)

  const film=createFilm(renderer)
  const fluidMist=createSurvivalFluidMist(renderer)
  const world=createGraveyardWorld(scene)
  const renderers=createSurvivalRenderers(scene)
  const vfx=createSurvivalVfx(scene)

  const projGroup=new T.Group()
  const enemyOrbGeo=new T.SphereGeometry(0.24,10,10)
  scene.add(projGroup)

  const raycaster=new T.Raycaster()
  const mouseNDC=new T.Vector2(0,0)
  const groundPlane=new T.Plane(new T.Vector3(0,1,0),0)
  const hitPoint=new T.Vector3()
  const projVec=new T.Vector3()
  const bladeBase=new T.Vector3(),bladeTip=new T.Vector3()

  let width=1,height=1
  let zoomDist=DEFAULT_ZOOM,targetZoom=DEFAULT_ZOOM
  let paused=false,running=false,disposed=false
  let elapsed=0,fps=60,fpsAcc=0,fpsFrames=0,shake=0,impactPulse=0
  let nextId=1
  let prevPlayerX=0,prevPlayerZ=0
  let parryAge=0,ultimaActiveTimer=0,lastAuraRange=0

  const keys=new Set()
  const groundMarkers={danger:true,heal:true,player:true}

  let run={
    hero:getHero('knight'),
    x:0,z:0,vx:0,vz:0,aimAngle:0,
    hp:10,maxHp:10,
    xp:0,xpNext:14,level:1,
    kills:0,
    runCoins:0,
    goldChestsOpened:0,
    dashCharges:1,dashTimer:0,dashExhaustDelay:0,dashActive:0,dashChainCd:0,dashDirX:0,dashDirZ:1,
    shieldActive:0,shieldDuration:0,shieldHits:0,shieldHitsMax:0,
    shieldCd:0,shieldCdMax:1,shieldBlockIFrame:0,shieldFlash:0,
    ultimaUnlocked:false,ultimaCharge:0,ultimaCd:0,
    invuln:0,
    weapons:{slash:1},
    passives:{},
    evolved:{},
    slash:emptySlashState(),
    slashQueue:[],
    pendingSlashes:[],
    slashCycle:0,
    aetherWaves:[],
    magicArrows:[],
    dangerZones:[],
    healPulses:[],
    garlicWave:{active:false,t:0,dur:0.48,maxRadius:3.4,hitIds:new Set()},
    siphonKills:0,
    bonusStats:emptyBonusStats(),
    stats:computeStats(getHero('knight').baseStats,{},{}),
    waveIndex:1,
    waveLabel:'Wave 1 · Mist Awakening',
    spawnTimer:0,
    barrierSpawnTimer:22,
    goldSpawnTimer:32,
    eliteSpawned:{},
    bossSpawned:false,
    bossDefeated:false,
    cooldowns:{slash:0.25,orbit:0,aura:0,bolt:0.5,lightning:1.2,meteor:2.0},
    orbitAngle:0,
    enemies:[],
    pickups:[],
    chests:[],
    projectiles:[],
    enemyOrbs:[],
    hazards:[],
    floaters:[],
    screenWidth:1,
    screenHeight:1
  }

  function resize(){
    const rect=canvas.getBoundingClientRect()
    width=Math.max(1,rect.width||window.innerWidth)
    height=Math.max(1,rect.height||window.innerHeight)
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    run.screenWidth=width
    run.screenHeight=height
  }

  function recalcStats(healDelta=false){
    const prevMax=run.stats?.maxHp||run.hero.baseStats.maxHp
    const prevDash=run.stats?.dashCharges||1
    run.stats=computeStats(run.hero.baseStats,run.passives,run.bonusStats)
    run.maxHp=run.stats.maxHp
    if(healDelta&&run.maxHp>prevMax)run.hp+=run.maxHp-prevMax
    run.hp=Math.min(run.maxHp,run.hp)
    if(run.stats.dashCharges>prevDash){
      run.dashCharges=Math.min(run.stats.dashCharges,run.dashCharges+(run.stats.dashCharges-prevDash))
    }
    run.dashCharges=Math.min(run.stats.dashCharges,run.dashCharges)
  }

  function clearProjectiles(){
    for(const p of run.projectiles)projGroup.remove(p.mesh)
    for(const o of run.enemyOrbs){projGroup.remove(o.mesh);o.mat.dispose()}
    run.projectiles=[];run.enemyOrbs=[]
  }

  function startRun(heroId='knight'){
    clearProjectiles()
    world.reset()
    vfx.reset()
    fluidMist.reset(0,0)
    renderers.knight.resetCape?.()
    const hero=getHero(heroId)
    elapsed=0
    zoomDist=targetZoom=DEFAULT_ZOOM
    shake=0;impactPulse=0
    prevPlayerX=0;prevPlayerZ=0
    parryAge=0;ultimaActiveTimer=0;lastAuraRange=0
    paused=false
    running=true
    run={
      hero,
      x:0,z:0,vx:0,vz:0,aimAngle:0,
      hp:hero.baseStats.maxHp,
      maxHp:hero.baseStats.maxHp,
      xp:0,xpNext:xpForNextLevel(1),level:1,
      kills:0,
      runCoins:0,
      goldChestsOpened:0,
      dashCharges:hero.baseStats.dashCharges,
      dashTimer:0,dashExhaustDelay:0,dashActive:0,dashChainCd:0,dashDirX:0,dashDirZ:1,
      shieldActive:0,shieldDuration:0,shieldHits:0,shieldHitsMax:0,
      shieldCd:0,shieldCdMax:1,shieldBlockIFrame:0,shieldFlash:0,
      ultimaUnlocked:false,ultimaCharge:0,ultimaCd:0,
      invuln:0,
      weapons:{[hero.startWeapon]:1},
      passives:{},
      evolved:{},
      slash:emptySlashState(),
      slashQueue:[],
      pendingSlashes:[],
      slashCycle:0,
      aetherWaves:[],
      magicArrows:[],
      dangerZones:[],
      healPulses:[],
      garlicWave:{active:false,t:0,dur:0.48,maxRadius:3.4,hitIds:new Set()},
      siphonKills:0,
      bonusStats:emptyBonusStats(),
      stats:computeStats(hero.baseStats,{},{}),
      waveIndex:1,
      waveLabel:'Wave 1 · Mist Awakening',
      spawnTimer:3.2,
      barrierSpawnTimer:28,
      goldSpawnTimer:38,
      eliteSpawned:{},
      bossSpawned:false,
      bossDefeated:false,
      cooldowns:{slash:0.65,orbit:0,aura:0,bolt:0.9,lightning:1.8,meteor:2.6},
      orbitAngle:0,
      enemies:[],
      pickups:[],
      chests:[],
      projectiles:[],
      enemyOrbs:[],
      hazards:[],
      floaters:[],
      screenWidth:width,
      screenHeight:height
    }
    // Seed a calm, readable Wave 1 opening: just 2 slow foes emerging from the mist.
    spawnEnemy('bat',10.5,-6.8)
    spawnEnemy('zombie',-9.8,7.6)
    spawnChest('barrier',7.5,-6.2)
    spawnChest('gold',-8.2,-5.5)
    onEvent?.('Wave 1 · Eteru Slash 60° & Dash ●')
  }

  function addFloater(x,y,z,text,color='#fff4df',big=false){
    if(run.floaters.length>28)run.floaters.shift()
    run.floaters.push({id:nextId++,x,y,z,text,color,big,t:0,dur:big?0.95:0.65})
  }

  function spawnHealPulse(x,z,radius=2.2){
    if(run.healPulses.length>8)run.healPulses.shift()
    run.healPulses.push({x,z,radius,t:0,dur:0.65})
  }

  function toggleGroundMarker(key){
    if(!(key in groundMarkers))return groundMarkers
    groundMarkers[key]=!groundMarkers[key]
    const label=key==='danger'?'Enemy Danger [1]':key==='heal'?'Heal [2]':'Player Guides [3]'
    onEvent?.(`Markers · ${label}: ${groundMarkers[key]?'ON':'OFF'}`)
    return {...groundMarkers}
  }

  function spawnEnemy(archetype,x,z){
    const def=ENEMIES[archetype]
    if(!def)return null
    const waveScale=1+(run.waveIndex-1)*0.16+Math.max(0,elapsed-180)*0.0025
    const speedScale=1+Math.min(0.6,elapsed/320)
    const hp=Math.max(1,Math.round(def.hp*(def.isBoss?1:waveScale)))
    const e={
      id:nextId++,
      archetype:def.archetype,
      name:def.name,
      bodyType:def.bodyType,
      x,z,prevX:x,prevZ:z,vx:0,vz:0,
      angle:0,
      hp,maxHp:hp,
      speed:def.speed*speedScale,
      damage:def.damage,
      radius:def.radius,
      scale:def.scale,
      splits:!!def.splits,
      ranged:!!def.ranged,
      fireCd:def.fireRate?(1.2+Math.random()*1.2):0,
      fireRate:def.fireRate||2.6,
      isElite:!!def.isElite,
      isBoss:!!def.isBoss,
      dropsChest:def.dropsChest||null,
      xpKey:def.xp,
      coinChance:def.coinChance,
      coinKey:def.coinValue,
      flash:0,stun:0,slow:0,slowMult:0.58,burnTimer:0,burnDps:0,burnTick:0,
      windup:0,windupMax:0.62,teleCd:0.8+Math.random()*1.2,lungeTimer:0,lungeDirX:0,lungeDirZ:1,castTimer:0,teleAngle:0,teleRadius:def.isElite?3.2:2.35,
      phase:Math.random()*Math.PI*2,
      bossTimer:2.5,
      bossPattern:0
    }
    run.enemies.push(e)
    return e
  }

  function spawnPickup(itemKey,x,z,category){
    const table=category==='coin'?PICKUP_CATEGORIES.coin.items:PICKUP_CATEGORIES.run.items
    const def=table[itemKey]
    if(!def)return
    if(run.pickups.length>260)run.pickups.shift()
    run.pickups.push({
      id:nextId++,
      pickupType:def.id,
      category:def.category,
      x:x+(Math.random()-0.5)*0.6,
      z:z+(Math.random()-0.5)*0.6,
      color:def.color,
      radius:def.radius,
      xp:def.xp||0,
      value:def.value||0,
      healPct:def.healPct||0,
      magnetAll:!!def.magnetAll,
      ultima:!!def.ultima,
      magnetized:false,
      phase:Math.random()*Math.PI*2
    })
  }

  function spawnChest(chestType,x,z){
    const costIdx=Math.min(CHEST_TYPES.gold.costs.length-1,run.goldChestsOpened)
    const ch={
      id:nextId++,
      chestType,
      x,z,rotY:Math.random()*Math.PI*2,
      barrierBroken:chestType!=='barrier',
      barrierMaxHp:Math.round(CHEST_TYPES.barrier.barrierHpBase*(1+(run.waveIndex-1)*0.45)),
      barrierHp:Math.round(CHEST_TYPES.barrier.barrierHpBase*(1+(run.waveIndex-1)*0.45)),
      cost:chestType==='gold'?CHEST_TYPES.gold.costs[costIdx]:0,
      payProgress:0,
      flash:0,
      opened:false
    }
    run.chests.push(ch)
    return ch
  }

  function rollCrit(baseDmg,extraCrit=0){
    const isCrit=Math.random()<Math.min(0.9,run.stats.critChance+extraCrit)
    const dmg=Math.max(1,Math.round(baseDmg*run.stats.might*(isCrit?run.stats.critMult:1)))
    return {dmg,isCrit}
  }

  function damageBarrierChest(ch,amount){
    if(ch.chestType!=='barrier'||ch.barrierBroken)return
    ch.barrierHp=Math.max(0,ch.barrierHp-amount)
    ch.flash=0.14
    addFloater(ch.x,1.5,ch.z,'-'+Math.round(amount),'#6be8ff',false)
    vfx.emitSparks(ch.x,0.9,ch.z,8,2,1.8)
    if(ch.barrierHp<=0){
      ch.barrierBroken=true
      vfx.spawnBlast(ch.x,0.8,ch.z,2.1,0.6,3)
      fluidMist.emitImpulse(ch.x,ch.z,0,0,3.4,1.35,0.2,1.1)
      onEvent?.('Barrier shattered! Walk into the chest for a random boost!')
    }
  }

  function damageEnemy(e,baseDmg,kbX=0,kbZ=0,kbPow=1.0,opts={}){
    if(e.hp<=0)return false
    const {dmg,isCrit}=rollCrit(baseDmg,opts.extraCrit||0)
    e.hp-=dmg
    e.flash=0.14
    const resist=e.isBoss?0.12:e.isElite?0.35:1.0
    e.x+=kbX*kbPow*run.stats.knockback*0.32*resist
    e.z+=kbZ*kbPow*run.stats.knockback*0.32*resist
    impactPulse=Math.max(impactPulse,0.12)
    shake=Math.max(shake,0.06)
    addFloater(e.x,e.isBoss?2.4:1.4,e.z,isCrit?dmg+'!':String(dmg),opts.color||(isCrit?'#ffe169':'#fff4df'),isCrit)
    vfx.emitSparks(e.x,0.85,e.z,isCrit?10:5,isCrit?3:2,isCrit?2.2:1.5)

    if(e.hp<=0){
      run.kills++
      impactPulse=Math.max(impactPulse,e.isBoss?0.85:e.isElite?0.45:0.15)
      if(e.isBoss||e.isElite){
        vfx.spawnBlast(e.x,0.9,e.z,e.isBoss?3.5:2.1,0.72,3)
        fluidMist.emitImpulse(e.x,e.z,0,0,e.isBoss?5.8:3.5,e.isBoss?1.85:1.35,0.2,1.2)
      }
      spawnPickup(e.xpKey,e.x,e.z,'run')
      if(e.splits){
        spawnEnemy('mini_slime',e.x-0.6,e.z+0.3)
        spawnEnemy('mini_slime',e.x+0.6,e.z-0.3)
      }
      const luckBonus=1+run.stats.luck*0.35
      if(Math.random()<Math.min(0.95,e.coinChance*luckBonus)){
        spawnPickup(e.coinKey,e.x+0.35,e.z-0.25,'coin')
      }
      if(!e.isElite&&Math.random()<0.025+run.stats.luck*0.02){
        spawnPickup(Math.random()<0.65?'heal_flask':'magnet_orb',e.x-0.4,e.z+0.4,'run')
      }
      if(e.isBoss){
        run.bossDefeated=true
        spawnChest('elite',e.x,e.z)
        spawnPickup('ultima_seal',e.x+1.1,e.z,'run')
        spawnPickup('coin_gold',e.x-0.9,e.z+0.5,'coin')
        spawnPickup('coin_gold',e.x+0.8,e.z-0.6,'coin')
        shake=0.85
        onEvent?.('BOSS DEFEATED! Collect the Trophy Chest & Ultima Seal!')
      }else if(e.dropsChest){
        spawnChest(e.dropsChest,e.x,e.z)
        if(!run.ultimaUnlocked)spawnPickup('ultima_seal',e.x+0.9,e.z,'run')
        onEvent?.(`${e.name} defeated! Elite Trophy Chest dropped!`)
      }
      return true
    }
    return false
  }

  function gainXp(raw){
    run.xp+=raw*run.stats.growth
    while(run.xp>=run.xpNext){
      run.xp-=run.xpNext
      run.level++
      run.xpNext=xpForNextLevel(run.level)
      const choices=rollLevelUpChoices(run,3,{luck:run.stats.luck})
      paused=true
      onModal?.({modalType:'levelup',title:`Level ${run.level}!`,subtitle:`Luck ${Math.round(run.stats.luck*100)}% — higher Luck rolls stronger tiers`,choices})
      break
    }
  }

  function openChest(ch){
    if(ch.opened)return
    if(ch.chestType==='barrier'){
      if(!ch.barrierBroken)return
      ch.opened=true
      const boost=rollBarrierBoost(run,Math.random,run.stats.luck)
      if(boost.grantWeapon){
        run.weapons[boost.grantWeapon]=(run.weapons[boost.grantWeapon]||0)+1
        onEvent?.(`Barrier Chest: UNLOCKED ${boost.label}`)
      }else if(boost.bonus){
        for(const [k,v] of Object.entries(boost.bonus)){
          run.bonusStats[k]=(run.bonusStats[k]||0)+v
        }
        recalcStats(true)
        if(boost.fullHeal){run.hp=run.maxHp;spawnHealPulse(run.x,run.z,2.5)}
        onEvent?.(`Barrier Chest: ${boost.label}`)
      }
      vfx.spawnBlast(ch.x,0.9,ch.z,2.2,0.6,3)
      addFloater(run.x,2.0,run.z,boost.label,boost.accent,true)
    }else if(ch.chestType==='gold'){
      if(run.runCoins<ch.cost){
        addFloater(ch.x,1.7,ch.z,`Need ${ch.cost} coins`,'#ff896b',false)
        return
      }
      run.runCoins-=ch.cost
      run.goldChestsOpened++
      ch.opened=true
      const choices=rollLevelUpChoices(run,3,{minRarity:'uncommon',luck:run.stats.luck+0.35})
      paused=true
      onModal?.({modalType:'gold_chest',title:'Gold Chest',subtitle:`Spent ${ch.cost} coins · Guaranteed Rare+ Draft`,choices})
    }else if(ch.chestType==='elite'){
      ch.opened=true
      const pack=rollEliteChestRewards(run,run.stats)
      for(const r of pack.rewards)applyUpgradeChoice(run,r)
      run.runCoins+=pack.bonusCoins
      recalcStats(true)
      paused=true
      onModal?.({
        modalType:'elite_chest',
        title:pack.rollCount===5?'JACKPOT ×5!':pack.rollCount===3?'TRIPLE TREASURE ×3!':'Elite Trophy Chest',
        subtitle:`+${pack.bonusCoins} coins · ${pack.rewards.length} rewards applied`,
        rewards:pack.rewards,
        bonusCoins:pack.bonusCoins
      })
    }
  }

  function resolveSlashHit(profile,ang){
    const dirX=Math.sin(ang),dirZ=Math.cos(ang)
    const range=profile.range
    const arcHalf=profile.arcRad*0.5
    const isFull=profile.angleDeg>=355
    const traits=profile.traits||{}

    world.fields.stampCut(run.x+dirX*range*0.55,run.z+dirZ*range*0.55,range*0.62,0.95)
    world.fields.stampTrail(run.x+dirX*range*0.5,run.z+dirZ*range*0.5,dirX,dirZ,range*0.7,0.85,0.9)

    // Property: Aether Wave sends a travelling crescent projectile forward.
    if(traits.aether_wave){
      if(run.aetherWaves.length<6){
        run.aetherWaves.push({
          x:run.x+dirX*0.9,z:run.z+dirZ*0.9,
          vx:dirX*10.5*run.stats.projSpeed,vz:dirZ*10.5*run.stats.projSpeed,
          angle:ang,radius:range*0.85,arcRad:Math.min(Math.PI,profile.arcRad*0.95),
          dmg:profile.damage*traits.aether_wave.power,
          age:0,life:0.95,hitIds:new Set()
        })
      }
    }

    const extraCrit=traits.soul_siphon?traits.soul_siphon.power:0
    const vortexX=run.x+dirX*range*0.55,vortexZ=run.z+dirZ*range*0.55

    for(const e of run.enemies){
      if(e.hp<=0)continue
      const dx=e.x-run.x,dz=e.z-run.z
      const dist=Math.hypot(dx,dz)
      if(dist>range+e.radius)continue
      const angTo=Math.atan2(dx,dz)
      if(!isFull&&Math.abs(wrapAngle(angTo-ang))>arcHalf+0.06)continue

      let kbX=dist>0.01?dx/dist:dirX,kbZ=dist>0.01?dz/dist:dirZ
      let kbPow=1.35
      if(traits.vortex_draw){
        const vx=vortexX-e.x,vz=vortexZ-e.z,vd=Math.hypot(vx,vz)||1
        kbX=vx/vd;kbZ=vz/vd;kbPow=1.15
      }
      if(traits.cinder_burn){
        e.burnTimer=3.0
        e.burnDps=Math.max(e.burnDps,1.1*traits.cinder_burn.power)
      }
      if(traits.frost_edge){
        e.slow=Math.max(e.slow,2.6)
        e.slowMult=Math.min(e.slowMult,Math.max(0.32,0.68-traits.frost_edge.power*0.2))
      }

      const killed=damageEnemy(e,profile.damage,kbX,kbZ,kbPow,{extraCrit})
      if(killed&&traits.soul_siphon){
        run.siphonKills++
        const need=Math.max(2,6-traits.soul_siphon.rank)
        if(run.siphonKills>=need){
          run.siphonKills=0
          if(run.hp<run.maxHp){
            run.hp=Math.min(run.maxHp,run.hp+1)
            spawnHealPulse(run.x,run.z,1.9)
            addFloater(run.x,1.8,run.z,'+1 HP','#52f09c',true)
          }
        }
      }
      // Property: Storm Arc chains forked lightning to nearby foes.
      if(traits.storm_arc){
        const chains=Math.min(3,Math.ceil(traits.storm_arc.power))
        let sent=0
        for(const other of run.enemies){
          if(sent>=chains||other===e||other.hp<=0)continue
          if(Math.hypot(other.x-e.x,other.z-e.z)<=5.5){
            vfx.spawnLightning(other.x,other.z,elapsed,e.x,e.z)
            damageEnemy(other,profile.damage*0.55,0,0,0.3,{color:'#b4c8ff'})
            sent++
          }
        }
      }
    }

    for(const ch of run.chests){
      if(ch.chestType==='barrier'&&!ch.barrierBroken){
        const dx=ch.x-run.x,dz=ch.z-run.z
        const dist=Math.hypot(dx,dz)
        if(dist<=range+1.25&&(isFull||Math.abs(wrapAngle(Math.atan2(dx,dz)-ang))<=arcHalf+0.2)){
          damageBarrierChest(ch,profile.damage*run.stats.might)
        }
      }
    }
    if(run.ultimaUnlocked)run.ultimaCharge=Math.min(100,run.ultimaCharge+2.0)
  }

  function startSlashVfx(profile,ang,strikeIdx){
    const dirX=Math.sin(ang),dirZ=Math.cos(ang)
    const range=profile.range
    const traits=profile.traits||{}
    const clipName=vfx.startSlash(profile,run.x,run.z,ang,strikeIdx,run.slashCycle)
    glow.intensity=Math.max(glow.intensity,1.8)
    fluidMist.emitImpulse(
      run.x+dirX*range*0.42,run.z+dirZ*range*0.42,dirX,dirZ,
      2.2+range*0.32,1.15+profile.sizeMult*0.2,
      traits.vortex_draw?0.35:0.9,
      traits.vortex_draw?2.6:1.35
    )
    return clipName
  }

  function fireSlash(){
    const profile=computeSlashProfile(run)
    const dur=profile.swingDuration
    const strikes=profile.strikes
    const vfxDelay=dur*0.18
    const hitDelay=dur*0.36
    const cycle=run.slashCycle++
    for(let s=0;s<strikes;s++){
      const spread=s===0||profile.angleDeg>=355?0:(s%2===1?0.10:-0.10)
      run.pendingSlashes.push({
        age:0,
        startAt:s*0.17,
        vfxAt:s*0.17+vfxDelay,
        hitAt:s*0.17+hitDelay,
        angOffset:spread,
        strikeIdx:s,
        cycleIdx:cycle,
        animDone:false,
        vfxDone:false,
        hitDone:false,
        profile
      })
    }
  }

  function findNearestTarget(x,z,maxDist){
    let best=null,bestD=maxDist
    for(const e of run.enemies){
      if(e.hp<=0)continue
      const d=Math.hypot(e.x-x,e.z-z)
      if(d<bestD){bestD=d;best=e}
    }
    if(best)return {kind:'enemy',ref:best,x:best.x,z:best.z,y:best.bodyType==='bat'?0.95:0.75}
    for(const ch of run.chests){
      if(ch.chestType==='barrier'&&!ch.barrierBroken){
        const d=Math.hypot(ch.x-x,ch.z-z)
        if(d<bestD){bestD=d;best=ch}
      }
    }
    if(best)return {kind:'chest',ref:best,x:best.x,z:best.z,y:0.75}
    return null
  }

  function fireMagicArrows(){
    const lv=run.weapons.bolt||0
    if(lv<=0)return
    const target=findNearestTarget(run.x,run.z,WEAPONS.bolt.baseRange)
    if(!target)return
    const count=1+Math.floor(lv*0.75)+run.stats.amount
    const baseAngle=Math.atan2(target.x-run.x,target.z-run.z)
    const plan=computeMagicArrowPlan(count,baseAngle)
    const dmg=WEAPONS.bolt.baseDamage*(1+(lv-1)*0.18)
    renderers.knight.triggerCast()
    for(const slot of plan){
      if(run.magicArrows.length>=20)run.magicArrows.shift()
      const sx=run.x+Math.sin(slot.launchAngle)*0.35
      const sz=run.z+Math.cos(slot.launchAngle)*0.35
      const sy=1.05
      const dist=Math.max(2.6,Math.hypot(target.x-sx,target.z-sz))
      const fanOutDist=dist*slot.controlFrac+0.9
      const cx=sx+Math.sin(slot.launchAngle)*fanOutDist
      const cz=sz+Math.cos(slot.launchAngle)*fanOutDist
      const cy=sy+slot.arcHeight
      const dur=clamp(0.42+dist*0.032,0.44,0.92)/Math.max(0.7,run.stats.projSpeed)
      run.magicArrows.push({
        t:0,dur,
        p0x:sx,p0y:sy,p0z:sz,
        pcx:cx,pcy:cy,pcz:cz,
        tx:target.x,ty:target.y,tz:target.z,
        targetKind:target.kind,targetRef:target.ref,
        x:sx,y:sy,z:sz,vx:Math.sin(slot.launchAngle)*4,vy:2.2,vz:Math.cos(slot.launchAngle)*4,
        dmg,
        trail:[{x:sx,y:sy,z:sz}]
      })
    }
  }

  function fireLightning(){
    const lv=run.weapons.lightning||0
    if(lv<=0)return
    const count=1+Math.floor((lv-1)/2)+run.stats.amount
    const dmg=WEAPONS.lightning.baseDamage*(1+(lv-1)*0.25)
    const radius=2.1*run.stats.area
    for(let i=0;i<count;i++){
      const e=run.enemies[Math.floor(Math.random()*run.enemies.length)]
      const tx=e?e.x:run.x+(Math.random()-0.5)*14
      const tz=e?e.z:run.z+(Math.random()-0.5)*14
      run.hazards.push({hazardType:'lightning',x:tx,z:tz,radius,dmg,t:0,delay:0.42})
    }
  }

  function fireMeteor(){
    const lv=run.weapons.meteor||0
    if(lv<=0)return
    const count=1+Math.floor(lv/4)+run.stats.amount
    const dmg=WEAPONS.meteor.baseDamage*(1+(lv-1)*0.28)
    const radius=3.3*run.stats.area
    for(let i=0;i<count;i++){
      const target=run.enemies[Math.floor(Math.random()*run.enemies.length)]
      const tx=target?target.x+(Math.random()-0.5)*1.2:run.x+(Math.random()-0.5)*12
      const tz=target?target.z+(Math.random()-0.5)*1.2:run.z+(Math.random()-0.5)*12
      run.hazards.push({hazardType:'meteor',x:tx,z:tz,radius,dmg,t:0,delay:0.95})
    }
  }

  function triggerDash(){
    if(paused||!running||run.dashCharges<=0||run.dashActive>0||run.dashChainCd>0)return
    let dx=0,dz=0
    if(keys.has('KeyW')||keys.has('ArrowUp')){dx-=1;dz-=1}
    if(keys.has('KeyS')||keys.has('ArrowDown')){dx+=1;dz+=1}
    if(keys.has('KeyA')||keys.has('ArrowLeft')){dx-=1;dz+=1}
    if(keys.has('KeyD')||keys.has('ArrowRight')){dx+=1;dz-=1}
    const len=Math.hypot(dx,dz)
    if(len>1e-3){dx/=len;dz/=len}
    else{dx=Math.sin(run.aimAngle);dz=Math.cos(run.aimAngle)}
    run.dashDirX=dx;run.dashDirZ=dz
    run.dashActive=0.24
    run.dashChainCd=0.06
    run.dashCharges--
    if(run.dashCharges===0)run.dashExhaustDelay=0.6
    run.invuln=Math.max(run.invuln,0.34)
    renderers.knight.triggerDash()
    fluidMist.emitImpulse(run.x,run.z,dx,dz,3.0,1.45,0.85,0.95)
    vfx.emitSparks(run.x,0.7,run.z,12,2,1.9)
    world.fields.stampTrail(run.x,run.z,dx,dz,2.4,1.0,1.0)
  }

  function triggerShield(){
    if(paused||!running)return
    const sp=computeShieldProfile(run)
    if(!sp.unlocked){
      onEvent?.('Shield locked — unlock Aegis Hex Shield on Level-Up or Chest!')
      return
    }
    if(run.shieldActive>0||run.shieldCd>0)return
    run.shieldActive=sp.duration
    run.shieldDuration=sp.duration
    run.shieldHits=sp.maxHits
    run.shieldHitsMax=sp.maxHits
    run.shieldBlockIFrame=0
    run.shieldFlash=0.65
    parryAge=0
    fluidMist.emitImpulse(run.x,run.z,Math.sin(run.aimAngle),Math.cos(run.aimAngle),2.4,1.1,0.7,0.8)
  }
  const triggerParry=triggerShield

  function triggerUltima(){
    if(paused||!running)return
    if(!run.ultimaUnlocked||run.ultimaCharge<100||run.ultimaCd>0)return
    run.ultimaCharge=0
    run.ultimaCd=12.0
    ultimaActiveTimer=0.85
    shake=0.9;impactPulse=0.9
    onEvent?.('ULTIMA · Eclipse Supernova!')
    vfx.spawnBlast(run.x,0.6,run.z,5.5,0.9,3)
    world.fields.stampCrater(run.x,run.z,7.5,1.0)
    fluidMist.emitImpulse(run.x,run.z,0,0,8.5,2.1,0.18,1.5)
    for(const e of run.enemies){
      const d=Math.hypot(e.x-run.x,e.z-run.z)
      if(d<11.5){
        damageEnemy(e,35,d>0.01?(e.x-run.x)/d:1,d>0.01?(e.z-run.z)/d:0,2.8)
        e.stun=1.6
      }
    }
    for(const ch of run.chests){
      if(ch.chestType==='barrier'&&!ch.barrierBroken&&Math.hypot(ch.x-run.x,ch.z-run.z)<11.5){
        damageBarrierChest(ch,9999)
      }
    }
  }

  function tryInteractGoldChest(){
    for(const ch of run.chests){
      if(ch.chestType==='gold'&&!ch.opened&&Math.hypot(ch.x-run.x,ch.z-run.z)<3.2){
        openChest(ch)
        return
      }
    }
  }

  function updateWeapons(dt){
    const cdMult=run.stats.cooldownMult
    const slashProfile=computeSlashProfile(run)
    run.cooldowns.slash-=dt
    if(run.cooldowns.slash<=0){
      const extraDelay=Math.max(0,slashProfile.strikes-1)*0.17
      run.cooldowns.slash=slashProfile.cooldown+extraDelay
      fireSlash()
    }
    // Frame-accurate synchronized slash pipeline: animation windup -> VFX ignite -> cone hitbox.
    for(let i=run.pendingSlashes.length-1;i>=0;i--){
      const ps=run.pendingSlashes[i]
      ps.age+=dt
      const ang=run.aimAngle+ps.angOffset
      if(!ps.animDone&&ps.age>=ps.startAt){
        ps.animDone=true
        const strikes=ps.profile.strikes
        const patterns=['sword_horizontal_slash','sword_horizontal_slash','sword_rising_cut','sword_overhead_cleave','sword_overhead_cleave','sword_rising_cut','sword_overhead_cleave']
        const patIdx=strikes<=1?(ps.cycleIdx%4):(ps.strikeIdx%patterns.length)
        renderers.knight.triggerSlash(ps.profile.swingDuration,patterns[patIdx])
      }
      if(!ps.vfxDone&&ps.age>=ps.vfxAt){
        ps.vfxDone=true
        startSlashVfx(ps.profile,ang,ps.strikeIdx)
      }
      if(!ps.hitDone&&ps.age>=ps.hitAt){
        ps.hitDone=true
        resolveSlashHit(ps.profile,ang)
        run.pendingSlashes.splice(i,1)
      }
    }
    // Update travelling Aether Waves spawned by the aether_wave trait.
    for(let i=run.aetherWaves.length-1;i>=0;i--){
      const w=run.aetherWaves[i]
      w.age+=dt
      w.x+=w.vx*dt;w.z+=w.vz*dt
      fluidMist.emitActor(w.x-w.vx*dt,w.z-w.vz*dt,w.x,w.z,w.vx*0.5,w.vz*0.5,{radius:0.85,clear:0.75,baseHeat:0.25,runHeat:0.2})
      for(const e of run.enemies){
        if(e.hp<=0||w.hitIds.has(e.id))continue
        const dx=e.x-w.x,dz=e.z-w.z
        if(Math.hypot(dx,dz)<=w.radius*0.85+e.radius){
          w.hitIds.add(e.id)
          damageEnemy(e,w.dmg,Math.sin(w.angle),Math.cos(w.angle),0.9,{color:'#7ce8ff'})
        }
      }
      if(w.age>=w.life)run.aetherWaves.splice(i,1)
    }

    // Update 3D parabolic auto-aim Magic Arrows.
    for(let i=run.magicArrows.length-1;i>=0;i--){
      const a=run.magicArrows[i]
      a.t+=dt
      const u=clamp(a.t/a.dur,0,1)
      // Dynamically track live target or smoothly retarget if target dies mid-flight.
      if(a.targetKind==='enemy'&&a.targetRef&&a.targetRef.hp>0){
        a.tx=a.targetRef.x;a.tz=a.targetRef.z;a.ty=a.targetRef.bodyType==='bat'?0.95:0.75
      }else if(a.targetKind==='chest'&&a.targetRef&&!a.targetRef.barrierBroken){
        a.tx=a.targetRef.x;a.tz=a.targetRef.z;a.ty=0.75
      }else{
        const next=findNearestTarget(a.x,a.z,WEAPONS.bolt.baseRange)
        if(next){a.targetKind=next.kind;a.targetRef=next.ref;a.tx=next.x;a.tz=next.z;a.ty=next.y}
      }
      const prevX=a.x,prevY=a.y,prevZ=a.z
      const inv=1-u
      a.x=inv*inv*a.p0x+2*inv*u*a.pcx+u*u*a.tx
      a.y=inv*inv*a.p0y+2*inv*u*a.pcy+u*u*a.ty
      a.z=inv*inv*a.p0z+2*inv*u*a.pcz+u*u*a.tz
      const safeDt=Math.max(0.004,dt)
      a.vx=(a.x-prevX)/safeDt;a.vy=(a.y-prevY)/safeDt;a.vz=(a.z-prevZ)/safeDt
      a.trail.push({x:a.x,y:a.y,z:a.z})
      if(a.trail.length>12)a.trail.shift()
      fluidMist.emitActor(prevX,prevZ,a.x,a.z,a.vx*0.35,a.vz*0.35,{radius:0.38,clear:0.35,baseHeat:0.22,runHeat:0.12})

      let hit=false
      for(const e of run.enemies){
        if(e.hp<=0)continue
        if(Math.hypot(e.x-a.x,e.z-a.z)<e.radius+0.48){
          damageEnemy(e,a.dmg,a.vx*0.04,a.vz*0.04,0.45,{color:'#7eeaff'})
          vfx.emitSparks(a.x,a.y,a.z,7,2,1.9)
          hit=true;break
        }
      }
      if(!hit){
        for(const ch of run.chests){
          if(ch.chestType==='barrier'&&!ch.barrierBroken&&Math.hypot(ch.x-a.x,ch.z-a.z)<1.25){
            damageBarrierChest(ch,a.dmg*run.stats.might)
            vfx.emitSparks(a.x,a.y,a.z,7,2,1.9)
            hit=true;break
          }
        }
      }
      if(hit||u>=1)run.magicArrows.splice(i,1)
    }

    const orbitLv=run.weapons.orbit||0
    const orbitList=[]
    if(orbitLv>0){
      const count=Math.min(8,1+Math.floor((orbitLv+1)/2)+run.stats.amount)
      const rad=WEAPONS.orbit.baseRange*run.stats.area
      run.orbitAngle+=dt*(2.6+orbitLv*0.22)*run.stats.projSpeed
      run.cooldowns.orbit-=dt
      const hitNow=run.cooldowns.orbit<=0
      if(hitNow)run.cooldowns.orbit=0.22
      for(let i=0;i<count;i++){
        const ang=run.orbitAngle+(i/count)*Math.PI*2
        orbitList.push({angle:ang,radius:rad})
        if(hitNow){
          const bx=run.x+Math.cos(ang)*rad,bz=run.z+Math.sin(ang)*rad
          world.fields.stampCut(bx,bz,0.9,0.75)
          for(const e of run.enemies){
            if(Math.hypot(e.x-bx,e.z-bz)<e.radius+0.78){
              damageEnemy(e,WEAPONS.orbit.baseDamage*(1+(orbitLv-1)*0.22),Math.cos(ang),Math.sin(ang),0.8)
            }
          }
          for(const ch of run.chests){
            if(ch.chestType==='barrier'&&!ch.barrierBroken&&Math.hypot(ch.x-bx,ch.z-bz)<1.55){
              damageBarrierChest(ch,WEAPONS.orbit.baseDamage*run.stats.might)
            }
          }
        }
      }
    }
    renderers.syncOrbitBlades(run.x,run.z,orbitList)

    // Reworked Garlic Pulse: visible charging aura -> soft expanding wave rippling the mist.
    const garlic=computeGarlicProfile(run)
    const auraRange=garlic.range
    if(garlic.unlocked){
      run.cooldowns.aura-=dt
      if(run.cooldowns.aura<=0){
        run.cooldowns.aura=garlic.cooldown
        run.garlicWave={active:true,t:0,dur:0.48,maxRadius:garlic.range,hitIds:new Set()}
        renderers.knight.triggerGarlicPulse()
        fluidMist.emitImpulse(run.x,run.z,0,0,garlic.range*1.05,0.48,0.14,0.35)
      }
      if(run.garlicWave.active){
        run.garlicWave.t+=dt
        const wp=clamp(run.garlicWave.t/run.garlicWave.dur,0,1)
        const curR=0.4+(run.garlicWave.maxRadius-0.4)*wp
        for(const e of run.enemies){
          if(e.hp<=0||run.garlicWave.hitIds.has(e.id))continue
          const dx=e.x-run.x,dz=e.z-run.z
          const d=Math.hypot(dx,dz)
          if(d<=curR+e.radius){
            run.garlicWave.hitIds.add(e.id)
            const nx=d>0.01?dx/d:1,nz=d>0.01?dz/d:0
            damageEnemy(e,garlic.damage,nx,nz,garlic.knockback,{color:'#88ffd4'})
            e.slow=Math.max(e.slow,0.7)
          }
        }
        for(const ch of run.chests){
          if(ch.chestType==='barrier'&&!ch.barrierBroken&&!run.garlicWave.hitIds.has(ch.id)){
            if(Math.hypot(ch.x-run.x,ch.z-run.z)<=curR+1.25){
              run.garlicWave.hitIds.add(ch.id)
              damageBarrierChest(ch,garlic.damage*run.stats.might)
            }
          }
        }
        if(wp>=1)run.garlicWave.active=false
      }
    }else{
      run.garlicWave.active=false
    }

    if((run.weapons.bolt||0)>0){
      run.cooldowns.bolt-=dt
      if(run.cooldowns.bolt<=0){
        run.cooldowns.bolt=Math.max(0.45,WEAPONS.bolt.baseCooldown*cdMult)
        fireMagicArrows()
      }
    }
    if((run.weapons.lightning||0)>0){
      run.cooldowns.lightning-=dt
      if(run.cooldowns.lightning<=0){
        run.cooldowns.lightning=Math.max(0.65,WEAPONS.lightning.baseCooldown*cdMult)
        fireLightning()
      }
    }
    if((run.weapons.meteor||0)>0){
      run.cooldowns.meteor-=dt
      if(run.cooldowns.meteor<=0){
        run.cooldowns.meteor=Math.max(1.1,WEAPONS.meteor.baseCooldown*cdMult)
        fireMeteor()
      }
    }
    return auraRange
  }

  function updateWaves(dt){
    const w=waveForTime(elapsed)
    if(w.index!==run.waveIndex){
      run.waveIndex=w.index
      run.waveLabel=w.label
      onEvent?.(w.label)
    }
    if(w.eliteAt&&elapsed>=w.eliteAt&&!run.eliteSpawned[w.index]){
      run.eliteSpawned[w.index]=true
      const ang=Math.random()*Math.PI*2
      spawnEnemy(w.eliteType,run.x+Math.cos(ang)*14,run.z+Math.sin(ang)*14)
      onEvent?.(`ELITE APPROACHING: ${ENEMIES[w.eliteType].name}!`)
    }
    if(w.bossAt&&elapsed>=w.bossAt&&!run.bossSpawned){
      run.bossSpawned=true
      const ang=Math.random()*Math.PI*2
      spawnEnemy(w.bossType,run.x+Math.cos(ang)*15,run.z+Math.sin(ang)*15)
      onEvent?.('BOSS: Crimson Wing Count has entered the Graveyard!')
    }

    run.spawnTimer-=dt
    const progress=clamp((elapsed-w.start)/Math.max(1,Math.min(90,w.end-w.start)),0,1)
    const minAlive=w.minAlive??2
    const cap=Math.round(minAlive+(w.maxAlive-minAlive)*progress)
    const interval=w.spawnInterval*(1.22-0.34*progress)
    if(run.spawnTimer<=0&&run.enemies.length<cap){
      run.spawnTimer=interval
      const batch=w.batch||1
      for(let i=0;i<batch;i++){
        if(run.enemies.length>=cap)break
        const ang=Math.random()*Math.PI*2
        const dist=13.5+Math.random()*3.5
        const pick=w.pool[Math.floor(Math.random()*w.pool.length)]
        spawnEnemy(pick,run.x+Math.cos(ang)*dist,run.z+Math.sin(ang)*dist)
      }
    }

    run.barrierSpawnTimer-=dt
    if(run.barrierSpawnTimer<=0){
      run.barrierSpawnTimer=32
      if(run.chests.filter(c=>c.chestType==='barrier'&&!c.opened).length<2){
        const ang=Math.random()*Math.PI*2
        spawnChest('barrier',run.x+Math.cos(ang)*12,run.z+Math.sin(ang)*12)
        onEvent?.('A Barrier Chest has appeared!')
      }
    }
    run.goldSpawnTimer-=dt
    if(run.goldSpawnTimer<=0){
      run.goldSpawnTimer=42
      if(run.chests.filter(c=>c.chestType==='gold'&&!c.opened).length<2){
        const ang=Math.random()*Math.PI*2
        spawnChest('gold',run.x+Math.cos(ang)*13,run.z+Math.sin(ang)*13)
        onEvent?.('A Gold Chest has appeared!')
      }
    }
  }

  function step(dt){
    if(!running||paused||disposed)return
    elapsed+=dt
    fpsAcc+=dt;fpsFrames++
    if(fpsAcc>=0.5){fps=Math.round(fpsFrames/fpsAcc);fpsAcc=0;fpsFrames=0}

    zoomDist+=(targetZoom-zoomDist)*Math.min(1,dt*10)
    impactPulse=Math.max(0,impactPulse-dt*2.6)
    ultimaActiveTimer=Math.max(0,ultimaActiveTimer-dt)

    if(run.hp<run.maxHp&&run.hp>0)run.hp=Math.min(run.maxHp,run.hp+run.stats.hpRegen*dt)

    run.invuln=Math.max(0,run.invuln-dt)
    run.shieldBlockIFrame=Math.max(0,run.shieldBlockIFrame-dt)
    run.shieldFlash=Math.max(0,run.shieldFlash-dt*3.2)
    run.shieldCd=Math.max(0,run.shieldCd-dt)
    if(run.shieldActive>0){
      run.shieldActive=Math.max(0,run.shieldActive-dt)
      parryAge+=dt
      if(run.shieldActive<=0){
        const sp=computeShieldProfile(run)
        run.shieldHits=0
        run.shieldCd=sp.cooldown
        run.shieldCdMax=Math.max(0.1,sp.cooldown)
      }
    }
    run.ultimaCd=Math.max(0,run.ultimaCd-dt)
    if(run.dashActive<=0)run.dashChainCd=Math.max(0,run.dashChainCd-dt)
    if(run.dashCharges<run.stats.dashCharges){
      if(run.dashExhaustDelay>0){
        run.dashExhaustDelay=Math.max(0,run.dashExhaustDelay-dt)
      }else{
        run.dashTimer+=dt
        if(run.dashTimer>=run.stats.dashCooldown){
          run.dashTimer=0
          run.dashCharges++
        }
      }
    }else{
      run.dashTimer=0
      run.dashExhaustDelay=0
    }

    prevPlayerX=run.x;prevPlayerZ=run.z
    if(run.dashActive>0){
      run.dashActive-=dt
      run.vx=run.dashDirX*run.stats.moveSpeed*2.45
      run.vz=run.dashDirZ*run.stats.moveSpeed*2.45
    }else{
      let ix=0,iz=0
      if(keys.has('KeyW')||keys.has('ArrowUp')){ix-=1;iz-=1}
      if(keys.has('KeyS')||keys.has('ArrowDown')){ix+=1;iz+=1}
      if(keys.has('KeyA')||keys.has('ArrowLeft')){ix-=1;iz+=1}
      if(keys.has('KeyD')||keys.has('ArrowRight')){ix+=1;iz-=1}
      const len=Math.hypot(ix,iz)
      if(len>1e-3){
        ix/=len;iz/=len
        run.vx=ix*run.stats.moveSpeed
        run.vz=iz*run.stats.moveSpeed
      }else{
        run.vx*=Math.max(0,1-dt*14)
        run.vz*=Math.max(0,1-dt*14)
      }
    }
    run.x+=run.vx*dt
    run.z+=run.vz*dt

    // Aim onto y=0 plane (NO clicking!).
    raycaster.setFromCamera(mouseNDC,camera)
    if(raycaster.ray.intersectPlane(groundPlane,hitPoint)){
      const dx=hitPoint.x-run.x,dz=hitPoint.z-run.z
      if(dx*dx+dz*dz>0.04)run.aimAngle=Math.atan2(dx,dz)
    }

    world.fields.stampTrail(run.x,run.z,run.vx,run.vz,1.95,0.72,0.95)
    fluidMist.emitActor(prevPlayerX,prevPlayerZ,run.x,run.z,run.vx,run.vz,{radius:0.72,clear:0.96,baseHeat:0.11,runHeat:0.20})

    lastAuraRange=updateWeapons(dt)
    updateWaves(dt)

    for(const sh of world.shrines){
      if(sh.done)continue
      if(Math.hypot(run.x-sh.x,run.z-sh.z)<3.0){
        sh.charge=Math.min(1,sh.charge+dt*0.45)
        if(sh.charge>=1){
          world.markShrineDone(sh)
          run.hp=Math.min(run.maxHp,run.hp+run.maxHp*0.35)
          spawnHealPulse(run.x,run.z,2.5)
          spawnPickup('ultima_seal',sh.x,sh.z,'run')
          vfx.spawnBlast(sh.x,1.4,sh.z,2.5,0.65,3)
          fluidMist.emitImpulse(sh.x,sh.z,0,0,4.2,1.4,0.2,1.0)
          onEvent?.('Shrine charged! +35% HP & Ultima Seal [Space]!')
        }
      }else sh.charge=Math.max(0,sh.charge-dt*0.12)
    }

    for(let i=run.chests.length-1;i>=0;i--){
      const ch=run.chests[i]
      ch.flash=Math.max(0,ch.flash-dt)
      if(ch.opened){run.chests.splice(i,1);continue}
      const d=Math.hypot(run.x-ch.x,run.z-ch.z)
      if(ch.chestType==='barrier'&&ch.barrierBroken&&d<1.65)openChest(ch)
      else if(ch.chestType==='elite'&&d<1.75)openChest(ch)
      else if(ch.chestType==='gold'&&d<2.1){
        if(run.runCoins>=ch.cost){
          ch.payProgress+=dt/0.55
          if(ch.payProgress>=1)openChest(ch)
        }else ch.payProgress=0
      }else ch.payProgress=0
    }

    for(let i=run.projectiles.length-1;i>=0;i--){
      const p=run.projectiles[i]
      p.life-=dt
      p.x+=p.vx*dt;p.z+=p.vz*dt
      p.mesh.position.set(p.x,0.9,p.z)
      p.mesh.rotation.y+=dt*8
      fluidMist.emitActor(p.x-p.vx*dt,p.z-p.vz*dt,p.x,p.z,p.vx*0.4,p.vz*0.4,{radius:0.45,clear:0.45,baseHeat:0.35,runHeat:0.2})
      let hit=false
      for(const e of run.enemies){
        if(p.hitIds.has(e.id)||e.hp<=0)continue
        if(Math.hypot(e.x-p.x,e.z-p.z)<e.radius+0.45){
          p.hitIds.add(e.id)
          damageEnemy(e,p.dmg,p.vx*0.08,p.vz*0.08,0.8)
          p.pierce--
          if(p.pierce<=0){hit=true;break}
        }
      }
      if(!hit){
        for(const ch of run.chests){
          if(ch.chestType==='barrier'&&!ch.barrierBroken&&Math.hypot(ch.x-p.x,ch.z-p.z)<1.25){
            damageBarrierChest(ch,p.dmg*run.stats.might)
            hit=true;break
          }
        }
      }
      if(hit||p.life<=0){
        projGroup.remove(p.mesh)
        run.projectiles.splice(i,1)
      }
    }

    for(let i=run.enemyOrbs.length-1;i>=0;i--){
      const o=run.enemyOrbs[i]
      o.life-=dt
      o.x+=o.vx*dt;o.z+=o.vz*dt
      o.mesh.position.set(o.x,0.9,o.z)
      const dPlayer=Math.hypot(o.x-run.x,o.z-run.z)
      const sp=computeShieldProfile(run)
      const orbBlocked=!o.reflected&&dPlayer<1.55&&run.shieldActive>0&&run.shieldHits>0&&
        isWithinShieldArc(sp.angleDeg,run.aimAngle,o.x-run.x,o.z-run.z)
      if(orbBlocked){
        o.reflected=true
        o.vx=-o.vx*2.2;o.vz=-o.vz*2.2
        o.dmg=o.dmg*2.4
        o.mat.color.setHex(0xffe06b)
        run.ultimaCharge=Math.min(100,run.ultimaCharge+15)
        run.shieldHits--
        run.shieldFlash=1.0
        renderers.knight.triggerShieldBlock()
        vfx.emitSparks(o.x,0.9,o.z,10,3,2.0)
        fluidMist.emitImpulse(o.x,o.z,-o.vx*0.2,-o.vz*0.2,2.2,1.0,0.8,1.0)
        addFloater(run.x,1.9,run.z,run.shieldHits>0?'REFLECT!':'SHIELD BREAK!','#6be8ff',true)
        if(run.shieldHits<=0){
          run.shieldActive=0
          run.shieldCd=sp.cooldown
          run.shieldCdMax=Math.max(0.1,sp.cooldown)
        }
        shake=0.25;impactPulse=0.35
      }else if(o.reflected){
        for(const e of run.enemies){
          if(e.hp>0&&Math.hypot(e.x-o.x,e.z-o.z)<e.radius+0.48){
            damageEnemy(e,o.dmg,0,0,1.2)
            o.life=0;break
          }
        }
      }else if(dPlayer<0.75){
        if(run.invuln<=0){
          const dealt=Math.max(1,Math.round(o.dmg-run.stats.armor))
          run.hp-=dealt;run.invuln=0.45
          renderers.knight.triggerHit()
          shake=0.35;impactPulse=0.3
          addFloater(run.x,1.8,run.z,'-'+dealt,'#ff5c52',true)
        }
        o.life=0
      }
      if(o.life<=0){
        projGroup.remove(o.mesh);o.mat.dispose()
        run.enemyOrbs.splice(i,1)
      }
    }

    for(let i=run.hazards.length-1;i>=0;i--){
      const h=run.hazards[i]
      h.t+=dt
      if(h.t>=h.delay){
        if(h.hazardType==='meteor'||h.hazardType==='boss_meteor'){
          world.fields.stampCrater(h.x,h.z,h.radius*0.95,1.0)
          vfx.spawnBlast(h.x,0.6,h.z,h.radius*0.85,0.75,3)
          fluidMist.emitImpulse(h.x,h.z,0,0,h.radius*1.75,1.9,0.18,1.1)
          shake=Math.max(shake,0.45);impactPulse=Math.max(impactPulse,0.5)
        }else{
          vfx.spawnLightning(h.x,h.z,elapsed)
          vfx.spawnBlast(h.x,0.3,h.z,h.radius*0.55,0.42,3)
          fluidMist.emitImpulse(h.x,h.z,0,0,h.radius*1.35,1.4,0.22,-1.2)
          world.fields.stampCut(h.x,h.z,h.radius*0.7,0.85)
        }
        if(h.hazardType==='boss_meteor'){
          if(Math.hypot(run.x-h.x,run.z-h.z)<h.radius&&run.invuln<=0){
            const dealt=Math.max(1,Math.round(h.dmg-run.stats.armor))
            run.hp-=dealt;run.invuln=0.55
            renderers.knight.triggerHit()
            addFloater(run.x,1.8,run.z,'-'+dealt,'#ff5c52',true)
          }
        }else{
          for(const e of run.enemies){
            if(Math.hypot(e.x-h.x,e.z-h.z)<h.radius+e.radius)damageEnemy(e,h.dmg,0,0,1.0)
          }
          for(const ch of run.chests){
            if(ch.chestType==='barrier'&&!ch.barrierBroken&&Math.hypot(ch.x-h.x,ch.z-h.z)<h.radius+1.2){
              damageBarrierChest(ch,h.dmg*run.stats.might)
            }
          }
        }
        run.hazards.splice(i,1)
      }
    }

    for(let i=run.enemies.length-1;i>=0;i--){
      const e=run.enemies[i]
      if(e.hp<=0){run.enemies.splice(i,1);continue}
      e.prevX=e.x;e.prevZ=e.z
      e.flash=Math.max(0,e.flash-dt)
      e.stun=Math.max(0,e.stun-dt)
      e.slow=Math.max(0,e.slow-dt)
      e.teleCd=Math.max(0,e.teleCd-dt)
      e.lungeTimer=Math.max(0,e.lungeTimer-dt)
      e.castTimer=Math.max(0,e.castTimer-dt)
      if(e.slow<=0)e.slowMult=0.58
      if(e.burnTimer>0){
        e.burnTimer-=dt
        e.burnTick-=dt
        if(e.burnTick<=0){
          e.burnTick=0.6
          damageEnemy(e,e.burnDps*0.6,0,0,0,{color:'#ff8b42'})
          if(e.hp<=0){run.enemies.splice(i,1);continue}
        }
      }
      const dx=run.x-e.x,dz=run.z-e.z
      const dist=Math.hypot(dx,dz)||1e-4
      const aimToPlayer=Math.atan2(dx,dz)
      const speed=e.speed*(e.slow>0?e.slowMult:1.0)
      const isMeleeTele=e.archetype==='zombie'||e.archetype==='skeleton'||e.archetype==='elite_skeleton'||e.archetype==='elite_gargoyle'

      if(e.stun<=0){
        if(e.windup>0){
          e.windup-=dt
          e.angle=e.teleAngle
          e.vx=0;e.vz=0
          if(e.windup<=0){
            e.lungeTimer=0.24
            e.lungeDirX=Math.sin(e.teleAngle)
            e.lungeDirZ=Math.cos(e.teleAngle)
            if(e.isBoss){
              e.x+=e.lungeDirX*4.2;e.z+=e.lungeDirZ*4.2
              fluidMist.emitImpulse(e.x,e.z,e.lungeDirX,e.lungeDirZ,3.8,1.5,0.85,1.1)
            }
          }
        }else if(e.lungeTimer>0){
          e.vx=e.lungeDirX*speed*(e.isElite?2.8:2.5)
          e.vz=e.lungeDirZ*speed*(e.isElite?2.8:2.5)
          e.x+=e.vx*dt;e.z+=e.vz*dt
          e.angle=e.teleAngle
        }else if(e.ranged&&dist<10.5&&dist>5.2){
          e.angle=aimToPlayer
          e.fireCd-=dt
          if(e.fireCd<=0){
            e.fireCd=e.fireRate
            e.castTimer=0.45
            const mat=new T.MeshBasicMaterial({color:0xd380ff})
            const mesh=new T.Mesh(enemyOrbGeo,mat)
            mesh.position.set(e.x,0.9,e.z)
            projGroup.add(mesh)
            run.enemyOrbs.push({mesh,mat,x:e.x,z:e.z,vx:(dx/dist)*4.8,vz:(dz/dist)*4.8,dmg:2,life:4.2,reflected:false})
          }
        }else{
          e.angle=aimToPlayer
          e.vx=(dx/dist)*speed;e.vz=(dz/dist)*speed
          e.x+=e.vx*dt;e.z+=e.vz*dt
          if(isMeleeTele&&dist<(e.isElite?3.1:2.35)&&e.teleCd<=0){
            e.windupMax=0.62
            e.windup=0.62
            e.teleCd=3.8
            e.teleAngle=aimToPlayer
            e.teleRadius=e.isElite?3.2:2.35
          }
        }
        if(e.isBoss){
          e.bossTimer-=dt
          if(e.bossTimer<=0){
            e.bossPattern=(e.bossPattern+1)%3
            e.bossTimer=4.2
            if(e.bossPattern===0){
              for(let m=0;m<3;m++){
                const tx=run.x+(Math.random()-0.5)*7
                const tz=run.z+(Math.random()-0.5)*7
                run.hazards.push({hazardType:'boss_meteor',x:tx,z:tz,radius:2.9,dmg:3,t:0,delay:1.15})
              }
            }else if(e.bossPattern===1){
              for(let r=0;r<10;r++){
                const a=(r/10)*Math.PI*2
                const mat=new T.MeshBasicMaterial({color:0xff3f5a})
                const mesh=new T.Mesh(enemyOrbGeo,mat)
                mesh.position.set(e.x,0.9,e.z)
                projGroup.add(mesh)
                run.enemyOrbs.push({mesh,mat,x:e.x,z:e.z,vx:Math.cos(a)*4.5,vz:Math.sin(a)*4.5,dmg:2,life:4.5,reflected:false})
              }
            }else{
              e.windupMax=0.75
              e.windup=0.75
              e.teleAngle=aimToPlayer
              e.teleRadius=5.5
            }
          }
        }
      }

      for(let j=Math.max(0,i-8);j<i;j++){
        const o=run.enemies[j]
        const sx=e.x-o.x,sz=e.z-o.z
        const sd=Math.hypot(sx,sz)
        const minR=e.radius+o.radius
        if(sd>1e-4&&sd<minR){
          const push=(minR-sd)*0.22
          e.x+=(sx/sd)*push;e.z+=(sz/sd)*push
        }
      }

      world.fields.stampTrail(e.x,e.z,dx/dist,dz/dist,e.isBoss?2.2:1.15,0.42,0.55)
      fluidMist.emitActor(e.prevX,e.prevZ,e.x,e.z,e.vx,e.vz,{radius:e.isBoss?1.15:0.62,clear:0.86,baseHeat:e.isBoss?0.28:0.08,runHeat:0.16})

      if(dist<e.radius+0.55){
        const sp=computeShieldProfile(run)
        const inShield=run.shieldActive>0&&run.shieldHits>0&&
          isWithinShieldArc(sp.angleDeg,run.aimAngle,e.x-run.x,e.z-run.z)
        if(inShield){
          if(run.shieldBlockIFrame<=0){
            run.shieldHits--
            run.shieldBlockIFrame=0.18
            run.shieldFlash=1.0
            renderers.knight.triggerShieldBlock()
            e.stun=0.65
            e.x-=(dx/dist)*sp.pushback
            e.z-=(dz/dist)*sp.pushback
            damageEnemy(e,WEAPONS.shield_parry.baseDamage,-(dx/dist),-(dz/dist),1.4,{color:'#6be8ff'})
            vfx.emitSparks((e.x+run.x)*0.5,0.8,(e.z+run.z)*0.5,10,3,1.8)
            fluidMist.emitImpulse(run.x,run.z,-dx/dist,-dz/dist,2.4,1.1,0.75,0.9)
            addFloater(run.x,1.85,run.z,run.shieldHits>0?'BLOCK!':'SHIELD BREAK!','#6be8ff',true)
            if(run.shieldHits<=0){
              run.shieldActive=0
              run.shieldCd=sp.cooldown
              run.shieldCdMax=Math.max(0.1,sp.cooldown)
            }
          }
        }else if(run.invuln<=0){
          const dealt=Math.max(1,Math.round(e.damage-run.stats.armor))
          run.hp-=dealt;run.invuln=0.52
          renderers.knight.triggerHit()
          shake=0.32;impactPulse=0.28
          addFloater(run.x,1.8,run.z,'-'+dealt,'#ff5c52',true)
        }
      }
    }

    for(let i=run.pickups.length-1;i>=0;i--){
      const p=run.pickups[i]
      const dx=run.x-p.x,dz=run.z-p.z
      const d=Math.hypot(dx,dz)||1e-4
      if(d<run.stats.magnet)p.magnetized=true
      if(p.magnetized){
        const pull=9.5*dt
        p.x+=(dx/d)*pull;p.z+=(dz/d)*pull
      }
      if(d<0.85){
        if(p.category==='coin'){
          const gain=Math.max(1,Math.round(p.value*run.stats.greed))
          run.runCoins+=gain
          addFloater(p.x,1.1,p.z,`+${gain}🪙`,'#ffe169',false)
        }else if(p.xp>0)gainXp(p.xp)
        else if(p.healPct>0){
          const heal=Math.max(1,Math.round(run.maxHp*p.healPct))
          run.hp=Math.min(run.maxHp,run.hp+heal)
          spawnHealPulse(run.x,run.z,2.3)
          addFloater(p.x,1.4,p.z,`+${heal} HP`,'#52f09c',true)
        }else if(p.magnetAll){
          for(const o of run.pickups)o.magnetized=true
          onEvent?.('Magnet! All coins and XP pulled in!')
        }else if(p.ultima){
          run.ultimaUnlocked=true
          run.ultimaCharge=100
          onEvent?.('Ultima Seal acquired! Press [Space]!')
        }
        run.pickups.splice(i,1)
      }
    }

    for(let i=run.floaters.length-1;i>=0;i--){
      const f=run.floaters[i];f.t+=dt;f.y+=dt*1.0
      if(f.t>=f.dur)run.floaters.splice(i,1)
    }
    for(let i=run.healPulses.length-1;i>=0;i--){
      const hp=run.healPulses[i];hp.t+=dt
      if(hp.t>=hp.dur)run.healPulses.splice(i,1)
    }

    if(run.hp<=0){
      run.hp=0
      running=false
      onGameOver?.({
        time:elapsed,kills:run.kills,level:run.level,
        runCoins:run.runCoins,bossDefeated:run.bossDefeated
      })
    }

    world.update(dt,elapsed,run.x,run.z)
    fluidMist.step(dt,run.x,run.z,elapsed)
  }

  function renderFrame(dt){
    if(disposed)return
    shake=Math.max(0,shake-dt*2.4)
    const sx=shake>0?(Math.random()-0.5)*shake*0.55:0
    const sz=shake>0?(Math.random()-0.5)*shake*0.55:0
    camera.position.set(
      run.x+CAM_DIR.x*zoomDist+sx,
      CAM_DIR.y*zoomDist,
      run.z+CAM_DIR.z*zoomDist+sz
    )
    camera.lookAt(run.x,0.78,run.z)
    camera.updateMatrixWorld(true)

    // Snap directional shadow frustum onto shadow-map texels so edges never swim while moving.
    const rx=run.x*SUN_RIGHT.x+run.z*SUN_RIGHT.z
    const ry=run.x*SUN_UP.x+run.z*SUN_UP.z
    const rz=run.x*SUN_FWD.x+run.z*SUN_FWD.z
    const sxT=Math.floor(rx/SHADOW_TEXEL)*SHADOW_TEXEL
    const syT=Math.floor(ry/SHADOW_TEXEL)*SHADOW_TEXEL
    const stx=SUN_RIGHT.x*sxT+SUN_UP.x*syT+SUN_FWD.x*rz
    const sty=SUN_RIGHT.y*sxT+SUN_UP.y*syT+SUN_FWD.y*rz
    const stz=SUN_RIGHT.z*sxT+SUN_UP.z*syT+SUN_FWD.z*rz
    sun.target.position.set(stx,sty,stz)
    sun.position.set(stx+SUN_OFFSET.x,sty+SUN_OFFSET.y,stz+SUN_OFFSET.z)
    sun.target.updateMatrixWorld()
    glow.position.set(run.x,0.22,run.z)
    glow.intensity=0.75+impactPulse*1.4+Math.sin(elapsed*4.2)*0.08
    world.setLight(glow)

    renderers.knight.update({
      dt,elapsed,x:run.x,z:run.z,vx:run.vx,vz:run.vz,aimAngle:run.aimAngle,
      dashing:run.dashActive>0,
      parryActive:run.shieldActive>0,
      shieldUnlocked:(run.weapons.shield_parry||0)>0,
      ultimaActive:ultimaActiveTimer>0
    })

    // Sample the real Knight sword sockets for the Combat Studio slash ribbon & mist wake.
    const seg=renderers.knight.getWeaponSegment(bladeBase,bladeTip)
    const slashProfile=computeSlashProfile(run)
    const slashCharge=clamp(1-run.cooldowns.slash/Math.max(0.01,slashProfile.cooldown),0,1)
    const shieldProfile=computeShieldProfile(run)
    const dashPct=run.dashCharges<run.stats.dashCharges&&run.dashExhaustDelay<=0?clamp(run.dashTimer/Math.max(0.01,run.stats.dashCooldown),0,1):0
    const shieldPct=run.shieldCd>0?clamp(1-run.shieldCd/Math.max(0.01,run.shieldCdMax),0,1):1
    if(vfx.isSlashing()){
      fluidMist.emitBlade(seg.base.x,seg.base.y,seg.base.z,seg.tip.x,seg.tip.y,seg.tip.z,Math.sin(run.aimAngle),Math.cos(run.aimAngle),1.05)
    }
    vfx.sampleSlashWeapon(seg.base,seg.tip,dt,elapsed,run.x,run.z)
    vfx.update(
      dt,elapsed,run.x,run.z,run.aimAngle,
      slashProfile,
      slashCharge,
      lastAuraRange,
      {
        dashCharges:run.dashCharges,
        dashMax:run.stats.dashCharges,
        dashPct,
        shieldUnlocked:shieldProfile.unlocked,
        shieldActive:run.shieldActive>0,
        shieldAngleRad:shieldProfile.arcRad,
        shieldAngleDeg:shieldProfile.angleDeg,
        shieldHits:run.shieldHits,
        shieldHitsMax:shieldProfile.maxHits,
        shieldPct,
        shieldFlash:run.shieldFlash,
        markers:groundMarkers
      },
      parryAge,
      run.aetherWaves
    )

    // Sync Garlic Pulse charging aura + expanding soft wave.
    const garlic=computeGarlicProfile(run)
    const garlicCharge=garlic.unlocked?clamp(1-run.cooldowns.aura/Math.max(0.01,garlic.cooldown),0,1):0
    const gWave=run.garlicWave
    const gProg=gWave.active?clamp(gWave.t/Math.max(0.01,gWave.dur),0,1):0
    const gAlpha=gWave.active?Math.sin(gProg*Math.PI):0
    vfx.syncGarlic(elapsed,run.x,run.z,garlic.range,garlicCharge,gProg,gAlpha,groundMarkers.player)

    // Sync native parabolic Magic Arrows + curved strip trails.
    vfx.syncMagicArrows(run.magicArrows,elapsed)

    // Build and sync 1/2/3 pooled ground markers (red enemy danger, green heal, player guides).
    const dangerZones=[]
    const playerZones=[]
    for(const h of run.hazards){
      if(h.hazardType==='boss_meteor'){
        dangerZones.push({shape:'circle',x:h.x,z:h.z,radius:h.radius,t:h.t,dur:h.delay,alpha:1.0})
      }else{
        playerZones.push({hazardType:h.hazardType,x:h.x,z:h.z,radius:h.radius,t:h.t,dur:h.delay})
      }
    }
    for(const e of run.enemies){
      if(e.windup>0){
        const prog=clamp(1-e.windup/Math.max(0.05,e.windupMax||0.62),0,1)
        dangerZones.push({
          shape:'cone',x:e.x,z:e.z,angle:e.teleAngle,
          radius:e.teleRadius||(e.isElite?3.2:2.35),
          arcRad:e.isBoss?0.96:0.82,
          progress:prog,alpha:1.0
        })
      }
    }
    const healZones=[]
    for(const p of run.pickups){
      if(p.pickupType==='heal_flask')healZones.push({x:p.x,z:p.z,radius:1.05,progress:0,alpha:0.92})
    }
    for(const sh of world.shrines){
      if(!sh.done)healZones.push({x:sh.x,z:sh.z,radius:3.0,progress:sh.charge||0,alpha:0.78})
    }
    vfx.syncGroundMarkers(elapsed,groundMarkers,dangerZones,run.enemyOrbs,healZones,run.healPulses,playerZones)

    const shOff=renderers.syncEnemies(run.enemies,elapsed)
    renderers.syncPickups(run.pickups,elapsed,shOff)
    renderers.chests.sync(run.chests,elapsed)

    // Render scene through createFilm + scrolling volumetric GPU fluid mist!
    film.draw(scene,camera,elapsed,FILM_PRESET,false,impactPulse,0,{},fluidMist.atmosphere)
  }

  function projectToScreen(x,y,z){
    projVec.set(x,y,z).project(camera)
    return {
      sx:(projVec.x*0.5+0.5)*width,
      sy:(-projVec.y*0.5+0.5)*height,
      inView:Math.abs(projVec.x)<=0.96&&Math.abs(projVec.y)<=0.96
    }
  }

  function getOverlayState(){
    const indicators=[]
    const worldLabels=[]
    for(const ch of run.chests){
      if(ch.opened)continue
      const pInd=projectToScreen(ch.x,0.9,ch.z)
      if(!pInd.inView){
        indicators.push({
          id:'ind:'+ch.id,
          label:ch.chestType==='barrier'?'Barrier':ch.chestType==='gold'?`Gold ${ch.cost}`:'Trophy',
          color:ch.chestType==='barrier'?'#52dcff':ch.chestType==='gold'?'#f4c44e':'#ff6b57',
          x:clamp(pInd.sx,36,width-36),
          y:clamp(pInd.sy,78,height-110),
          angle:Math.atan2(pInd.sy-height*0.5,pInd.sx-width*0.5)
        })
        continue
      }
      const p=projectToScreen(ch.x,1.65,ch.z)
      if(ch.chestType==='barrier'){
        worldLabels.push({
          id:'ch:'+ch.id,
          labelType:ch.barrierBroken?'ready':'barrier',
          sx:p.sx,sy:p.sy,
          pct:ch.barrierHp/ch.barrierMaxHp,
          text:ch.barrierBroken?'WALK IN · BOOST':`Barrier ${Math.ceil(ch.barrierHp)}`
        })
      }else if(ch.chestType==='gold'){
        worldLabels.push({
          id:'ch:'+ch.id,
          labelType:'gold',
          sx:p.sx,sy:p.sy,
          pct:ch.payProgress,
          affordable:run.runCoins>=ch.cost,
          text:`🪙 ${ch.cost} [F]`
        })
      }
    }
    const floaters=run.floaters.map(f=>{
      const p=projectToScreen(f.x,f.y,f.z)
      return {id:'fl:'+f.id,sx:p.sx,sy:p.sy,text:f.text,color:f.color,big:f.big,alpha:Math.max(0,1-f.t/f.dur)}
    })
    return {indicators,worldLabels,floaters}
  }

  function getHudState(){
    const boss=run.enemies.find(e=>e.isBoss)||null
    const shieldProfile=computeShieldProfile(run)
    const dashPct=run.dashCharges<run.stats.dashCharges&&run.dashExhaustDelay<=0?clamp(run.dashTimer/Math.max(0.01,run.stats.dashCooldown),0,1):0
    const shieldPct=run.shieldCd>0?clamp(1-run.shieldCd/Math.max(0.01,run.shieldCdMax),0,1):1
    return {
      elapsed,fps,
      drawCalls:renderer.info.render.calls,
      zoom:Math.round(zoomDist),
      waveIndex:run.waveIndex,
      waveLabel:run.waveLabel,
      kills:run.kills,
      enemiesAlive:run.enemies.length,
      hp:run.hp,maxHp:run.maxHp,
      xp:run.xp,xpNext:run.xpNext,level:run.level,
      runCoins:run.runCoins,
      bankCoins:loadSurvivalSave().coins,
      dashCharges:run.dashCharges,
      dashMax:run.stats.dashCharges,
      dashPct,
      dashCdLeft:run.dashCharges<run.stats.dashCharges?Math.max(0,run.dashExhaustDelay+run.stats.dashCooldown-run.dashTimer):0,
      shieldUnlocked:shieldProfile.unlocked,
      shieldLevel:shieldProfile.level,
      shieldProfile,
      shieldHits:run.shieldHits,
      shieldHitsMax:shieldProfile.maxHits,
      shieldActive:run.shieldActive>0,
      shieldCd:run.shieldCd,
      shieldPct,
      ultimaUnlocked:run.ultimaUnlocked,
      ultimaCharge:run.ultimaCharge,
      ultimaCd:run.ultimaCd,
      weapons:run.weapons,
      passives:run.passives,
      evolved:run.evolved,
      slashProfile:computeSlashProfile(run),
      garlicProfile:computeGarlicProfile(run),
      magicArrowCount:(run.weapons.bolt||0)>0?(1+Math.floor(run.weapons.bolt*0.75)+run.stats.amount):0,
      groundMarkers:{...groundMarkers},
      stats:run.stats,
      boss:boss?{name:boss.name,hp:boss.hp,maxHp:boss.maxHp}:null
    }
  }

  function applyChoice(choice){
    applyUpgradeChoice(run,choice)
    recalcStats(true)
    if(choice.optionType==='heal'){run.hp=Math.min(run.maxHp,run.hp+Math.max(1,Math.round(run.maxHp*0.5)));spawnHealPulse(run.x,run.z,2.3)}
    paused=false
  }

  function onPointerMove(e){
    const rect=canvas.getBoundingClientRect()
    if(rect.width<=0||rect.height<=0)return
    mouseNDC.x=((e.clientX-rect.left)/rect.width)*2-1
    mouseNDC.y=-((e.clientY-rect.top)/rect.height)*2+1
  }
  function onWheel(e){
    if(!running)return
    e.preventDefault()
    targetZoom=clamp(targetZoom+e.deltaY*0.02,9,34)
  }
  function onPointerDown(e){
    if(!running||paused)return
    onPointerMove(e)
    if(e.button===0){
      e.preventDefault()
      triggerDash()
    }else if(e.button===2){
      e.preventDefault()
      triggerShield()
    }
  }
  function onContextMenu(e){
    if(!running)return
    e.preventDefault()
  }
  canvas.addEventListener('pointermove',onPointerMove)
  canvas.addEventListener('pointerdown',onPointerDown)
  canvas.addEventListener('wheel',onWheel,{passive:false})
  canvas.addEventListener('contextmenu',onContextMenu)

  function onKey(e){
    if(e.type==='keydown'){
      keys.add(e.code)
      if(e.code==='Space'){e.preventDefault();triggerUltima()}
      if(e.code==='KeyQ')triggerParry()
      if(e.code==='KeyE')triggerUltima()
      if(e.code==='KeyF')tryInteractGoldChest()
      if(!e.repeat){
        if(e.code==='Digit1')toggleGroundMarker('danger')
        if(e.code==='Digit2')toggleGroundMarker('heal')
        if(e.code==='Digit3')toggleGroundMarker('player')
      }
    }else if(e.type==='keyup'){
      keys.delete(e.code)
    }
  }

  function dispose(){
    disposed=true
    running=false
    canvas.removeEventListener('pointermove',onPointerMove)
    canvas.removeEventListener('pointerdown',onPointerDown)
    canvas.removeEventListener('wheel',onWheel)
    canvas.removeEventListener('contextmenu',onContextMenu)
    clearProjectiles()
    vfx.dispose()
    fluidMist.dispose()
    film.dispose()
    world.dispose()
    renderers.dispose()
    enemyOrbGeo.dispose()
    renderer.dispose()
  }

  resize()

  return {
    resize,startRun,step,renderFrame,onKey,
    setPaused(v){paused=!!v},
    isPaused:()=>paused,
    isRunning:()=>running,
    applyChoice,
    getHudState,
    getOverlayState,
    triggerDash,triggerShield,triggerParry,triggerUltima,tryInteractGoldChest,toggleGroundMarker,
    debug:{
      state:()=>run,
      grantCoins(n){run.runCoins+=n},
      spawnChestNear(chestType){return spawnChest(chestType,run.x+3.0,run.z-1.5)},
      spawnEnemyNear(archetype){return spawnEnemy(archetype,run.x+3.2,run.z+1.2)},
      unlockWeapon(id,lv=1){run.weapons[id]=clamp(Math.floor(lv),1,WEAPONS[id]?.maxLevel||8);recalcStats(true);return run.weapons[id]},
      unlockShield(lv=1){run.weapons.shield_parry=clamp(Math.floor(lv),1,4);recalcStats(true);return computeShieldProfile(run)},
      stampTestCrater(){world.fields.stampCrater(run.x+3.2,run.z,3.0,1.0)},
      setZoom(z){targetZoom=zoomDist=clamp(z,9,34)},
      grantSlashUpgrade(id,tier='rare'){
        const def=SLASH_UPGRADES[id]
        const t=UPGRADE_TIERS[tier]||UPGRADE_TIERS.rare
        if(!def)return null
        const choice=def.category==='param'
          ?{optionType:'slash_upgrade',delta:def.statKey==='extraStrikes'?{extraStrikes:t.rank>=4?2:1}:{[def.statKey]:def.baseVal*t.mult}}
          :{optionType:'slash_upgrade',traitId:def.id,powerGain:def.basePower*t.mult}
        applyUpgradeChoice(run,choice)
        return computeSlashProfile(run)
      },
      triggerLevelUp(){
        const choices=rollLevelUpChoices(run,3,{luck:run.stats.luck})
        paused=true
        onModal?.({modalType:'levelup',title:`Level ${run.level}!`,subtitle:`Luck ${Math.round(run.stats.luck*100)}% — higher Luck rolls stronger tiers`,choices})
        return choices
      }
    },
    dispose
  }
}
