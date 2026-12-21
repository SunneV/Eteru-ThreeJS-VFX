import {formatNumber,t} from '../i18n/runtime.js'
import {metres,metricName,seconds} from './words.js'
import forgeText from '../i18n/en/survivalForge.js'
import statsText from '../i18n/en/survivalStats.js'
// A purchase always changes one stat. Prices, the effect preview and the
// permanent run bonus all read the same definition.
export const departments={
  heroes:{label:forgeText.heroesLabel,note:forgeText.heroesNote},
  spells:{label:forgeText.spellsLabel,note:forgeText.spellsNote},
  offense:{label:forgeText.offenseLabel,note:forgeText.offenseNote},
  defense:{label:forgeText.defenseLabel,note:forgeText.defenseNote},
  utility:{label:forgeText.utilityLabel,note:forgeText.utilityNote},
  relics:{label:forgeText.relicsLabel,note:forgeText.relicsNote},
  oaths:{label:forgeText.oathsLabel,note:forgeText.oathsNote}
}

function rank(section,name,icon,stat,amount,prices,unit='%'){
  return {section,name,icon,stat,amount,prices,unit}
}
export const FORGE={
  temper:rank('offense',forgeText.trainingTemper,'slash','might',.05,[120,240,480,750]),
  tempo:rank('offense',forgeText.trainingTempo,'quick_tome','attackSpeed',.035,[155,330,610]),
  lens:rank('offense',forgeText.trainingLens,'aim','critChance',.018,[135,285,510,840]),
  reach:rank('offense',forgeText.trainingReach,'wave','area',.045,[190,395,690]),
  fletching:rank('offense',forgeText.trainingFletching,'bolt','projSpeed',.065,[95,210,375]),
  vitality:rank('defense',forgeText.trainingVitality,'vital_heart','maxHp',1,[80,160,320,640],''),
  stride:rank('defense',forgeText.trainingStride,'silver_wings','moveSpeedPct',.04,[100,200,400]),
  armor:rank('defense',forgeText.trainingArmor,'warden_plate','armor',1,[360,890],''),
  renewal:rank('defense',forgeText.trainingRenewal,'heal','hpRegen',.015,[170,370,740],' HP/s'),
  reflex:rank('defense',forgeText.trainingReflex,'dash','dashCooldown',-.16,[140,295,560],' s'),
  purse:rank('utility',forgeText.trainingPurse,'coins','greed',.10,[125,250,500]),
  fortune:rank('utility',forgeText.utilityLabel,'lucky_clover','luck',.08,[150,300,600]),
  draw:rank('utility',forgeText.trainingDraw,'refresh','rerolls',1,[200,500],''),
  lodestone:rank('utility',forgeText.trainingLodestone,'soul_magnet','magnet',.55,[90,205,435],' m'),
  study:rank('utility',forgeText.trainingStudy,'scholar_crown','growth',.045,[145,340,665])
}
const labels={
  might:statsText.damage,attackSpeed:statsText.trainingAttackSpeed,critChance:statsText.criticalChance,area:statsText.attackSize,
  projSpeed:statsText.trainingProjectileSpeed,maxHp:statsText.maximumHealth,moveSpeedPct:statsText.movementSpeed,armor:statsText.armor,
  hpRegen:statsText.regeneration,dashCooldown:statsText.trainingDashCooldown,greed:statsText.coinValue,luck:statsText.luck,
  rerolls:statsText.rerolls,magnet:statsText.pickupRange,growth:statsText.experienceGained
}
export function rankEffect(def,rank){
  const n=def.amount*rank
  const value=Number((n*(def.unit==='%'?100:1)).toFixed(3))
  const signed=(value>0?'+':'')+formatNumber(value,3)
  const amount=def.unit===' m'?metres(signed):def.unit===' s'?seconds(signed):
    def.unit===' HP/s'?t('survival.healthRate',{value:signed}):signed+def.unit
  return {label:metricName(labels[def.stat]),value:amount}
}
export function forgeBonus(forge={}){
  const bonus={rerolls:0}
  for(const [id,def] of Object.entries(FORGE)){
    const count=Math.max(0,Math.min(def.prices.length,Math.floor(forge[id]||0)))
    if(count)bonus[def.stat]=count*def.amount
  }
  return bonus
}

export const RELICS={
  ward:{name:forgeText.relicWard,icon:'shield_parry',price:630,accent:'#69daff',
    description:forgeText.relicWardDescription},
  ember:{name:forgeText.relicEmber,icon:'fire',price:520,accent:'#ff8d49',
    description:forgeText.relicEmberDescription,element:'fire'},
  frost:{name:forgeText.relicFrost,icon:'ice',price:570,accent:'#69e6ff',
    description:forgeText.relicFrostDescription,element:'ice'},
  stone:{name:forgeText.relicStone,icon:'earth',price:590,accent:'#e3c677',
    description:forgeText.relicStoneDescription,element:'earth'},
  spring:{name:forgeText.relicSpring,icon:'dash',price:720,accent:'#65f1d2',
    description:forgeText.relicSpringDescription},
  crown:{name:forgeText.relicCrown,icon:'angel',price:840,accent:'#ffe08c',
    description:forgeText.relicCrownDescription}
}
export function equipStart(run,id){
  const relic=RELICS[id]
  if(!relic)return
  run.relic=id
  if(relic.element)run.element=relic.element
  if(id==='ward')run.weapons.shield_parry=(run.weapons.shield_parry||0)+1
  if(id==='spring')run.dashLevel=2
}

export const OATHS=[
  {id:'dawn',name:forgeText.oathDawn,goal:forgeText.oathDawnGoal,icon:'vital_heart',value:1,key:'waves',coins:50},
  {id:'champion',name:forgeText.oathChampion,goal:forgeText.oathChampionGoal,icon:'elite',value:1,key:'elites',coins:65},
  {id:'hundred',name:forgeText.oathHundred,goal:forgeText.oathHundredGoal,icon:'kills',value:100,key:'kills',coins:80},
  {id:'streak',name:forgeText.oathStreak,goal:forgeText.oathStreakGoal,icon:'lightning',value:25,key:'streak',coins:90},
  {id:'aegis',name:forgeText.oathAegis,goal:forgeText.oathAegisGoal,icon:'shield_parry',value:40,key:'blocks',coins:100},
  {id:'evolution',name:forgeText.oathEvolution,goal:forgeText.oathEvolutionGoal,icon:'evolution',value:2,key:'evolutions',coins:125},
  {id:'count',name:forgeText.oathCount,goal:forgeText.oathCountGoal,icon:'ultima',value:1,key:'victories',coins:180}
]
export function achievements(run){
  return {
    waves:run.wavesCleared,elites:run.elites,kills:run.kills,streak:run.bestCombo,
    blocks:run.blocks,evolutions:Object.keys(run.evolved).length,victories:Number(run.bossDefeated)
  }
}
