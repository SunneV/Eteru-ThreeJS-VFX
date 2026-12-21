import {escapeHtml as esc} from '../ui/dom.js'
import {PASSIVES,UPGRADE_TIERS,WEAPONS} from './data.js'
import {renderIcon as icon} from './icons.js'
import {compare,evolutionHint,skillInfo} from './info.js'
import {button,heading,stat} from './markup.js'
import {previewBuild} from './upgrades.js'

export function rewardBadge(choice){
  const {scope,level,optionType,target}=choice
  if(choice.trial)return ['evolution','This run only']
  if(optionType==='coins')return ['rank','Currency']
  if(scope==='global')return ['global','Global']
  if(optionType==='evolution')return ['evolution','Evolution']
  if(optionType==='tune'||optionType==='slash_upgrade')return ['tune',WEAPONS[target].name+' only']
  if(optionType==='element')return ['element','Dash element']
  if(optionType==='passive')return level?['rank','Passive']:['new','New passive']
  if(optionType==='dash_power')return level?['tune','Dash upgrade']:['new','New dash skill']
  if(optionType==='dash')return ['evolution','Dash evolution']
  if(optionType==='ultimate')return ['ultimate',level?'Ultimate':'New ultimate']
  return level?['rank','Upgrade']:['new','New skill']
}

function differences(values){
  return values.map(([key,before,after])=>stat(key,(before!=null?'<del>'+before+'</del> → ':'')+after)).join('')
}

export function draft(run){
  const {choices,modalType}=run.modal
  const list=choices.map((c,i)=>{
    const [badge,label]=rewardBadge(c)
    const ranked=c.nextLevel&&c.optionType!=='tune'&&c.optionType!=='slash_upgrade'
    const rank=ranked?'Lv '+(c.level?c.level+' → ':'')+c.nextLevel:''
    const tier=UPGRADE_TIERS[c.rarity]
    const tint=PASSIVES[c.target]?.accent||WEAPONS[c.target]?.accent||run.profiles[c.target]?.accent||tier.color
    return `<button data-do="choose/${i}" data-preview="${i}" data-gift="${badge}" style="--ink:${tier.color};--skill:${tint}">
      <span class="svGem">${icon(c.icon)}</span>
      <span><small><em>${label}</em>${tier.label}${rank?' · '+rank:''}</small>
      <b>${esc(c.title)}</b><span class="svBlurb">${esc(c.subtitle)}</span></span><kbd>${i+1}</kbd>
      </button>`
  }).join('')
  return `<div class="svChoiceBox" role="dialog" aria-modal="true" aria-label="Choose a gift">
    <section class="svDraft">
    <header>${heading(modalType==='gold_chest'?'Golden chest':'Level '+run.level,'Choose a gift')}</header>
    <div class="svChoices">${list}</div>
    <div class="svRow">${button('reroll',icon('refresh')+' Reroll · '+run.rerolls,'',!run.rerolls)}
    ${button('banish','Banish · '+run.banishes,'',!run.banishes)}</div>
  </section>
  <div class="svPreviewPane">
    <div class="svWindow"><div class="svGiftSymbol"></div></div>
    <div class="svPreview"></div>
  </div></div>`
}

export function giftSymbol(c){
  if(c.optionType==='dash'){
    const portal=c.icon==='portal'
    const tip=portal?'Through walls':'Through enemies'
    return `<span style="--gift:${portal?'#beb2ff':'#8de1ff'}">${icon(c.icon)}<b>${tip}</b></span>`
  }
  const perk=PASSIVES[c.id]
  if(!perk&&c.id!=='coins')return ''
  const tint=perk?.accent||'#ffd15c'
  const gain=perk?'Lv '+c.nextLevel:'+'+c.amount
  return `<span style="--gift:${tint}">${icon(c.icon)}<b>${gain}</b></span>`
}

const perPage=6
export function previewDescription(run,c,page=0){
  const next=previewBuild(run,c)
  const info=skillInfo(next,c.target)
  const hint=evolutionHint(next,c.target)
  const changes=compare(run,c,next)
  const pages=Math.max(1,Math.ceil(changes.length/perPage))
  const current=(page%pages+pages)%pages
  const offset=current*perPage
  const values=changes.slice(offset,offset+perPage)
  const more=pages===1?'':button('details/'+(current+1),'Stats '+(current+1)+' / '+pages+icon('next'),'svMore')
  const [,label]=rewardBadge(c)
  const hintType=c.scope==='global'?'All compatible skills · Now and later':
    c.optionType==='ultimate'&&!c.level?'Ready immediately · Space':label
  return `<header><div><small class="svTag">${hintType}</small>
    <h3>${esc(['dash_power','element','tune','slash_upgrade'].includes(c.optionType)?c.title:info?.name||c.title)}</h3></div>${more}</header>
    <p class="svCardNote">${esc(c.subtitle)}</p>
    <div class="svCompare" data-stats="${current}">${differences(values)}</div>
    ${hint?'<p class="svRecipe">'+hint+'</p>':''}`
}
