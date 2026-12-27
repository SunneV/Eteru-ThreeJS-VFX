import {trackedContact} from './approach.js'
import {button,gunArc,gunName,gunRange,icon,label,message,pressed,readout,shipName,tool} from './instruments.js'
import {chargeOf,percentOf,shieldColors} from './shieldStyle.js'
import {scanIssue} from './commands.js'
import {distance,facing} from './tactics.js'
import {clockRate,combatRate} from './voyage.js'

export const scopeCanvas=(plan='battle')=>`<canvas class="sf-scheme" data-plan="${plan}" width="460" height="460" aria-label="${label('firePlan')}"></canvas>`

export function tacticalPanel(){
  return `<section class="sf-telemetry">
    <small class="sf-station">${label('target')}</small>
    <div class="sf-row sf-target"><span>${icon('scan')}<strong></strong></span>
      <b></b>${tool('next','nextTarget','nextTarget')}</div>
    <div class="sf-search">
      ${button('nextTarget',icon('scan')+'<strong>'+label('selectTarget')+'</strong><kbd>Tab</kbd>',{style:'sf-acquire'})}
    </div>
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
  const contact=trackedContact(battle)
  const range=contact?distance(battle.units[0],contact).toFixed(1)+' km':''
  readout(el,range)
}

export function updatePanel(root,state){
  const {battle,bankSlot}=state
  const panel=root.querySelector('.sf-telemetry')
  const hero=battle.units[0],foe=trackedContact(battle)
  panel.classList.toggle('is-searching',!foe)
  if(!foe){
    panel.querySelector('[data-sf=scan]').disabled=true
    readout(panel.querySelector('.sf-target strong'),'')
    readout(panel.querySelector('.sf-target b'),'')
    if(panel.dataset.key){
      panel.dataset.key=''
      panel.querySelector('.sf-log').replaceChildren()
    }
    return
  }
  const intel=foe.scanned>0,rate=clockRate(state)
  const issue=scanIssue(hero,foe),side=facing(foe,hero)
  const palette=shieldColors(foe)
  if(panel.dataset.field!==String(foe.spec.fieldId)){
    panel.dataset.field=String(foe.spec.fieldId)
    panel.style.setProperty('--field',palette.hue)
    panel.style.setProperty('--field-light',palette.pearl)
  }
  const name=shipName(foe.key)
  readout(panel.querySelector('.sf-target strong'),name)
  updateRange(panel.querySelector('.sf-target b'),battle)
  readout(panel.querySelector('.sf-sensor small'),message('sector',{n:side+1}))
  const bar=(query,key,value)=>{
    const meter=panel.querySelector(query)
    meter.hidden=value===null
    if(meter.hidden)return
    const percent=key==='shield'?percentOf(value):Math.ceil(value*100)
    meter.title=message(key)+' · '+percent+'%'
    readout(meter.querySelector('b'),percent+'%')
    meter.style.setProperty('--level',Math.min(100,percent)+'%')
  }
  bar('[data-face]','shield',chargeOf(foe,side))
  bar('[data-hitpoints]','hull',intel?foe.hp/foe.spec.hp:null)
  const scan=panel.querySelector('[data-sf=scan]')
  scan.disabled=!!issue
  scan.classList.toggle('can-scan',!issue)
  scan.title=message(issue==='scanBlocked'?'scanLost':issue||'scanHint',{time:Math.ceil(11/rate)})
  scan.setAttribute('aria-label',scan.title)
  readout(scan.querySelector('span'),intel?Math.ceil(foe.scanned/rate)+' s':message('scan'))
  const contactKey=intel?foe.key:''
  if(panel.dataset.key!==contactKey){
    panel.dataset.key=contactKey
    panel.querySelector('.sf-log').innerHTML=intel?foe.spec.loadout.map((gun,i)=>
      button('selectGun',icon(gun.key)+gunArc(gun),{value:i,pressed:i===bankSlot,
        hint:gunName(gun)+' · '+gunRange(gun)+' km'})).join(''):''
  }
  panel.querySelectorAll('[data-sf=selectGun]').forEach((el,i)=>pressed(el,i===bankSlot))
}
