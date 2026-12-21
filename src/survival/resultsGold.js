import {formatNumber,t} from '../i18n/runtime.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {forgeName,gold,heroText} from './words.js'
import {renderIcon as icon} from './icons.js'
import {money} from './markup.js'
import {OATHS} from './forge.js'
import {payout} from './storage.js'

export function coinLedger(run){
  const receipt=run.receipt??{...payout(run),bonus:0,oaths:[]}
  const gross=receipt.balance+run.spent+receipt.bonus
  const items=[
    [t('survivalResults.waves'),run.waveBonus,'#5edbc9'],[t('survivalResults.streaks'),run.comboBonus,'#6dadff'],
    [t('survivalResults.trophies'),run.trophyBonus,'#bf9aff'],[t('survival.victory'),run.victoryBonus,'#ff8b79'],
    [t('survivalForge.oathsLabel'),receipt.bonus,'#ffb25d']
  ]
  const loot=gross-items.reduce((sum,[,v])=>sum+v,0)
  items.unshift([t('survivalResults.loot'),loot,'#ffe091'])
  return {gross,receipt,items:items.filter(([,v])=>v>0)}
}

function ring(gross,items){
  let start=0
  const arcs=items.map(([name,value,color])=>{
    const span=value/gross*100
    const gap=items.length>1?Math.min(span*.2,.75):0
    const offset=-start-gap/2
    start+=span
    return `<circle cx="50" cy="50" r="44" pathLength="100" stroke="${color}"
      stroke-dasharray="${span-gap} 100" stroke-dashoffset="${offset}"><title>${name} · ${formatNumber(value)}</title></circle>`
  }).join('')
  const legend=items.map(([name,value,color])=>
    `<li><i style="background:${color}"></i>${name}<b>${formatNumber(value)}</b></li>`).join('')
  return `<div class="svSources">
    <div class="svGoldRing">
      <svg viewBox="0 0 100 100" fill="none" stroke-width="8" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke="#243449"/>${arcs}
        <circle cx="50" cy="50" r="36" stroke="#d4ab664f" stroke-width=".8" stroke-dasharray=".8 4.85"/>
      </svg><div>${money(gross)}<small>${t('survivalResults.earned')}</small></div>
    </div>
    ${items.length?`<ul>${legend}</ul>`:'<p>'+t('survivalResults.collectCoins')+'</p>'}
  </div>`
}

function oaths(unlocked,save){
  if(unlocked.length){
    const badges=unlocked.map(o=>`<span title="${esc(forgeName(o.goal))} · ${gold('+'+formatNumber(o.coins))}">${icon(o.icon)}${forgeName(o.name)}</span>`).join('')
    return `<div class="svHonors"><small>${t('survivalResults.newOaths')} · ${unlocked.length}</small><div>${badges}</div></div>`
  }
  const next=OATHS.find(o=>(save.records[o.key]||0)<o.value)
  if(!next)return `<div class="svHonors">${icon('elite')} ${t('survivalResults.allOaths')}</div>`
  return `<div class="svHonors"><small>${t('survivalResults.nextOath')}</small>
    <div>${icon(next.icon)}${forgeName(next.name)} · ${money(next.coins)}</div><p>${forgeName(next.goal)}</p></div>`
}

export function rewards(run,save){
  if(run.practice)return `<aside class="svEarnings svTraining">
    ${icon(run.hero.startWeapon)}<h3>${t('survivalResults.practiceComplete')}</h3>
    <p>${t('survivalResults.practiceUnchanged')}</p>
    ${save.owned.includes(run.hero.id)?'':`<p>${t('survivalResults.unlock',{hero:heroText(run.hero.name)})}</p>`}
  </aside>`
  const {gross,receipt,items}=coinLedger(run)
  const banked=receipt.total??receipt.net+receipt.bonus
  return `<aside class="svEarnings">
    <h3>${t('survivalResults.breakdown')}</h3>
    ${ring(gross,items)}
    <div class="svLedger">
      ${run.spent?`<div>${t('survivalResults.chests')} <b>−${formatNumber(run.spent)}</b></div>`:''}
      ${receipt.penalty?`<div>${t('survivalResults.retreat')} <b>−${formatNumber(receipt.penalty)}</b></div>`:''}
      <div class="svDeposit">${t('survivalResults.banked')} ${money(banked)}</div>
      <div>${t('survivalResults.balance')} ${money(save.coins)}</div>
    </div>
    ${oaths(receipt.oaths,save)}
  </aside>`
}
