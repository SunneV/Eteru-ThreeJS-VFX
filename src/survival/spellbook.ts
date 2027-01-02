import {t} from '../i18n/runtime.js'
import {MAX_WEAPON_SLOTS,ULTIMATES,WEAPONS} from './data.js'

// Licences add an attack to the gift pool, never to a hero's loadout.
const prices={
  slash:0,orb:0,bolt:0,shield_parry:0,orbit:150,lightning:230,needles:320,
  meteor:430,beam:550,wave:660,
  furrows:790,amber:920,moon_crown:1050,aura:1190,moonstep:1350,
  angel:390,pillar:1500,meteors:1850,gravity:2200
}
export const SPELLS=Object.fromEntries(Object.entries(prices).map(([skill,price])=>{
  const id='spell-'+skill,ultimate=!!ULTIMATES[skill]
  return [id,{...(ULTIMATES[skill]||WEAPONS[skill]),id,price,skill,icon:skill,ultimate}]
}))
export const STARTER_SPELLS=Object.freeze(Object.keys(prices).filter(id=>!prices[id]))
export const STARTER_ATTACKS=Object.freeze(STARTER_SPELLS.filter(id=>id!=='shield_parry'))
export const SPELL_VERSION=3

// Normalize old grants before adding the current starter set. The migration
// consumes the original version once, so repeated loads never compound gold.
export function readLicences(raw){
  const ids=Array.isArray(raw.spells)?raw.spells:[]
  const first=['orb','lightning','orbit','angel']
  const prototype=!raw.spellVersion&&first.every(id=>ids.includes(id))
  const paid=prototype?ids.filter(id=>!first.includes(id)):ids
  let refund=prototype&&paid.includes('slash')?230:0
  if(prototype||raw.spellVersion===2){
    for(const [id,cost] of Object.entries({orb:70,bolt:180,shield_parry:110})){
      if(paid.includes(id))refund+=cost
    }
  }
  return {spells:spellCollection(paid),refund}
}

export const DISCOVERY_CHANCE=.01

export function spellCollection(ids){
  return Object.keys(prices).filter(id=>!prices[id]||Array.isArray(ids)&&ids.includes(id))
}

export function inPool(run,id){
  return run.weapons?.[id]>0||run.ultimateId===id||
    (run.spells||STARTER_SPELLS).includes(id)
}

export function canFindUltimate(run){
  return !!run.ultimateId||run.spells.some(id=>ULTIMATES[id]&&!run.banished?.has('ultimate/'+id))
}

export function ultimateHint(run){
  return canFindUltimate(run)?t('survival.findUltimate'):t('survival.unlockUltimate')
}

// One roll per level. Trial cards cannot replace an equipped ultimate,
// consume a full weapon slot, bypass a ban or write into the account.
export function discovery(run,rng){
  if(run.level<3||rng()>=DISCOVERY_CHANCE)return null
  const room=Object.keys(run.weapons).length<MAX_WEAPON_SLOTS
  const options=Object.values(SPELLS).filter(({skill,ultimate})=>{
    if(inPool(run,skill)||(ultimate?run.ultimateId:!room))return false
    return !run.banished?.has((ultimate?'ultimate/':'weapon/')+skill)
  })
  return options[Math.floor(rng()*options.length)]?.skill||null
}
