import {creditStatus,fittings} from './fittings.js'
import {readiness} from './readiness.js'
import {stations,duty,milestones} from './crew.js'
import {combatRate} from './voyage.js'
import {scopeCanvas} from './telemetry.js'
import {quote} from './campaign.js'
import {canMount,generators,levels,outfit,shipFor,systems,weapons} from './catalog.js'
import {calibrationSteps,overhaul} from './shipyard.js'
import {button,tool,icon,cost,label,shipName,gunArc,gunName,gunRange,effectLink,number} from './instruments.js'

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

function cores(save){
  return Object.entries(generators).map(([key,{cycle}])=>{
    const candidate=outfit({...save,core:key})
    const description=`<p>${label('capacity')} <b>${candidate.capacity}</b> · ${label('net')} <b>+${number(combatRate*candidate.output)}/s</b> ·
      ${label('cycle')} <b>×${cycle}</b></p>`
    return tile(icon('core')+label('cores.'+key),description,order(save,'core',key),save.core===key)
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

function comparison(save,ship,slot,gun,rank,sample){
  const mount=ship.slots[slot]
  const battery=ship.loadout.find(g=>g.slot===slot)
  const active=battery?.key===gun.key&&Number(!!battery.price)===rank
  const area=gunArc(mount)
  const price=rank?quote(save,'arm',gun.key):0
  const action=button('install',price?label('buy')+cost(price):label(active?'installed':'fit'),{
    value:gun.key+'/'+rank,style:'sf-buy',off:active||price>save.credits,
    hint:price>save.credits?label('missing',{n:price-save.credits}):''})
  const data=[['shield',gun.shield],['hull',gun.hull],['energy',gun.energy],
    ['cycle',number(gun.delay*ship.cycle/combatRate)+' s'],['angle',area],['range',gunRange(gun)+' km']]
  return `<div class="sf-comparison ${active?'is-live':''}">
    <div>${button('demo',icon('play')+label(rank?'advanced':'stock'),{value:rank,pressed:sample===rank,hint:label('salvoTest')+' · '+label(rank?'advanced':'stock')})}${effectLink(gun.fx)}</div>
    ${data.map(([key,value])=>`<span><small>${label(key)}</small>${value}</span>`).join('')}${action}</div>`
}

function selection(model,rack,bank){
  const keys=Object.keys(weapons).filter(key=>canMount(model.key,rack,key))
  return keys.includes(bank)?bank:model.slots[rack].weapon||keys[0]
}

function preview(model,rack,bank,sample){
  const selected=selection(model,rack,bank)
  const gun=weapons[selected][sample]
  return `<div class="sf-firing-range">
    <div><small>${icon('play')}${label('salvoTest')}</small><b>${gunName(gun)} ${sample?'II':'I'}</b><small>#${gun.fx}</small></div>
    <div aria-label="${gunName(gun)}" role="img" data-range-sample data-weapon="${selected}" data-grade="${sample}" data-defense="${model.fieldId}"></div>
  </div>`
}
function matches(model,selected,rack){
  const sockets=model.slots.filter(item=>canMount(model.key,item.slot,selected))
  const links=sockets.map(({slot})=>button('assign','<kbd>'+(slot+1)+'</kbd>',{value:slot+'/'+selected,
    pressed:slot===rack,hint:label('slot',{n:slot+1})+' · '+gunArc(model.slots[slot])})).join('')
  return '<div class="sf-compatible"><small>'+label('match')+'</small>'+links+'</div>'
}

function batteries(save,model,bank,rack,sample){
  const point=model.slots[rack],selected=selection(model,rack,bank)
  const nav=Object.keys(weapons).map(key=>{
    const compatible=model.slots.filter(s=>canMount(model.key,s.slot,key))
    const fits=compatible.some(s=>s.slot===rack)
    const value=fits?key:compatible[0]?.slot+'/'+key
    const hint=compatible.length?label('match')+' · '+compatible.map(s=>s.slot+1).join(', '):label('choose')
    return button(fits?'bank':'assign',icon(key)+gunName(weapons[key][0])+
      (fits?'':'<small>'+(compatible.length?'→ '+(compatible[0].slot+1):icon('lock'))+'</small>'),
      {value,pressed:selected===key,off:!compatible.length,hint})
  }).join('')
  const detail=weapons[selected].map((gun,i)=>comparison(save,model,rack,gun,i,sample)).join('')
  const empty=button('install',label('unmount'),{value:'/0',off:!point.weapon,style:'sf-buy'})
  const current=model.loadout.find(g=>g.slot===rack)
  const name=current?gunName(current)+(current.price?' II':''):label('empty')
  return `<div class="sf-row"><h3>${label('slot',{n:rack+1})} · ${name}</h3>${empty}</div>
    <nav class="sf-banks">${nav}</nav>${matches(model,selected,rack)}<div class="sf-pair">${detail}</div>`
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
  return `<div class="sf-outlay">${values.map(([k,v])=>'<span>'+label(k)+'<b>'+v+'</b></span>').join('')}</div>
    <small class="${notes!=='generatorLoad'?'sf-warning':''}">${label(notes)}</small>`
}

export function armory({save,tab,bank,rack,sample=0}){
  const model=outfit(save)
  const tabs=['arm','core','tech','support','crew'].map(key=>button('tab',label(key),{value:key,pressed:tab===key})).join('')
  const contents=tab==='arm'?batteries(save,model,bank,rack,sample):tab==='tech'?upgrades(save)+creditStatus(save):
    tab==='support'?fittings(save):
    tab==='crew'?dutyList(save,model):cores(save)
  const seats=model.slots.map(({slot,weapon})=>button('rack','<kbd>'+(slot+1)+'</kbd>'+
    (weapon?icon(weapon):'<span>—</span>'),{value:slot,pressed:tab==='arm'&&slot===rack,
      hint:label('slot',{n:slot+1})+' · '+(weapon?gunName(weapons[weapon][0]):label('empty'))})).join('')
  return `<div class="sf-yard sf-refit" data-shop="${tab}">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${label('equipped')}</small><h1>${shipName(save.ship)}</h1>
        <div class="sf-refit-rating">${icon('powerGraph')}${label('rating')} <b>${readiness(model)}</b></div></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-rig">${scopeCanvas('yard')}<nav>${seats}${button('edit',icon('core'),{hint:label('core'),value:-2,pressed:tab==='core'})}</nav></div>
      ${tab==='arm'?preview(model,rack,bank,sample):''}
      <div class="sf-orbit">${tool('reset')}<span>${label('cores.'+save.core)} · ${model.capacity} · +${number(model.output*combatRate)}/s</span></div>
    </section>
    <aside class="sf-panel sf-shop"><nav>${tabs}</nav>
      <p>${label(tab==='core'?'generatorInfo':tab==='arm'?'rackHint':tab+'Info')}</p>
      <div class="sf-offers">${contents}</div>
      <div class="sf-actions">${tab==='arm'||tab==='core'?load(model):''}
        ${button('proceed','<kbd>'+label('spaceKey')+'</kbd>'+label('undock')+icon('next'),{off:!model.loadout.length,style:'sf-primary'})}</div>
    </aside>
  </div>`
}
