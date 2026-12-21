import {t} from '../i18n/runtime.js'
import {WEAPONS} from './data.js'
import {STAT_META} from './stats.js'
import {giftNote,giftTitle,level,metricName,skillText} from './words.js'

// Keep the numeric changes in the log so previously earned rewards always
// use the language and number formatting of the open journal.
export function barrierReward(boost,before,after){
  const changes=STAT_META.filter(s=>s.key!=='cooldownPct'&&before[s.key]!==after[s.key])
    .map(s=>[s.key,before[s.key],after[s.key]])
  return {changes,fullHeal:boost.fullHeal,icon:boost.grantWeapon||'barrier',
    target:boost.grantWeapon,fresh:!!boost.grantWeapon,rarity:boost.tier||'rare',origin:'survivalBuild.barrierChest'}
}

export function rewardTitle(entry){
  if(entry.choice)return giftTitle(entry.choice)
  if(entry.target)return t('survivalBuild.shieldOnline')
  const rows=entry.changes.map(([key,before,after])=>{
    const stat=STAT_META.find(s=>s.key===key)
    return metricName(stat.label)+' '+stat.fmt(before)+' → '+stat.fmt(after)
  })
  if(entry.fullHeal)rows.push(t('survivalBuild.fullHeal'))
  return rows.join(' · ')||t('survivalBuild.maximum')
}

export function rewardDetail({choice}){
  if(!choice)return ''
  const {optionType,target,nextLevel}=choice
  const parts=[]
  if(choice.trial)parts.push(t('survival.thisRun'))
  if(['dash_power','weapon','passive','ultimate'].includes(optionType))parts.push(level(nextLevel))
  if(optionType==='tune')parts.push(skillText(WEAPONS[target].name))
  parts.push(giftNote(choice))
  return parts.join(' · ')
}
