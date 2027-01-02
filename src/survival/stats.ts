import {formatNumber,t} from '../i18n/runtime.js'
import {metres,seconds,speed} from './words.js'
import statsText from '../i18n/en/survivalStats.js'
// All distances in world metres and times in seconds. Damage includes Might, before crits.
import {MAX_BEAMS,MAX_BLADES,MAX_CRESCENTS} from './arena.js'
import {dashWaves} from './dashPowers.js'
import {basicTiming} from './primary.js'
import {clamp} from '../core/ballistics.js'
import {DASH_LEVELS,ELEMENTS,EVOLUTIONS,MAX_ULTIMATE_LEVEL,PASSIVES,SHIELD_LEVELS,ULTIMATES,WEAPONS} from './data.js'

export const STAT_META=[
  {key:'might',label:statsText.might,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'attackSpeed',label:statsText.attackSpeed,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'cooldownPct',label:statsText.cooldownReduction,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'area',label:statsText.area,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'projSpeed',label:statsText.projectileSpeed,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'amount',label:statsText.extraAmount,group:'offense',fmt:v=>'+'+Math.floor(v)},
  {key:'critChance',label:statsText.critChance,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'critMult',label:statsText.critMultiplier,group:'offense',fmt:v=>formatNumber(v,2,2)+'×'},
  {key:'knockback',label:statsText.knockback,group:'offense',fmt:v=>Math.round(v*100)+'%'},
  {key:'pierce',label:statsText.pierce,group:'offense',fmt:v=>'+'+Math.floor(v)},

  {key:'maxHp',label:statsText.maxHp,group:'defense',fmt:v=>String(Math.round(v))},
  {key:'hpRegen',label:statsText.hpRegen,group:'defense',fmt:v=>t('survival.rate',{value:formatNumber(v,2,2)})},
  {key:'armor',label:statsText.armor,group:'defense',fmt:v=>String(Math.round(v))},
  {key:'moveSpeed',label:statsText.moveSpeed,group:'defense',fmt:v=>speed(formatNumber(v,1,1))},
  {key:'dashCharges',label:statsText.dashCharges,group:'defense',fmt:v=>String(Math.floor(v))},
  {key:'dashCooldown',label:statsText.dashCooldown,group:'defense',fmt:v=>seconds(formatNumber(v,2,2))},

  {key:'magnet',label:statsText.magnetRange,group:'utility',fmt:v=>metres(formatNumber(v,1,1))},
  {key:'growth',label:statsText.xpGrowth,group:'utility',fmt:v=>Math.round(v*100)+'%'},
  {key:'greed',label:statsText.coinGreed,group:'utility',fmt:v=>Math.round(v*100)+'%'},
  {key:'luck',label:statsText.luck,group:'utility',fmt:v=>Math.round(v*100)+'%'}
]

export function changedStats(current,next){
  return STAT_META.filter(s=>next[s.key]!==current[s.key])
    .map(s=>[s.label,s.fmt(current[s.key]),s.fmt(next[s.key])])
}

export function emptyBonusStats(){
  return {
    maxHp:0,hpRegen:0,armor:0,moveSpeedPct:0,might:0,attackSpeed:0,
    area:0,projSpeed:0,amount:0,critChance:0,critMult:0,knockback:0,
    pierce:0,magnet:0,growth:0,greed:0,luck:0,dashCharges:0,dashCooldown:0
  }
}

interface SlashTrait {rank:number,power:number}
export function emptySlashState(){
  return {
    angleDeg:0,
    rangeBonus:0,
    sizeMult:0,
    speedMult:0,
    damageMult:0,
    extraStrikes:0,
    traits:{} as Record<string,SlashTrait>
  }
}

export function computeStats(baseStats,passiveLevels={},bonusStats={}){
  const add=emptyBonusStats()
  for(const [k,v] of Object.entries(bonusStats||{})){
    if(k in add&&Number.isFinite(v))add[k]+=v
  }
  for(const [id,level] of Object.entries<number>(passiveLevels||{})){
    const def=PASSIVES[id]
    if(!def||level<=0)continue
    for(const [k,val] of Object.entries<number>(def.perLevel||{})){
      if(k in add)add[k]+=val*level
    }
    if(def.milestones){
      for(const [reqLv,grant] of Object.entries<Record<string,number>>(def.milestones)){
        if(level>=Number(reqLv)){
          for(const [k,val] of Object.entries<number>(grant)){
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
  const sizeMult=clamp((1+(s.sizeMult||0))*(0.7+0.3*(stats.area||1))*Math.sqrt(stats.might||1)*(evolved?1.25:1),0.7,3.2)
  const range=clamp((def.baseRange+(s.rangeBonus||0))*(0.5+0.5*(stats.area||1))*(evolved?1.25:1),2.0,def.maxRange)
  const innerRadius=clamp(range*(0.42-Math.min(0.22,(sizeMult-1)*0.12)),0.55,range*0.65)
  const speedMult=clamp(1+(s.speedMult||0)+(lv-1)*0.04,0.5,4.0)
  const strikes=Math.min(9,def.baseStrikes+Math.floor(s.extraStrikes||0)+Math.floor(stats.amount||0)+(evolved?1:0))
  const interval=0.24/Math.sqrt(speedMult*(stats.attackSpeed||1))
  const cooldown=Math.max(0.34,def.baseCooldown/((stats.attackSpeed||1)*speedMult))+(strikes-1)*interval
  const swingDuration=clamp(0.365/Math.sqrt(speedMult*(stats.attackSpeed||1)),0.16,0.44)
  const damage=def.baseDamage*(stats.might||1)*(1+(lv-1)*0.22+(s.damageMult||0)+(evolved?0.75:0))

  const traits:Record<string,SlashTrait>={}
  for(const [id,val] of Object.entries<SlashTrait>(s.traits||{})){
    if(val&&val.rank>0)traits[id]={rank:val.rank,power:val.power}
  }

  return {
    name:evolved?EVOLUTIONS.slash.name:def.name,
    level:lv,
    evolved,
    angleDeg,
    arcRad,
    range,
    innerRadius,
    sizeMult,
    speedMult,
    cooldown,
    swingDuration,interval,
    strikes,
    damage,
    traits
  }
}

export function computeShieldProfile(run){
  const level=clamp(Math.floor(run.weapons.shield_parry||0),0,SHIELD_LEVELS.length)
  if(!level){
    const locked={level,unlocked:false,maxHits:0,radius:0,cooldown:0}
    return locked as typeof locked & {layers?:never}
  }
  const tier=SHIELD_LEVELS[level-1]
  const {repair=0,repulse=0,reprisal=0}=run.tuning?.shield_parry||{}
  const {cooldownMult=1,might=1,area=1,knockback=1}=run.stats
  return {
    ...tier,level,maxHits:tier.layers*tier.integrity,unlocked:true,evolved:!!run.evolved?.shield_parry,
    cooldown:Math.max(2.3,tier.cooldown*cooldownMult/(1+repair)),
    radius:tier.radius*Math.sqrt(area),
    damage:WEAPONS.shield_parry.baseDamage*(1+0.3*(level-1))*might*(1+reprisal),
    pushback:(tier.pushback+repulse)*knockback,
    breakForce:2.6*(1+repulse/tier.pushback)
  }
}

// Multi-cone parabolic launch plan for auto-aim Magic Arrows.
export function computeMagicArrowPlan(count,baseAngle=0){
  const n=clamp(Math.floor(count||1),1,12)
  if(n<=1){
    return [{fanOffset:0,launchAngle:baseAngle,arcHeight:1.35,controlFrac:0.45}]
  }
  // Aim the pair close together. Further arrows widen the cone gradually,
  // easing towards a total of 49.5 degrees for twelve lanes.
  const extra=n-2
  const spread=(n-1)*(1.55+extra*(.10-.003*extra))*Math.PI/180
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

export function computeScytheProfile(run){
  const def=WEAPONS.aura
  const level=clamp(run.weapons.aura||0,0,def.maxLevel)
  if(!level)return {unlocked:false,level,range:0,cooldown:def.baseCooldown,damage:0}
  const {area=1,cooldownMult=1,might=1}=run.stats
  const evolved=!!run.evolved?.aura
  const haste=1+(run.tuning?.aura?.haste||0)
  const speed=cooldownMult/haste
  const duration=clamp(.417*Math.sqrt(speed),.21,.46)
  const count=evolved?2:1
  return {
    unlocked:true,level,evolved,range:def.baseRange*Math.sqrt(area)*(1+(level-1)*.067),
    cooldown:Math.max(duration*count+.18,def.baseCooldown*speed*.96**(level-1)),
    damage:def.baseDamage*(1+(level-1)*0.22)*might,
    duration,count,angleDeg:360,knockback:1.11+(level-1)*.069
  }
}

export function dashProfile(run){
  const level=clamp(run.dashLevel||1,1,DASH_LEVELS.length)
  const base=DASH_LEVELS[level-1]
  const {area,might,moveSpeed,dashCooldown}=run.stats
  const element=ELEMENTS[run.element]
  const waves=dashWaves(run,level)
  const distance=base.distance*Math.sqrt(moveSpeed/run.hero.baseStats.moveSpeed)+(waves.extension||0)
  return {
    ...base,level,element,...waves,distance,
    cooldown:dashCooldown*(1-0.065*(level-1)),radius:(0.55+0.12*level)*area,
    damage:(element?.damage||0)*(1+0.32*(level-1))*might,trailDuration:1.2+level*0.32
  }
}

export function ultimateProfile(run){
  const def=ULTIMATES[run.ultimateId]
  if(!def)return null
  const level=clamp(run.ultimateLevel||1,1,MAX_ULTIMATE_LEVEL)
  const radius=Math.min(14,(def.radius+(level-1)*0.82)*Math.sqrt(run.stats.area))
  return {...def,level,radius,charge:def.charge*(1+0.09*(level-1)),damage:(95+35*level)*run.stats.might}
}

function weaponProfile(id,run){
  const level=run.weapons[id]
  const {area,amount,projSpeed,might,pierce,cooldownMult}=run.stats
  const def=WEAPONS[id],rank=level-1,evolved=!!run.evolved[id]
  const local=run.tuning?.[id]||{}
  const initial=id===run.hero.startWeapon?run.hero.primaryShots:1
  const base={
    level,evolved,range:def.baseRange,cooldown:def.baseCooldown*cooldownMult*(1-rank*0.035)/(1+(local.haste||0)),
    damage:def.baseDamage*(1+rank*0.23)*might,count:initial+amount+(local.count||0)
  }
  const growth=Math.sqrt(area)*(1+0.06*rank+(local.scale||0))*Math.pow(might,0.2)
  switch(id){
    case 'furrows':return {...base,count:Math.min(5,base.count+Math.floor(rank/3)),
      radius:.54*growth,speed:(10.8+rank*.71)*projSpeed,relays:evolved?2:1,fork:2,
      jump:(4.85+.22*rank)*Math.sqrt(area),range:def.baseRange*Math.sqrt(area)}
    case 'amber':return {...base,count:Math.min(12,base.count+3+rank),
      radius:.96*growth,speed:(10.2+rank*.36)*projSpeed,interval:.098/Math.sqrt(projSpeed),
      slowMult:.55-.045*rank,duration:1.55+.11*rank}
    case 'moon_crown':return {...base,count:Math.min(12,base.count+3+rank),
      radius:2.73*growth,draw:19+rank*1.1,eclipse:1.33+rank*.055,ramp:.105+.011*rank,breaker:1.74,
      interval:.12/Math.sqrt(projSpeed),windup:.46*Math.sqrt(cooldownMult/projSpeed),blast:evolved?2.23*growth:0}
    case 'moonstep':return {...base,count:Math.min(7,base.count+1+Math.floor(rank/3)+(evolved?1:0)),
      radius:.198*growth,speed:(15.5+.61*rank)*projSpeed,window:.62+.036*rank,
      repeat:evolved?1.98:1.48+.034*rank,interval:.173/Math.sqrt(projSpeed)}
    case 'beam':return {...base,count:Math.min(MAX_BEAMS,base.count+Math.floor(rank/4)),
      radius:.27*growth*(evolved?1.32:1),duration:.64+rank*.052,
      tick:.17/Math.sqrt(projSpeed),range:def.baseRange*Math.sqrt(area)}
    case 'wave':return {...base,count:Math.min(MAX_CRESCENTS,base.count+Math.floor(rank/3)),
      radius:1.75*growth,speed:(9.5+rank*.9)*projSpeed,arcRad:Math.min(3.1,1.47+.13*rank+(evolved?.38:0))}
    case 'needles':return {...base,count:Math.min(14,base.count+3+rank+(evolved?3:0)),
      targets:evolved?5:Math.min(3,rank),radius:0.14*growth,speed:(12+rank*0.68)*projSpeed,windup:0.46*cooldownMult}
    case 'orb':return {...base,count:Math.min(8,base.count+Math.floor(rank/3)),
      radius:0.29*growth,blast:2.05*growth*(evolved?1.18:1),speed:(10.8+rank*0.35)*projSpeed}
    case 'bolt':return {...base,count:Math.min(12,base.count+Math.floor(level*0.75)+(evolved?2:0)),
      radius:0.18*growth,pierce:pierce+(evolved?2:0),speed:(12+rank*0.5)*projSpeed}
    case 'orbit':return {...base,count:Math.min(MAX_BLADES,base.count+Math.ceil(level/2)+(evolved?2:0)),
      radius:0.69*growth,range:def.baseRange*area,speed:(2.6+level*0.23)*projSpeed}
    case 'lightning':return {...base,jumps:evolved?4:1,count:base.count+Math.floor(rank/2),radius:2.35*growth,delay:0.35/projSpeed}
    case 'meteor':return {...base,count:base.count+Math.floor(level/4),radius:(1.35+.142*rank)*growth*(evolved?1.12:1),delay:(.88-.026*rank)/projSpeed}
    default:throw Error('Missing Survival weapon profile for '+id)
  }
}

type ProjectileId=Exclude<keyof typeof WEAPONS,'slash'|'shield_parry'|'aura'>
type ProjectileProfile=import('../core/capabilities.js').Capabilities<ReturnType<typeof weaponProfile>> & {
  orders?:number
  traps?:number
  volley?:ReturnType<typeof computeMagicArrowPlan>
  angleDeg?:number
}
export interface Profiles extends Partial<Record<ProjectileId,ProjectileProfile>> {
  dash:ReturnType<typeof dashProfile>
  ultimate?:ReturnType<typeof ultimateProfile>
  slash?:ReturnType<typeof computeSlashProfile>
  shield_parry?:ReturnType<typeof computeShieldProfile>
  aura?:ReturnType<typeof computeScytheProfile>
}

// Rebuild only on draft or chest changes, never during the frame loop.
export function refreshProfiles(run){
  run.stats=computeStats(run.hero.baseStats,run.passives,run.bonusStats)
  const profiles:Profiles={dash:dashProfile(run)}
  const ultimate=ultimateProfile(run)
  if(ultimate)profiles.ultimate=ultimate
  for(const id of Object.keys(run.weapons)){
    if(!run.weapons[id])continue
    if(id==='slash')profiles.slash=computeSlashProfile(run)
    else if(id==='shield_parry')profiles.shield_parry=computeShieldProfile(run)
    else if(id==='aura')profiles.aura=computeScytheProfile(run)
    else profiles[id]=weaponProfile(id,run)
    const power=1+(run.tuning?.[id]?.power||0)
    profiles[id].damage*=power
    const p=profiles[id]
    if(id==='bolt'){
      p.volley=computeMagicArrowPlan(p.count)
      p.angleDeg=p.volley.at(-1).fanOffset*360/Math.PI
    }
    if(id==='slash')p.cooldown/=1+(run.tuning?.[id]?.haste||0)
    const primary=id===run.hero.startWeapon
    if(primary){
      if(id==='shield_parry'){
        p.range=p.radius+1.34*Math.sqrt(run.stats.area)
        p.cycle=Math.max(.62,1.79*run.stats.cooldownMult)
      }else if(id==='orbit')p.cycle=Math.max(.62,Math.PI*2/p.speed)
      else p.cooldown/=run.hero.tempo||1
      if(id==='needles')p.targets=Math.min(5,p.targets+1)
      if(id==='lightning')p.jumps+=2
      if(id==='beam')p.pull=3.5
      if(id==='wave')p.returning=.49
      if(id==='meteor')p.ignite=true
      if(id==='furrows')p.chill=.46
      if(id==='moon_crown'){
        const reach=Math.sqrt(run.stats.area)
        p.shatter=2.65*reach
        p.orders=Math.min(5,2+Math.floor((p.count-4)/2)+(p.evolved?1:0))
        p.rush=13.7*Math.sqrt(run.stats.projSpeed)
        p.relay=5.52*reach
        p.sweep=.47*reach
        p.ram=p.damage*(1.59+.057*(p.count-4))
        p.fragment=p.damage*.82
        p.speed=14.75*run.stats.projSpeed
      }
      if(id==='moonstep'){
        const factor=p.radius/.198
        p.refund=.55
        p.traps=1+Math.floor(p.level/2)+(p.evolved?1:0)
        p.linger=6.9+.27*(p.level-1)
        p.trip=1.03*Math.sqrt(factor)
        p.blast=2.43*factor
        p.trapDamage=p.damage*(p.evolved?1.49:1.13)
      }
    }
    if(id==='beam')p.cooldown=Math.max(p.duration+.12,p.cooldown)
    if(primary)basicTiming(id,p)
    p.incantation=run.hero.startWeapon===id||id==='shield_parry'||id==='orbit'?0:Math.min(.38,p.cooldown*.6)
  }
  run.profiles=profiles
  return run
}
