import {t} from '../i18n/runtime.js'
import {giftNote,giftTitle,itemText,level,metricName,skillText} from './words.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {PASSIVES,UPGRADE_TIERS,WEAPONS} from './data.js'
import {renderIcon as icon} from './icons.js'
import {compare,evolutionHint,skillInfo} from './info.js'
import {button,heading,stat} from './markup.js'
import {previewBuild} from './upgrades.js'

export function rewardBadge(choice){
  const {scope,level,optionType,target}=choice
  if(choice.trial)return ['evolution',t('survival.thisRun')]
  if(optionType==='coins')return ['rank',t('survival.currency')]
  if(scope==='global')return ['global',t('survivalGuide.global')]
  if(optionType==='evolution')return ['evolution',t('survival.evolution')]
  if(optionType==='tune'||optionType==='slash_upgrade')return ['tune',t('survivalGuide.targetOnly',{skill:skillText(WEAPONS[target].name)})]
  if(optionType==='element')return ['element',t('survivalGuide.dashElement')]
  if(optionType==='passive')return level?['rank',t('survivalGuide.passive')]:['new',t('survivalGuide.newPassive')]
  if(optionType==='dash_power')return level?['tune',t('survivalGuide.dashUpgrade')]:['new',t('survivalGuide.dashSkill')]
  if(optionType==='dash')return ['evolution',t('survivalGuide.dashEvolution')]
  if(optionType==='ultimate')return ['ultimate',level?t('survival.ultimate'):t('survivalGuide.newUltimate')]
  return level?['rank',t('survival.upgrade')]:['new',t('survivalGuide.newSkill')]
}

function differences(values,id){
  return values.map(([key,before,after])=>stat(metricName(key,id),(before!=null?'<del>'+before+'</del> → ':'')+after)).join('')
}

export function draft(run){
  const {choices,modalType}=run.modal
  const list=choices.map((c,i)=>{
    const [badge,label]=rewardBadge(c)
    const ranked=c.nextLevel&&c.optionType!=='tune'&&c.optionType!=='slash_upgrade'
    const rank=ranked?level((c.level?c.level+' → ':'')+c.nextLevel):''
    const tier=UPGRADE_TIERS[c.rarity]
    const tint=PASSIVES[c.target]?.accent||WEAPONS[c.target]?.accent||run.profiles[c.target]?.accent||tier.color
    return `<button data-do="choose/${i}" data-preview="${i}" data-gift="${badge}" style="--ink:${tier.color};--skill:${tint}">
      <span class="svGem">${icon(c.icon)}</span>
      <span><small><em>${label}</em>${itemText(tier.label)}${rank?' · '+rank:''}</small>
      <b>${esc(giftTitle(c))}</b><span class="svBlurb">${esc(giftNote(c))}</span></span><kbd>${i+1}</kbd><i class="svTake">${t('survivalGuide.take')}</i>
      </button>`
  }).join('')
  return `<div class="svChoiceBox" role="dialog" aria-modal="true" aria-label="${t('survivalGuide.gift')}">
    <section class="svDraft">
    <header>${heading(modalType==='gold_chest'?t('survivalGuide.goldenChest'):t('survival.level',{number:run.level}),t('survivalGuide.gift'))}</header>
    <div class="svChoices">${list}</div>
    <div class="svRow">${button('reroll',icon('refresh')+' '+t('survivalGuide.reroll')+' · '+run.rerolls,'',!run.rerolls)}
    ${button('banish',t('survivalGuide.banish')+' · '+run.banishes,'',!run.banishes)}</div>
  </section>
  <div class="svPreviewPane">
    <div class="svWindow"><div class="svGiftSymbol"></div></div>
    <div class="svPreview"></div>
  </div></div>`
}

export function giftSymbol(c){
  if(c.optionType==='dash'){
    const portal=c.icon==='portal'
    const tip=portal?t('survivalGuide.throughWalls'):t('survivalGuide.throughEnemies')
    return `<span style="--gift:${portal?'#beb2ff':'#8de1ff'}">${icon(c.icon)}<b>${tip}</b></span>`
  }
  const perk=PASSIVES[c.id]
  if(!perk&&c.id!=='coins')return ''
  const tint=perk?.accent||'#ffd15c'
  const gain=perk?level(c.nextLevel):'+'+c.amount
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
  const more=pages===1?'':button('details/'+(current+1),t('survivalGuide.statsPage',{page:current+1,total:pages})+icon('next'),'svMore')
  const [,label]=rewardBadge(c)
  const hintType=c.scope==='global'?t('survivalGuide.globalBonus'):
    c.optionType==='ultimate'&&!c.level?t('survivalGuide.instantUltimate'):label
  return `<header><div><small class="svTag">${hintType}</small>
    <h3>${esc(['dash_power','element','tune','slash_upgrade'].includes(c.optionType)?giftTitle(c):info?.name||giftTitle(c))}</h3></div>${more}</header>
    <p class="svCardNote">${esc(giftNote(c))}</p>
    <div class="svCompare" data-stats="${current}">${differences(values,c.target)}</div>
    ${hint?'<p class="svRecipe">'+hint+'</p>':''}`
}
