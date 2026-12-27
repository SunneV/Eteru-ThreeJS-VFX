import {canRepair,limits} from './power.js'
import {repairMeter} from './damage.js'
import {scopeCanvas} from './telemetry.js'
import {records,updateRecords} from './bridgeRecords.js'
import {clockRate} from './voyage.js'
import {degrees} from './tactics.js'
import {jetDuration,jetRecovery,turnGain} from './maneuver.js'
import {button,gunName,icon,label,message,number,pressed,readout,shipName,tool} from './instruments.js'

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
  const components=[['drive','logo',label('drive')],['reactor','core',label('core')],
    ...hero.spec.loadout.map(g=>[g.id,g.key,(g.slot+1)+' · '+gunName(g)])]
  const modules=components.map(([id,symbol,name])=>button('focusRepair',icon(symbol)+'<span>'+name+'</span><b></b>',
    {value:id,pressed:false,hint:label('priority')+' · '+name}))
  return `<aside class="sf-panel sf-engineering" hidden>
    <div class="sf-row"><h2>${shipName(hero.key)}</h2>${tool('dismiss','systems')}</div>
    ${records()}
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
      ${button('track',icon('track'),{hint:'T · '+label('track')})}
      ${button('holdRange',icon('holdRange'),{hint:'G · '+label('holdRange')})}
      ${flank}</div>
    <i class="sf-jets" role="meter" aria-label="${label('jets')}" aria-valuemin="0" aria-valuemax="100"></i>
    <small class="sf-intent"></small>
  </div>`
}

function slide(root,key,value,suffix=''){
  const el=root.querySelector('['+key+']')
  if(!el.matches(':active')&&Number(el.value)!==value)el.value=value
  readout(el.parentNode.querySelector('output'),value+suffix)
  el.style.setProperty('--level',100*(value-el.min)/(el.max-el.min)+'%')
}

export function updateSystems(root,state){
  const {battle}=state
  const hero=battle.units[0],{speed,turn}=limits(hero),rate=clockRate(state)
  const angle=(Math.round(hero.heading/degrees)+360)%360
  const helms=root.querySelector('.sf-helm')
  readout(helms.querySelector('.sf-bearing'),String(angle).padStart(3,'0')+'°')
  const move=helms.querySelector('.sf-speed span')
  readout(move,(hero.velocity*rate).toFixed(1)+' km/s')
  move.title=message('speed')+' · '+number(speed*rate)+' km/s'
  const pivot=helms.querySelector('.sf-speed span:last-child')
  const gauge=helms.querySelector('.sf-jets')
  const active=Math.abs(hero.jetTurn)
  const fraction=active?Math.max(0,hero.jetWait-jetRecovery)/jetDuration:1-Math.min(1,hero.jetWait/jetRecovery)
  const remaining=Math.round(fraction*100)
  gauge.style.setProperty('--ready',remaining+'%')
  gauge.setAttribute('aria-valuenow',remaining)
  gauge.classList.toggle('is-burning',!!active)
  gauge.title=message('jets')+' · '+(hero.jetWait?number(hero.jetWait/rate)+' s':message('ready'))
  readout(pivot,(hero.turn<0?'↶ ':'↷ ')+number(turn*rate*(1+turnGain*active))+'°/s')
  pivot.title=message('turnRate')+' · '+number(Math.abs(hero.turn/degrees)*rate)+'°/s'
  const gap=battle.standoff
  const order=gap?message('holdRange')+' · '+number(gap.reach)+' km':battle.broadside?message('flank'):
    battle.cruise?message('track'):battle.approach>0?message('approach'):''
  readout(helms.querySelector('.sf-intent'),order)
  slide(root,'data-speed',Math.round(hero.throttle*100),'%')
  pressed(root.querySelector('[data-sf=stop]'),hero.throttle===0&&!battle.cruise)
  const panel=root.querySelector('.sf-engineering')
  panel.hidden=!state.systems
  const team=hero.repair,repair=panel.querySelector('[data-sf=repair]')
  repair.disabled=!canRepair(hero)
  pressed(repair,team.manual)
  repair.classList.toggle('is-working',team.live)
  const count=Object.keys(hero.faults??{}).length
  const quick=root.querySelector('.sf-maintenance')
  quick.classList.toggle('sf-fault',!!count)
  readout(quick.querySelector('b'),count||'')
  if(!state.systems)return
  updateRecords(panel,state,rate)
  readout(panel.querySelector('.sf-health'),message(count?'focusHint':'operational'))
  readout(panel.querySelector('.sf-stock'),Math.ceil(team.stock)+' / '+team.capacity)
  readout(panel.querySelector('[data-sf=shields] span'),message('shield')+' · '+message(hero.shields?'on':'off'))
  slide(panel,'data-setting=threshold',team.threshold,'%')
  slide(panel,'data-setting=reserve',hero.reserve,'%')
  panel.querySelectorAll('[data-sf=alert]').forEach(el=>pressed(el,el.dataset.value===hero.alert))
  for(const entry of panel.querySelectorAll('[data-sf=focusRepair]')){
    const id=entry.dataset.value
    const {seconds,fraction}=repairMeter(hero,id,rate)
    entry.disabled=!seconds
    readout(entry.querySelector('b'),seconds?Math.max(.1,seconds).toFixed(1)+' s':'✓')
    entry.style.setProperty('--repaired',fraction*100+'%')
    pressed(entry,team.focus===id)
  }
}
