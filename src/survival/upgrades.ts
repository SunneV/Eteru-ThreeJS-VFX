import itemsText from '../i18n/en/survivalItems.js'
import {inPool} from './spellbook.js'
import {clamp} from '../core/ballistics.js'
import {DASH_LEVELS,ELEMENTS,EVOLUTIONS,GUARD_MODS,MAX_ULTIMATE_LEVEL,PASSIVES,SLASH_UPGRADES,ULTIMATES,UPGRADE_TIERS,WEAPONS,getHero} from './data.js'
import {canLearnDashPower,DASH_POWERS,dashRank} from './dashPowers.js'
import {emptyBonusStats,emptySlashState,refreshProfiles} from './stats.js'

interface UpgradeInfo {
  level?:number
  nextLevel?:number
  traitId?:string
  powerGain?:number
  delta?:Record<string,number>
}


export const projectileSkills=['orb','bolt','meteor','lightning','orbit','needles','beam','wave','furrows','amber','moon_crown','moonstep']
const EXTRA_SHOT={beam:itemsText.extraRay,wave:itemsText.extraCrescent,orbit:itemsText.extraShuriken,
  lightning:itemsText.extraBolt,meteor:itemsText.extraMeteor,furrows:itemsText.extraBlade,
  amber:itemsText.extraShard,moon_crown:itemsText.extraGem,moonstep:itemsText.extraEcho}
const TIER_LIST=Object.values(UPGRADE_TIERS)
const round=value=>Math.round(value*100)/100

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

function card(optionType,id,def,tier,weight,extra={}){
  const result={
    optionType,id,key:optionType+'/'+id,title:def.name,subtitle:def.description||def.summary,
    accent:tier.color,rarity:tier.id,weight,icon:id,target:id,...extra
  }
  return result as typeof result & UpgradeInfo
}

export function slashChoice(id,tier){
  const def=SLASH_UPGRADES[id]
  const item=card('slash_upgrade',id,def,tier,def.weight,{
    target:'slash',title:def.name.split(' · ').at(-1)
  })
  if(def.category==='trait'){
    item.traitId=id
    item.powerGain=round(def.basePower*tier.mult)
  }else{
    const gain=round(def.baseVal*tier.mult)
    item.delta={[def.statKey]:gain}
    if(def.dmgVal)item.delta.damageMult=round(def.dmgVal*tier.mult)
    if(def.statKey==='extraStrikes')item.delta.extraStrikes=tier.rank>=4?2:1
  }
  return item
}

export function canEvolve(run,id){
  const recipe=EVOLUTIONS[id]
  return !!recipe&&!run.evolved[id]&&run.weapons[id]>=recipe.level&&!!run.passives[recipe.partner]
}

export function skillChoice(run,id,tier){
  const def=WEAPONS[id]||PASSIVES[id]
  const passive=!!PASSIVES[id]
  const level=(passive?run.passives:run.weapons)[id]||0
  const gain=def.scope!=='global'&&tier.rank>=3&&level+2<=def.maxLevel?2:1
  return card(passive?'passive':'weapon',id,def,tier,level?36:20,{
    level,nextLevel:level+gain,scope:def.scope||'local',
    bonus:passive||tier.rank<=0?0:round(tier.rank*0.055)
  })
}

export function localChoice(run,id,field,tier){
  const def=WEAPONS[id]
  const mod=GUARD_MODS[field]
  if(mod&&id==='shield_parry'){
    const value=round(mod.amount*tier.mult)
    const level=run.tuning?.[id]?.[field]||0
    return card('tune',id,mod,tier,14,{
      key:id+'/'+field,field,value,level,nextLevel:round(level+value),icon:id,guardMod:true
    })
  }
  const value=field==='count'?1:round(0.13*tier.mult)
  const label=field==='count'?(EXTRA_SHOT[id]||itemsText.extraProjectile):field==='haste'?itemsText.haste:itemsText.scale
  const level=run.tuning?.[id]?.[field]||0
  return card('tune',id,def,tier,18,{
    key:id+'/'+field,field,value,level,nextLevel:round(level+value),title:label,
    subtitle:field==='count'?itemsText.extraSummary:field==='haste'?itemsText.hasteSummary:itemsText.scaleSummary
  })
}

export function movementChoices(run,tier){
  const level=run.dashLevel||1
  const out=[]
  if(level<DASH_LEVELS.length){
    const step=DASH_LEVELS[level]
    out.push(card('dash','dash',step,tier,48,{level,nextLevel:level+1,icon:step.gate?'portal':'blink'}))
  }
  for(const [id,power] of Object.entries<(typeof DASH_POWERS)[keyof typeof DASH_POWERS] & {needs?:unknown,range?:unknown}>(DASH_POWERS)){
    if(!canLearnDashPower(run,id))continue
    const floor=power.needs?UPGRADE_TIERS.epic:UPGRADE_TIERS.rare
    const rarity=tier.rank>=floor.rank?tier:floor
    const rank=dashRank(run,id)
    const improvedPower=!!(rank&&power.range)
    const subtitle=improvedPower?itemsText.improvePower.replace('{power}',power.name):power.description
    out.push(card('dash_power',id,power,rarity,rank?power.weight*.61:power.weight,{
      target:'dash',level:rank,nextLevel:rank+1,improvedPower,subtitle
    }))
  }
  if(!run.element&&level>=2){
    for(const element of Object.values(ELEMENTS)){
      out.push(card('element',element.id,element,tier,16,{target:'dash'}))
    }
  }
  return out
}

export function ultimateChoices(run,tier,guest=null){
  const level=run.ultimateId?run.ultimateLevel||1:0
  if(level>=MAX_ULTIMATE_LEVEL)return []
  const ids=run.ultimateId?[run.ultimateId]:Object.keys(ULTIMATES)
  const nextLevel=level?level+1:run.relic==='crown'?2:1
  const rarity=level&&tier.rank>=UPGRADE_TIERS.rare.rank?tier:UPGRADE_TIERS.rare
  return ids.filter(id=>(guest===id||inPool(run,id))&&!run.banished?.has('ultimate/'+id)).map(id=>
    card('ultimate',id,ULTIMATES[id],rarity,level?28:12,{level,nextLevel,target:'ultimate'}))
}

function applySlash(run,choice){
  const s=run.slash??=emptySlashState()
  for(const [key,value] of Object.entries(choice.delta||{}))s[key]+=value
  s.angleDeg=clamp(s.angleDeg,0,WEAPONS.slash.maxAngleDeg-WEAPONS.slash.baseAngleDeg)
  s.rangeBonus=clamp(s.rangeBonus,0,WEAPONS.slash.maxRange-WEAPONS.slash.baseRange)
  s.extraStrikes=clamp(s.extraStrikes,0,SLASH_UPGRADES.slash_count.maxCap)
  if(choice.traitId){
    const id=choice.traitId
    const trait=s.traits[id]||{rank:0,power:0}
    if(trait.rank<SLASH_UPGRADES[id].maxRank){
      s.traits[id]={rank:trait.rank+1,power:round(trait.power+choice.powerGain)}
    }
  }
  run.weapons.slash=Math.min(WEAPONS.slash.maxLevel,(run.weapons.slash||1)+1)
}

export function applyUpgradeChoice(run,choice){
  const {id,optionType}=choice
  if(choice.bonusStats){
    run.bonusStats??=emptyBonusStats()
    for(const [k,v] of Object.entries(choice.bonusStats))run.bonusStats[k]=(run.bonusStats[k]||0)+v
  }
  if(choice.bonus){
    run.tuning??={}
    const tuning=run.tuning[id]??={}
    tuning.power=(tuning.power||0)+choice.bonus
  }
  switch(optionType){
    case 'slash_upgrade':applySlash(run,choice);break
    case 'evolution':run.evolved[id]=true;break
    case 'tune':{
      run.tuning??={}
      const tuning=run.tuning[id]??={}
      tuning[choice.field]=round((tuning[choice.field]||0)+choice.value)
      break
    }
    case 'weapon':run.weapons[id]=Math.min(WEAPONS[id].maxLevel,choice.nextLevel??(run.weapons[id]||0)+1);break
    case 'passive':run.passives[id]=Math.min(PASSIVES[id].maxLevel,choice.nextLevel??(run.passives[id]||0)+1);break
    case 'ultimate':
      if(!ULTIMATES[id]||run.ultimateId&&run.ultimateId!==id)break
      if(!run.ultimateId){
        run.ultimateId=id
        run.ultimaCharge=100
        run.chargeFlow=0
      }
      run.ultimateLevel=choice.nextLevel
      break
    case 'dash':run.dashLevel=choice.nextLevel;break
    case 'dash_power':
      if(canLearnDashPower(run,id))(run.dashPowers??={})[id]=dashRank(run,id)+1
      break
    case 'element':run.element=id;break
    case 'coins':run.runCoins=(run.runCoins||0)+choice.amount;break
  }
  return run
}

// Clone only progression. Enemy arrays, the scene and RNG streams never enter a preview.
export function previewBuild(run,choice?){
  const copy={
    hero:run.hero||getHero('knight'),ultimateId:run.ultimateId,ultimateLevel:run.ultimateLevel||0,
    level:run.level,spells:run.spells,relic:run.relic,banished:run.banished,
    dashLevel:run.dashLevel||1,dashPowers:{...run.dashPowers},element:run.element,
    weapons:{...run.weapons},passives:{...run.passives},evolved:{...run.evolved},
    tuning:structuredClone(run.tuning||{}),bonusStats:{...run.bonusStats},
    slash:{...emptySlashState(),...run.slash,traits:{...run.slash?.traits}}
  }
  if(choice)applyUpgradeChoice(copy,choice)
  return refreshProfiles(copy)
}

export function evolutionChoice(id){
  return card('evolution',id,EVOLUTIONS[id],UPGRADE_TIERS.legendary,120)
}
