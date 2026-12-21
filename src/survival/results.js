import {escapeHtml as esc} from '../ui/dom.js'
import {renderIcon as icon} from './icons.js'
import {clock,percent,skillInfo} from './info.js'
import {button,money} from './markup.js'
import {metrics,ranking,series} from './score.js'
import {rewards} from './resultsGold.js'

const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:2})
const amount=value=>format.format(value)
function stat(label,value,glyph){
  return `<div><small>${icon(glyph)}${label}</small><b>${value}</b></div>`
}

function banner(run){
  const hero=run.hero
  const cause=run.practice?'Training grounds':run.bossDefeated?'The Count has fallen':run.lastHit?'Defeated by '+esc(run.lastHit):'Graveyard'
  const title=run.practice?'Practice':run.bossDefeated?'Victory':'Run ended'
  return `<header class="svOutcome">
    <div class="svLaurel"><img alt="" src="${hero.portrait}"></div>
    <div class="svVerdict"><small class="svTag">${cause}</small><h2>${title}</h2>
      <span>${hero.name} <i>◆</i> Wave ${run.waveIndex}</span></div>
    <div class="svTallies">
      ${stat('Time',clock(run.elapsed),'time')}${stat('Kills',amount(run.kills),'kills')}
      ${stat('Level',run.level,'evolution')}${stat('Blocks',amount(run.blocks),'shield_parry')}
      ${stat('Best streak',amount(run.bestCombo),'lightning')}
    </div>
  </header>`
}

// Each point owns the full width of its time bin so a one-frame spike
// is still easy to inspect. Neither interpolation nor padding adds events.
function graph(run,key){
  const {points,peak,step}=series(run,key)
  if(!peak||points.length<2)return ''
  const count=points.length
  const y=p=>(57-p.value/peak*50).toFixed(2)
  const coordinates=points.map((p,i)=>((i+.5)*600/count).toFixed(2)+','+y(p)).join(' ')
  const line=`0,${y(points[0])} ${coordinates} 600,${y(points.at(-1))}`
  const bins=points.map(({start,end,value},i)=>{
    const label=clock(start)+' – '+clock(end)+'  ·  '+amount(value)
    return `<i class="${i/count<.23?'early':i/count>.74?'late':''}" aria-label="${label}"><span>${label}</span></i>`
  }).join('')
  return `<figure class="svFlow">
    <figcaption><b>${metrics[key]} per ${step} s</b><span>Peak <strong>${amount(peak)}</strong></span></figcaption>
    <div>
      <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="svRunGradient" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".44"/>
          <stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
        <path d="M0 9H600M0 33H600M0 57H600" fill="none" stroke="#90d5db40" stroke-dasharray="3 5"/>
        <polygon points="0,60 ${line} 600,60" fill="url(#svRunGradient)"/>
        <polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>${bins}
    </div>
    <footer><span>00:00</span><span>${clock(run.elapsed/2)}</span><span>${clock(run.elapsed)}</span></footer>
  </figure>`
}

function breakdown(run,key){
  const {rows,total}=ranking(run,key)
  const high=rows[0]?.value||1
  const title=(key==='best'?'':'Total ')+metrics[key].toLowerCase()
  const items=rows.map(({id,value})=>{
    const skill=run.profiles[id]?skillInfo(run,id):null
    const name=skill?.name||esc(id)
    const part=total?value/total*100:0
    const ratio=part>0&&part<.1?'&lt;0.1%':amount(Math.round(part*10)/10)+'%'
    return `<li style="--ink:${skill?.accent||'#a3d8ee'}">
      ${icon(skill?.icon||id)}<span title="${name}">${name}</span>
      <i><i style="width:${percent(value/high)}"></i></i>
      <b>${amount(value)}</b>${key==='best'?'':`<small>${ratio}</small>`}
    </li>`
  }).join('')
  return `<header><span>${title}</span><b>${amount(total)}</b></header>
    ${items?`<ol class="${key==='best'?'svHigh':''}">${items}</ol>`:'<p>No hits recorded.</p>'}
    ${graph(run,key)}`
}

function tabs(action,items,current){
  const controls=Object.entries(items).map(([id,name])=>
    `<button data-do="${action}/${id}" aria-pressed="${current===id}">${name}</button>`).join('')
  return `<nav data-tabs="${action}" aria-label="${action==='metric'?'Compare skills by':'Run summary'}">${controls}</nav>`
}

function mark(panel,action,key){
  for(const node of panel.querySelectorAll(`[data-tabs="${action}"] button`)){
    node.setAttribute('aria-pressed',node.dataset.do===action+'/'+key)
  }
}

export function selectReport(screen,view){
  const panel=screen.querySelector('.svSummary')
  panel.dataset.view=view
  mark(panel,'report',view)
}

export function selectMetric(screen,run,key){
  if(!Object.hasOwn(metrics,key))return
  const panel=screen.querySelector('.svSummary')
  panel.querySelector('.svDamageChart').innerHTML=breakdown(run,key)
  mark(panel,'metric',key)
}

export function results(run,save){
  const result=run.practice?'trial':run.bossDefeated?'won':'lost'
  return `<section class="svSummary" data-result="${result}" data-view="combat" aria-label="Run summary">
    ${banner(run)}
    ${tabs('report',{combat:'Combat',rewards:run.practice?'Training':'Rewards'},'combat')}
    <div class="svReportBody">
      <section class="svCombatReport">
        ${tabs('metric',metrics,'damage')}
        <div class="svDamageChart" aria-live="polite">${breakdown(run,'damage')}</div>
      </section>
      ${rewards(run,save)}
    </div>
    <footer class="svAgain">
      ${button('home','Back to main menu')}${button('shop',icon('forge')+' Forge')}
      ${button(run.practice?'trial':'start',icon('refresh')+' Try again','svPrimary')}
    </footer>
  </section>`
}
