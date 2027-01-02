import {systems} from './catalog.js'
import {button,code,icon,label} from './instruments.js'

export function starChart(index,cleared){
  const nodes=systems.map((sys,i)=>{
    const status=i<cleared?'cleared':i>cleared?'locked':'available'
    const hint=sys.name+' · '+label(status,i>cleared?{name:systems[i-1].name}:undefined)
    const badge=icon(i<cleared?'check':i>cleared?'lock':'logo')
    const name=`<span class="sf-place">${badge}<span>${sys.name}</span><b>${code(i)}</b></span>`
    return `<div class="sf-waypoint">${button('system',name,{value:i,style:'sf-world '+status,pressed:i===index,hint})}</div>`
  })
  return `<div class="sf-atlas sf-window" role="group" aria-label="${label('map')}">${nodes.join('')}</div>`
}

export function mapClock(paused){
  const hint=label(paused?'resume':'pause')+' · '+label('map')
  return button('orbits',icon(paused?'play':'pause'),{style:'sf-tool sf-clock',hint,pressed:!!paused})
}
