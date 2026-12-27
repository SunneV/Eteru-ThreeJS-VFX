import {systems} from './catalog.js'
import {engineering,helm,updateSystems} from './engineering.js'
import {diverter,displayPower} from './diverter.js'
import {tacticalPanel,updatePanel} from './telemetry.js'
import {clockRate} from './voyage.js'
import {moduleTime,repairMeter} from './damage.js'
import {canReinforce,cycle,clamp,obstruction} from './tactics.js'
import {button,icon,tool,label,gunName,gunArc,gunRange,message} from './instruments.js'

function battery(gun,i){
  const n=gun.slot+1,name=gunName(gun)+(gun.price?' II':'')
  const stats=gunRange(gun)+' km · '+gunArc(gun),energy=label('energy')+' '+gun.energy
  const hint=label('fire')+' · '+name+' · '+energy+' · '+stats
  const select=button('selectOwn','<kbd>'+n+'</kbd>'+icon(gun.key),{value:i,style:'sf-select',hint:label('selectGun')+' · '+hint})
  const text='<strong>'+name+'</strong><b></b><small>'+stats+'</small><i></i>'
  const main=button('fire',text,{value:i,style:'sf-weapon',hint,pressed:i===0})
  const auto=button('bankAuto',icon('loop'),{value:i,style:'sf-auto',hint:label('useAuto')+' · '+name,pressed:true})
  return '<div class="sf-socket">'+select+main+auto+'</div>'
}

export function bridge(battle){
  const hero=battle.units[0]
  return `<div class="sf-combat">
    <div class="sf-window" data-space></div>
    <aside class="sf-console">
      ${tacticalPanel()}
      <section class="sf-fire">
        <div class="sf-rack">${hero.spec.loadout.map(battery).join('')}</div>
        <div class="sf-volley">
          ${button('volley','<kbd>V</kbd> '+label('volley'))}
          ${button('auto',icon('loop')+label('auto'),{pressed:battle.auto})}
        </div>
      </section>
      <div class="sf-energy">${diverter()}
        <nav class="sf-tools">
          ${button('systems',icon('refit')+'<b></b>',{style:'sf-maintenance sf-tool',hint:'E · '+label('stats')})}
          ${button('slow','½×',{style:'sf-pace sf-tool',hint:'Z · '+label('tacticalTime')})}
          ${tool('map','chart','tactical')}${tool('pause')}
        </nav>
      </div>
    </aside>
    ${helm(hero)}
    ${engineering(hero)}
    <div class="sf-transit"><small>${label('arrival')}</small><strong>${systems[battle.index].name}</strong></div>
    ${button('camera',icon('camera')+' C',{hint:label('aft'),style:'sf-exit-cinema'})}
  </div>`
}

function text(el,value){
  if(el.textContent!==String(value))el.textContent=value
}

function defenses(root,hero){
  root.querySelectorAll('.sf-facing').forEach((el,i)=>{
    const n=hero.shields?Math.ceil(hero.sectors[i]):0
    text(el.querySelector('span'),n)
    el.classList.toggle('sf-down',!n)
    el.disabled=!canReinforce(hero,i)
  })
}

function charge(root,state,hero,target,rate){
  const {battle,slot}=state
  let lined=false
  root.querySelectorAll('.sf-socket').forEach((socket,i)=>{
    const gun=hero.spec.loadout[i],id=gun.id
    const el=socket.querySelector('.sf-weapon'),auto=socket.querySelector('.sf-auto')
    const wait=Math.max(hero.wait[id],hero.gate-battle.time)
    const fault=moduleTime(hero,id)
    let issue=fault?'fault':obstruction(hero,target,gun)||(wait>0?'reload':'')
    const reserved=battle.auto&&battle.enabled[i]&&hero.energy-gun.energy<hero.spec.capacity*hero.reserve/100
    if(!['near','turn','far','noTarget','fault'].includes(issue))lined=true
    if(!issue&&reserved)issue='reserve'
    auto.setAttribute('aria-pressed',String(battle.enabled[i]))
    auto.classList.toggle('is-held',!battle.auto)
    socket.classList.toggle('is-selected',slot===i)
    socket.classList.toggle('sf-ready',!issue)
    socket.classList.toggle('sf-fault',!!fault)
    el.setAttribute('aria-pressed',String(slot===i))
    const repair=fault?repairMeter(hero,id,rate):null
    const loaded=repair?.fraction??clamp(1-wait/cycle(hero,gun),0,1)
    el.style.setProperty('--loaded',loaded*100+'%')
    const action=repair?message('fault')+' · '+Math.ceil(repair.seconds)+' s':
      wait>0?Math.max(.1,wait/rate).toFixed(1)+' s':message(issue||'ready')
    text(el.querySelector('b'),action)
  })
  const fire=root.querySelector('[data-sf=volley]')
  fire.disabled=!lined&&!battle.volley
  fire.setAttribute('aria-pressed',String(!!battle.volley))
  const delay=battle.volley?Math.max(0,battle.volley.at-battle.time):0
  text(fire.querySelector('kbd'),delay>0?(delay/rate).toFixed(1)+' s':battle.volley?'×':'V')
}

export function updateBridge(root,state,cinema,overview=false){
  const {battle,intro}=state
  const hero=battle.units[0],target=battle.units[battle.target]
  const combat=root.querySelector('.sf-combat')
  const phase=intro>0?'jump':battle.done?'wreck':battle.approach>0?'approach':'combat'
  if(combat.dataset.phase!==phase)combat.dataset.phase=phase
  combat.classList.toggle('in-transit',intro>0)
  combat.classList.toggle('in-cinema',cinema||!!battle.done)
  combat.classList.toggle('in-chart',overview&&!cinema)
  const pace=root.querySelector('.sf-pace')
  const rate=clockRate(state)
  text(pace,rate>.51?'1×':state.slow?'¼×':'½×')
  const states={auto:battle.auto,shields:hero.shields,track:battle.cruise&&!battle.broadside&&!battle.standoff,
    flank:battle.broadside,chart:overview&&!cinema,holdRange:battle.standoff,slow:state.slow,systems:state.systems}
  for(const [key,value] of Object.entries(states)){
    root.querySelectorAll('[data-sf="'+key+'"]').forEach(el=>el.setAttribute('aria-pressed',String(!!value)))
  }
  if(intro>0||cinema||battle.done)return
  defenses(root,hero)
  displayPower(root,hero)
  updateSystems(root,state)
  updatePanel(root,state)
  charge(root,state,hero,target,rate)
}
