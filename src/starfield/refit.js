import {creditStatus,fittings} from './fittings.js'
import {readiness} from './readiness.js'
import {stations,duty,milestones} from './crew.js'
import {combatRate} from './voyage.js'
import {scopeCanvas} from './telemetry.js'
import {quote} from './campaign.js'
import {generators,launchIssue,levels,outfit,shipFor,systems} from './catalog.js'
import {arsenal} from './arsenal.js'
import {batteries,defenses,preview} from './arsenalPanel.js'
import {calibrationSteps,overhaul} from './shipyard.js'
import {button,tool,icon,cost,label,shipName,gunName,number} from './instruments.js'

function order(save,category,key){
  const price=quote(save,category,key)
  const installed=category==='core'&&save.core===key
  if(installed||price===null)return `<span class="sf-badge">${icon('check')}${label(installed?'installed':'max')}</span>`
  const off=price>save.credits
  const text=price?label('buy')+cost(price):label('fit')
  return button(category,text,{value:key,off,hint:off?label('missing',{n:price-save.credits}):'',style:'sf-buy'})
}

const tile=(name,detail,action,active=false)=>`<article class="sf-option ${active?'is-fitted':''}">
  <div class="sf-row"><h3>${name}</h3>${action}</div>${detail}</article>`

function coreWarning(model){
  const blocked=model.loadout.filter(gun=>gun.energy>model.capacity)
  if(!blocked.length)return ''
  const list=blocked.map(gun=>gunName(gun)+' '+gun.energy+' / '+model.capacity).join(', ')
  return '<small class="sf-warning">'+label('weakCore')+' · '+list+'</small>'
}

function cores(save){
  return Object.entries(generators).map(([key,{cycle}])=>{
    const candidate=outfit({...save,core:key})
    const description=`<p>${label('capacity')} <b>${candidate.capacity}</b> · ${label('net')} <b>+${number(combatRate*candidate.output)}/s</b> ·
      ${label('cycle')} <b>×${cycle}</b></p>`
    return tile(icon('core')+label('cores.'+key),description+coreWarning(candidate),order(save,'core',key),save.core===key)
  }).join('')
}

function upgrades(save){
  const options=Object.entries(levels)
  if(save.cleared===systems.length&&overhaul(shipFor(save.ship),save).complete){
    options.push(['calibration',calibrationSteps])
  }
  return options.map(([key,steps])=>{
    const veteran=key==='calibration'
    const count=veteran?save.calibration:save.tech[key]
    const meter=steps.map((_,i)=>`<i class="${i<count?'filled':''}"></i>`).join('')
    const description=`<p>${label(key+'Info')}</p><div class="sf-steps">${meter}</div>`
    return tile(label(key)+' · '+label('level',{n:count}),description,order(save,veteran?key:'tech',key),veteran)
  }).join('')
}

export function dutyList(save,model){
  const info={helm:'helmInfo',gunnery:'gunneryInfo',reactor:'reactorInfo',shields:'shieldsInfo',repair:'crewRepairInfo'}
  const perk=key=>'+'+number(100*(model.training[key]-1))+'%'
  const extra=['reflect','surge'].map(key=>label(key)+' '+number(model.training[key]*100)+'%')
  return stations.map(key=>{
    const {level,xp,next,progress}=duty(save.crew,key)
    const suffix=next?xp+' / '+next+' '+label('xp'):label('max')
    return `<div class="sf-duty">
      <div class="sf-row"><strong>${label(key==='shields'?'shield':key)}</strong>
        <span>${label('level',{n:level})} / ${milestones.length}</span></div>
      <div class="sf-row"><small>${label(info[key])} ${perk(key)}</small><b>${suffix}</b></div>
      <div class="sf-training"><i style="width:${progress*100}%"></i></div>
      ${key==='shields'?'<small>'+extra.join(' · ')+'</small>':''}</div>`
  }).join('')
}

function load(model){
  const energy=model.loadout.reduce((sum,g)=>sum+g.energy,0)
  const values=[['volley',energy+' / '+model.capacity],['load',number(model.idle*combatRate)+'/s'],
    ['net','+'+number(model.output*combatRate)+'/s']]
  const notes=energy>model.capacity?'noCharge':!energy?'needGun':'generatorLoad'
  const notice=coreWarning(model)||'<small class="'+(notes!=='generatorLoad'?'sf-warning':'')+'">'+label(notes)+'</small>'
  return `<div class="sf-outlay">${values.map(([k,v])=>'<span>'+label(k)+'<b>'+v+'</b></span>').join('')}</div>${notice}`
}

export function armory({save,tab,bank,rack,sample,fieldPreview}){
  const model=outfit(save)
  const issue=launchIssue(model)
  // Start on the installed mark. An explicit demo can always override it.
  const current=model.loadout.find(gun=>gun.slot===rack)
  sample??=current&&(!bank||bank===current.model)?current.grade:0
  const field=tab==='field'?fieldPreview||save.fieldType:null
  const titles={arm:'armClass',field:'fieldClass'}
  const tabs=['arm','field','core','tech','support','crew']
    .map(key=>button('tab',label(titles[key]??key),{value:key,pressed:tab===key})).join('')
  const contents=tab==='arm'?batteries(save,model,bank,rack,sample):tab==='tech'?upgrades(save)+creditStatus(save):
    field?defenses(save,model,field):tab==='support'?fittings(save):
    tab==='crew'?dutyList(save,model):cores(save)
  const seats=model.slots.map(({slot,weapon,size})=>button('rack','<kbd>'+(slot+1)+'<span> · '+size+'</span></kbd>'+
    (weapon?icon(weapon):'<span>—</span>'),{value:slot,pressed:tab==='arm'&&slot===rack,
      hint:label('slot',{n:slot+1})+' · '+(weapon?gunName(arsenal[weapon][0]):label('empty'))})).join('')
  return `<div class="sf-yard sf-refit" data-shop="${tab}">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${label('equipped')}</small><h1>${shipName(save.ship)}</h1>
        <div class="sf-refit-rating">${icon('powerGraph')}${label('rating')} <b>${readiness(model)}</b></div></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-rig">${scopeCanvas('yard')}<nav>${seats}${button('edit',icon('core'),{hint:label('core'),value:-2,pressed:tab==='core'})}</nav></div>
      ${tab==='arm'||field?preview(model,rack,bank,sample,field):''}
      <div class="sf-orbit">${tool('reset')}<span>${label('cores.'+save.core)} · ${model.capacity} · +${number(model.output*combatRate)}/s</span></div>
    </section>
    <aside class="sf-panel sf-shop"><nav>${tabs}</nav>
      <div class="sf-shop-body"><p>${label(tab==='core'?'generatorInfo':tab==='arm'?'rackHint':field?'fieldPicker':tab+'Info')}</p>
      <div class="sf-offers">${contents}</div>
      <div class="sf-actions">${tab==='arm'||tab==='core'?load(model):''}</div>
      </div>
      ${button('proceed','<kbd>'+label('spaceKey')+'</kbd>'+label(issue||'undock')+icon('next'),{off:!!issue,style:'sf-primary'})}
    </aside>
  </div>`
}
