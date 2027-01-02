import itemsText from '../i18n/en/survivalItems.js'
import {STARTER_ATTACKS,inPool} from './spellbook.js'
import {clamp} from '../core/ballistics.js'
import {BARRIER_BOOST_POOL,GUARD_MODS,MAX_PASSIVE_SLOTS,MAX_WEAPON_SLOTS,PASSIVES,SLASH_UPGRADES,UPGRADE_TIERS,WEAPONS} from './data.js'
import {canEvolve,evolutionChoice,localChoice,movementChoices,previewBuild,projectileSkills,rollUpgradeTier,skillChoice,slashChoice,ultimateChoices} from './upgrades.js'

// One independent roll per level after the opening trio. Neither luck nor rerolls can farm global shots.
export const GLOBAL_CHANCE=0.005
const freeSlot=(items,limit)=>Object.keys(items).length<limit
const owned=(items,id,limit)=>items[id]||freeSlot(items,limit)

function slashCards(run,out,tier){
  const profile=run.profiles.slash
  for(const def of Object.values<import('../core/capabilities.js').VariantValue<typeof SLASH_UPGRADES>>(SLASH_UPGRADES)){
    if(def.maxRank&&profile.traits[def.id]?.rank>=def.maxRank)continue
    if(def.statKey==='angleDeg'&&profile.angleDeg>=WEAPONS.slash.maxAngleDeg)continue
    if(def.statKey==='rangeBonus'&&profile.range>=WEAPONS.slash.maxRange)continue
    if(def.statKey==='extraStrikes'&&(run.slash.extraStrikes>=def.maxCap||profile.strikes>=9))continue
    if(def.statKey==='speedMult'&&profile.speedMult>=4)continue
    const option=slashChoice(def.id,tier())
    option.level=def.maxRank?profile.traits[def.id]?.rank||0:profile.level
    option.nextLevel=Math.min(option.level+1,def.maxRank||WEAPONS.slash.maxLevel)
    out.push(option)
  }
}

function candidates(run,tier,rare,guest){
  const out=[]
  for(const def of Object.values(WEAPONS)){
    const id=def.id,level=run.weapons[id]||0
    if(id===guest)out.push(skillChoice(run,id,UPGRADE_TIERS.rare))
    if(!inPool(run,id)||!owned(run.weapons,id,MAX_WEAPON_SLOTS))continue
    if(canEvolve(run,id))out.push(evolutionChoice(id))
    if(id==='slash'&&level)slashCards(run,out,tier)
    else if(level<def.maxLevel)out.push(skillChoice(run,id,tier(id==='shield_parry'?'rare':'common')))
    if(!level)continue
    const tuning=run.tuning?.[id]||{}
    if(id==='shield_parry'){
      for(const [field,mod] of Object.entries(GUARD_MODS)){
        if((tuning[field]||0)>=mod.amount*3)continue
        if(field==='repair'&&run.profiles[id].cooldown<=2.3)continue
        out.push(localChoice(run,id,field,tier()))
      }
      continue
    }
    if(!tuning.haste||tuning.haste<0.7)out.push(localChoice(run,id,'haste',tier()))
    if(!projectileSkills.includes(id))continue
    if(!tuning.scale||tuning.scale<0.65)out.push(localChoice(run,id,'scale',tier()))
    if((tuning.count||0)<3){
      const option=localChoice(run,id,'count',tier())
      if(previewBuild(run,option).profiles[id].count>run.profiles[id].count)out.push(option)
    }
  }
  for(const {id,maxLevel,scope} of Object.values<{id:string,maxLevel:number,scope?:string}>(PASSIVES)){
    if(scope==='global'||run.passives[id]>=maxLevel||!owned(run.passives,id,MAX_PASSIVE_SLOTS))continue
    out.push(skillChoice(run,id,tier()))
  }
  out.push(...movementChoices(run,tier()))
  const level=run.level||1
  if(run.ultimateId||level>=3||rare)out.push(...ultimateChoices(run,tier('rare'),guest))
  return out.filter(c=>!run.banished?.has(c.key))
}

function pick(items,rng){
  let value=rng()*items.reduce((sum,c)=>sum+c.weight,0)
  for(const c of items){
    value-=c.weight
    if(value<=0)return c
  }
  return items.at(-1)
}

export function rollLevelUpChoices(state,count=3,{minRarity='common',rng=Math.random,luck=0,avoid=[],global=false,opening=false,guest=null}={}){
  const run=state.profiles?state:{...state,...previewBuild(state)}
  const tier=(floor='common')=>rollUpgradeTier(luck,
    UPGRADE_TIERS[floor].rank>UPGRADE_TIERS[minRarity].rank?floor:minRarity,rng)
  const pool=candidates(run,tier,UPGRADE_TIERS[minRarity].rank>=UPGRADE_TIERS.rare.rank,guest),result=[]
  function offer(eligible){
    if(result.length>=count)return
    const available=pool.filter(c=>eligible(c)&&!result.some(r=>r.target===c.target))
    const fresh=available.filter(c=>!avoid.some(old=>old.key===c.key))
    const choice=pick(fresh.length?fresh:available,rng)
    if(choice)result.push(choice)
  }
  if(guest){
    const trial=pool.find(c=>c.id===guest)
    if(trial)result.push({...trial,trial:true})
  }
  const echo=PASSIVES.echo_duplicator
  if(global&&result.length<count&&owned(run.passives,echo.id,MAX_PASSIVE_SLOTS)&&!(run.passives[echo.id]>=echo.maxLevel)){
    result.push(skillChoice(run,echo.id,UPGRADE_TIERS.legendary))
  }
  // A fifth-level draft reserves one slot for an undiscovered ultimate,
  // even when a build also has an evolution ready. Never offer two schools.
  if(count>=3&&!run.ultimateId&&run.level%5===0)offer(c=>c.target==='ultimate')
  offer(c=>c.optionType==='evolution')
  if(count>=3){
    if(opening&&run.level<=3){
      // Show a new starting school, mobility and defence on the first
      // level. On the second, rotate schools even if the first was skipped.
      offer(c=>c.optionType==='weapon'&&STARTER_ATTACKS.includes(c.id)&&
        !run.weapons[c.id]&&run.openingSchool!==c.id)
      offer(c=>c.target==='dash'&&(run.dashLevel>1||c.id==='dash'))
      if(run.level===2||run.weapons.shield_parry)offer(c=>c.id==='shield_parry')
    }
    if(opening&&run.level===4)offer(c=>c.optionType==='weapon'&&!run.weapons[c.id]&&c.id!=='shield_parry')
    if(opening&&run.level>2&&run.level%4===2&&run.weapons.shield_parry){
      offer(c=>c.id==='shield_parry')
    }
    if(!run.level||run.level%2===0){
      offer(c=>c.optionType==='slash_upgrade'||c.optionType==='weapon'&&c.id===run.hero?.startWeapon)
    }
    if(run.level%3===0)offer(c=>c.optionType==='passive')
    if(run.level%4===0)offer(c=>c.target==='dash')
    if(run.level%5===0)offer(c=>c.target==='ultimate')
  }
  for(let i=0;i<count&&result.length<count;i++)offer(()=>true)
  if(!result.length)result.push(goldPurse())
  return result
}

function goldPurse(){
  return {optionType:'coins',id:'coins',title:itemsText.goldPurse,subtitle:itemsText.goldPurseSummary,amount:25,icon:'coins',rarity:'rare'}
}

export function rollUltimateSeal(run){
  const choices=ultimateChoices(run,UPGRADE_TIERS.rare)
  return choices.length?pick(choices,run.draftRng):goldPurse()
}

export function rollBarrierBoost(run,rng=Math.random,luck=0){
  const pool=BARRIER_BOOST_POOL.filter(b=>{
    if(b.grantWeapon)return inPool(run,b.grantWeapon)&&!run.weapons[b.grantWeapon]&&freeSlot(run.weapons,MAX_WEAPON_SLOTS)
    if(b.bonus.dashCharges&&run.stats?.dashCharges>=5)return false
    return true
  })
  const boost=pool[Math.floor(rng()*pool.length)]||pool[0]
  if(boost.grantWeapon)return boost
  const tier=rollUpgradeTier(luck,'common',rng)
  const bonus={}
  for(const [key,value] of Object.entries(boost.bonus)){
    bonus[key]=key==='dashCharges'||key==='maxHp'?Math.round(value*Math.floor(tier.mult)):Number((value*tier.mult).toFixed(2))
  }
  return {...boost,tier:tier.id,accent:tier.color,bonus}
}

export function rollEliteChestRewards(runState,stats,{rng=Math.random}={}){
  const luck=stats?.luck??0
  const r=rng()
  const jackpot5=clamp(0.08+luck*0.18,0.08,0.45)
  const jackpot3=clamp(0.32+luck*0.26,0.32,0.75)
  const rollCount=r<jackpot5?5:r<jackpot5+jackpot3?3:1

  const rewards=[]
  let simState=previewBuild(runState)
  for(let i=0;i<rollCount;i++){
    const choice=rollLevelUpChoices(simState,1,{minRarity:i===0?'rare':'uncommon',rng,luck})[0]
    rewards.push(choice)
    simState=previewBuild(simState,choice)
  }
  const bonusCoins=Math.round((13+rollCount*8)*(stats?.greed??1))
  return {rollCount,bonusCoins,rewards}
}
