import {stations,duty,milestones} from './crew.js'
import {combatRate} from './voyage.js'
import {scopeCanvas} from './telemetry.js'
import {quote} from './campaign.js'
import {canMount,generators,levels,outfit,weapons} from './catalog.js'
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
  return Object.entries(levels).map(([key,steps])=>{
    const count=save.tech[key]
    const meter=steps.map((_,i)=>`<i class="${i<count?'filled':''}"></i>`).join('')
    const description=`<p>${label(key+'Info')}</p><div class="sf-steps">${meter}</div>`
    return tile(label(key)+' · '+label('level',{n:count}),description,order(save,'tech',key))
  }).join('')
}

function comparison(save,ship,slot,gun,rank){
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
    <div><b>${label(rank?'advanced':'stock')}</b>${effectLink(gun.fx)}</div>
    ${data.map(([key,value])=>`<span><small>${label(key)}</small>${value}</span>`).join('')}${action}</div>`
}

function batteries(save,model,bank,rack){
  const keys=Object.keys(weapons).filter(key=>canMount(model.key,rack,key))
  const point=model.slots[rack],selected=keys.includes(bank)?bank:point.weapon||keys[0]
  const nav=keys.map(key=>button('bank',icon(key)+gunName(weapons[key][0]),{value:key,pressed:selected===key})).join('')
  const detail=weapons[selected].map((gun,i)=>comparison(save,model,rack,gun,i)).join('')
  const empty=button('install',label('unmount'),{value:'/0',off:!point.weapon,style:'sf-buy'})
  const current=model.loadout.find(g=>g.slot===rack)
  const name=current?gunName(current)+(current.price?' II':''):label('empty')
  return `<div class="sf-row"><h3>${label('slot',{n:rack+1})} · ${name}</h3>${empty}</div>
    <nav class="sf-banks">${nav}</nav><div class="sf-pair">${detail}</div>`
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

export function armory({save,tab,bank,rack}){
  const model=outfit(save)
  const tabs=['arm','core','tech','crew'].map(key=>button('tab',label(key),{value:key,pressed:tab===key})).join('')
  const contents=tab==='arm'?batteries(save,model,bank,rack):tab==='tech'?upgrades(save):
    tab==='crew'?dutyList(save,model):cores(save)
  const seats=model.slots.map(({slot,weapon})=>button('rack','<kbd>'+(slot+1)+'</kbd>'+
    (weapon?icon(weapon):'<span>—</span>'),{value:slot,pressed:tab==='arm'&&slot===rack,
      hint:label('slot',{n:slot+1})+' · '+(weapon?gunName(weapons[weapon][0]):label('empty'))})).join('')
  return `<div class="sf-yard sf-refit">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${label('equipped')}</small><h1>${shipName(save.ship)}</h1></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-rig">${scopeCanvas('yard')}<nav>${seats}${button('edit',icon('core'),{hint:label('core'),value:-2,pressed:tab==='core'})}</nav></div>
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
