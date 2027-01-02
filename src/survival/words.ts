import {formatNumber,label,t} from '../i18n/runtime.js'
import statsText from '../i18n/en/survivalStats.js'

// Catalog entries and run history retain their original values. Translate them
// at the presentation boundary so even an open offer can switch languages.
export const heroText=value=>label('survivalHeroes',value)
export const skillText=value=>label('survivalSkills',value)
export const itemText=value=>label('survivalItems',value)
export const worldName=value=>label('survivalWorld',value)
export const forgeName=value=>label('survivalForge',value)
export const level=number=>t('survival.shortLevel',{number})
export const waveTitle=number=>t('survival.wave',{number})
export const seconds=value=>t('survival.seconds',{value})
export const metres=value=>t('survival.metres',{value})
export const speed=value=>t('survival.speed',{value})
export const damage=value=>t('survival.damage',{value})
export const gold=amount=>t('survival.gold',{amount})
export const timeLeft=n=>formatNumber(Math.ceil(n*10)/10,1,1)
export const needCoins=count=>t('survivalHud.needCoins',{count:formatNumber(count)},count)
// Fingers have no Space bar to be told about.
export const readyNotice=({profiles=undefined,input})=>input.touch?skillText(profiles.ultimate.name)+' · '+t('survivalHud.ready'):
  t('survivalHud.ultimateReady',{name:skillText(profiles.ultimate.name)})

export function metricName(name,id?){
  if(name===statsText.charge)return id==='ultimate'?t('survivalStats.ultimateGain'):t('survivalStats.charge')
  return label('survivalStats',name)
}

function giftWords(choice){
  switch(choice.optionType){
    case 'slash_upgrade':case 'passive':case 'coins':return itemText
    case 'tune':return choice.guardMod?skillText:itemText
    default:return skillText
  }
}

export const giftTitle=choice=>giftWords(choice)(choice.title)
export function giftNote(choice){
  if(choice.improvedPower)return t('survivalItems.improvePower',{power:giftTitle(choice)})
  return giftWords(choice)(choice.subtitle||'')
}
