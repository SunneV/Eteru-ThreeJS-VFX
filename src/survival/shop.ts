import {formatNumber,t} from '../i18n/runtime.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {forgeName,heroText,skillText,speed} from './words.js'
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
  const term=section==='heroes'?heroText:section==='spells'?skillText:forgeName
  const base={name:term(name),accent,art,id}
  if(section==='oaths'){
    const current=Math.min(value,save.records[key]||0)
    const done=current>=value
    return {...base,label:term(goal),badge:done?t('survivalMenu.claimed'):money(coins),caption:t('survivalMenu.oathBounty'),description:term(goal),
      facts:stat(t('survivalMenu.record'),current+' / '+value)+stat(t('survivalMenu.reward'),money(coins)),
      foot:done?t('survivalMenu.deposited'):t('survivalMenu.paidAtEnd'),action:''}
  }
  const {owned,canBuy,cost,rank}=quote(save,id)
  const foot=owned?'':canBuy?t('survivalMenu.afterPurchase',{amount:money(save.coins-cost)}):t('survivalMenu.shortAmount',{amount:money(cost-save.coins)})
  const badge=owned?t('survivalMenu.owned'):money(cost)
  if(section==='spells'){
    const type=item.ultimate?t('survival.rareUltimate'):item.skill==='shield_parry'?t('survival.defense'):t('survival.attack')
    const facts=stat(t('survivalMenu.availableTo'),t('survivalMenu.allHeroes'))+stat(t('survivalMenu.pool'),owned?t('survivalMenu.unlocked'):t('survivalMenu.locked'))
    const action=button('castDemo/'+id,icon('play')+' '+t('survival.preview'))+
      (owned?'':button('buy/'+id,t('survival.unlock',{price:money(price)}),'svPrimary',!canBuy))
    const tag=owned?(price?t('survivalMenu.unlocked'):t('survivalMenu.starter')):badge
    const note=owned?t('survivalMenu.duringRun'):foot
    return {...base,label:type,badge:tag,caption:type,description:term(item.description),
      facts,foot:note,action}
  }
  if(section==='heroes'){
    return {...base,label:skillText(WEAPONS[item.startWeapon].name),badge,caption:term(item.title),description:term(item.summary),
      facts:stat(t('survivalMenu.baseHp'),item.baseStats.maxHp)+stat(t('survivalStats.speed'),speed(formatNumber(item.baseStats.moveSpeed))),
      foot,action:owned?button('hero/'+id,t('survivalMenu.selectHero'),'svPrimary'):
        button('practice/'+id,t('survival.tryFree'))+unlock(save,item)}
  }
  if(section==='relics'){
    const active=save.relic===id
    const action=owned?button('equip/'+id,active?t('survivalMenu.unequip'):t('survivalMenu.equip'),'svPrimary'):
      button('buy/'+id,t('survivalMenu.buyAndEquip',{price:money(price)}),'svPrimary',!canBuy)
    return {...base,label:t('survival.starterGift'),badge:active?t('survivalMenu.equipped'):badge,caption:t('survival.relic'),description:term(item.description),
      facts:stat(t('survivalMenu.equipped'),term(RELICS[save.relic]?.name)||t('survival.none')),foot,action}
  }
  const current=rankEffect(item,rank),next=rankEffect(item,rank+1)
  const facts=stat(t('survivalMenu.current'),current.value)+(owned?'':stat(t('survivalMenu.next'),next.value))
  const action=owned?button('max',t('survivalMenu.mastered'),'svPrimary',true):
    button('buy/'+id,t('survivalMenu.upgradeAtPrice',{price:money(cost)}),'svPrimary',!canBuy)
  return {...base,label:current.label+' '+current.value,caption:t('survivalMenu.ranked',{rank,limit:prices.length}),
    description:t('survivalMenu.rankEffect',{stat:current.label,amount:rankEffect(item,1).value}),
    facts,foot,action,badge:owned?t('survivalMenu.max'):badge,dots:rankDots(rank,prices.length)}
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

export function shop(save,section='heroes',inspect?){
  const tabs=Object.entries(departments).map(([id,tab])=>
    `<button data-do="section/${id}" data-available="${affordable(save,id)}" aria-pressed="${id===section}">${forgeName(tab.label)}</button>`).join('')
  const list=inventory(section).map(item=>info(save,item,section))
  const selected=list.find(item=>item.id===inspect)||list.find(item=>quote(save,item.id)?.canBuy)||list[0]
  const hint=t('survivalMenu.dropRate',{chance:Math.round(DISCOVERY_CHANCE*100)})
  return `<section class="svPanel svForge">
    <div class="svRow"><h2>${t('survivalMenu.forgeTitle')}</h2>${money(save.coins)}${button('home',t('survival.back'))}</div>
    <nav aria-label="${esc(t('survival.forge'))}">${tabs}</nav>
    <div class="svShopInfo">${caption(Object.entries(departments).map(([id,d])=>({id,note:forgeName(d.note)+(id==='spells'?' '+hint:'')})),section,'note')}</div>
    <div class="svCatalog"><div class="svStock">${list.map(item=>row(item,item===selected)).join('')}</div>
    ${details(selected)}</div></section>`
}
