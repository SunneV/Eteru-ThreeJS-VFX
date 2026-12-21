import {t} from '../i18n/runtime.js'
import {readyNotice,worldName} from './words.js'
import {recordHit} from './score.js'
import {hitWard,hurtRadius} from './enemyWard.js'
import {syncShield} from './shield.js'
import {shieldReach} from './combatFx/limits.js'
import {launch} from './launch.js'
import {floater,heal,spawnChest,spawnEnemy,spawnPickup} from './entities.js'

export function restoreCharge(run,value){
  if(!run.profiles.ultimate||run.cast||run.ultimaCharge>=100)return
  run.ultimaCharge=Math.min(100,run.ultimaCharge+value*run.profiles.ultimate.charge)
  if(run.ultimaCharge>=100){
    run.fx?.cue('ready')
    run.notify?.(readyNotice(run.profiles.ultimate.name))
  }
}

function death(run,e,source){
  run.kills++
  const record=run.bestiary[e.archetype]
  if(record)record.kills++
  run.combo=run.comboTime>0?run.combo+1:1
  run.comboTime=2.2
  run.bestCombo=Math.max(run.bestCombo,run.combo)
  if(run.profiles.ultimate&&!run.cast&&run.ultimaCharge<100){
    // Feed the charge over time so a single dense clear cannot chain ultimates.
    run.chargeFlow=Math.min(11,run.chargeFlow+(e.isElite?6:.72))
  }
  if(run.arena&&(run.combo===10||run.combo===25||run.combo===50)){
    const payout=Math.ceil((run.combo/5)*(1+run.pressure)*run.stats.greed)
    run.runCoins+=payout
    run.comboBonus+=payout
    floater(run,run,'survivalHud.streak','#ffdb75',true,payout,run.combo)
    run.fx?.cue('coin')
  }
  if(source==='slash'&&run.slash.traits.soul_siphon){
    if(++run.siphonKills>=6-run.slash.traits.soul_siphon.rank){
      run.siphonKills=0
      heal(run,1)
    }
  }
  if(e.splits&&source!=='ultimate'){
    spawnEnemy(run,'mini_slime',e.x-0.58,e.z+0.3)
    spawnEnemy(run,'mini_slime',e.x+0.58,e.z-0.3)
  }
  spawnPickup(run,e.xp,e.x,e.z)
  if(source==='amber'&&run.hero.startWeapon==='amber'&&++run.amberKills%4===0){
    spawnPickup(run,'coin_silver',e.x-.22,e.z+.26)
  }
  if(run.rng()<Math.min(1,e.coinChance*(1+0.35*run.stats.luck))){
    spawnPickup(run,e.coinValue,e.x+0.35,e.z-0.25)
  }
  if(!e.isElite&&run.rng()<0.017+run.stats.luck*0.011){
    spawnPickup(run,run.rng()<0.56?'heal_flask':'magnet_orb',e.x-0.4,e.z+0.4)
  }
  if(e.isBoss){
    run.bossDefeated=true
    run.boss=null
    run.tides.length=0
    run.victoryTime=1.3
    run.victoryBonus=Math.round(175*run.stats.greed)
    run.runCoins+=run.victoryBonus
  }else if(e.isElite){
    run.elites++
    spawnChest(run,'elite',e.x,e.z)
    spawnPickup(run,'ultima_seal',e.x+0.8,e.z)
    run.notify?.(t('survivalHud.trophyDrop',{enemy:worldName(e.name)}))
  }
  if(e.isElite){
    run.fx?.blast(e.x,e.z,e.isBoss?5:3)
    run.mist?.emitImpulse(e.x,e.z,0,0,e.isBoss?7:4,1.9,0,2)
  }
}

function strikeChest(run,ch,damage,source){
  if(ch.barrierBroken)return
  ch.barrierHp=Math.max(0,ch.barrierHp-damage)
  ch.flash=0.16
  ch.barrierBroken=ch.barrierHp<=0
  run.fx?.contact(ch,false,ch.barrierBroken,0,0,1.1,source)
  run.mist?.emitImpulse(ch.x,ch.z,ch.x-run.x,ch.z-run.z,ch.barrierBroken?3.5:1.55,1.35,0.2,1.1)
  if(ch.barrierBroken){
    run.fx?.blast(ch.x,ch.z,2.1)
    run.fx?.cue('break')
  }
}

export function hit(run,e,source,base,dx,dz,force=1){
  if(e.chestType)return strikeChest(run,e,base,source)
  if(e.hp<=0)return false
  const ult=source==='ultimate'
  const extra=source==='slash'?run.slash.traits.soul_siphon?.power||0:0
  const crit=!ult&&run.rng()<Math.min(0.9,run.stats.critChance+extra)
  const amount=ult&&!e.isBoss?e.hp:Math.max(.01,Math.round(base*100*(crit?run.stats.critMult:1))/100)
  // A cinematic strike shatters the shell and still lands its full hit.
  const absorbed=e.ward>0?hitWard(run,e,ult?e.ward:amount,dx,dz):0
  const flesh=Math.min(e.hp,ult?amount:Math.max(0,amount-absorbed))
  const effective=flesh+absorbed
  e.hp=Math.round((e.hp-flesh)*100)/100
  if(absorbed&&!e.ward&&(e.isElite||run.floaters.length<12))floater(run,e,'survivalHud.shatter','#c5b4ff',true)
  e.flash=0.13
  const killed=e.hp<=0
  recordHit(run,source,effective,amount,killed)
  const mass=e.ward>0?.05:e.isBoss?0.11:e.isElite?0.34:Math.min(1.45,0.56/e.radius)
  const speed=force*mass*(crit?1.33:1)*run.stats.knockback*5.2/(Math.hypot(dx,dz)||1)
  e.kx+=dx*speed
  e.kz+=dz*speed
  const power=Math.min(2.4,(0.68+0.18*Math.sqrt(amount))*force)
  if(flesh)run.fx?.contact(e,crit,killed,dx,dz,power,source)
  if(!ult&&(crit||e.isElite||run.floaters.length<18)){
    floater(run,e,'hit',absorbed?'#b9bdff':crit?'#ffda78':'#fff3df',crit,Math.round(amount*10)/10)
  }
  if(killed){
    launch(run,e,source,dx,dz,power)
    death(run,e,source)
  }
  return killed
}

export function strikeArea(run,source,x,z,radius,damage,force=1,burn=false,exclude=null){
  const count=run.enemies.length
  for(let i=0;i<count;i++){
    const e=run.enemies[i],dx=e.x-x,dz=e.z-z
    if(e===exclude||e.hp<=0||dx*dx+dz*dz>(radius+hurtRadius(e))**2)continue
    if(burn)ignite(e,damage*0.22,source)
    hit(run,e,source,damage,dx,dz,force)
  }
  for(const chest of run.chests){
    if(chest!==exclude&&!chest.barrierBroken&&Math.hypot(chest.x-x,chest.z-z)<=radius+chest.radius){
      strikeChest(run,chest,damage,source)
    }
  }
}

export function ignite(e,dps,source){
  if(e.chestType||e.ward>0)return
  e.burnTimer=3
  if(e.burnDps<=dps){e.burnDps=dps;e.burnSource=source}
}

function block(run,amount,dx,dz,attacker,guided){
  const p=run.profiles.shield_parry
  const before=run.shieldLayers
  const r=shieldReach(run.shieldRadius)
  const remaining=(run.shieldHits-1)%p.integrity+1
  run.shieldHits-=guided?Math.min(remaining,3):1
  run.shieldCd=p.cooldown
  syncShield(run)
  run.shieldFlash=1
  run.blocks++
  run.absorbed+=amount
  run.invuln=0.18
  restoreCharge(run,1.35)
  const broken=run.shieldLayers<before
  const x=run.x+dx*r,z=run.z+dz*r
  run.fx?.block(dx,dz,broken)
  run.mist?.emitImpulse(x,z,dx,dz,p.pushback,1.7,0.8,1.5)
  if(attacker){
    if(!attacker.isBoss)attacker.stun=Math.max(0.28,attacker.stun)
    attacker.lungeTimer=0
    hit(run,attacker,'shield_parry',p.damage,dx,dz,1.45)
  }
  if(broken||p.evolved){
    const radius=p.radius+p.pushback
    run.fx?.ring(run.x,run.z,radius,'#76ecff')
    run.mist?.emitImpulse(run.x,run.z,0,0,radius,1.8,0,0.8,0.45)
    strikeArea(run,'shield_parry',run.x,run.z,radius,p.damage*(p.evolved?1:0.45),p.breakForce)
  }
  floater(run,run,broken?'survivalHud.broken':'survivalHud.blocked','#78edff',true)
  return broken?'broken':'blocked'
}

// Every threat uses the same immunity window, shield charges and damage ledger.
export function hurt(run,amount,source,dx,dz,attacker=null,guided=false){
  if(run.hp<=0||run.invuln>0||run.cast||run.bossDefeated)return 'immune'
  const len=Math.hypot(dx,dz)||1
  dx/=len
  dz/=len
  if(run.sanctuary>0){
    run.sanctuary--
    run.blocks++
    run.absorbed+=amount
    run.invuln=.42
    run.fx?.cue('block')
    run.fx?.ring(run.x,run.z,1.96,'#86fff3')
    run.mist?.emitImpulse(run.x,run.z,dx,dz,2.2,1.68,.7,1.7)
    floater(run,run,'survivalHud.sanctuary','#8affed',true)
    return 'protected'
  }
  if(run.shieldHits>0)return block(run,amount,dx,dz,attacker,guided)
  const damage=Math.max(0.5,Math.round(amount*2/(1+run.stats.armor*0.38))/2)
  run.hp=Math.max(0,run.hp-damage)
  run.lastHit=source
  run.invuln=0.64
  run.hurtFlash=1
  run.fx?.hurt(-dx,-dz,damage)
  run.mist?.emitImpulse(run.x,run.z,-dx,-dz,2.1,1,0.75,0.4)
  floater(run,run,'injury','#ff746f',true,damage)
  return 'hit'
}
