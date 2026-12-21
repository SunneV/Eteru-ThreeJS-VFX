import {formatNumber,label,t} from '../i18n/runtime.js'
import {gold,skillText} from './words.js'

export function dashHint(profile,dash){
  const name=skillText(profile.name)
  if(dash.blocked){
    const obstacle=label('survivalHud',dash.blocked)
    return name+' · '+t(dash.valid?'survivalHud.rangeLimit':'survivalHud.pathBlocked',{obstacle})
  }
  return dash.crossing?t('survivalHud.crossing'):name+' · '+t('survivalHud.release')
}

function hitText({key,big,value,count}){
  if(key==='hit')return formatNumber(value)+(big?'!':'')
  if(key==='injury')return '−'+formatNumber(value)
  if(key==='survival.hp')return t('survival.hp',{value:'+'+formatNumber(value)})
  if(key==='survivalHud.streak')return t('survivalHud.streak',{count:formatNumber(count),amount:formatNumber(value)})
  return t(key)
}

// Per-HUD caches are discarded on language changes. No formatting on each
// frame of the same animated hit or unopened chest.
export function createOverlayLabels(){
  const hits=new WeakMap(),chests=new WeakMap()
  const collect=t('survivalHud.collect'),trophy=t('survivalHud.trophy')
  const recharge=t('survivalHud.recharge'),rare=t('survival.rareUltimate'),coins=gold('+25')
  function chest(c){
    if(c.chestType==='elite')return trophy
    const paid=c.chestType==='gold'
    if(!paid&&c.barrierBroken)return collect
    const value=paid?c.cost:Math.ceil(c.barrierHp)
    let cached=chests.get(c)
    if(cached?.value!==value){
      cached={value,text:paid?gold(formatNumber(value)):t('survivalHud.barrier',{hp:formatNumber(value)})}
      chests.set(c,cached)
    }
    return cached.text
  }
  function hit(f){
    let text=hits.get(f)
    if(text===undefined){
      text=hitText(f)
      hits.set(f,text)
    }
    return text
  }
  return {hit,chest,seal:(equipped,available)=>equipped?recharge:available?rare:coins}
}
