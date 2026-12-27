import {button,icon,label,tool,cost,gunName} from './instruments.js'
import {systems} from './catalog.js'
import {graphicsModes} from './quality.js'
import {translatedHtml} from '../ui/dom.js'

function graphics({graphics,save,graphicsPending}){
  const name=translatedHtml('common.quality')
  const active=graphics??save?.graphics??'auto'
  const choices=graphicsModes.map(value=>button('graphics',translatedHtml('common.'+value),
    {value,pressed:active===value})).join('')
  return `<div class="sf-detail" role="group" aria-label="${name}"><small>${name}</small>
    <div>${choices}</div>
    <small data-profile-hint ${graphicsPending?'':'hidden'}>${label('profileHint')}</small></div>`
}

function guide(state){
  const entries=[['port','dockHelp'],['nav','helmHelp'],['maneuver','speedHelp'],['radar','flightHelp'],['weapons','gunHelp'],
    ['shield','powerHelp'],['allocation','routeHint'],['repair','repairHint'],['scan','scanHelp']]
  return `<div class="sf-row"><h2>${label('manual')}</h2>${tool('dismiss')}</div>
    ${graphics(state)}
    ${entries.map(([key,help])=>`<h3>${label(key)}</h3><p>${label(help)}</p>`).join('')}`
}

function pause(state){
  return `<h2>${label('paused')}</h2>
    ${button('dismiss',icon('play')+label('resume'),{style:'sf-primary'})}
    ${button('manual',icon('manual')+label('manual'))}
    ${graphics(state)}
    ${button('leave',label('retreat'))}`
}

function showcase(battle){
  const {finisher,units}=battle
  const hero=units[0],foe=units[finisher?.target||finisher?.source||battle.target]
  const strike=finisher?.target?finisher.gun:hero.spec.loadout[0]
  const reply=finisher?.source?finisher.gun:foe.spec.loadout[0]
  // The decisive round may have come from a fighter or a deflection.
  const list=[finisher?.gun??strike,...hero.spec.loadout]
  const guns=[...new Map(list.map(g=>[g.fx,g])).values()]
  const scene=new URLSearchParams({combat:'space',tactic:'duel',entry:'warp',camera:'cinema',
    attacker:hero.key,defender:foe.key,weaponId:strike.fx,fieldId:foe.spec.fieldId,returnFire:1,
    counterWeaponId:reply.fx,counterFieldId:hero.spec.fieldId,seed:battle.seed})
  const link=(fx,name)=>`<a href="?fx=${fx}" target="_blank" rel="noopener">${name} <span>#${fx}</span></a>`
  return `<div class="sf-recap">
    <a class="sf-feature" href="?${scene.toString().replaceAll('&','&amp;')}" target="_blank" rel="noopener">
      ${icon('camera')} Eteru VFX · Space Combat ↗</a>
    <div>${guns.map(gun=>link(gun.fx,gunName(gun)+(gun.price?' II':''))).join('')}${link(hero.spec.fieldId,label('shield'))}</div>
  </div>`
}

function result({battle,reward}){
  const victory=battle.done==='won',finished=battle.index===systems.length-1
  const info=victory?'+'+cost(reward):label('lossInfo')
  const go=victory&&!finished?'continue':'retry'
  return `<small>${systems[battle.index].name}</small><h2>${label(battle.done)}</h2>
    <p>${info}</p>
    ${victory?'<div class="sf-earned">'+(battle.promotions??[]).map(row=>
      '<span>'+label(row.key==='shields'?'shield':row.key)+' <b>'+'+'+row.earned+' '+label('xp')+
      (row.advanced?' · ↑ '+label('level',{n:row.level}):'')+'</b></span>').join('')+'</div>':''}${victory&&finished?'<p>'+label('final')+'</p>':''}
    ${showcase(battle)}
    ${button(go,label(victory&&finished?'again':go)+icon('next'),{style:'sf-primary'})}
    ${button('leave',label('leave'))}`
}

export function popup(state){
  if(!state.dialog)return ''
  const views={manual:guide,pause,display:data=>graphics(data)+button('dismiss',label('dismiss')),result}
  const body=views[state.dialog](state)
  return `<div class="sf-cover"><section class="sf-panel sf-modal" role="dialog" aria-modal="true">${body}</section></div>`
}
