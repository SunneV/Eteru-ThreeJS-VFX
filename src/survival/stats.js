// Pure stat aggregation, Eteru Slash profile computation and Luck-tiered draft logic.
import {BARRIER_BOOST_POOL,MAX_PASSIVE_SLOTS,MAX_WEAPON_SLOTS,PASSIVES,SHIELD_LEVELS,SLASH_UPGRADES,UPGRADE_TIERS,WEAPONS} from './data.js'

const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v
const TIER_LIST=Object.values(UPGRADE_TIERS)

export const STAT_META=[
  {key:'might',label:'Might / Damage',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'attackSpeed',label:'Attack Speed',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'cooldownPct',label:'Cooldown Reduction',group:'offense',fmt:v=>'-'+Math.round(v*100)+'%'},
  {key:'area',label:'Area / Range',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'projSpeed',label:'Projectile Speed',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'amount',label:'Extra Amount',group:'offense',fmt:v=>'+'+Math.floor(v)},
  {key:'critChance',label:'Crit Chance',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'critMult',label:'Crit Multiplier',group:'offense',fmt:v=>v.toFixed(2)+'×'},
  {key:'knockback',label:'Knockback',group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'pierce',label:'Pierce',group:'offense',fmt:v=>'+'+Math.floor(v)},

  {key:'maxHp',label:'Max HP',group:'defense',fmt:v=>String(Math.round(v))},
  {key:'hpRegen',label:'HP Regen',group:'defense',fmt:v=>v.toFixed(2)+'/s'},
  {key:'armor',label:'Armor',group:'defense',fmt:v=>String(Math.round(v))},
  {key:'moveSpeed',label:'Move Speed',group:'defense',fmt:v=>v.toFixed(1)+' m/s'},
  {key:'dashCharges',label:'Dash Charges',group:'defense',fmt:v=>String(Math.floor(v))},
  {key:'dashCooldown',label:'Dash Cooldown',group:'defense',fmt:v=>v.toFixed(2)+' s'},

  {key:'magnet',label:'Magnet Range',group:'utility',fmt:v=>v.toFixed(1)+' m'},
  {key:'growth',label:'XP Growth',group:'utility',fmt:v=>Math.round(v*100)+'%'},
  {key:'greed',label:'Coin Greed',group:'utility',fmt:v=>Math.round(v*100)+'%'},
  {key:'luck',label:'Luck',group:'utility',fmt:v=>Math.round(v*100)+'%'}
]

export function emptyBonusStats(){
  return {
    maxHp:0,hpRegen:0,armor:0,moveSpeedPct:0,might:0,attackSpeed:0,
    area:0,projSpeed:0,amount:0,critChance:0,critMult:0,knockback:0,
    pierce:0,magnet:0,growth:0,greed:0,luck:0,dashCharges:0,dashCooldown:0
  }
}

export function emptySlashState(){
  return {
    angleDeg:0,
    rangeBonus:0,
    sizeMult:0,
    speedMult:0,
    damageMult:0,
    extraStrikes:0,
    traits:{}
  }
}

export function computeStats(baseStats,passiveLevels={},bonusStats={}){
  const add={...emptyBonusStats()}
  for(const [k,v] of Object.entries(bonusStats||{})){
    if(k in add&&Number.isFinite(v))add[k]+=v
  }
  for(const [id,level] of Object.entries(passiveLevels||{})){
    const def=PASSIVES[id]
    if(!def||level<=0)continue
    for(const [k,val] of Object.entries(def.perLevel||{})){
      if(k in add)add[k]+=val*level
    }
    if(def.milestones){
      for(const [reqLv,grant] of Object.entries(def.milestones)){
        if(level>=Number(reqLv)){
          for(const [k,val] of Object.entries(grant)){
            if(k in add)add[k]+=val
          }
        }
      }
    }
  }
  const attackSpeed=Math.max(0.4,baseStats.attackSpeed+add.attackSpeed)
  const cooldownMult=clamp(1/attackSpeed,0.28,1.5)
  const cooldownPct=clamp(1-cooldownMult,0,0.72)
  return {
    maxHp:Math.max(5,Math.round(baseStats.maxHp+add.maxHp)),
    hpRegen:Math.max(0,baseStats.hpRegen+add.hpRegen),
    armor:Math.max(0,Math.round(baseStats.armor+add.armor)),
    moveSpeed:Math.max(2.5,baseStats.moveSpeed*(1+add.moveSpeedPct)),
    might:Math.max(0.4,baseStats.might+add.might),
    attackSpeed,
    cooldownMult,
    cooldownPct,
    area:clamp(baseStats.area+add.area,0.6,2.8),
    projSpeed:clamp(baseStats.projSpeed+add.projSpeed,0.6,2.6),
    amount:Math.max(0,Math.floor(baseStats.amount+add.amount)),
    critChance:clamp(baseStats.critChance+add.critChance,0,0.85),
    critMult:Math.max(1.25,baseStats.critMult+add.critMult),
    knockback:Math.max(0.3,baseStats.knockback+add.knockback),
    pierce:Math.max(0,Math.floor(baseStats.pierce+add.pierce)),
    magnet:clamp(baseStats.magnet+add.magnet,1.5,14),
    growth:Math.max(0.5,baseStats.growth+add.growth),
    greed:Math.max(0.5,baseStats.greed+add.greed),
    luck:clamp(baseStats.luck+add.luck,0,2.5),
    dashCharges:clamp(Math.floor(baseStats.dashCharges+add.dashCharges),1,5),
    dashCooldown:clamp(baseStats.dashCooldown+add.dashCooldown,1.1,5.0)
  }
}

// Single source of truth for Eteru Slash across telegraph, VFX, hit-cone and HUD.
export function computeSlashProfile(runState){
  const def=WEAPONS.slash
  const lv=runState?.weapons?.slash||1
  const evolved=!!runState?.evolved?.slash
  const s=runState?.slash||emptySlashState()
  const stats=runState?.stats||{attackSpeed:1,area:1,amount:0}

  const angleDeg=clamp(def.baseAngleDeg+(s.angleDeg||0)+(evolved?120:0),30,def.maxAngleDeg)
  const arcRad=angleDeg*Math.PI/180
  const sizeMult=clamp((1+(s.sizeMult||0))*(0.7+0.3*(stats.area||1))*(evolved?1.25:1),0.7,3.2)
  const range=clamp((def.baseRange+(s.rangeBonus||0))*(0.85+0.15*(stats.area||1))*(evolved?1.25:1),2.0,def.maxRange)
  const innerRadius=clamp(range*(0.42-Math.min(0.22,(sizeMult-1)*0.12)),0.55,range*0.65)
  const speedMult=clamp(1+(s.speedMult||0)+(lv-1)*0.04,0.5,4.0)
  const strikes=Math.min(7,def.baseStrikes+Math.floor(s.extraStrikes||0)+Math.floor(stats.amount||0)+(evolved?1:0))
  const cooldown=Math.max(0.36,(def.baseCooldown+Math.max(0,strikes-1)*0.25)/((stats.attackSpeed||1)*speedMult))
  const swingDuration=clamp(0.40/(0.75+0.25*speedMult),0.16,0.44)
  const damage=def.baseDamage*(1+(lv-1)*0.22+(s.damageMult||0)+(evolved?0.75:0))

  const traits={}
  for(const [id,val] of Object.entries(s.traits||{})){
    if(val&&val.rank>0)traits[id]={rank:val.rank,power:val.power}
  }

  return {
    name:evolved?def.evolvedName:def.name,
    level:lv,
    evolved,
    angleDeg,
    arcRad,
    range,
    innerRadius,
    sizeMult,
    speedMult,
    cooldown,
    swingDuration,
    strikes,
    damage,
    traits
  }
}

export function computeShieldProfile(runState){
  const level=clamp(Math.floor(runState?.weapons?.shield_parry||0),0,SHIELD_LEVELS.length)
  if(level<=0){
    return {unlocked:false,level:0,angleDeg:0,arcRad:0,maxHits:0,pushback:0,duration:0,cooldown:0,label:'Locked'}
  }
  const tier=SHIELD_LEVELS[level-1]
  const cdMult=runState?.stats?.cooldownMult??1
  const cooldown=Math.max(2.6,Number((tier.cooldown*cdMult).toFixed(2)))
  return {
    unlocked:true,
    level,
    angleDeg:tier.angleDeg,
    arcRad:tier.angleDeg*Math.PI/180,
    maxHits:tier.maxHits,
    pushback:tier.pushback,
    duration:tier.duration,
    cooldown,
    label:tier.label
  }
}

export function isWithinShieldArc(angleDeg,aimAngle,dx,dz){
  if(angleDeg<=0)return false
  if(angleDeg>=355)return true
  const ang=Math.atan2(dx,dz)
  let diff=ang-aimAngle
  while(diff>Math.PI)diff-=Math.PI*2
  while(diff<-Math.PI)diff+=Math.PI*2
  return Math.abs(diff)<=(angleDeg*Math.PI/180)*0.5+0.08
}

// Multi-cone parabolic launch plan for auto-aim Magic Arrows.
export function computeMagicArrowPlan(count,baseAngle=0){
  const n=Math.max(1,Math.floor(count||1))
  if(n<=1){
    return [{fanOffset:0,launchAngle:baseAngle,arcHeight:1.35,controlFrac:0.45}]
  }
  const spread=Math.min(1.65,0.62+(n-1)*0.24)
  const out=[]
  for(let i=0;i<n;i++){
    const norm=(i/(n-1))*2-1 // -1..+1
    const fanOffset=norm*spread
    const arcHeight=Number((1.55+(i%2)*0.42+Math.abs(norm)*0.55).toFixed(2))
    out.push({
      fanOffset,
      launchAngle:baseAngle+fanOffset,
      arcHeight,
      controlFrac:0.42
    })
  }
  return out
}

// Single source of truth for Garlic Pulse charging aura & wave-front stats.
export function computeGarlicProfile(runState){
  const level=clamp(Math.floor(runState?.weapons?.aura||0),0,WEAPONS.aura.maxLevel)
  if(level<=0){
    return {unlocked:false,level:0,range:0,cooldown:WEAPONS.aura.baseCooldown,damage:0,knockback:0}
  }
  const stats=runState?.stats||{area:1,cooldownMult:1}
  const range=Number((WEAPONS.aura.baseRange*(stats.area||1)*(1+(level-1)*0.10)).toFixed(2))
  const cooldown=Math.max(0.55,Number((WEAPONS.aura.baseCooldown*(stats.cooldownMult??1)*Math.pow(0.95,level-1)).toFixed(2)))
  const damage=Number((WEAPONS.aura.baseDamage*(1+(level-1)*0.22)).toFixed(2))
  return {unlocked:true,level,range,cooldown,damage,knockback:0.55+(level-1)*0.08}
}

export function canEvolveSlash(runState){
  const slashLv=runState.weapons?.slash||0
  const bandLv=runState.passives?.iron_band||0
  return slashLv>=WEAPONS.slash.maxLevel&&bandLv>=1&&!runState.evolved?.slash
}

export function rollUpgradeTier(luck=0,minRarity='common',rng=Math.random){
  const L=clamp(luck,0,2.5)
  const weights={
    common:Math.max(4,62-L*44),
    uncommon:Math.max(12,26+L*8-Math.max(0,L-0.8)*14),
    rare:9+L*22,
    epic:2.5+L*16+L*L*4,
    legendary:0.8+L*7+L*L*5
  }
  const minRank=UPGRADE_TIERS[minRarity]?.rank??0
  const allowed=TIER_LIST.filter(t=>t.rank>=minRank)
  const total=allowed.reduce((sum,t)=>sum+(weights[t.id]||1),0)
  let pick=rng()*total
  for(let i=0;i<allowed.length-1;i++){
    pick-=weights[allowed[i].id]||1
    if(pick<=0)return allowed[i]
  }
  return allowed[allowed.length-1]||UPGRADE_TIERS.common
}

function buildSlashChoice(def,runState,tier,profile){
  const s=runState.slash||emptySlashState()
  const mult=tier.mult
  if(def.category==='param'){
    if(def.statKey==='angleDeg'){
      const gain=Math.round(def.baseVal*mult)
      const next=Math.min(WEAPONS.slash.maxAngleDeg,Math.round(profile.angleDeg+gain))
      return {
        optionType:'slash_upgrade',
        upgradeId:def.id,
        id:def.id,
        title:def.name,
        subtitle:`Arc +${gain}° (${Math.round(profile.angleDeg)}° → ${next}°) · ${tier.label} Luck Roll`,
        icon:def.icon,
        accent:tier.color,
        rarity:tier.id,
        tier:tier.id,
        tierMult:mult,
        delta:{angleDeg:gain},
        weight:def.weight,
        badge:`${tier.label.toUpperCase()} · +${gain}°`
      }
    }
    if(def.statKey==='rangeBonus'){
      const gain=Number((def.baseVal*mult).toFixed(2))
      const next=Math.min(WEAPONS.slash.maxRange,Number((profile.range+gain).toFixed(2)))
      return {
        optionType:'slash_upgrade',
        upgradeId:def.id,
        id:def.id,
        title:def.name,
        subtitle:`Reach +${gain.toFixed(2)} m (${profile.range.toFixed(1)} → ${next.toFixed(1)} m) · ${tier.label}`,
        icon:def.icon,
        accent:tier.color,
        rarity:tier.id,
        tier:tier.id,
        tierMult:mult,
        delta:{rangeBonus:gain},
        weight:def.weight,
        badge:`${tier.label.toUpperCase()} · +${gain.toFixed(1)}m`
      }
    }
    if(def.statKey==='sizeMult'){
      const sizeGain=Number((def.baseVal*mult).toFixed(2))
      const dmgGain=Number((def.dmgVal*mult).toFixed(2))
      return {
        optionType:'slash_upgrade',
        upgradeId:def.id,
        id:def.id,
        title:def.name,
        subtitle:`Size +${Math.round(sizeGain*100)}% & Damage +${Math.round(dmgGain*100)}% · ${tier.label}`,
        icon:def.icon,
        accent:tier.color,
        rarity:tier.id,
        tier:tier.id,
        tierMult:mult,
        delta:{sizeMult:sizeGain,damageMult:dmgGain},
        weight:def.weight,
        badge:`${tier.label.toUpperCase()} · +${Math.round(sizeGain*100)}%`
      }
    }
    if(def.statKey==='speedMult'){
      const gain=Number((def.baseVal*mult).toFixed(2))
      return {
        optionType:'slash_upgrade',
        upgradeId:def.id,
        id:def.id,
        title:def.name,
        subtitle:`Slash Speed +${Math.round(gain*100)}% (faster auto-Slash & swing) · ${tier.label}`,
        icon:def.icon,
        accent:tier.color,
        rarity:tier.id,
        tier:tier.id,
        tierMult:mult,
        delta:{speedMult:gain},
        weight:def.weight,
        badge:`${tier.label.toUpperCase()} · +${Math.round(gain*100)}%`
      }
    }
    if(def.statKey==='extraStrikes'){
      const extra=tier.rank>=4?2:1
      const dmgBonus=tier.rank>=1?Number((0.08*tier.rank).toFixed(2)):0
      const spdBonus=tier.rank>=2?Number((0.06*(tier.rank-1)).toFixed(2)):0
      const extras=[dmgBonus>0?`+${Math.round(dmgBonus*100)}% DMG`:'',spdBonus>0?`+${Math.round(spdBonus*100)}% SPD`:''].filter(Boolean).join(', ')
      return {
        optionType:'slash_upgrade',
        upgradeId:def.id,
        id:def.id,
        title:def.name,
        subtitle:`+${extra} Strike${extra>1?'s':''} (${profile.strikes} → ${Math.min(7,profile.strikes+extra)})${extras?' · '+extras:''}`,
        icon:def.icon,
        accent:tier.color,
        rarity:tier.id,
        tier:tier.id,
        tierMult:mult,
        delta:{extraStrikes:extra,damageMult:dmgBonus,speedMult:spdBonus},
        weight:def.weight,
        badge:`${tier.label.toUpperCase()} · +${extra} HIT`
      }
    }
  }

  // Special property / trait card
  const prevRank=s.traits?.[def.id]?.rank||0
  const powerGain=Number((def.basePower*mult).toFixed(2))
  return {
    optionType:'slash_upgrade',
    upgradeId:def.id,
    id:def.id,
    title:def.name,
    subtitle:`${def.summary} (+${Math.round(mult*100)}% ${tier.label} potency)`,
    icon:def.icon,
    accent:tier.color,
    rarity:tier.id,
    tier:tier.id,
    tierMult:mult,
    traitId:def.id,
    powerGain,
    weight:def.weight,
    badge:prevRank===0?`${tier.label.toUpperCase()} · NEW TRAIT`:`${tier.label.toUpperCase()} · RANK ${prevRank+1}`
  }
}

function buildCandidates(runState,luck,minRarity,rng){
  const out=[]
  const wCount=Object.keys(runState.weapons||{}).filter(k=>runState.weapons[k]>0).length
  const pCount=Object.keys(runState.passives||{}).filter(k=>runState.passives[k]>0).length
  const s=runState.slash||emptySlashState()
  const profile=computeSlashProfile(runState)

  if(canEvolveSlash(runState)){
    out.push({
      optionType:'evolution',
      id:'slash',
      title:WEAPONS.slash.evolvedName,
      subtitle:'EVOLUTION · Massive crimson eclipse waves + shockwave',
      icon:'☀',
      accent:'#ffd452',
      rarity:'legendary',
      tier:'legendary',
      tierMult:3.0,
      weight:120,
      badge:'EVOLUTION'
    })
  }

  // Modular Eteru Slash parameter & property upgrades
  for(const def of Object.values(SLASH_UPGRADES)){
    if(def.category==='param'){
      if(def.statKey==='angleDeg'&&profile.angleDeg>=WEAPONS.slash.maxAngleDeg)continue
      if(def.statKey==='rangeBonus'&&(s.rangeBonus||0)>=def.maxCap)continue
      if(def.statKey==='extraStrikes'&&(s.extraStrikes||0)>=def.maxCap)continue
    }else{
      const rank=s.traits?.[def.id]?.rank||0
      if(rank>=def.maxRank)continue
    }
    const tier=rollUpgradeTier(luck,minRarity,rng)
    out.push(buildSlashChoice(def,runState,tier,profile))
  }

  // Other unlockable weapons (Parry Shield, Aether Blades, etc.)
  for(const def of Object.values(WEAPONS)){
    if(def.id==='slash')continue
    const lv=runState.weapons?.[def.id]||0
    if(lv>=def.maxLevel)continue
    if(lv===0&&wCount>=MAX_WEAPON_SLOTS)continue
    const isShieldUnlock=def.id==='shield_parry'&&lv===0
    const tier=rollUpgradeTier(luck,isShieldUnlock?'rare':minRarity,rng)
    const bonusMight=tier.rank>=2?Number((0.06*(tier.rank-1)).toFixed(2)):0
    let subtitle=lv===0?def.description:`Lv. ${lv} → ${lv+1}${bonusMight>0?` · +${Math.round(bonusMight*100)}% Might bonus`:''}`
    if(def.id==='shield_parry'){
      if(lv===0)subtitle='Unlock RMB Shield · 30° front arc · absorbs 2 hits & pushes foes back'
      else if(lv===1)subtitle='30° → 60° front arc · 2 → 3 hits · stronger knockback'
      else if(lv===2)subtitle='60° → 180° half-dome · 3 → 4 hits · stronger knockback'
      else if(lv===3)subtitle='180° → 360° full protection · 4 → 5 hits · max knockback'
    }else if(def.id==='bolt'){
      const nextCount=1+Math.floor((lv+1)*0.75)+(runState.stats?.amount||0)
      subtitle=lv===0?`Unlock auto-aim Magic Arrow · ${nextCount} parabolic arrow${nextCount>1?'s':''}`
        :`Lv. ${lv} → ${lv+1} · ${nextCount} parabolic fanned arrows · auto-aim`
    }else if(def.id==='aura'){
      const nextR=(WEAPONS.aura.baseRange*(runState.stats?.area||1)*(1+lv*0.10)).toFixed(1)
      subtitle=lv===0?`Unlock Garlic Pulse · ${nextR}m charging wave ripples mist`
        :`Lv. ${lv} → ${lv+1} · ${nextR}m soft radial pulse & knockback`
    }
    const isCoreUnlock=(def.id==='bolt'||def.id==='aura')&&lv===0
    out.push({
      optionType:'weapon',
      id:def.id,
      title:def.name,
      subtitle,
      icon:def.id,
      accent:tier.color,
      rarity:tier.id,
      tier:tier.id,
      tierMult:tier.mult,
      bonusStats:bonusMight>0?{might:bonusMight}:null,
      nextLevel:lv+1,
      weight:isShieldUnlock?26:isCoreUnlock?24:(lv>0?20:15),
      badge:lv===0?(isShieldUnlock?`${tier.label.toUpperCase()} · SHIELD`:`${tier.label.toUpperCase()} · NEW`):`${tier.label.toUpperCase()} · LV ${lv+1}`
    })
  }

  for(const def of Object.values(PASSIVES)){
    const lv=runState.passives?.[def.id]||0
    if(lv>=def.maxLevel)continue
    if(lv===0&&pCount>=MAX_PASSIVE_SLOTS)continue
    const tier=rollUpgradeTier(luck,minRarity,rng)
    const extraLevels=tier.rank>=4&&lv+2<=def.maxLevel?1:0
    const bonusPct=tier.rank>=2?Number((0.05*(tier.rank-1)).toFixed(2)):0
    const bonus=bonusPct>0?{luck:def.id==='lucky_clover'?bonusPct:0,might:def.id!=='lucky_clover'?bonusPct:0}:null
    out.push({
      optionType:'passive',
      id:def.id,
      title:def.name,
      subtitle:`${def.summary}${extraLevels?' (+2 Lv!)':''}${bonusPct>0?` · +${Math.round(bonusPct*100)}% ${def.id==='lucky_clover'?'Luck':'Might'}`:''}`,
      icon:def.icon,
      accent:tier.color,
      rarity:tier.id,
      tier:tier.id,
      tierMult:tier.mult,
      extraLevels,
      bonusStats:bonus,
      nextLevel:lv+1+extraLevels,
      weight:lv>0?20:15,
      badge:lv===0?`${tier.label.toUpperCase()} · PASSIVE`:`${tier.label.toUpperCase()} · LV ${lv+1+extraLevels}`
    })
  }

  return out
}

function pickWeighted(available,rng){
  const total=available.reduce((s,c)=>s+(c.weight||10),0)
  let pick=rng()*total
  let idx=0
  for(;idx<available.length-1;idx++){
    pick-=available[idx].weight||10
    if(pick<=0)break
  }
  return available.splice(idx,1)[0]
}

export function rollLevelUpChoices(runState,count=3,{minRarity='common',rng=Math.random,luck=0}={}){
  const available=buildCandidates(runState,luck,minRarity,rng)
  const chosen=[]

  // Guarantee at least 1 Eteru Slash card on standard 3+ card drafts.
  if(count>=3){
    const slashPool=available.filter(c=>c.optionType==='slash_upgrade')
    if(slashPool.length>0){
      const picked=pickWeighted(slashPool,rng)
      const rmIdx=available.indexOf(picked)
      if(rmIdx>=0)available.splice(rmIdx,1)
      chosen.push(picked)
    }
  }

  while(chosen.length<count&&available.length>0){
    chosen.push(pickWeighted(available,rng))
  }

  if(chosen.length===0){
    chosen.push(
      {optionType:'heal',id:'heal',title:'Vitality Elixir',subtitle:'Restores 50% Max HP',icon:'❤',accent:'#52f09c',rarity:'common',tier:'common',badge:'HEAL'},
      {optionType:'coins',id:'coins',title:'Gold Purse',subtitle:'+25 persistent coins',icon:'🪙',accent:'#ffd15c',rarity:'uncommon',tier:'uncommon',amount:25,badge:'COINS'}
    )
  }
  return chosen
}

export function rollBarrierBoost(runState,rng=Math.random,luck=0){
  const hasShield=(runState.weapons?.shield_parry||0)>0
  const pool=BARRIER_BOOST_POOL.filter(b=>!(b.id==='unlock_shield'&&hasShield))
  const base=pool[Math.floor(rng()*pool.length)]||pool[0]
  if(!base?.bonus||!luck)return base
  const tier=rollUpgradeTier(luck,'common',rng)
  const scaled={}
  for(const [k,v] of Object.entries(base.bonus)){
    scaled[k]=k==='dashCharges'||k==='maxHp'?Math.round(v*Math.max(1,Math.floor(tier.mult))):Number((v*tier.mult).toFixed(2))
  }
  return {...base,tier:tier.id,label:`${tier.label}: ${base.label}`,accent:tier.color,bonus:scaled}
}

export function rollEliteChestRewards(runState,stats,{rng=Math.random}={}){
  const luck=stats?.luck??0
  const r=rng()
  const jackpot5=clamp(0.08+luck*0.18,0.08,0.45)
  const jackpot3=clamp(0.32+luck*0.26,0.32,0.75)
  const rollCount=r<jackpot5?5:r<jackpot5+jackpot3?3:1

  const rewards=[]
  const simState={
    weapons:{...(runState.weapons||{})},
    passives:{...(runState.passives||{})},
    evolved:{...(runState.evolved||{})},
    slash:{
      ...(runState.slash||emptySlashState()),
      traits:{...(runState.slash?.traits||{})}
    },
    bonusStats:{...(runState.bonusStats||emptyBonusStats())},
    stats:runState.stats||stats
  }
  for(let i=0;i<rollCount;i++){
    const pick=rollLevelUpChoices(simState,1,{minRarity:i===0?'uncommon':'common',rng,luck})[0]
    if(!pick)break
    rewards.push(pick)
    applyUpgradeChoice(simState,pick)
  }
  const bonusCoins=Math.round((12+rollCount*8)*(stats?.greed??1))
  return {rollCount,bonusCoins,rewards}
}

export function applyUpgradeChoice(runState,choice){
  if(!choice)return runState
  if(choice.bonusStats){
    runState.bonusStats??=emptyBonusStats()
    for(const [k,v] of Object.entries(choice.bonusStats)){
      if(k in runState.bonusStats&&Number.isFinite(v))runState.bonusStats[k]+=v
    }
  }
  if(choice.optionType==='evolution'){
    runState.evolved[choice.id]=true
    return runState
  }
  if(choice.optionType==='slash_upgrade'){
    runState.slash??=emptySlashState()
    runState.slash.traits??={}
    if(choice.delta){
      for(const [k,v] of Object.entries(choice.delta)){
        runState.slash[k]=(runState.slash[k]||0)+v
      }
      runState.slash.angleDeg=clamp(runState.slash.angleDeg,0,WEAPONS.slash.maxAngleDeg-WEAPONS.slash.baseAngleDeg)
      runState.slash.rangeBonus=clamp(runState.slash.rangeBonus,0,WEAPONS.slash.maxRange-WEAPONS.slash.baseRange)
      runState.slash.extraStrikes=clamp(runState.slash.extraStrikes,0,5)
    }
    if(choice.traitId){
      const cur=runState.slash.traits[choice.traitId]||{rank:0,power:0}
      runState.slash.traits[choice.traitId]={
        rank:Math.min(SLASH_UPGRADES[choice.traitId]?.maxRank||3,cur.rank+1),
        power:Number((cur.power+(choice.powerGain||0.5)).toFixed(2))
      }
    }
    const prevLv=runState.weapons.slash||1
    runState.weapons.slash=Math.min(WEAPONS.slash.maxLevel,prevLv+1)
    return runState
  }
  if(choice.optionType==='weapon'){
    const prev=runState.weapons[choice.id]||0
    const next=Math.min(WEAPONS[choice.id].maxLevel,prev+1)
    runState.weapons[choice.id]=next
    return runState
  }
  if(choice.optionType==='passive'){
    const prev=runState.passives[choice.id]||0
    const gain=1+(choice.extraLevels||0)
    const next=Math.min(PASSIVES[choice.id].maxLevel,prev+gain)
    runState.passives[choice.id]=next
    return runState
  }
  if(choice.optionType==='coins'){
    runState.runCoins=(runState.runCoins||0)+(choice.amount||25)
    return runState
  }
  return runState
}
