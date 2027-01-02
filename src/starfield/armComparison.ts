import {fitMounts} from './arsenal.js'
import {canMount} from './catalog.js'
import {accuracy,accuracyLimit} from './accuracy.js'
import {piercing} from './penetration.js'
import {firepower} from './firepower.js'
import {button,icon,label,gunArc,gunName,gunRange,number} from './instruments.js'

export const mark=grade=>grade?'II':'I'

export function mountingIssue(ship,seat,gun){
  if(canMount(ship.key,seat.slot,gun.model))return ''
  const side=gun.family==='broadside'&&!seat.broadside
  return label(side?'sideSocket':'sizeRequired',{size:gun.size})
}

// Preview a new gun on the physical mounting. The fitted gun may already
// have narrowed this station's arc, especially after a railgun purchase.
export const aperture=(seat,gun)=>gunArc({mounts:fitMounts(seat,gun)})

function demonstration(gun,sample){
  const rank=gun.grade
  const demo=label(rank?'advanced':'stock')
  const hint=label('salvoTest')+' · '+gunName(gun)+' '+mark(rank)+' · '+demo
  return button('demo',icon('play')+mark(rank)+'<span>'+demo+'</span>',{value:rank,pressed:sample===rank,hint})
}

function column(gun,ship,seat){
  const warning=gun.energy>ship.capacity
  const draw=warning?'<b class="sf-warning" title="'+label('weakCore')+'">'+gun.energy+' / '+ship.capacity+'</b>':gun.energy
  const area=canMount(ship.key,seat.slot,gun.model)?aperture(seat,gun):'—'
  const depth=Number(piercing(gun).toFixed(2))
  const power=firepower(ship,gun)
  return {shield:gun.shield,hull:gun.hull,dps:power,accuracy:accuracy(ship,gun),energy:draw,cycle:power.seconds,
    angle:area,range:gunRange(gun)+' km',piercing:depth+' km'}
}

function difference(key,column,current){
  if(!current||!['hull','shield','cycle','energy'].includes(key))return ''
  const delta=column[key]-current[key]
  if(!delta)return ''
  return (key==='cycle'||key==='energy'?delta<0:delta>0)?'better':'costlier'
}

function contribution(value,delta=false){
  if(value==null)return '<td>—</td>'
  const format=n=>(delta&&number(n)>0?'+':'')+number(n)
  const text=typeof value==='number'?format(value)+'%':format(value.shield)+' / '+format(value.hull)
  return '<td>'+text+'</td>'
}

function breakdown(key,columns,open){
  const stats=columns.map(column=>column?.[key]),damage=key==='dps'
  const id='sf-'+key+'-bonus'
  const toggle='<button type="button" class="sf-btn" data-sf="showStat" data-value="'+key+'" aria-expanded="'+open+
    '" aria-controls="'+id+'" title="'+label('breakdown')+'">'+label(key)+icon('next')+'</button>'
  const totals=stats.map(p=>contribution(damage?p:p?.total)).join('')
  const summary='<tbody><tr data-stat="'+key+'"><th scope="row">'+toggle+'</th>'+totals+'</tr></tbody>'
  const parts=damage?[['base','baseStat'],['generator','core'],['crew','crew'],['routing','allocation']]:
    [['base','baseStat'],['weapon','weapons'],['crew','crew']]
  if(stats.some(p=>p?.issue==='weakCore'))parts.push(['capacity','weakCore'])
  const sources=parts.map(([field,title])=>'<tr data-source="'+field+'"><th scope="row">'+label(title)+'</th>'+
    stats.map(p=>contribution(p?.[field],field!=='base')).join('')+'</tr>').join('')
  const hint=damage?label('dpsHint'):label('accuracy')+' · '+label('max')+' '+accuracyLimit+'%'
  return summary+'<tbody class="sf-bonus" id="'+id+'"'+(open?'':' hidden')+'><tr><td colspan="4">'+
    hint+'</td></tr>'+sources+'</tbody>'
}

// Compare full salvos on the same station. Only penetration is per round.
export function armComparison(ship,seat,current,pair,sample,showStat){
  const columns=[current,...pair].map(gun=>gun&&column(gun,ship,seat))
  function rows(keys){
    return '<tbody>'+keys.map(key=>{
      const hint=key==='piercing'?' title="'+label('stoneDepth')+'"':''
      const cells=columns.map((col,i)=>{
        if(!col)return '<td>—</td>'
        const text=key==='cycle'?number(col.cycle)+' s':col[key]
        return '<td class="'+(i?difference(key,col,columns[0]):'')+'">'+text+'</td>'
      }).join('')
      return '<tr data-stat="'+key+'"><th scope="row"'+hint+'>'+label(key)+'</th>'+cells+'</tr>'
    }).join('')+'</tbody>'
  }
  const title=pair.map(gun=>'<th scope="col">'+demonstration(gun,sample)+'</th>').join('')
  const installed=current?label('installed'):label('empty')
  return '<table class="sf-arm-table"><thead><tr><th>'+label('salvoTest')+'</th><th scope="col">'+installed+'</th>'+
    title+'</tr></thead>'+rows(['shield','hull'])+breakdown('dps',columns,showStat==='dps')+
    breakdown('accuracy',columns,showStat==='accuracy')+rows(['energy','cycle','angle','range','piercing'])+'</table>'
}
