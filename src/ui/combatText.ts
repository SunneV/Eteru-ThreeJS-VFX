import {attacks,variants,powers} from '../combat/plan.js'
import {t,label,formatNumber} from '../i18n/runtime.js'
import {unit} from './units.js'

// Translate read-only labels at the display boundary. A combat take, its
// exported settings and the public catalog always retain their original IDs.
export const term=text=>label('combatTerms',text)
export const attackText=text=>label('combatCatalog',text)
export const npc=index=>t('combatTerms.npc',{index})
export const npcCount=count=>t('combatTerms.npcCount',{count},count)

export function variantName({type,variant}){
  // A sequence of sword strokes and an electrical arc jumping between
  // targets share an English label but are distinct in other languages.
  if(variant==='chain'&&type==='slash')return t('combatTerms.variantSlashChain')
  if(variant==='chain'&&type==='lightning')return t('combatTerms.variantLightningChain')
  const name=variants[type][variant]
  const translated=term(name)
  return translated===name?attackText(name):translated
}

export function attackName({type,power}){
  const attack=term(attacks[type])
  return power==='normal'?attack:t('combatTerms.poweredAttack',{attack,power:term(powers[power])})
}

export function rangeValue(key,value){
  const amount=formatNumber(value)
  switch(key){
    case 'distance':return amount+unit(' m')
    case 'tempo':
    case 'cameraRange':
    case 'spread':
    case 'veil':
    case 'force':return amount+'%'
    case 'wardHp':return amount+' '+t('combatTerms.healthUnit')
    case 'fractureMs':return amount+unit(' ms')
    case 'transferSpeed':return amount+unit(' m/s')
    default:return amount
  }
}
