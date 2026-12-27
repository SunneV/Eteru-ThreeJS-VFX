import {trackedContact} from './approach.js'
import {button,gunArc,gunName,gunRange,icon,label,message,pressed,readout,shipName,tool} from './instruments.js'
import {chargeOf,percentOf,shieldColors} from './shieldStyle.js'
import {scanIssue} from './commands.js'
import {distance,facing} from './tactics.js'
import {clockRate,combatRate} from './voyage.js'

export const scopeCanvas=(plan='battle')=>`<canvas class="sf-scheme" data-plan="${plan}" width="460" height="460" aria-label="${label('firePlan')}"></canvas>`

export function shipScope(contact){
  const scan=contact?`<div class="sf-scan-command">
    <small></small><div class="sf-log"></div>
    ${button('cycleGun','',{style:'sf-cycle-gun',hint:label('selectGun')})}
    ${button('scan','<kbd>R</kbd><span>'+label('scan')+'</span>',{hint:label('scanHint',{time:11/combatRate})})}
  </div>`:''
  return `<div class="sf-profile">
    <div class="${contact?'sf-track':'sf-deck'}" title="${label(contact?'target':'selectGun')}">
      ${scopeCanvas(contact?'target':'deck')}
    </div>
    <div class="sf-sensor">
      <div class="sf-bar" data-face>${icon('shield')}<i></i><b></b></div>
      <div class="sf-bar" data-hitpoints>${icon('hull')}<i></i><b></b></div>
      ${scan}
    </div>
  </div>`
}

function vitals(panel,unit,side){
  const palette=shieldColors(unit)
  if(panel.dataset.field!==String(unit.spec.fieldId)){
    panel.dataset.field=String(unit.spec.fieldId)
    panel.style.setProperty('--field',palette.hue)
    panel.style.setProperty('--field-light',palette.pearl)
  }
  function bar(query,key,value){
    const meter=panel.querySelector(query)
    const percent=percentOf(value)
    const name=message(key)+(key==='shield'&&side>=0?' · '+message('sector',{n:side+1}):'')
    const text=name+' · '+percent+'%'
    if(meter.title===text)return
    meter.title=text
    meter.setAttribute('aria-label',text)
    readout(meter.querySelector('b'),percent+'%')
    meter.style.setProperty('--level',Math.min(100,percent)+'%')
    meter.classList.toggle('is-down',percent===0)
  }
  const cover=side>=0?chargeOf(unit,side):unit.sectors.reduce((s,_,i)=>s+chargeOf(unit,i),0)/6
  bar('[data-face]','shield',cover)
  bar('[data-hitpoints]','hull',unit.hp/unit.spec.hp)
}

export function tacticalPanel(){
  return `<section class="sf-telemetry">
    <small class="sf-station">${label('target')}<span></span></small>
    <div class="sf-row sf-target"><span>${icon('scan')}<strong></strong></span>
      <b></b>${tool('next','nextTarget','nextTarget')}</div>
    <div class="sf-search">
      ${button('nextTarget',icon('scan')+'<strong>'+label('selectTarget')+'</strong><kbd>Tab</kbd>',{style:'sf-acquire'})}
    </div>
    ${shipScope(true)}
  </section>`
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
  vitals(root.querySelector('.sf-fire'),hero,foe?facing(hero,foe):-1)
  panel.classList.toggle('is-searching',!foe)
  if(!foe){
    panel.querySelector('[data-sf=scan]').disabled=true
    readout(panel.querySelector('.sf-target strong'),'')
    readout(panel.querySelector('.sf-target b'),'')
    readout(panel.querySelector('.sf-station span'),'')
    if(panel.dataset.key){
      panel.dataset.key=''
      delete panel.dataset.contact
      panel.querySelector('.sf-log').replaceChildren()
    }
    return
  }
  const intel=foe.scanned>0,rate=clockRate(state)
  const issue=scanIssue(hero,foe),side=facing(foe,hero)
  vitals(panel,foe,side)
  const name=shipName(foe.key)
  const title=panel.querySelector('.sf-target strong')
  if(title.textContent!==name){
    const role=message('roles.'+foe.spec.role)
    title.title=name+' · '+role
    readout(panel.querySelector('.sf-station span'),role)
    readout(title,name)
  }
  updateRange(panel.querySelector('.sf-target b'),battle)
  readout(panel.querySelector('.sf-sensor small'),message('sector',{n:side+1}))
  const scan=panel.querySelector('[data-sf=scan]')
  scan.disabled=!!issue
  scan.classList.toggle('can-scan',!issue)
  scan.title=message(issue==='scanBlocked'?'scanLost':issue||'scanHint',{time:Math.ceil(11/rate)})
  scan.setAttribute('aria-label',scan.title)
  readout(scan.querySelector('span'),intel?Math.ceil(foe.scanned/rate)+' s':message('scan'))
  const contactKey=intel?foe.key:''
  const id=intel?String(foe.id):''
  if(panel.dataset.key!==contactKey||panel.dataset.contact!==id){
    panel.dataset.contact=id
    panel.dataset.key=contactKey
    panel.querySelector('.sf-log').innerHTML=intel?foe.spec.loadout.map((gun,i)=>
      button('selectGun',icon(gun.key)+'<span>'+gunArc(gun).replaceAll(' ','')+'</span>',{value:i,pressed:i===bankSlot,
        hint:gunName(gun)+' · '+gunArc(gun)+' · '+gunRange(gun)+' km'})).join(''):''
  }
  panel.querySelectorAll('[data-sf=selectGun]').forEach((el,i)=>pressed(el,i===bankSlot))
  if(intel){
    const cycle=panel.querySelector('[data-sf=cycleGun]')
    const gun=foe.spec.loadout[bankSlot]??foe.spec.loadout[0]
    const key=id+'/'+foe.key+'/'+gun.id
    if(cycle.dataset.value!==key){
      cycle.dataset.value=key
      cycle.innerHTML=icon(gun.key)+'<b>'+gun.arc+'°</b>'+icon('next')
      cycle.setAttribute('aria-label',message('selectGun')+' · '+message('guns.'+gun.key)+' · '+gunArc(gun))
    }
    cycle.style.setProperty('--remaining',foe.scanned/11*100+'%')
  }
}
