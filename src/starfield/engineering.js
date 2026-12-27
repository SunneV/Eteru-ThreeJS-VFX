import {buses,canRepair,limits} from './power.js'
import {degrees} from './tactics.js'
import {button,icon,label,message,number} from './instruments.js'

const slider=(key,min,max,step,value,attr)=>`<label class="sf-slider"><span>${label(key)}</span>
  <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" ${attr}><output></output></label>`

export function condition(){
  return `<div class="sf-repair" title="${label('repairHint')}">
    <div class="sf-row">${button('repair',icon('refit')+label('repair'),{pressed:false,hint:'H · '+label('manualRepair')})}
      <small>${label('spare')} <b></b></small></div>
    ${slider('threshold',0,100,5,50,'data-setting="threshold"')}</div>`
}

export function circuits(hero){
  const alert=['green','yellow','red'].map(level=>button('alert',label(level),{value:level,pressed:hero.alert===level})).join('')
  const taps=buses.map((key,i)=>slider(i===1?'shield':key,1,8,1,hero.routing[i],'data-bus="'+i+'"')).join('')
  return `<section class="sf-reactor">
    <nav aria-label="${label('alert')}">${alert}</nav>
    <div class="sf-power" title="${label('routeHint')}" aria-label="${label('allocation')}">${taps}</div>
    ${slider('reserve',0,100,5,0,'data-setting="reserve"')}
  </section>`
}

export function helm(hero){
  const row=key=>`<div class="sf-row" data-gauge="${key}"><span>${label(key)}</span><b></b></div>`
  const flank=hero.spec.arms.includes('broadside')?button('flank',label('flank'),{hint:'B · '+label('flank')}):''
  return `<section class="sf-helm sf-glass">
    <div class="sf-row"><strong></strong><b class="sf-bearing"></b></div>
    ${row('speed')}${row('turnRate')}
    ${slider('throttle',0,100,1,Math.round(hero.throttle*100),'data-speed')}
    <div class="sf-maneuver">${button('stop',icon('stop'),{hint:'X · '+label('throttle')+' 0%'})}
    ${button('track','<kbd>T</kbd> '+label('track'),{hint:label('track')})}${flank}</div>
  </section>`
}

function slide(root,key,value,suffix=''){
  const el=root.querySelector('['+key+']')
  if(!el.matches(':active'))el.value=value
  el.parentNode.querySelector('output').textContent=value+suffix
  el.style.setProperty('--level',100*(value-el.min)/(el.max-el.min)+'%')
}

export function updateSystems(root,battle){
  const hero=battle.units[0],{speed,turn}=limits(hero)
  const data=(key,v)=>{root.querySelector('[data-gauge='+key+'] b').textContent=v}
  const angle=(Math.round(hero.heading/degrees)+360)%360,rate=hero.turn/degrees
  root.querySelector('.sf-helm strong').textContent=message(battle.broadside?'flank':battle.cruise?'track':'drift')
  root.querySelector('.sf-bearing').textContent=message('helmCourse')+' '+String(angle).padStart(3,'0')+'°'
  data('speed',hero.velocity.toFixed(1)+' / '+number(speed)+' km/s')
  const rotation=Math.abs(rate)<.05?'':rate>0?'↷ ':'↶ '
  data('turnRate',rotation+Math.abs(rate).toFixed(1)+' / '+number(turn)+'°/s')
  slide(root,'data-speed',Math.round(hero.throttle*100),'%')
  const team=hero.repair,repair=root.querySelector('[data-sf=repair]')
  repair.disabled=!canRepair(hero)
  repair.setAttribute('aria-pressed',String(team.manual))
  repair.classList.toggle('is-working',team.live)
  root.querySelector('.sf-repair small b').textContent=Math.ceil(team.stock)+' / '+team.capacity
  hero.routing.forEach((value,i)=>slide(root,'data-bus="'+i+'"',value))
  slide(root,'data-setting=threshold',team.threshold,'%')
  slide(root,'data-setting=reserve',hero.reserve,'%')
  root.querySelector('[data-sf=stop]').setAttribute('aria-pressed',String(hero.throttle===0&&!battle.cruise))
  root.querySelectorAll('[data-sf=alert]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.value===hero.alert)))
}
