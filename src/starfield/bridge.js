import {systems} from './catalog.js'
import {condition,circuits,helm,updateSystems} from './engineering.js'
import {contact,tacticalPanel,updatePanel} from './telemetry.js'
import {cycle,clamp,facing,obstruction} from './tactics.js'
import {button,icon,tool,label,code,gunName,gunArc,gunRange,message,shipName} from './instruments.js'

function shieldGrid(){
  const nodes=Array.from({length:6},(_,n)=>{
    const angle=n*Math.PI/3
    const style=`left:${50+34*Math.sin(angle)}%;top:${50-34*Math.cos(angle)}%;--angle:${60*n}deg`
    const hint=label('reinforce',{n:n+1})
    return `<button type="button" class="sf-facing" title="${hint}" aria-label="${hint}" style="${style}"
      data-sf="reinforce" data-value="${n}"><span></span></button>`
  }).join('')
  return `<div class="sf-shields">${nodes}${button('shields',icon('logo'),{hint:label('shield'),pressed:true})}</div>`
}

function meter(key){
  return `<div class="sf-meter" data-read="${key}"><span>${label(key)}</span><b></b><i></i></div>`
}

function gunRack(spec){
  return spec.loadout.map((gun,i)=>{
    const stats=gunRange(gun)+' km · '+gunArc(gun)
    const hint=`${label('fire')} · ${gunName(gun)} · ${label('energy')} ${gun.energy} · ${stats}`
    const text=`<kbd>${i+1}</kbd><span>${icon(gun.key)}<em>ϟ ${gun.energy}</em></span><strong>${gunName(gun)}</strong><small>${stats}</small><b></b>`
    const auto=button('bankAuto',icon('loop'),{value:i,style:'sf-auto',hint:label('useAuto')+' · '+gunName(gun),pressed:true})
    return '<div class="sf-socket">'+button('fire',text,{value:i,style:'sf-weapon',hint,pressed:i===0})+auto+'</div>'
  }).join('')
}

export function bridge(battle){
  const hero=battle.units[0],spec=hero.spec
  return `<div class="sf-combat">
    <div class="sf-window" data-space>${helm(hero)}${tacticalPanel(hero)}</div>
    <div class="sf-orders">
      <div class="sf-location"><small>${label('mission')} ${code(battle.index)}</small>
        <strong>${systems[battle.index].name}</strong><time></time></div>
      <section class="sf-target">
        <div><small>${label('target')}</small><strong></strong><span></span></div>
        ${tool('next','nextTarget','nextTarget')}
        <div class="sf-intel"><b></b><small></small></div>
        ${button('scan',icon('scan')+'<span>'+label('scan')+'</span>',{hint:label('scanHint')})}
      </section>
      <div class="sf-camera">${button('slow','1×',{style:'sf-pace',hint:'Z · '+label('tactical')+' · ½×'})}${tool('manual')}${tool('map','chart','tactical')}${tool('camera')}${tool('sound')}${tool('pause')}</div>
    </div>
    <div class="sf-dash">
      <section class="sf-status">${shieldGrid()}<div>
        <div class="sf-row"><strong>${shipName(hero.key)}</strong>${button('shields',icon('shield')+'<span></span>',{hint:label('shield')})}</div>${meter('hull')}${meter('energy')}
        <span class="sf-shield-state"></span>${condition()}</div></section>
      <section class="sf-fire">
        <div class="sf-row"><h2>${label('weapons')}</h2><nav>
          ${button('volley','<kbd>V</kbd> '+label('volley'))}
          ${button('auto',icon('loop')+label('auto'),{pressed:battle.auto})}</nav></div>
        <div class="sf-rack">${gunRack(spec)}</div></section>
      ${circuits(hero)}
    </div>
    <div class="sf-transit"><small>${label('arrival')}</small><strong>${systems[battle.index].name}</strong></div>
  </div>`
}

function text(el,value){
  if(el.textContent!==String(value))el.textContent=value
}

function updateMeter(el,value,max){
  text(el.querySelector('b'),Math.ceil(value)+' / '+max)
  el.style.setProperty('--level',clamp(value/max,0,1)*100+'%')
}

function defenses(root,hero,battle){
  let incoming=null
  for(const enemy of battle.units)if(enemy.hp&&enemy.lock&&(!incoming||enemy.lock.at<incoming.lock.at))incoming=enemy
  const side=incoming?facing(hero,incoming):-1
  updateMeter(root.querySelector('[data-read=hull]'),hero.hp,hero.spec.hp)
  updateMeter(root.querySelector('[data-read=energy]'),hero.energy,hero.spec.capacity)
  root.querySelectorAll('.sf-facing').forEach((el,i)=>{
    const n=hero.shields?Math.ceil(hero.sectors[i]):0
    text(el.querySelector('span'),n)
    el.style.setProperty('--charge',clamp(n/hero.spec.shield,0,1))
    el.classList.toggle('sf-threat',i===side)
    el.classList.toggle('sf-down',!n)
    el.classList.toggle('sf-boosted',n>hero.spec.shield)
    el.classList.toggle('sf-hit',hero.flash[i]>.4)
    el.disabled=!hero.shields||hero.energy<18||hero.boost>0||hero.sectors[i]>=hero.spec.shield*1.5
  })
  const info=hero.boost>0?message('shield')+' · '+hero.boost.toFixed(1)+' s':message('shieldHint')
  const hint=root.querySelector('.sf-shield-state')
  hint.classList.toggle('sf-warning',!!incoming)
  if(incoming){
    const threat=message('guns.'+incoming.lock.gun.key)+' · '+(incoming.lock.at-battle.time).toFixed(1)+' s'
    text(hint,threat)
  }else text(hint,hero.shields?info:message('shield')+' · '+message('off'))
}

export function updateBridge(root,state,cinema,overview=false){
  const {battle,slot,intro}=state
  const hero=battle.units[0],target=battle.units[battle.target]
  const combat=root.querySelector('.sf-combat')
  combat.classList.toggle('in-transit',intro>0)
  combat.classList.toggle('in-cinema',cinema||!!battle.done)
  const pace=root.querySelector('.sf-pace')
  text(pace,state.slow?'½×':'1×')
  pace.setAttribute('aria-pressed',String(!!state.slow))
  const camera=root.querySelector('[data-sf=camera]')
  camera.title=message(cinema?(overview?'tactical':'aft'):'camera')
  const chart=root.querySelector('[data-sf=chart]')
  chart.title=message(overview?'aft':'tactical')+' · M'
  chart.setAttribute('aria-pressed',String(overview&&!cinema))
  camera.setAttribute('aria-label',camera.title)
  if(intro>0||cinema||battle.done)return
  const time=Math.floor(battle.time)
  text(root.querySelector('time'),Math.floor(time/60)+':'+String(time%60).padStart(2,'0'))
  contact(root,target,hero)
  defenses(root,hero,battle)
  updateSystems(root,battle)
  updatePanel(root,state)
  const states={auto:battle.auto,shields:hero.shields,track:battle.cruise&&!battle.broadside,flank:battle.broadside}
  for(const [key,value] of Object.entries(states)){
    root.querySelectorAll('[data-sf="'+key+'"]').forEach(el=>el.setAttribute('aria-pressed',String(value)))
  }
  text(root.querySelector('.sf-status [data-sf=shields] span'),message(hero.shields?'on':'off'))
  let lined=false
  root.querySelectorAll('.sf-auto').forEach((el,i)=>{
    el.setAttribute('aria-pressed',String(battle.enabled[i]))
    el.classList.toggle('is-held',!battle.auto)
  })
  root.querySelectorAll('.sf-weapon').forEach((el,i)=>{
    const gun=hero.spec.loadout[i],wait=Math.max(hero.wait[gun.key],hero.gate-battle.time)
    let issue=obstruction(hero,target,gun)||(wait>0?'reload':'')
    const reserved=battle.auto&&battle.enabled[i]&&hero.energy-gun.energy<hero.spec.capacity*hero.reserve/100
    if(!['near','turn','far','noTarget'].includes(issue))lined=true
    if(!issue&&reserved)issue='reserve'
    el.setAttribute('aria-pressed',String(slot===i))
    el.classList.toggle('sf-ready',!issue)
    const loaded=clamp(1-wait/cycle(hero,gun),0,1)
    el.style.setProperty('--loaded',loaded*100+'%')
    text(el.querySelector('b'),issue==='reload'?Math.max(.1,wait).toFixed(1)+' s':message(issue||'ready'))
  })
  const fire=root.querySelector('[data-sf=volley]')
  fire.disabled=!lined&&!battle.volley
  fire.setAttribute('aria-pressed',String(!!battle.volley))
  const delay=battle.volley?Math.max(0,battle.volley.at-battle.time):0
  text(fire.querySelector('kbd'),delay>0?delay.toFixed(1)+' s':battle.volley?'×':'V')
}
