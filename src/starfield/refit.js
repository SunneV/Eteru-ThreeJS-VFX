import {quote} from './campaign.js'
import {generators,levels,outfit,weapons} from './catalog.js'
import {button,tool,icon,cost,label,shipName,gunArc,gunName,gunRange,effectLink,number} from './instruments.js'

function order(save,category,key){
  const price=quote(save,category,key)
  const installed=category==='core'&&save.core===key
  if(installed||price===null)return `<span class="sf-badge">${icon('check')}${label(installed?'installed':'max')}</span>`
  const off=price>save.credits
  const restore=category==='arm'&&save.fitted[key]===1
  const text=price?label('buy')+cost(price):label(restore?'restore':'fit')
  return button(category,text,{value:key,off,hint:off?label('missing',{n:price-save.credits}):'',style:'sf-buy'})
}

const tile=(name,detail,action,active=false)=>`<article class="sf-option ${active?'is-fitted':''}">
  <div class="sf-row"><h3>${name}</h3>${action}</div>${detail}</article>`

function cores(save){
  return Object.entries(generators).map(([key,{capacity,output,cycle}])=>{
    const description=`<p>${label('capacity')} <b>${capacity}</b> · ${label('output')} <b>+${output}/s</b> ·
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

function comparison(battery,active){
  const data=[['shield',battery.shield],['hull',battery.hull],['energy',battery.energy],
    ['cycle',battery.delay+' s'],['angle',gunArc(battery)],['range',gunRange(battery)]]
  return `<div class="sf-comparison ${active?'is-live':''}">
    <div><b>${label(battery.price?'advanced':'stock')}</b>${effectLink(battery.fx)}</div>
    ${data.map(([key,value])=>`<span><small>${label(key)}</small>${value}</span>`).join('')}</div>`
}

function batteries(save,model,bank){
  const keys=model.arms,selected=keys.includes(bank)?bank:keys[0]
  const nav=keys.map(key=>button('bank',icon(key)+gunName(weapons[key][0]),{value:key,pressed:selected===key})).join('')
  const detail=weapons[selected].map((gun,i)=>comparison(gun,save.fitted[selected]===i)).join('')
  return `<nav class="sf-banks">${nav}</nav>`+
    tile(icon(selected)+gunName(weapons[selected][0]),detail,order(save,'arm',selected))
}

export function armory({save,tab,bank}){
  const model=outfit(save)
  const nav=['arm','core','tech'].map(key=>button('tab',label(key),{value:key,pressed:tab===key})).join('')
  const contents=tab==='arm'?batteries(save,model,bank):tab==='tech'?upgrades(save):cores(save)
  return `<div class="sf-yard sf-refit">
    <section class="sf-showcase">
      <div class="sf-heading"><small>${label('equipped')}</small><h1>${shipName(save.ship)}</h1></div>
      <div class="sf-window" data-orbit></div>
      <div class="sf-orbit">${tool('reset')}<span>${label('cores.'+save.core)} · ${model.capacity} · +${number(model.output)}/s</span></div>
    </section>
    <aside class="sf-panel sf-shop"><nav>${nav}</nav><p>${label(tab==='core'?'generatorInfo':tab+'Info')}</p>
      <div class="sf-offers">${contents}</div>
      <div class="sf-actions">${button('view',label('toMap')+icon('next'),{value:'map',style:'sf-primary'})}</div>
    </aside>
  </div>`
}
