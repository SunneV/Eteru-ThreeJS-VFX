import {button,icon,label,tool} from './instruments.js'

const pages={
  port:[['port','dockHelp','Space'],['core','generatorInfo'],['tech','techInfo'],['support','supportInfo'],['crew','crewInfo']],
  helm:[['nav','helmHelp'],['maneuver','speedHelp','W S · A D · X'],['camera','wheelHelp'],['track','pursuitHelp','T'],['radar','flightHelp','G M'],['tactical','helpObstacles']],
  arm:[['weapons','gunHelp','1–9 0 − = · V'],['shield','powerHelp','Q'],['scan','scanHelp','R C P'],['allocation','routeHint'],['repair','repairHint','E H']]
}

function line(title,body,keys?){
  return '<div class="sf-guide-row"><h3>'+label(title)+(keys?'<kbd>'+keys+'</kbd>':'')+
    '</h3><p>'+label(body)+'</p></div>'
}

export function guide(state){
  const current=state.guideTab??'helm'
  const nav=Object.keys(pages).map(tab=>button('guideTab',label(tab==='port'?'port':tab==='arm'?'weapons':'helpKeys'),
    {value:tab,pressed:current===tab})).join('')
  const entries=pages[current].map(row=>{
    const keys=['dockHelp','speedHelp','wheelHelp','gunHelp','flightHelp','scanHelp','repairHint','helmHelp'].includes(row[1])
    return keys?'<div class="sf-key-only">'+line(...row as Parameters<typeof line>)+'</div>':line(...row as Parameters<typeof line>)
  }).join('')
  const touch='<div class="sf-guide-touch">'+(current==='helm'?line('nav','touchHelp')+line('target','helpTarget'):
    current==='port'?'<b>'+label('undock')+' → '+label('pickRoute')+' → '+label('go')+'</b>':
    line('weapons','helpShip')+line('scan','helpTarget'))+'</div>'
  const restart=state.battle||state.view==='departure'?'':button('restart',icon('reset')+label('restart'),{style:'sf-new-game'})
  return `<div class="sf-row"><h2>${label('manual')}</h2>${tool('dismiss')}</div>
    <nav class="sf-guide-tabs">${nav}</nav><div class="sf-guide-content">${touch}${entries}</div>
    <footer>${restart}${button('dismiss',label('dismiss'),{style:'sf-primary'})}</footer>`
}

export function tutorial(){
  const hints=[['scan','target','helpTarget','Tab · R'],['weapons','equipped','helpShip','1–9 0 − = · V · E'],
    ['energy','allocation','helpEnergy','Q · H']]
  const notes=hints.map(([mark,title,body,shortcut])=>
    '<div class="sf-callout">'+icon(mark==='weapons'?'pulse':mark)+line(title,body,shortcut)+'</div>').join('')
  return `<header class="sf-row"><div><small>ETERU · ${label('helpKeys')}</small><h2>${label('opening')}</h2></div>${tool('manual')}</header>
    <div class="sf-guide-content">
      <div class="sf-callout sf-pursuit">${icon('track')}${line('track','pursuitHelp','T')}</div>
      ${notes}
      <div class="sf-callout">${icon('logo')}<div><h3>${label('nav')}<kbd>W S · A D</kbd></h3>
        <p class="sf-key-hint">${label('helmHelp')} ${label('wheelHelp')}</p><p class="sf-guide-touch">${label('touchHelp')}</p></div>
      </div>
    </div>
    <footer>${button('dismiss',label('takeHelm'))}
      ${button('engage','<kbd>'+label('spaceKey')+'</kbd>'+icon('track')+'<span>'+label('track')+' + '+label('auto')+'</span>',{style:'sf-primary'})}</footer>`
}

export function resetCareerDialog(){
  return `<h2>${label('resetPrompt')}</h2><p>${label('eraseWarning')}</p>
    ${button('dismiss',label('cancel'),{style:'sf-primary'})}
    ${button('erase',icon('reset')+label('erase'),{style:'sf-new-game'})}`
}
