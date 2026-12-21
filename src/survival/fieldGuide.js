import {t} from '../i18n/runtime.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {speed,waveTitle,worldName} from './words.js'
import worldText from '../i18n/en/survivalWorld.js'
import {debut,records,species} from './bestiary.js'
import {ENEMIES} from './data.js'
import {renderIcon as icon} from './icons.js'
import {clock,number} from './info.js'
import {button,stat} from './markup.js'
import {castTime,moves,phases} from './patterns.js'

const tactics={
  bat:worldText.tacticsBat,
  zombie:worldText.tacticsZombie,
  slime:worldText.tacticsSlime,
  mini_slime:worldText.tacticsMiniSlime,
  skeleton:worldText.tacticsSkeleton,
  cultist:worldText.tacticsCultist,
  elite_skeleton:worldText.tacticsEliteSkeleton,
  elite_gargoyle:worldText.tacticsEliteGargoyle,
  elite_oracle:worldText.tacticsEliteOracle,
  boss_count:worldText.tacticsBossCount
}
const counters={
  chase:worldText.counterChase,
  lunge:worldText.counterLunge,
  split:worldText.counterSplit,
  orb:worldText.counterOrb,
  charge:worldText.counterCharge,
  sweep:worldText.counterSweep,
  fault:worldText.counterFault,
  dive:worldText.counterDive,
  fan:worldText.counterFan,
  hunt:worldText.counterHunt,
  cage:worldText.counterCage,
  rain:worldText.counterRain,
  tide:worldText.counterTide,
  shears:worldText.counterShears,
  lattice:worldText.counterLattice,
  eclipse:worldText.counterEclipse
}

function protection(e,ward){
  if(e.isBoss)return t('survivalGuide.atHp',{
    first:Math.round(phases[1].threshold*100),second:Math.round(phases[2].threshold*100),
    layers:phases.map(p=>p.ward).join(' / ')
  })
  if(!ward)return ''
  return [
    ward.from&&t('survivalGuide.wardFrom',{wave:ward.from}),
    t('survivalGuide.wardHp',{percent:Math.round(100*ward.share)}),
    ward.recharge&&t('survivalGuide.wardTime',{seconds:number(ward.recharge)})
  ].filter(Boolean).join(' · ')
}

export function bookButton(save,run=null){
  const count=Object.values(records(save.bestiary,run)).filter(v=>!v.read).length
  return button('bestiary',icon('bestiary')+' '+t('survival.bestiary')+(run?' <kbd>B</kbd>':'')+
    (count?'<b title="'+esc(t('survivalGuide.newEntries'))+'">'+count+'</b>':''),'svBookButton')
}

function roster(id,found){
  return species.map(key=>{
    const e=ENEMIES[key],record=found[key]
    return `<button class="svSpecies" data-do="species/${key}" aria-label="${esc(worldName(e.name))}" title="${esc(worldName(e.name))}" aria-pressed="${id===key}"
      style="--ink:${e.eyeColor}">${icon(key)}<span>${esc(worldName(e.name))}</span>
      ${record&&!record.read?'<em>'+t('survival.new')+'</em>':record?'<i></i>':''}</button>`
  }).join('')
}

export function fieldGuide(found,id,action,back){
  const e=ENEMIES[id],entry=debut(id),record=found[id]
  const guard=protection(e,entry.ward)
  const elite=e.isBoss?t('survivalGuide.boss'):e.isElite?t('survivalGuide.elite'):e.ranged?t('survivalGuide.ranged'):e.bodyType==='bat'?t('survivalGuide.flying'):t('survivalGuide.melee')
  const first=entry.wave.index
  const sequence=entry.actions.includes(action)?action:null
  const time=castTime(sequence,e.isElite)
  const duration=sequence&&time?' · '+t('survivalGuide.windup',{seconds:number(time)}):''
  const attacks=entry.actions.map(key=>
    `<button data-do="demonstrate/${key}" aria-pressed="${sequence===key}">${icon('play')}${worldName(moves[key])}</button>`
  ).join('')
  const studied=Object.keys(found).length
  return `<section class="svBook" style="--ink:${e.eyeColor}" aria-label="${t('survival.bestiary')}">
    <header>
      <h2>${icon('bestiary')} ${t('survival.bestiary')}</h2>
      <div class="svDiscovery">${t('survivalGuide.progress',{count:'<b>'+studied+'</b>',total:'<b>'+species.length+'</b>'})}</div>
      ${button('closeBook',back+' <kbd>B</kbd>')}
    </header>
    <nav aria-label="${t('survivalGuide.creatures')}" class="svBookIndex">${roster(id,found)}</nav>
    <div class="svWindow ${sequence?'svPlayback':''}">
      <div class="svBookStage">
        <small>${sequence?t('survivalGuide.attackPreview'):t('survivalGuide.specimen',{number:String(species.indexOf(id)+1).padStart(2,'0')})}</small>
        <span>${sequence?worldName(moves[sequence]):t('survivalGuide.rotate')}</span>
      </div>
      ${sequence?button('demonstrate',t('survivalGuide.model'),'svToModel'):''}
    </div>
    <article>
      <div class="svIdentity"><small class="svTag">${elite} · ${waveTitle(first)} · ${clock(entry.time)}</small>
        <h2>${esc(worldName(e.name))}</h2></div>
      <div class="svBookStats" title="${t('survivalGuide.firstSeen')}">
        ${stat(t('survivalStats.health'),number(entry.hp))}${stat(t('survivalStats.speed'),speed(number(entry.speed)))}${stat(t('survivalStats.damage'),e.damage)}
      </div>
      ${guard?'<div class="svGuardNote">'+icon('shield_parry')+'<span>'+guard+'</span></div>':''}
      <section class="svTactics">
        <h4>${t('survivalGuide.attacks')}</h4>
        <div class="svMoves">${attacks}</div>
        <div class="svCounter" aria-live="polite">
          <b>${sequence?worldName(moves[sequence])+duration:t('survivalGuide.advice')}</b>
          <p>${worldName(sequence?counters[sequence]:tactics[id])}</p>
        </div>
      </section>
      <footer>${stat(t('survivalGuide.encountered'),number(record?.seen||0))}${stat(t('survivalGuide.defeated'),number(record?.kills||0))}</footer>
    </article>
  </section>`
}
