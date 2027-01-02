import {formatNumber} from '../i18n/runtime.js'
import {milestones,stations} from './crew.js'
import {crewRatings} from './crewRatings.js'
import {icon,label,gunName} from './instruments.js'

const symbols={helm:'logo',gunnery:'pulse',shields:'shield',reactor:'energy',repair:'repair'}
const title=key=>label(key==='shields'?'shield':key)
const weapon=gun=>'#'+(gun.slot+1)+' · '+gunName(gun)+(gun.grade?' II':' I')
const amount=(n,suffix='')=>formatNumber(n,2)+suffix

function change(name,values,suffix=''){
  const delta=values[2]-values[1]
  const gain=delta?'<em>'+(delta>0?'+':'')+amount(delta,suffix)+'</em>':''
  return '<span class="sf-skill-change"><span>'+name+'</span><b>'+amount(values[1],suffix)+
    icon('next')+amount(values[2],suffix)+gain+'</b></span>'
}

function line(name,values,suffix=''){
  const cells=values.map(n=>'<td>'+amount(n,suffix)+'</td>').join('')
  return '<tr><th scope="row">'+name+'</th>'+cells+'</tr>'
}

function equipment(name){
  return '<tr class="sf-skill-part"><th colspan="4" scope="rowgroup">'+name+'</th></tr>'
}

function manifest(save,ship,data){
  const {values:v,batteries,repairs}=data
  const level=key=>label(key)+' · '+label('level',{n:save.tech[key]})
  const core=label('cores.'+ship.core)
  const tuning=save.calibration?' · '+label('calibration')+' '+save.calibration:''
  const first=batteries.find(row=>!row.issue)??batteries[0]
  const draws=ship.supportLoad?line(label('weapons'),v.weapons,'/s')+line(label('support'),v.support,'/s'):''
  return {
    helm:{
      lead:change(label('turnRate'),v.rest,'°/s'),
      detail:equipment(level('drive'))+line(label('atRest'),v.rest,'°/s')+line(label('speed')+' 100%',v.full,'°/s')
    },
    gunnery:{
      lead:first?change(weapon(first.gun)+' · '+label('cycle'),first.cycle,' s'):label('needGun'),
      detail:batteries.map(({gun,accuracy,cycle,issue})=>{
        const note=issue?' · '+label(issue):''
        return equipment(weapon(gun)+' · '+core+note)+line(label('cycle'),cycle,' s')+line(label('accuracy'),accuracy,'%')
      }).join('')
    },
    shields:{
      lead:change(label('shield')+' · 6 ×',v.shield),
      detail:equipment(level('field')+' · '+label('fields.'+ship.fieldType))+
        line(label('capacity')+' × 6',v.shield)+line(label('reflect'),v.reflect,'%')+line(label('surge'),v.surge,'%')
    },
    reactor:{
      lead:change(label('net'),v.net,'/s'),
      detail:equipment(core+tuning)+line(label('capacity'),v.capacity)+line(label('output'),v.output,'/s')+
        draws+line(label('load'),v.load,'/s')+line(label('net'),v.net,'/s')
    },
    repair:{
      lead:change(label('hull'),v.hull,'/s'),
      detail:equipment(level('armor')+tuning)+line(label('hull'),v.hull,'/s')+line(label('spare'),v.spare)+
        line(label('repair'),v.repair,'×')+repairs.map(({key,gun,seconds})=>
          line(gun?weapon(gun):label(key==='reactor'?'core':key),seconds,' s')).join('')
    }
  }
}

function breakdown(key,detail){
  if(!detail)return ''
  return '<table class="sf-skill-table"><thead><tr><th>'+title(key)+'</th>'+
    ['baseStat','crewEquipment','withCrew'].map(k=>'<th scope="col">'+label(k)+'</th>').join('')+
    '</tr></thead><tbody>'+detail+'</tbody></table><small>'+label('crewLegend')+'</small>'
}

export function dutyList(save,model,unit=null,rate?){
  const data=crewRatings(save,model,unit,rate)
  const cards=manifest(save,model,data)
  const duties=stations.map(key=>{
    const {level,xp,next,progress}=data.ranks[key]
    const {lead,detail}=cards[key]
    const rank=label('level',{n:level})+' / '+milestones.length
    const points=formatNumber(xp)+(next?' / '+formatNumber(next):'')+' '+label('xp')
    const summary='<span class="sf-skill-rank">'+icon(symbols[key])+'<strong>'+title(key)+'</strong><span>'+
      rank+'</span><span>'+points+'</span>'+(detail?icon('next'):'')+'</span>'+
      '<span class="sf-training"><i style="width:'+progress*100+'%"></i></span>'+lead
    const card='class="sf-duty" data-post="'+key+'"'
    if(!detail)return '<div '+card+'>'+summary+'</div>'
    return '<details '+card+'><summary>'+summary+'</summary>'+breakdown(key,detail)+'</details>'
  })
  return '<div class="sf-crew-sheet">'+duties.join('')+'</div>'
}
