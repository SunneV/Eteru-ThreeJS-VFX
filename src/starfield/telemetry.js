import {button,gunArc,gunName,gunRange,icon,label,message,shipName,tool} from './instruments.js'
import {scanIssue} from './commands.js'
import {distance,facing} from './tactics.js'
import {clockRate,combatRate} from './voyage.js'

export const scopeCanvas=(plan='battle')=>`<canvas class="sf-scheme" data-plan="${plan}" width="460" height="460" aria-label="${label('firePlan')}"></canvas>`

export function tacticalPanel(){
  return `<section class="sf-telemetry">
    <div class="sf-row sf-target"><span>${icon('scan')}<strong></strong></span>
      <b></b>${tool('next','nextTarget','nextTarget')}</div>
    <div class="sf-track">
      ${scopeCanvas()}
      <div class="sf-sensor">
        <small></small>
        <div class="sf-bar" data-face><b></b><i></i></div>
        <div class="sf-bar" data-hitpoints><b></b><i></i></div>
        ${button('scan','<kbd>R</kbd><span>'+label('scan')+'</span>',{hint:label('scanHint',{time:11/combatRate})})}
      </div>
    </div>
    <div class="sf-log"></div></section>`
}

export function updateRange(el,battle){
  const range=distance(battle.units[0],battle.units[battle.target]).toFixed(1)+' km'
  if(el.textContent!==range)el.textContent=range
}

export function updatePanel(root,state){
  const {battle,bankSlot}=state
  const panel=root.querySelector('.sf-telemetry')
  const hero=battle.units[0],foe=battle.units[battle.target]
  const intel=foe.scanned>0,rate=clockRate(state)
  const issue=scanIssue(hero,foe),side=facing(foe,hero)
  const points=foe.shields?foe.sectors[side]:0
  const name=shipName(foe.key)
  panel.querySelector('.sf-target strong').textContent=name
  updateRange(panel.querySelector('.sf-target b'),battle)
  panel.querySelector('.sf-sensor small').textContent=message('sector',{n:side+1})
  const bar=(query,key,value)=>{
    const meter=panel.querySelector(query)
    meter.hidden=value===null
    if(meter.hidden)return
    const percent=Math.ceil(value*100)
    meter.title=message(key)+' · '+percent+'%'
    meter.querySelector('b').textContent=percent+'%'
    meter.style.setProperty('--level',Math.min(100,percent)+'%')
  }
  bar('[data-face]','shield',points/foe.spec.shield)
  bar('[data-hitpoints]','hull',intel?foe.hp/foe.spec.hp:null)
  const scan=panel.querySelector('[data-sf=scan]')
  scan.disabled=!!issue
  scan.classList.toggle('can-scan',!issue)
  scan.title=message(issue==='scanBlocked'?'scanLost':issue||'scanHint',{time:Math.ceil(11/rate)})
  scan.setAttribute('aria-label',scan.title)
  scan.querySelector('span').textContent=intel?Math.ceil(foe.scanned/rate)+' s':message('scan')
  const readout=intel?foe.key:''
  if(panel.dataset.key!==readout){
    panel.dataset.key=readout
    panel.querySelector('.sf-log').innerHTML=intel?foe.spec.loadout.map((gun,i)=>
      button('selectGun',icon(gun.key)+gunArc(gun),{value:i,pressed:i===bankSlot,
        hint:gunName(gun)+' · '+gunRange(gun)+' km'})).join(''):''
  }
  panel.querySelectorAll('[data-sf=selectGun]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===bankSlot)))
}
