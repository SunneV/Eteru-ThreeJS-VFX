import {systems} from './catalog.js'
import {engineering,helm,updateSystems} from './engineering.js'
import {bankReadout} from './bridgeRecords.js'
import {diverter,displayPower} from './diverter.js'
import {trackedContact} from './approach.js'
import {bankStatus,repairTarget} from './batteryStatus.js'
import {assignedTarget,bearingTarget} from './fireControl.js'
import {watch,updateWatch} from './watch.js'
import {shipScope,tacticalPanel,updatePanel} from './telemetry.js'
import {clockRate} from './voyage.js'
import {repairMeter} from './damage.js'
import {getWingStatus} from './squadrons.js'
import {touchControls} from './touchHelm.js'
import {limits} from './power.js'
import {canReinforce,obstruction} from './tactics.js'
import {button,icon,tool,label,role,shipName,pressed,readout,gunName,gunArc,gunRange,message} from './instruments.js'

function battery(gun,i,banks){
  const n=gun.slot+1,name=gunName(gun)+(gun.grade?' II':'')
  const range=gunRange(gun)+' km',arc=' · '+gunArc(gun),energy=label('energy')+' '+gun.energy
  const hint=label('fire')+' · '+name+' · '+energy+' · '+range+arc
  const next=(i+1)%banks.length,other=banks[next]
  const select=button('selectOwn','<kbd>'+n+'</kbd>'+icon(gun.key),{
    value:next,off:banks.length===1,style:'sf-select',
    hint:label('selectGun')+' · '+(other.slot+1)+' · '+gunName(other)})
  const text='<strong>'+name+'</strong><em class="sf-dps"></em><b></b><small>'+range+'<span>'+arc+'</span></small><i></i>'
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
        <small class="sf-station">${label('equipped')}<span>${role(hero.spec.role)}</span></small>
        <div class="sf-row sf-ship">
          <span>${icon('logo')}<strong>${shipName(hero.key)}</strong></span>
          ${button('quickRepair',icon('repair')+'<b></b>',{style:'sf-quick',hint:label('priority')})}
          ${button('systems',icon('refit')+'<kbd>E</kbd><b></b>',{style:'sf-maintenance sf-tool',hint:'E · '+label('stats')})}
        </div>
        ${shipScope(false)}
        <div class="sf-rack">${hero.spec.loadout.map(battery).join('')}</div>
        <div class="sf-volley">
          ${button('volley','<kbd>V</kbd><span>'+label('volley')+'</span>',{hint:label('volley')})}
          ${button('auto',icon('loop')+'<span>'+label('auto')+'</span>',{hint:'U · '+label('auto'),pressed:battle.auto})}
        </div>
        <div class="sf-watch-title"><small class="sf-station">${label('crew')}</small><small>+${label('xp')}</small></div>
        ${watch()}
      </section>
      <section class="sf-energy" aria-label="${label('allocation')}">
        <div class="sf-generator" title="${label('cores.'+hero.spec.core)}">
          ${icon('energy')}<strong>${label('core')}</strong><b></b><small></small>
        </div>
        ${diverter()}
        <nav class="sf-tools">
          ${button('slow','½×',{style:'sf-pace sf-tool',hint:'Z · '+label('tacticalTime')})}
          ${tool('map','chart','tactical')}${tool('pause')}
        </nav>
      </section>
    </aside>
    <div class="sf-plan" hidden>
      ${button('planning',icon('play')+'<span>'+label('planning')+'</span><kbd>'+label('spaceKey')+'</kbd>',{hint:label('resume')})}
      ${button('clearOrders','<b></b>'+icon('dismiss'),{hint:label('clearOrders')})}
    </div>
    <div class="sf-flight-tools">
      <div class="sf-command-tools">
        ${button('planning',icon('pause'),{style:'sf-tool',hint:label('spaceKey')+' · '+label('planning'),pressed:false})}
        ${button('manual',icon('help'),{style:'sf-tool',hint:'? · '+label('manual')})}
      </div>
      <div class="sf-airwing" ${hero.spec.wings||hero.spec.flak?'':'hidden'}>
        ${hero.spec.wings?'<div title="'+label('wings')+'">'+icon('wing')+'<b data-wings></b><small></small></div>':''}
        ${hero.spec.flak?'<div title="'+label('flak')+'">'+icon('flak')+'<b>Mk '+hero.spec.flak+'</b></div>':''}
      </div>
    </div>
    ${touchControls()}
    ${helm(hero)}
    ${engineering(hero)}
    <div class="sf-transit"><small>${label('arrival')}</small><strong>${systems[battle.index].name}</strong></div>
    ${button('camera',icon('camera')+' C',{hint:label('aft'),style:'sf-exit-cinema'})}
  </div>`
}

function defenses(root,hero){
  root.querySelectorAll('.sf-facing').forEach((el,i)=>{
    const n=hero.shields?Math.ceil(hero.sectors[i]):0
    readout(el.querySelector('span'),n)
    el.classList.toggle('sf-down',!n)
    el.disabled=!canReinforce(hero,i)
  })
}

function charge(root,state,hero,target,rate){
  const {battle,slot}=state
  let lined=false
  root.querySelectorAll('.sf-socket').forEach((socket,i)=>{
    const gun=hero.spec.loadout[i]
    let issue=hero.faults[gun.id]?'fault':obstruction(hero,target,gun)
    if(!lined&&issue!=='fault'&&bearingTarget(battle,hero,gun,target))lined=true
    const el=socket.querySelector('.sf-weapon')
    socket.classList.toggle('is-selected',slot===i)
    pressed(el,slot===i)
    if(slot!==i)return
    bankReadout(el.querySelector('.sf-dps'),hero,gun,rate)
    const auto=socket.querySelector('.sf-auto')
    const {wait,loaded,repair}=bankStatus(hero,gun,battle.time,rate)
    const reserved=battle.auto&&battle.enabled[i]&&hero.energy-gun.energy<hero.spec.capacity*hero.reserve/100
    if(!issue&&wait>0)issue='reload'
    if(!issue&&reserved)issue='reserve'
    pressed(auto,battle.enabled[i])
    auto.classList.toggle('is-held',!battle.auto)
    socket.classList.toggle('sf-ready',!issue)
    socket.classList.toggle('sf-fault',!!repair)
    el.style.setProperty('--loaded',loaded*100+'%')
    const planned=battle.orders?.some(order=>order.key==='bank'+i)
    const mark=assignedTarget(battle,i,target)
    const alternate=mark?.key&&mark!==target
    const action=planned?message('orders'):repair?message('fault')+' · '+Math.ceil(repair.seconds)+' s':
      wait>0?Math.max(.1,wait/rate).toFixed(1)+' s':alternate&&!reserved&&hero.energy>=gun.energy?
        '↗ '+shipName(mark.key):message(issue||'ready')
    readout(el.querySelector('b'),action)
  })
  const delay=battle.volley?Math.max(0,battle.volley.at-battle.time):0
  for(const fire of root.querySelectorAll('[data-sf=volley]')){
    fire.disabled=!lined&&!battle.volley
    pressed(fire,battle.volley)
    const hint=fire.querySelector('kbd')
    if(hint)readout(hint,delay>0?(delay/rate).toFixed(1)+' s':battle.volley?'×':'V')
  }
}

function generator(root,hero,rate){
  const row=root.querySelector('.sf-generator')
  readout(row.querySelector('b'),Math.floor(hero.energy)+' / '+hero.spec.capacity)
  const output=hero.spec.output*limits(hero).output
  readout(row.querySelector('small'),'+'+(output*rate).toFixed(1)+'/s')
  row.style.setProperty('--supply',100*hero.energy/hero.spec.capacity+'%')
  row.classList.toggle('sf-fault',!!hero.faults.reactor)
}

function repairs(root,hero,slot,rate){
  const button=root.querySelector('.sf-quick')
  const id=repairTarget(hero,slot)
  button.hidden=!id
  if(!id)return
  const gun=hero.spec.loadout.find(g=>g.id===id)
  const name=gun?message('guns.'+gun.key):message(id==='drive'?'drive':'core')
  const prefix=gun?(gun.slot+1)+' · ':''
  const seconds=Math.ceil(repairMeter(hero,id,rate).seconds)
  button.dataset.value=id
  button.title=message('priority')+' · '+prefix+name
  button.setAttribute('aria-label',button.title)
  pressed(button,hero.repair.focus===id)
  readout(button.querySelector('b'),prefix+seconds+' s')
}

function updateWing(root,hero){
  if(!hero.spec.wings&&!hero.spec.flak)return
  const panel=root.querySelector('.sf-airwing')
  const s=getWingStatus(hero)
  if(s.capacity){
    const row=panel.querySelector('[data-wings]')
    readout(row,s.ready+s.airborne+' / '+s.capacity)
    readout(panel.querySelector('small'),s.airborne?'↑ '+s.airborne:s.lost?'+'+Math.floor(s.rebuild*100)+'%':'')
    row.parentElement.style.setProperty('--ready',(s.lost?s.rebuild:1)*100+'%')
  }
  if(s.flak)panel.lastElementChild.style.setProperty('--ready',s.reload*100+'%')
}

export function updateBridge(root,state,cinema,overview=false){
  const {battle,intro}=state
  const hero=battle.units[0],target=trackedContact(battle)
  const combat=root.querySelector('.sf-combat')
  const phase=intro>0?'jump':battle.done?'wreck':battle.approach>0?'approach':'combat'
  if(combat.dataset.phase!==phase)combat.dataset.phase=phase
  combat.classList.toggle('in-transit',intro>0)
  combat.classList.toggle('in-cinema',cinema||!!battle.done)
  combat.classList.toggle('in-chart',overview&&!cinema)
  const plan=combat.querySelector('.sf-plan')
  plan.hidden=!battle.plan
  const pause=combat.querySelector('.sf-command-tools [data-sf=planning]')
  if(pause.getAttribute('aria-pressed')!==String(battle.plan)){
    pressed(pause,battle.plan)
    pause.title=message('spaceKey')+' · '+message(battle.plan?'resume':'planning')
    pause.setAttribute('aria-label',pause.title)
    pause.innerHTML=icon(battle.plan?'play':'pause')
  }
  if(battle.plan){
    const count=battle.orders.length+Number(!!battle.volley)
    const clear=plan.querySelector('[data-sf=clearOrders]')
    clear.hidden=!count
    readout(clear.querySelector('b'),String(count))
  }
  const pace=root.querySelector('.sf-pace')
  const rate=clockRate(state)
  readout(pace,rate>.51?'1×':state.slow?'¼×':'½×')
  const states={auto:battle.auto,shields:hero.shields,track:battle.cruise&&!battle.broadside&&!battle.standoff,
    flank:battle.broadside,chart:overview&&!cinema,holdRange:battle.standoff,slow:state.slow,systems:state.systems}
  for(const [key,value] of Object.entries(states)){
    root.querySelectorAll('[data-sf="'+key+'"]').forEach(el=>pressed(el,value))
  }
  if(intro>0||cinema||battle.done)return
  updateWing(root,hero)
  defenses(root,hero)
  displayPower(root,hero)
  generator(root,hero,rate)
  repairs(root,hero,state.slot,rate)
  updateWatch(root,state)
  updateSystems(root,state)
  updatePanel(root,state)
  charge(root,state,hero,target,rate)
}
