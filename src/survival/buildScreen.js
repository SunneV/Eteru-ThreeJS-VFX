import {DASH_LEVELS,GUARD_MODS,EVOLUTIONS,MAX_PASSIVE_SLOTS,MAX_ULTIMATE_LEVEL,MAX_WEAPON_SLOTS,PASSIVES,SLASH_UPGRADES,UPGRADE_TIERS,WEAPONS} from './data.js'
import {RELICS} from './forge.js'
import {renderIcon as icon} from './icons.js'
import {clock,number,percent,skillInfo} from './info.js'
import {button,stat} from './markup.js'
import {STAT_META} from './stats.js'
import {DASH_POWERS,canLearnDashPower,dashRank} from './dashPowers.js'
import {canEvolve} from './upgrades.js'

const total=n=>Math.round(n).toLocaleString('en-US')
const fraction=(run,id)=>run.damage?(run.score[id]?.damage||0)/run.damage:0
const kind=(run,id)=>id===run.hero.startWeapon?'Primary':id==='ultimate'?'Ultimate':id==='dash'?'Movement':
  id==='shield_parry'?'Guard':id==='orbit'?'Orbit':'Incantation'
const tabs={skills:'Skills',attributes:'Attributes',history:'Run history'}

export function rankedSkills(run){
  return [...Object.keys(run.weapons),'ultimate','dash'].filter(id=>run.profiles[id])
    .sort((a,b)=>(run.score[b]?.damage||0)-(run.score[a]?.damage||0))
}

function skillLine(run,id,selected){
  const info=skillInfo(run,id)
  const share=fraction(run,id)
  const amount=run.score[id]?.damage||0
  const side=id==='shield_parry'?run.blocks+' blocks':id==='dash'?run.dashCharges+' / '+run.stats.dashCharges+' ready':
    id==='ultimate'&&!amount?Math.floor(run.ultimaCharge)+'% charged':total(amount)+' dmg'
  const flag=run.evolved[id]?'Evolved':canEvolve(run,id)?'Ready to evolve':''
  return `<button data-do="skill/${id}" aria-pressed="${selected===id}" style="--ink:${info.accent}">
    ${icon(info.icon)}<span><strong>${info.name}</strong> <small>Lv ${info.level}</small>
      ${flag?`<em>${flag}</em>`:''}</span>
    <b>${side}</b><small>${Math.round(share*100)}%</small>
    <i><i style="width:${percent(share)}"></i></i></button>`
}

function route(run,id){
  const recipe=EVOLUTIONS[id]
  const p=run.profiles[id]
  if(!recipe){
    const limit=id==='dash'?DASH_LEVELS.length:MAX_ULTIMATE_LEVEL
    const next=id==='dash'?DASH_LEVELS[p.level]?.name:'Larger radius, more damage and faster charge'
    const powers=id==='dash'?Object.keys(DASH_POWERS).filter(key=>canLearnDashPower(run,key)):[]
    const available=powers.map(key=>DASH_POWERS[key].name+' '+(dashRank(run,key)+1)).join(' · ')
    const hint=p.level<limit?'Next · '+next:available?'Find · '+available:'Max level'
    const extra=id==='dash'&&!run.element?' · Add an elemental trail from Lv 2.':''
    return `<div class="svRecipe"><b>${hint}</b>${extra}</div>`
  }
  const done=run.evolved[id]
  const partner=PASSIVES[recipe.partner]
  const level=p.level>=recipe.level,owned=!!run.passives[partner.id]
  const state=done?'Evolved':canEvolve(run,id)?'Ready to draft':'Evolution'
  return `<div class="svRecipe"><b>${state} · ${recipe.name}</b>
    <p>${done?'Awakened from '+WEAPONS[id].name:recipe.description}</p>
    <div><span class="${level?'met':''}">${level?'✓ ':''}Skill Lv ${Math.min(p.level,recipe.level)}/${recipe.level}</span>
      <span class="${owned?'met':''}">${icon(partner.id)} ${owned?'✓ ':'Find '}${partner.name}</span></div></div>`
}

function modifiers(run,id){
  const items=[]
  const tune=run.tuning[id]||{}
  const fields={count:'Extra shots',power:'Power',haste:'Haste',scale:'Size'}
  for(const [key,value] of Object.entries(tune)){
    const label=GUARD_MODS[key]?.name||fields[key]
    if(value&&label)items.push(label+' +'+(key==='count'?value:key==='repulse'?number(value)+' m':number(value*100)+'%'))
  }
  if(id==='slash'){
    for(const [key,trait] of Object.entries(run.slash.traits)){
      items.push(SLASH_UPGRADES[key].name.split(' · ').at(-1)+' '+trait.rank)
    }
  }
  if(id==='dash'){
    if(run.element)items.push(run.profiles.dash.element.name)
    for(const key in run.dashPowers)if(run.dashPowers[key])items.push(DASH_POWERS[key].name+' '+dashRank(run,key)+' / '+DASH_POWERS[key].maxRank)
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
    <header>${icon(p.icon)}<div><small>${kind(run,id)} · Lv ${p.level} / ${limit}</small><h3>${p.name}</h3></div></header>
    <p>${p.description}</p>
    <div class="svRecords">${stat('Damage',total(damage))}${stat(guard?'Blocks':'Hits',guard?run.blocks:hits)}
      ${stat('Kills',kills)}${stat(guard?'Absorbed':'Best hit',number(guard?run.absorbed:best))}</div>
    <div class="svValues">${Object.entries(metrics).map(([k,v])=>stat(k,v)).join('')}</div>
    ${modifiers(run,id)}${route(run,id)}
  </article>`
}

function attributes(run){
  const groups=['offense','defense','utility'].map(name=>{
    const values=STAT_META.filter(s=>s.group===name).map(s=>{
      const value=s.key==='dashCooldown'?run.profiles.dash.cooldown:run.stats[s.key]
      return stat(s.label,s.fmt(value))
    }).join('')
    return '<div><h4>'+name+'</h4><div class="svValues">'+values+'</div></div>'
  })
  const passive=Object.entries(run.passives).map(([key,level])=>{
    const def=PASSIVES[key]
    return `<div style="--ink:${def.accent}">${icon(key)}<div><b>${def.name} · ${level}/${def.maxLevel}</b>
       <p>${def.summary}</p></div></div>`
  })
  const relic=RELICS[run.relic]
  if(relic)passive.push(`<div style="--ink:${relic.accent}">${icon(relic.icon)}<div><b>Relic · ${relic.name}</b>
    <p>${relic.description}</p></div></div>`)
  return `<div class="svAttributes">${groups.join('')}</div>
    <h4>Passives · ${Object.keys(run.passives).length} / ${MAX_PASSIVE_SLOTS}</h4>
    <div class="svOwned">${passive.join('')||'<p>Collect passives to unlock evolutions.</p>'}</div>`
}

function history(run){
  const rows=run.history.slice().reverse().map(e=>{
    const tier=UPGRADE_TIERS[e.rarity]
    return `<li style="--ink:${tier?.color||run.hero.accent}"><time>${clock(e.time)}</time>${icon(e.icon)}
      <div><b>${e.title}</b><p>${e.detail||''}</p></div><small>${e.origin} · Lv ${e.level}</small></li>`
  }).join('')
  return `<ol class="svLog">${rows}<li style="--ink:${run.hero.accent}"><time>00:00</time>${icon(run.hero.startWeapon)}
    <div><b>${run.hero.title}</b><p>${WEAPONS[run.hero.startWeapon].name} · ${DASH_LEVELS[run.relic==='spring'?1:0].name}</p></div>
    <small>${RELICS[run.relic]?.name||'Run started'}</small></li></ol>`
}

export function buildScreen(run,page='skills',id){
  const ids=rankedSkills(run)
  const selected=ids.includes(id)?id:ids[0]
  const navigation=Object.entries(tabs).map(([key,title])=>
    `<button data-do="journal/${key}" aria-pressed="${key===page}">${title}</button>`).join('')
  const content=page==='attributes'?attributes(run):page==='history'?history(run):
    `<div class="svBreakdown"><div>
      <div class="svChartTitle"><h4>Damage by skill</h4><span>${ids.length-2} / ${MAX_WEAPON_SLOTS} slots</span></div>
      <div class="svSkillRanks">${ids.map(key=>skillLine(run,key,selected)).join('')}</div>
    </div>${detail(run,selected)}</div>`
  return `<section class="svJournal" aria-label="Your build">
    <header><img src="${run.hero.portrait}" alt="" style="--ink:${run.hero.accent}">
      <div><small>${run.hero.name} · Lv ${run.level} · ${clock(run.elapsed)}</small><h2>Your build</h2></div>
      <div class="svRecords">${stat('Damage',total(run.damage))}${stat('DPS',total(run.damage/Math.max(1,run.elapsed)))}
        ${stat('Kills',run.kills)}${stat('Best streak',run.bestCombo)}</div>
      ${button('resume','Continue <kbd>Tab</kbd>','svPrimary')}</header>
    <nav>${navigation}</nav><div class="svJournalBody">${content}</div>
  </section>`
}
