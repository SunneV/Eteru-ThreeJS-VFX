import {formatNumber,t} from '../i18n/runtime.js'
import {rewardDetail,rewardTitle} from './history.js'
import {damage,forgeName,heroText,itemText,level as shortLevel,metres,metricName,skillText} from './words.js'
import {DASH_LEVELS,GUARD_MODS,EVOLUTIONS,MAX_PASSIVE_SLOTS,MAX_ULTIMATE_LEVEL,MAX_WEAPON_SLOTS,PASSIVES,SLASH_UPGRADES,UPGRADE_TIERS,WEAPONS} from './data.js'
import {RELICS} from './forge.js'
import {renderIcon as icon} from './icons.js'
import {clock,number,percent,skillInfo} from './info.js'
import {button,stat} from './markup.js'
import {STAT_META} from './stats.js'
import {DASH_POWERS,canLearnDashPower,dashRank} from './dashPowers.js'
import {canEvolve} from './upgrades.js'

const total=n=>formatNumber(Math.round(n))
const fraction=(run,id)=>run.damage?(run.score[id]?.damage||0)/run.damage:0
const kind=(run,id)=>id===run.hero.startWeapon?t('survivalBuild.primary'):id==='ultimate'?t('survival.ultimate'):id==='dash'?t('survivalBuild.movement'):
  id==='shield_parry'?t('survivalStats.guard'):id==='orbit'?t('survivalBuild.orbit'):t('survivalBuild.incantation')
const tabs={skills:'survivalBuild.skills',attributes:'survivalBuild.attributes',history:'survivalBuild.history'}

export function rankedSkills(run){
  return [...Object.keys(run.weapons),'ultimate','dash'].filter(id=>run.profiles[id])
    .sort((a,b)=>(run.score[b]?.damage||0)-(run.score[a]?.damage||0))
}

function skillLine(run,id,selected){
  const info=skillInfo(run,id)
  const share=fraction(run,id)
  const amount=run.score[id]?.damage||0
  const side=id==='shield_parry'?t('survivalBuild.blockTotal',{count:total(run.blocks)},run.blocks):id==='dash'?t('survivalBuild.readyCount',{count:run.dashCharges,total:run.stats.dashCharges}):
    id==='ultimate'&&!amount?t('survivalBuild.charged',{amount:Math.floor(run.ultimaCharge)}):damage(total(amount))
  const flag=run.evolved[id]?t('survivalBuild.evolved'):canEvolve(run,id)?t('survivalBuild.canEvolve'):''
  return `<button data-do="skill/${id}" aria-pressed="${selected===id}" style="--ink:${info.accent}">
    ${icon(info.icon)}<span><strong>${info.name}</strong> <small>${shortLevel(info.level)}</small>
      ${flag?`<em>${flag}</em>`:''}</span>
    <b>${side}</b><small>${Math.round(share*100)}%</small>
    <i><i style="width:${percent(share)}"></i></i></button>`
}

function route(run,id){
  const recipe=EVOLUTIONS[id]
  const p=run.profiles[id]
  if(!recipe){
    const limit=id==='dash'?DASH_LEVELS.length:MAX_ULTIMATE_LEVEL
    const next=id==='dash'?skillText(DASH_LEVELS[p.level]?.name):t('survivalBuild.ultBonus')
    const powers=id==='dash'?Object.keys(DASH_POWERS).filter(key=>canLearnDashPower(run,key)):[]
    const available=powers.map(key=>skillText(DASH_POWERS[key].name)+' '+(dashRank(run,key)+1)).join(' · ')
    const hint=p.level<limit?t('survivalBuild.next',{skill:next}):available?t('survivalBuild.find',{skill:available}):t('survivalBuild.maxLevel')
    const extra=id==='dash'&&!run.element?' · '+t('survivalBuild.elementHint'):''
    return `<div class="svRecipe"><b>${hint}</b>${extra}</div>`
  }
  const done=run.evolved[id]
  const partner=PASSIVES[recipe.partner]
  const level=p.level>=recipe.level,owned=!!run.passives[partner.id]
  const state=done?t('survivalBuild.evolved'):canEvolve(run,id)?t('survivalBuild.draftReady'):t('survival.evolution')
  return `<div class="svRecipe"><b>${state} · ${skillText(recipe.name)}</b>
    <p>${done?t('survivalBuild.awakened',{skill:skillText(WEAPONS[id].name)}):skillText(recipe.description)}</p>
    <div><span class="${level?'met':''}">${level?'✓ ':''}${t('survivalBuild.skillProgress',{current:Math.min(p.level,recipe.level),goal:recipe.level})}</span>
      <span class="${owned?'met':''}">${icon(partner.id)} ${owned?'✓ '+itemText(partner.name):t('survivalBuild.findPartner',{item:itemText(partner.name)})}</span></div></div>`
}

function modifiers(run,id){
  const items=[]
  const tune=run.tuning[id]||{}
  const fields={count:t('survivalBuild.extraShots'),power:t('survivalBuild.power'),haste:t('survivalBuild.haste'),scale:t('survivalBuild.size')}
  for(const [key,value] of Object.entries<number>(tune)){
    const label=skillText(GUARD_MODS[key]?.name)||fields[key]
    if(value&&label)items.push(label+' +'+(key==='count'?value:key==='repulse'?metres(number(value)):number(value*100)+'%'))
  }
  if(id==='slash'){
    for(const [key,trait] of Object.entries<{name:string,description:string,level:number,rank:number}>(run.slash.traits)){
      items.push(itemText(SLASH_UPGRADES[key].name.split(' · ').at(-1))+' '+trait.rank)
    }
  }
  if(id==='dash'){
    if(run.element)items.push(skillText(run.profiles.dash.element.name))
    for(const key in run.dashPowers)if(run.dashPowers[key])items.push(skillText(DASH_POWERS[key].name)+' '+dashRank(run,key)+' / '+DASH_POWERS[key].maxRank)
  }
  if(!items.length)return ''
  return '<div class="svAffixes">'+items.map(text=>'<span>'+text+'</span>').join('')+'</div>'
}

function detail(run,id){
  const p=skillInfo(run,id)
  const {hits=0,kills=0,best=0,damage=0}=run.score[id]||{}
  const metrics={...p.metrics}
  if(id==='dash')metrics.Charges=run.dashCharges+' / '+run.stats.dashCharges
  if(id==='ultimate')metrics.Casts=run.casts
  if(id==='shield_parry')metrics.Guard=run.shieldHits+' / '+run.shieldHitsMax
  const guard=id==='shield_parry'
  const limit=WEAPONS[id]?.maxLevel||(id==='dash'?DASH_LEVELS.length:MAX_ULTIMATE_LEVEL)
  return `<article class="svInspect" style="--ink:${p.accent}">
    <header>${icon(p.icon)}<div><small>${kind(run,id)} · ${shortLevel(p.level)} / ${limit}</small><h3>${p.name}</h3></div></header>
    <p>${p.description}</p>
    <div class="svRecords">${stat(t('survivalStats.damage'),total(damage))}${stat(guard?t('survival.blocks'):t('survival.hits'),guard?run.blocks:hits)}
      ${stat(t('survival.kills'),kills)}${stat(guard?t('survivalStats.absorbed'):t('survival.bestHit'),number(guard?run.absorbed:best))}</div>
    <div class="svValues">${Object.entries(metrics).map(([k,v])=>stat(metricName(k,id),v)).join('')}</div>
    ${modifiers(run,id)}${route(run,id)}
  </article>`
}

function attributes(run){
  const groups=['offense','defense','utility'].map(name=>{
    const values=STAT_META.filter(s=>s.group===name).map(s=>{
      const value=s.key==='dashCooldown'?run.profiles.dash.cooldown:run.stats[s.key]
      return stat(metricName(s.label),s.fmt(value))
    }).join('')
    return '<div><h4>'+t('survivalBuild.'+name)+'</h4><div class="svValues">'+values+'</div></div>'
  })
  const passive=Object.entries(run.passives).map(([key,level])=>{
    const def=PASSIVES[key]
    return `<div style="--ink:${def.accent}">${icon(key)}<div><b>${itemText(def.name)} · ${level}/${def.maxLevel}</b>
       <p>${itemText(def.summary)}</p></div></div>`
  })
  const relic=RELICS[run.relic]
  if(relic)passive.push(`<div style="--ink:${relic.accent}">${icon(relic.icon)}<div><b>${t('survival.relic')} · ${forgeName(relic.name)}</b>
    <p>${forgeName(relic.description)}</p></div></div>`)
  return `<div class="svAttributes">${groups.join('')}</div>
    <h4>${t('survivalBuild.passives')} · ${Object.keys(run.passives).length} / ${MAX_PASSIVE_SLOTS}</h4>
    <div class="svOwned">${passive.join('')||'<p>'+t('survivalBuild.collectPassives')+'</p>'}</div>`
}

function history(run){
  const rows=run.history.slice().reverse().map(e=>{
    const tier=UPGRADE_TIERS[e.rarity]
    return `<li style="--ink:${tier?.color||run.hero.accent}"><time>${clock(e.time)}</time>${icon(e.icon)}
      <div><b>${rewardTitle(e)}</b><p>${rewardDetail(e)}</p></div><small>${t(e.origin)} · ${shortLevel(e.level)}</small></li>`
  }).join('')
  return `<ol class="svLog">${rows}<li style="--ink:${run.hero.accent}"><time>00:00</time>${icon(run.hero.startWeapon)}
    <div><b>${heroText(run.hero.title)}</b><p>${skillText(WEAPONS[run.hero.startWeapon].name)} · ${skillText(DASH_LEVELS[run.relic==='spring'?1:0].name)}</p></div>
    <small>${forgeName(RELICS[run.relic]?.name)||t('survival.runStart')}</small></li></ol>`
}

export function buildScreen(run,page='skills',id?){
  const ids=rankedSkills(run)
  const selected=ids.includes(id)?id:ids[0]
  const navigation=Object.entries(tabs).map(([key,title])=>
    `<button data-do="journal/${key}" aria-pressed="${key===page}">${t(title)}</button>`).join('')
  const content=page==='attributes'?attributes(run):page==='history'?history(run):
    `<div class="svBreakdown"><div>
      <div class="svChartTitle"><h4>${t('survivalBuild.skillDamage')}</h4><span>${t('survivalBuild.slots',{count:ids.length-2,total:MAX_WEAPON_SLOTS})}</span></div>
      <div class="svSkillRanks">${ids.map(key=>skillLine(run,key,selected)).join('')}</div>
    </div>${detail(run,selected)}</div>`
  return `<section class="svJournal" aria-label="${t('survival.yourBuild')}">
    <header><img src="${run.hero.portrait}" alt="" style="--ink:${run.hero.accent}">
      <div><small>${heroText(run.hero.name)} · ${shortLevel(run.level)} · ${clock(run.elapsed)}</small><h2>${t('survival.yourBuild')}</h2></div>
      <div class="svRecords">${stat(t('survivalStats.damage'),total(run.damage))}${stat(t('survivalStats.dps'),total(run.damage/Math.max(1,run.elapsed)))}
        ${stat(t('survival.kills'),run.kills)}${stat(t('survival.bestStreak'),run.bestCombo)}</div>
      ${button('resume',t('survival.continue')+' <kbd>Tab</kbd>','svPrimary')}</header>
    <nav>${navigation}</nav><div class="svJournalBody">${content}</div>
  </section>`
}
