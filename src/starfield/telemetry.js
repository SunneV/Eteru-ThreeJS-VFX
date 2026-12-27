import {button,gunArc,gunName,gunRange,icon,label,message,role,shipName} from './instruments.js'
import {scanIssue} from './commands.js'
import {distance,facing} from './tactics.js'

export const scopeCanvas=()=>`<canvas class="sf-scheme" width="460" height="460" aria-label="${label('weapons')}"></canvas>`
export function tacticalPanel(hero){
  return `<aside class="sf-telemetry sf-glass">
    <div class="sf-row">
      ${button('inspect',shipName(hero.key),{value:0,pressed:true})}
      ${button('inspect',icon('scan')+label('target'),{value:1,pressed:false,hint:label('enemySystems')})}
    </div>
    <div class="sf-read"><strong></strong><small></small></div>
    ${scopeCanvas()}
    <div class="sf-log"></div></aside>`
}

export function updatePanel(root,state){
  const {battle,inspect,slot,bankSlot}=state
  const panel=root.querySelector('.sf-telemetry')
  const foe=battle.units[battle.target],intel=foe.scanned>0
  const unit=battle.units[intel&&inspect===foe.id?inspect:0]
  const selected=unit.id?bankSlot:slot
  const tabs=panel.querySelectorAll('button[data-sf=inspect]')
  tabs[1].disabled=!intel
  tabs[1].title=message(intel?'enemySystems':'signals')
  tabs[0].setAttribute('aria-pressed',String(!unit.id))
  tabs[1].setAttribute('aria-pressed',String(!!unit.id))
  if(panel.dataset.key!==unit.key){
    panel.dataset.key=unit.key
    panel.querySelector('.sf-read strong').textContent=shipName(unit.key)
    panel.querySelector('.sf-read small').textContent=role(unit.spec.role)
    panel.querySelector('.sf-log').innerHTML=unit.spec.loadout.map((gun,i)=>{
      const name=gunName(gun)+(gun.price?' II':'')
      const row=icon(gun.key)+'<span>'+name+'</span><b>'+gunArc(gun)+'</b><small>'+gunRange(gun)+' km</small>'
      return button('selectGun',row,{value:i,pressed:i===selected,hint:name+' · '+gunArc(gun)+' · '+gunRange(gun)+' km'})
    }).join('')
  }
  panel.querySelectorAll('[data-sf=selectGun]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===selected)))
}

export function contact(root,enemy,hero){
  const {scanned,spec}=enemy,lock=scanned>0
  const issue=scanIssue(hero,enemy)
  const write=(query,value)=>{root.querySelector(query).textContent=value}
  write('.sf-target strong',shipName(enemy.key)+' · '+distance(hero,enemy).toFixed(1)+' km')
  write('.sf-target span',role(spec.role))
  const side=facing(enemy,hero),points=enemy.shields?enemy.sectors[side]:0
  const sector=message('sector',{n:side+1})+' · '+Math.ceil(points)+' / '+spec.shield
  const info=message('hull')+' '+Math.ceil(enemy.hp)+' · '+sector
  write('.sf-intel b',lock?info:message(issue||'scanOpen'))
  write('.sf-intel small',lock?message('scanned')+' '+Math.ceil(scanned)+' s':message('scanHint'))
  const scan=root.querySelector('[data-sf=scan]')
  scan.disabled=!!issue
  scan.classList.toggle('can-scan',!scan.disabled)
  scan.title=message(issue==='scanBlocked'?'scanLost':issue||'scanHint')
  write('[data-sf=scan] span',hero.scan>0?hero.scan.toFixed(1)+' s':message('scan'))
}
