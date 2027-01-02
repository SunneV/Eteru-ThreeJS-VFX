import {formatNumber} from '../i18n/runtime.js'
import {accuracy} from './accuracy.js'
import {trackedContact} from './approach.js'
import {dutyList} from './crewSheet.js'
import {assignedTarget} from './fireControl.js'
import {firepower} from './firepower.js'
import {gunName,icon,label,message,readout,shipName} from './instruments.js'

const score=n=>formatNumber(n,1)
const total=p=>score(p.shield)+' / '+score(p.hull)

export function bankReadout(node,hero,gun,rate){
  const stats=firepower(hero.spec,gun,hero,rate)
  const pair=total(stats)
  const text=message('dps')+' '+pair
  if(node.textContent!==text){
    readout(node,text)
    node.title=message('dpsHint')
  }
}

export function records(){
  return `<div class="sf-records">
    <details class="sf-readout" name="sf-bridge-detail" data-readout="batteries">
      <summary>${icon('pulse')}<strong>${label('weapons')}</strong><b>${label('dps')}</b>${icon('next')}</summary>
      <div class="sf-bank-sheet"></div>
    </details>
    <details class="sf-readout" name="sf-bridge-detail" data-readout="watch">
      <summary>${icon('medal')}<strong>${label('crew')}</strong><b>${label('bonuses')}</b>${icon('next')}</summary>
      <div class="sf-duty-sheet"></div>
    </details>
  </div>`
}

function rows(unit,rate){
  const body=unit.spec.loadout.map((gun,index)=>{
    const power=firepower(unit.spec,gun,unit,rate)
    if(!power)return ''
    const title=gunName(gun)+(gun.grade?' II':'')
    const hit=accuracy(unit.spec,gun)
    const mark=unit.id?'':'<span data-aim="'+index+'"></span>'
    return '<tr'+(power.issue?' class="sf-disabled"':'')+'><th scope="row">'+
      '<span>'+(gun.slot+1)+' · '+title+'</span><small>'+
      (power.issue?label(power.issue):score(power.seconds)+' s · '+gun.energy+' ϟ')+mark+'</small></th>'+
      '<td>'+score(power.shield)+'</td><td>'+score(power.hull)+'</td><td>'+hit.total+'%</td></tr>'
  }).join('')
  if(!body)return ''
  return '<table><thead><tr><th scope="col">'+shipName(unit.key)+'</th>'+
    ['shield','hull','accuracy'].map(k=>'<th scope="col">'+label(k)+'</th>').join('')+
    '</tr></thead><tbody>'+body+'</tbody></table>'
}

// The arrow names the contact being tracked by each fire-control team.
// Update the small text node without rebuilding the table or shifting rows.
function assignments(sheet,battle,target){
  for(const node of sheet.querySelectorAll('[data-aim]')){
    const mark=assignedTarget(battle,Number(node.dataset.aim),target)
    const text=mark?.key?(mark===target?' → ':' ↗ ')+shipName(mark.key):
      mark?.selection?' ◆ '+(mark.selection.rock+1):''
    readout(node,text)
  }
}

const changes=unit=>[unit.routing.join('/'),Object.keys(unit.faults).join('/')].join(':')

// Refresh the open sheet only. Keep the active duty and scroll position
// when a fault is repaired or a feed is adjusted mid-battle.
export function updateRecords(panel,state,rate){
  const detail=panel.querySelector('.sf-readout[open]')
  if(!detail)return
  const battle=state.battle,hero=battle.units[0]
  const target=trackedContact(battle)
  const foe=target?.scanned>0?target:null
  const crew=detail.dataset.readout==='watch'
  const sample=crew?(Object.keys(hero.faults).length?Math.floor(battle.time*4):0):
    foe?foe.id+'/'+changes(foe):'-'
  const key=changes(hero)+'|'+sample+'|'+rate.toFixed(2)
  const body=detail.lastElementChild
  if(detail.dataset.sample===key){
    if(!crew)assignments(body,battle,target)
    return
  }
  const scroll=panel.scrollTop
  if(crew){
    const open=Array.from(body.querySelectorAll('[data-post][open]'),(el:HTMLElement)=>el.dataset.post)
    body.innerHTML=dutyList(state.save,hero.spec,hero,rate)
    for(const entry of body.querySelectorAll('[data-post]'))entry.open=open.includes(entry.dataset.post)
  }else{
    body.innerHTML='<small>'+label('dpsHint')+'</small>'+rows(hero,rate)+(foe?rows(foe,rate):'')
    assignments(body,battle,target)
  }
  detail.dataset.sample=key
  if(panel.scrollTop!==scroll)panel.scrollTop=scroll
}
