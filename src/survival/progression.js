import {STARTER_ATTACKS,discovery} from './spellbook.js'
import {missingCoins,nearbyGold} from './arena.js'
import {syncShield} from './shield.js'
import {WEAPONS,UPGRADE_TIERS,xpForNextLevel} from './data.js'
import {floater,heal} from './entities.js'
import {applyUpgradeChoice} from './upgrades.js'
import {GLOBAL_CHANCE,rollBarrierBoost,rollEliteChestRewards,rollLevelUpChoices,rollUltimateSeal} from './rewards.js'
import {changedStats,refreshProfiles} from './stats.js'

export function rebuild(run){
  const before=run.profiles
  const dash=run.stats?.dashCharges||0
  refreshProfiles(run)
  const {stats,profiles}=run
  run.hp=Math.min(stats.maxHp,run.hp+Math.max(0,stats.maxHp-run.maxHp))
  run.maxHp=stats.maxHp
  run.dashCharges=Math.min(stats.dashCharges,run.dashCharges+Math.max(0,stats.dashCharges-dash))
  const shield=profiles.shield_parry
  if(shield){
    run.shieldHits+=shield.maxHits-run.shieldHitsMax
    run.shieldHitsMax=shield.maxHits
    const prior=before?.shield_parry?.cooldown
    run.shieldCd=prior?Math.min(1,run.shieldCd/prior)*shield.cooldown:0
    syncShield(run)
  }
  let stagger=0
  for(const [id,p] of Object.entries(profiles)){
    if(!p.cooldown)continue
    const prior=before?.[id]?.cycle||before?.[id]?.cooldown
    const first=(p.incantation?p.incantation+.085*stagger++:.18)+(!before&&run.arena?.58:0)
    run.cooldowns[id]=prior?run.cooldowns[id]*(p.cycle||p.cooldown)/prior:first
  }
  run.revision++
  run.fx?.progress(run)
}

function open(run,modal){
  run.modal=modal
  run.dashPreview=null
  run.fx?.cue(modal.modalType==='levelup'?'level':'chest')
}

function draft(run,modalType,avoid=[]){
  const first=!avoid.length
  const gold=modalType==='gold_chest'
  const choices=rollLevelUpChoices(run,3,{
    luck:run.stats.luck+(run.breather?.22:run.pressure*.095),rng:run.draftRng,minRarity:gold?'rare':'common',avoid,
    guest:first&&!gold?discovery(run,run.discoveryRng):null,
    global:first&&!gold&&run.level>=3&&run.draftRng()<GLOBAL_CHANCE,opening:first&&!gold
  })
  if(first&&!gold&&run.level===2){
    run.openingSchool=choices.find(c=>c.optionType==='weapon'&&STARTER_ATTACKS.includes(c.id))?.id
  }
  open(run,{modalType,choices})
  return choices
}

export function levelUp(run){
  run.level++
  run.xpNext=xpForNextLevel(run.level)
  return draft(run,'levelup')
}

function award(run,choice,origin){
  applyUpgradeChoice(run,choice)
  const {title,icon,rarity,target,subtitle,optionType,nextLevel}=choice
  const name=optionType==='tune'?WEAPONS[target].name:''
  const ranked=optionType==='dash_power'||optionType==='weapon'||optionType==='passive'||optionType==='ultimate'
  const prefix=ranked?'Lv '+nextLevel+' · ':name?name+' · ':''
  const fresh=!choice.level&&(optionType==='weapon'||optionType==='ultimate')
  if(choice.trial)run.notify?.(title+' · This run only')
  else if(fresh&&optionType==='ultimate')run.notify?.(title+' unlocked · Space')
  run.history.push({time:run.elapsed,level:run.level,title,icon,rarity,origin,target,fresh,detail:(choice.trial?'This run only · ':'')+prefix+(subtitle||'')})
}

export function choose(run,index){
  const choice=run.modal?.choices?.[index]
  if(!choice)return false
  award(run,choice,run.modal.modalType==='gold_chest'?'Gold chest':'Level up')
  run.modal=null
  run.nextDraft=run.elapsed+3.5
  rebuild(run)
  run.fx?.reward(run,UPGRADE_TIERS[choice.rarity])
  run.invuln=Math.max(run.invuln,0.42)
  return true
}

export function reroll(run,index=null){
  const modal=run.modal
  if(!modal?.choices)return false
  if(index!==null){
    const c=modal.choices[index]
    if(!run.banishes||!c?.key||c.scope==='global')return false
    run.banished.add(c.key)
    run.banishes--
  }else if(run.rerolls)run.rerolls--
  else return false
  draft(run,modal.modalType,modal.choices)
  return true
}

function openTreasure(run,c){
  c.opened=true
  run.mist?.emitImpulse(c.x,c.z,0,0,2.4,1,0,1.3)
  run.fx?.ring(c.x,c.z,2.45,'#ffd57f')
  if(c.chestType==='elite'){
    const pack=rollEliteChestRewards(run,run.stats,{rng:run.draftRng})
    for(const choice of pack.rewards)award(run,choice,'Elite trophy')
    run.trophyBonus+=pack.bonusCoins
    run.runCoins+=pack.bonusCoins
    rebuild(run)
    open(run,{modalType:'elite_chest',...pack})
  }else{
    const before=run.stats
    const boost=rollBarrierBoost(run,run.draftRng,run.stats.luck)
    if(boost.grantWeapon)run.weapons[boost.grantWeapon]=1
    else applyUpgradeChoice(run,{bonusStats:boost.bonus})
    rebuild(run)
    if(boost.fullHeal)heal(run,run.maxHp)
    run.fx?.reward(run,UPGRADE_TIERS[boost.tier||'rare'])
    const delta=changedStats(before,run.stats).filter(([name])=>name!=='Cooldown Reduction')
      .map(([name,a,b])=>name+' '+a+' → '+b)
    if(boost.fullHeal)delta.push('Full heal')
    const title=boost.grantWeapon?'Aegis Hex Shield online':delta.join(' · ')||'Already at maximum'
    run.history.push({time:run.elapsed,level:run.level,title,icon:boost.grantWeapon||'barrier',
      target:boost.grantWeapon,fresh:!!boost.grantWeapon,
      rarity:boost.tier||'rare',origin:'Barrier chest'})
    run.notify?.(title)
  }
}

export function buyChest(run){
  if(run.modal||run.arrival||run.cast||run.bossDefeated)return false
  const chest=nearbyGold(run)
  if(!chest)return false
  const gap=missingCoins(run,chest)
  if(gap){run.notify?.('Need '+gap+' more coins');return false}
  run.runCoins-=chest.cost
  run.spent+=chest.cost
  run.goldChestsOpened++
  chest.opened=true
  draft(run,'gold_chest')
  return true
}

function collect(run,p){
  if(p.value){
    const amount=p.value*run.stats.greed+run.coinRemainder
    run.coinRemainder=amount%1
    run.runCoins+=Math.floor(amount)
    run.fx?.cue('coin')
  }else if(p.xp){
    run.xp+=p.xp*run.stats.growth
    run.fx?.cue('xp')
  }else if(p.healPct)heal(run,run.maxHp*p.healPct)
  else if(p.magnetAll){
    for(const item of run.pickups)item.magnetized=true
    run.fx?.cue('magnet')
    run.mist?.emitField(run.x,run.z,8,-2.5,2,1.3)
  }else if(p.ultima){
    if(!run.ultimateId){
      const gift=rollUltimateSeal(run)
      award(run,gift,'Rare elite seal')
      rebuild(run)
      run.fx?.reward(run,UPGRADE_TIERS.rare)
      if(!run.ultimateId)run.notify?.(gift.subtitle)
    }else if(run.ultimaCharge<100){
      run.ultimaCharge=100
      run.chargeFlow=0
      run.fx?.cue('ready')
      run.notify?.(run.profiles.ultimate.name+' ready · Space')
    }
  }
}

export function gather(run,dt){
  for(let i=run.pickups.length-1;i>=0;i--){
    const p=run.pickups[i],dx=run.x-p.x,dz=run.z-p.z
    const distance=Math.hypot(dx,dz)
    if(distance<run.stats.magnet||run.bossDefeated)p.magnetized=true
    if(!p.magnetized)continue
    p.speed=Math.min(24,p.speed+dt*46)
    if(distance>0.62+p.speed*dt){
      const step=p.speed*dt/distance
      p.x+=dx*step
      p.z+=dz*step
    }else{
      collect(run,p)
      run.pickups.splice(i,1)
    }
  }
  if(run.bossDefeated||run.cast||run.hp<=0)return
  // At most one modal per step. XP in excess is retained for the next draft.
  if(run.xp>=run.xpNext&&!(run.elapsed<run.nextDraft)){
    run.xp-=run.xpNext
    levelUp(run)
    return
  }
  for(let i=run.chests.length-1;i>=0;i--){
    const c=run.chests[i]
    c.flash=Math.max(0,c.flash-dt)
    if(c.opened){run.chests.splice(i,1);continue}
    if(c.chestType==='gold'||!c.barrierBroken)continue
    if(Math.hypot(run.x-c.x,run.z-c.z)<=1.58){
      openTreasure(run,c)
      return
    }
  }
}
