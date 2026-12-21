import {renderIcon as icon} from './icons.js'
import {money} from './markup.js'
import {OATHS} from './forge.js'
import {payout} from './storage.js'

export function coinLedger(run){
  const receipt=run.receipt??{...payout(run),bonus:0,oaths:[]}
  const gross=receipt.balance+run.spent+receipt.bonus
  const items=[
    ['Waves',run.waveBonus,'#5edbc9'],['Streaks',run.comboBonus,'#6dadff'],
    ['Trophies',run.trophyBonus,'#bf9aff'],['Victory',run.victoryBonus,'#ff8b79'],
    ['Oaths',receipt.bonus,'#ffb25d']
  ]
  const loot=gross-items.reduce((sum,[,v])=>sum+v,0)
  items.unshift(['Loot',loot,'#ffe091'])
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
      stroke-dasharray="${span-gap} 100" stroke-dashoffset="${offset}"><title>${name} · ${value}</title></circle>`
  }).join('')
  const legend=items.map(([name,value,color])=>
    `<li><i style="background:${color}"></i>${name}<b>${value.toLocaleString('en-US')}</b></li>`).join('')
  return `<div class="svSources">
    <div class="svGoldRing">
      <svg viewBox="0 0 100 100" fill="none" stroke-width="8" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke="#243449"/>${arcs}
        <circle cx="50" cy="50" r="36" stroke="#d4ab664f" stroke-width=".8" stroke-dasharray=".8 4.85"/>
      </svg><div>${money(gross)}<small>Earned</small></div>
    </div>
    ${items.length?`<ul>${legend}</ul>`:'<p>Collect gold from fallen enemies.</p>'}
  </div>`
}

function oaths(unlocked,save){
  if(unlocked.length){
    const badges=unlocked.map(o=>`<span title="${o.goal} · +${o.coins} gold">${icon(o.icon)}${o.name}</span>`).join('')
    return `<div class="svHonors"><small>New oaths · ${unlocked.length}</small><div>${badges}</div></div>`
  }
  const next=OATHS.find(o=>(save.records[o.key]||0)<o.value)
  if(!next)return `<div class="svHonors">${icon('elite')} All oaths fulfilled</div>`
  return `<div class="svHonors"><small>Next oath</small>
    <div>${icon(next.icon)}${next.name} · ${money(next.coins)}</div><p>${next.goal}</p></div>`
}

export function rewards(run,save){
  if(run.practice)return `<aside class="svEarnings svTraining">
    ${icon(run.hero.startWeapon)}<h3>Practice complete</h3>
    <p>Progress unchanged. No gold earned or spent.</p>
    ${save.owned.includes(run.hero.id)?'':`<p>Unlock ${run.hero.name} in the Forge to keep your rewards.</p>`}
  </aside>`
  const {gross,receipt,items}=coinLedger(run)
  const banked=receipt.total??receipt.net+receipt.bonus
  return `<aside class="svEarnings">
    <h3>Gold breakdown</h3>
    ${ring(gross,items)}
    <div class="svLedger">
      ${run.spent?`<div>Chests <b>−${run.spent}</b></div>`:''}
      ${receipt.penalty?`<div>Early exit <b>−${receipt.penalty}</b></div>`:''}
      <div class="svDeposit">Banked ${money(banked)}</div>
      <div>Balance ${money(save.coins)}</div>
    </div>
    ${oaths(receipt.oaths,save)}
  </aside>`
}
