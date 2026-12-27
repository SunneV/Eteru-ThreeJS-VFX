import {button,icon,label,tool,cost,gunName} from './instruments.js'
import {systems} from './catalog.js'

function guide(){
  const entries=[['port','dockHelp'],['nav','helmHelp'],['maneuver','speedHelp'],['radar','flightHelp'],['weapons','gunHelp'],
    ['shield','powerHelp'],['allocation','routeHint'],['repair','repairHint'],['scan','scanHelp']]
  return `<div class="sf-row"><h2>${label('manual')}</h2>${tool('dismiss')}</div>
    ${entries.map(([key,help])=>`<h3>${label(key)}</h3><p>${label(help)}</p>`).join('')}`
}

function pause(){
  return `<h2>${label('paused')}</h2>
    ${button('dismiss',icon('play')+label('resume'),{style:'sf-primary'})}
    ${button('manual',icon('manual')+label('manual'))}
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
      '<span>'+label(row.key==='shields'?'shield':row.key)+' <b>'+(row.advanced?'↑ '+label('level',{n:row.level}):'+'+row.earned+' '+label('xp'))+'</b></span>').join('')+'</div>':''}${victory&&finished?'<p>'+label('final')+'</p>':''}
    ${showcase(battle)}
    ${button(go,label(victory&&finished?'again':go)+icon('next'),{style:'sf-primary'})}
    ${button('leave',label('leave'))}`
}

export function popup(state){
  if(!state.dialog)return ''
  const body=state.dialog==='manual'?guide():state.dialog==='pause'?pause():result(state)
  return `<div class="sf-cover"><section class="sf-panel sf-modal" role="dialog" aria-modal="true">${body}</section></div>`
}
