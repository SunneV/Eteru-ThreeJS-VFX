import {canRepair,limits} from './power.js'
import {repairMeter} from './damage.js'
import {scopeCanvas} from './telemetry.js'
import {clockRate} from './voyage.js'
import {degrees} from './tactics.js'
import {button,gunName,icon,label,message,number,shipName,tool} from './instruments.js'

const slider=(key,min,max,step,value,attr)=>`<label class="sf-slider"><span>${label(key)}</span>
  <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" ${attr}><output></output></label>`

function shieldGrid(){
  const nodes=Array.from({length:6},(_,n)=>{
    const angle=n*Math.PI/3
    const style=`left:${50+41*Math.sin(angle)}%;top:${50-41*Math.cos(angle)}%;--angle:${60*n}deg`
    const hint=label('reinforce',{n:n+1})
    return `<button type="button" class="sf-facing" title="${hint}" aria-label="${hint}" style="${style}"
      data-sf="reinforce" data-value="${n}"><span></span></button>`
  }).join('')
  return `<div class="sf-shields">${scopeCanvas()}${nodes}</div>`
}

export function engineering(hero){
  const alert=['green','yellow','red'].map(level=>button('alert',label(level),{value:level,pressed:hero.alert===level})).join('')
  const components=[['drive',icon('logo')+label('drive')],['reactor',icon('core')+label('core')],
    ...hero.spec.loadout.map(g=>[g.id,icon(g.key)+(g.slot+1)+' · '+gunName(g)])]
  const modules=components.map(([id,text])=>button('focusRepair',text+'<b></b>',{value:id,pressed:false,hint:label('priority')}))
  return `<aside class="sf-panel sf-engineering" hidden>
    <div class="sf-row"><h2>${shipName(hero.key)}</h2>${tool('dismiss','systems')}</div>
    <div class="sf-repair-view">${shieldGrid()}
    <div class="sf-modules">${modules.join('')}</div></div>
    <small class="sf-health"></small>
    <div class="sf-row">
      ${button('shields',icon('shield')+'<span></span>',{hint:label('shield'),pressed:true})}
      ${button('repair',icon('refit')+label('repair'),{pressed:false,hint:'H · '+label('manualRepair')})}
      <small>${label('spare')} <b class="sf-stock"></b></small>
    </div>
    <div title="${label('repairHint')}">${slider('threshold',0,100,5,50,'data-setting="threshold"')}</div>
    ${slider('reserve',0,100,5,0,'data-setting="reserve"')}
    <nav aria-label="${label('alert')}">${alert}</nav>
    <nav>${tool('manual')}${tool('sound')}${tool('full')}${tool('camera')}${tool('map','chart','tactical')}${tool('pause')}</nav>
  </aside>`
}

export function helm(hero){
  const flank=hero.spec.slots.some(s=>s.broadside&&s.weapon)?button('flank',icon('broadside'),{hint:'B · '+label('flank')}):''
  return `<div class="sf-helm">
    <div class="sf-speed"><span></span><b class="sf-bearing"></b><span></span></div>
    <div class="sf-thrust">
      ${button('stop',icon('stop'),{hint:'X · '+label('throttle')+' 0%'})}
      ${slider('throttle',0,100,1,Math.round(hero.throttle*100),'data-speed')}
      ${button('track',icon('scan'),{hint:'T · '+label('track')})}
      ${button('holdRange',icon('holdRange'),{hint:'G · '+label('holdRange')})}
      ${flank}</div>
    <small class="sf-intent"></small>
  </div>`
}

function slide(root,key,value,suffix=''){
  const el=root.querySelector('['+key+']')
  if(!el.matches(':active'))el.value=value
  el.parentNode.querySelector('output').textContent=value+suffix
  el.style.setProperty('--level',100*(value-el.min)/(el.max-el.min)+'%')
}

export function updateSystems(root,state){
  const {battle}=state
  const hero=battle.units[0],{speed,turn}=limits(hero),rate=clockRate(state)
  const angle=(Math.round(hero.heading/degrees)+360)%360
  const helms=root.querySelector('.sf-helm')
  helms.querySelector('.sf-bearing').textContent=String(angle).padStart(3,'0')+'°'
  const move=helms.querySelector('.sf-speed span')
  move.textContent=(hero.velocity*rate).toFixed(1)+' km/s'
  move.title=message('speed')+' · '+number(speed*rate)+' km/s'
  const pivot=helms.querySelector('.sf-speed span:last-child')
  pivot.textContent=(hero.turn<0?'↶ ':'↷ ')+number(turn*rate)+'°/s'
  pivot.title=message('turnRate')+' · '+number(Math.abs(hero.turn/degrees)*rate)+'°/s'
  const gap=battle.standoff
  const order=gap?message('holdRange')+' · '+number(gap.reach)+' km':battle.broadside?message('flank'):
    battle.cruise?message('track'):battle.approach>0?message('approach'):''
  helms.querySelector('.sf-intent').textContent=order
  slide(root,'data-speed',Math.round(hero.throttle*100),'%')
  root.querySelector('[data-sf=stop]').setAttribute('aria-pressed',String(hero.throttle===0&&!battle.cruise))
  const panel=root.querySelector('.sf-engineering')
  panel.hidden=!state.systems
  const team=hero.repair,repair=panel.querySelector('[data-sf=repair]')
  repair.disabled=!canRepair(hero)
  repair.setAttribute('aria-pressed',String(team.manual))
  repair.classList.toggle('is-working',team.live)
  const count=Object.keys(hero.faults??{}).length
  const quick=root.querySelector('.sf-maintenance')
  quick.classList.toggle('sf-fault',!!count)
  quick.querySelector('b').textContent=count||''
  if(!state.systems)return
  panel.querySelector('.sf-health').textContent=message(count?'focusHint':'operational')
  panel.querySelector('.sf-stock').textContent=Math.ceil(team.stock)+' / '+team.capacity
  panel.querySelector('[data-sf=shields] span').textContent=message('shield')+' · '+message(hero.shields?'on':'off')
  slide(panel,'data-setting=threshold',team.threshold,'%')
  slide(panel,'data-setting=reserve',hero.reserve,'%')
  panel.querySelectorAll('[data-sf=alert]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.value===hero.alert)))
  for(const entry of panel.querySelectorAll('[data-sf=focusRepair]')){
    const id=entry.dataset.value
    const {seconds,fraction}=repairMeter(hero,id,rate)
    entry.disabled=!seconds
    entry.querySelector('b').textContent=seconds?Math.max(.1,seconds).toFixed(1)+' s':'✓'
    entry.style.setProperty('--repaired',fraction*100+'%')
    entry.setAttribute('aria-pressed',String(team.focus===id))
  }
}
