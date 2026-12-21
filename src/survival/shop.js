import {HEROES,WEAPONS} from './data.js'
import {FORGE,OATHS,RELICS,departments,rankEffect} from './forge.js'
import {renderIcon as icon} from './icons.js'
import {button,caption,money,stat,unlock} from './markup.js'
import {SPELLS,DISCOVERY_CHANCE} from './spellbook.js'
import {quote} from './storage.js'

const palette={offense:'#ff9969',defense:'#61deec',utility:'#b2a1ff',oaths:'#ffe08c'}
const rankDots=(rank,n)=>'<div class="svRanks" aria-hidden="true">'+'<i class="full"></i>'.repeat(rank)+'<i></i>'.repeat(n-rank)+'</div>'

function inventory(section){
  if(section==='heroes')return HEROES
  if(section==='spells')return Object.values(SPELLS)
  if(section==='oaths')return OATHS
  const items=section==='relics'?RELICS:FORGE
  return Object.entries(items).filter(([,i])=>!i.section||i.section===section)
    .map(([id,f])=>({id,...f}))
}

export function affordable(save,section){
  if(section==='oaths')return 0
  return inventory(section).reduce((n,item)=>n+Number(quote(save,item.id).canBuy),0)
}

function info(save,item,section){
  const {id,name,price,prices,key,goal,value,coins}=item
  const accent=item.accent||palette[section]
  const art=item.portrait?'<img alt="" src="'+item.portrait+'">':icon(item.icon)
  const base={name,accent,art,id}
  if(section==='oaths'){
    const current=Math.min(value,save.records[key]||0)
    const done=current>=value
    return {...base,label:goal,badge:done?'Claimed':money(coins),caption:'Oath bounty',description:goal,
      facts:stat('Record',current+' / '+value)+stat('Reward',money(coins)),
      foot:done?'Added to your balance':'Paid on defeat or victory',action:''}
  }
  const {owned,canBuy,cost,rank}=quote(save,id)
  const foot=owned?'':canBuy?'After purchase · '+money(save.coins-cost):money(cost-save.coins)+' more needed'
  const badge=owned?'Owned':money(cost)
  if(section==='spells'){
    const type=item.ultimate?'Rare ultimate':item.skill==='shield_parry'?'Defense':'Attack'
    const facts=stat('Available to','All heroes')+stat('Reward pool',owned?'Unlocked':'Locked')
    const action=button('castDemo/'+id,icon('play')+' Preview')+
      (owned?'':button('buy/'+id,'Unlock '+money(price),'svPrimary',!canBuy))
    const tag=owned?(price?'Unlocked':'Starter'):badge
    const note=owned?'Find it during a run.':foot
    return {...base,label:type,badge:tag,caption:type,description:item.description,
      facts,foot:note,action}
  }
  if(section==='heroes'){
    return {...base,label:WEAPONS[item.startWeapon].name,badge,caption:item.title,description:item.summary,
      facts:stat('Base HP',item.baseStats.maxHp)+stat('Speed',item.baseStats.moveSpeed+' m/s'),
      foot,action:owned?button('hero/'+id,'Select hero','svPrimary'):
        button('practice/'+id,'Try for free')+unlock(save,item)}
  }
  if(section==='relics'){
    const active=save.relic===id
    const action=owned?button('equip/'+id,active?'Unequip':'Equip','svPrimary'):
      button('buy/'+id,'Buy & equip '+money(price),'svPrimary',!canBuy)
    return {...base,label:'Starting gift',badge:active?'Equipped':badge,caption:'Relic',description:item.description,
      facts:stat('Equipped',RELICS[save.relic]?.name||'None'),foot,action}
  }
  const current=rankEffect(item,rank),next=rankEffect(item,rank+1)
  const facts=stat('Current',current.value)+(owned?'':stat('Next',next.value))
  const action=owned?button('max','Mastered','svPrimary',true):
    button('buy/'+id,'Upgrade '+money(cost),'svPrimary',!canBuy)
  return {...base,label:current.label+' '+current.value,caption:'Rank '+rank+' / '+prices.length,
    description:current.label+' for all heroes. Each rank grants '+rankEffect(item,1).value+'.',
    facts,foot,action,badge:owned?'Max':badge,dots:rankDots(rank,prices.length)}
}

function row(item,selected){
  return `<button style="--ink:${item.accent}" data-do="inspect/${item.id}" aria-pressed="${selected}">
    <span class="svStamp">${item.art}</span><span class="svProduct"><b>${item.name}</b>
    <small>${item.label}</small>${item.dots||''}</span><span class="svPrice">${item.badge}</span></button>`
}

function details(item){
  return `<article class="svItem" style="--ink:${item.accent}">
    <span class="svMedallion">${item.art}</span><small class="svTag">${item.caption}</small>
    <h2>${item.name}</h2><p>${item.description}</p>
    <div class="svFacts">${item.facts}</div>
    <small>${item.foot}</small>
    <div class="svActions">${item.action}</div></article>`
}

export function shop(save,section='heroes',inspect){
  const tabs=Object.entries(departments).map(([id,tab])=>
    `<button data-do="section/${id}" data-available="${affordable(save,id)}" aria-pressed="${id===section}">${tab.label}</button>`).join('')
  const list=inventory(section).map(item=>info(save,item,section))
  const selected=list.find(item=>item.id===inspect)||list.find(item=>quote(save,item.id)?.canBuy)||list[0]
  const hint=Math.round(DISCOVERY_CHANCE*100)+'% per level from Lv 3.'
  return `<section class="svPanel svForge">
    <div class="svRow"><h2>The Forge</h2>${money(save.coins)}${button('home','Back')}</div>
    <nav aria-label="Forge">${tabs}</nav>
    <div class="svShopInfo">${caption(Object.entries(departments).map(([id,d])=>({id,note:d.note+(id==='spells'?' '+hint:'')})),section,'note')}</div>
    <div class="svCatalog"><div class="svStock">${list.map(item=>row(item,item===selected)).join('')}</div>
    ${details(selected)}</div></section>`
}
