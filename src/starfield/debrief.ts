import {button,icon,label,gunName,cost,shipName,tourName} from './instruments.js'
import {systems} from './catalog.js'
import {awards} from './careerBar.js'
import {duty,milestones} from './crew.js'

function showcase(battle){
  const {finisher,units}=battle
  const hero=units[0],foe=units[finisher?.target||finisher?.source||battle.target]
  const strike=finisher?.target&&finisher.gun||hero.spec.loadout[0]
  const reply=finisher?.source&&finisher.gun||foe.spec.loadout[0]
  // The decisive round may have come from a fighter or a deflection.
  const list=[finisher?.gun??strike,...hero.spec.loadout]
  const guns=[...new Map(list.map(g=>[g.fx,g])).values()]
  const scene=new URLSearchParams({combat:'space',tactic:'duel',entry:'warp',camera:'cinema',
    attacker:hero.key,defender:foe.key,weaponId:strike.fx,fieldId:foe.spec.fieldId,returnFire:'1',
    counterWeaponId:reply.fx,counterFieldId:hero.spec.fieldId,seed:battle.seed})
  const link=(fx,name)=>`<a href="?fx=${fx}" target="_blank" rel="noopener">${name} <span>#${fx}</span></a>`
  return `<div class="sf-recap">
    <a class="sf-feature" href="?${scene.toString().replaceAll('&','&amp;')}" target="_blank" rel="noopener">
      ${icon('camera')} Eteru VFX · Space Combat ↗</a>
    <div>${guns.map(gun=>link(gun.fx,gunName(gun)+(gun.grade?' II':''))).join('')}${link(hero.spec.fieldId,label('shield'))}</div>
  </div>`
}

const marks={helm:'logo',gunnery:'pulse',shields:'shield',reactor:'energy',repair:'repair'}

function line(row,i){
  const {key,earned,xp,level,next,advanced}=row
  const name=label(key==='shields'?'shield':key)
  const before=duty({[key]:xp-earned},key)
  const promotion=advanced?'<b class="sf-promotion">'+icon('medal')+before.level+' → '+level+'</b>':''
  const bar=next?100*(xp-milestones[level-1])/(next-milestones[level-1]):100
  return `<div class="sf-merit" style="--wait:${.08+i*.13}s">
    ${icon(marks[key])}<div>
      <div class="sf-row"><strong>${name}</strong>${promotion||'<small>'+label('level',{n:level})+'</small>'}</div>
      <div class="sf-training"><i style="--from:${advanced?0:before.progress*100}%;width:${bar}%"></i></div></div>
    <div><span>+<b data-gain="${earned}">${earned}</b> ${label('xp')}</span>
    <small>${next?xp+' / '+next:label('max')}</small></div></div>`
}

export function result({battle,reward,saveIssue=undefined,save}){
  const victory=battle.done==='won',finished=battle.index===systems.length-1
  const info=victory?'+'+cost(reward):label('lossInfo')
  const go=victory?'continue':'retry'
  const route=tourName(battle.tour)+' · '+systems[battle.index].name
  const name=shipName(battle.units[0].key)
  return `<header class="sf-report-head ${victory?'is-victory':''}"><div>
    <small>${route}</small><h2>${label(battle.done)}</h2>
    <p>${icon('logo')}${name}</p></div><div class="sf-payment">${info}</div></header>
    <p data-save-status role="alert" class="sf-save-alert" ${saveIssue?'':'hidden'}>${saveIssue?label(saveIssue):''}</p>
    ${victory?'<div class="sf-earned">'+(battle.promotions??[]).map(line).join('')+'</div>':''}
    ${victory&&finished?'<p>'+label('final')+' · '+tourName((battle.tour??0)+1)+'</p>':''}
    ${victory&&battle.firstClear?awards(save):''}
    ${showcase(battle)}
    <div class="sf-report-actions">
      ${button('leave',icon('hangar')+label('leave'))}
      ${victory?button('retry',icon('reset'),{hint:label('again')}):''}
      ${button(go,label(go)+icon('next'),{style:'sf-primary'})}
    </div>`
}

// The amounts are settled once by the simulation. The count-up is only
// presentation and can be skipped, interrupted or reduced without a write.
export function animateReport(panel){
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
  const rows=[...panel.querySelectorAll('[data-gain]')]
  if(!rows.length)return
  const start=performance.now()
  function update(ms){
    if(!panel.isConnected)return
    for(const [i,row] of rows.entries()){
      const p=Math.max(0,Math.min(1,(ms-start-80-i*130)/660))
      row.textContent=String(Math.round(Number(row.dataset.gain)*(1-(1-p)**3)))
    }
    if(ms-start<1450)requestAnimationFrame(update)
  }
  update(start)
}
