import {translatedHtml} from '../ui/dom.js'
import {t} from '../i18n/runtime.js'
import {classes} from '../combat/space/classes.js'
import {campaignTours} from './patrol.js'
import {arsenal} from './arsenal.js'

export const label=(key:string,args?:Record<string,unknown>)=>translatedHtml('starfield.'+key,args)
export const message=(key:string,args?:Record<string,unknown>)=>t('starfield.'+key,args)
export const code=i=>String(i+1).padStart(2,'0')
export const number=value=>Number(value.toFixed(1))
export const shipName=key=>classes[key].name
export function tourName(tour=0,total=false){
  if(tour>=campaignTours)return label('freePatrol')+' '+(tour-campaignTours+1)
  return label('tour')+' '+(tour+1)+(total?' / '+campaignTours:'')
}

// Stable text nodes keep the bridge readable to assistive technology and
// avoid invalidating the layout between two samples of the same instrument.
export function readout(node,value){
  const next=String(value)
  if(node.textContent!==next)node.textContent=next
}

export function pressed(node,active){
  const value=String(!!active)
  if(node.getAttribute('aria-pressed')!==value)node.setAttribute('aria-pressed',value)
}

const paths={
  hull:'M12 2l8 13-3 6H7l-3-6zM12 2v14m-8-1 8 3 8-3',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.2 2.8c-1.1.5-1.2 1.4-1.2 2.2M12 17v.2',
  flak:'M12 3v4m0 10v4M3 12h4m10 0h4M5 6l4 4m6-1 4-4M7 17l3-3m5 1 4 4M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  medal:'M6 3h12l-2 6-4 3-4-3zM12 12a4.5 4.5 0 1 1 0 9 4.5 4.5 0 1 1 0-9M10 3l2 7 2-7',
  powerGraph:'M3 21h18M5 18v-4h2v4M11 18v-9h2v9M17 18V4h2v14',
  repair:'M21 5a6 6 0 0 1-7.5 7.5l-8.3 8.3a2.1 2.1 0 1 1-3-3l8.3-8.3A6 6 0 0 1 18 2l-4 4 3 3z',
  display:'M3 4h18v13H3zM8 21h8m-4-4v4M7 13v-2m5 2V8m5 5V6',
  track:'M4 10l8-7 8 7M4 20l8-7 8 7-8-3z',
  holdRange:'M7 5H3v14h4M17 5h4v14h-4M7 12h10M9 10l-2 2 2 2m6-4 2 2-2 2',
  stop:'M5 5h14v14H5Z',loop:'M3 11V8a3 3 0 0 1 3-3h14m-4-3 4 3-4 3M21 13v3a3 3 0 0 1-3 3H4m4-3-4 3 4 3',
  logo:'M2 19 12 2l10 17-10-6-10 6Zm5 2 5-3 5 3',
  hangar:'M3 19V9l9-5 9 5v10M7 19v-7h10v7M4 19h16',
  map:'M5 5h4v4H5zM15 16h4v4h-4zM17 3v7m-3-3.5h6M9 8l7 8M3 16l2 2-2 2-2-2z',
  refit:'M4 6h7m5 0h4M4 12h3m5 0h8M4 18h10m5 0h1M11 4h4v4h-4zM7 10h4v4H7zM14 16h4v4h-4z',
  prev:'m14.5 5-7 7 7 7',next:'m9 5 7 7-7 7',back:'M21 12H3m8-8-8 8 8 8',
  credits:'m12 2 9 5v10l-9 5-9-5V7zM16 9l-4-2-4 2v6l4 2 4-2',
  sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6m3-9q6 6 0 12',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  full:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',manual:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15',
  dismiss:'M5 5l14 14m0-14L5 19',reset:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  check:'m4 12 5 5L20 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  plus:'M4 12h16M12 4v16',copy:'M5 5h10v3M5 5v10h3M9 9h11v11H9z',
  play:'M7 4v16l13-8z',pause:'M7 5v14m10-14v14',camera:'M3 7h12v10H3zM15 10l6-3v10l-6-3',
  shield:'m12 2 8 4v5q0 6-8 11-8-5-8-11V6Z',energy:'m14 2-10 12h7l-1 8 10-13h-7z',
  scan:'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16Zm0 8 6-6',
  pulse:'M2 12h5l3-9 4 18 3-9h5',beam:'m3 20 9-12 4 4zM15 3l6 6m-2-7 3 3',
  ion:'m6 4-3 8 3 8M18 4l3 8-3 8M8 12l4-6 4 6-4 6z',
  torpedo:'m6 14 9-10 6-1-1 6-10 9zm-2 3L1 20m6 0-2 2',
  rail:'m6 20 14-14M3 16 16 3M5 12v7h7',broadside:'M4 9h16v6H4zM6 3v3m6-3v3m6-3v3M6 18v3m6-3v3m6-3v3',
  wing:'m2 5 5 10 5 4 5-4 5-10-10 7z',core:'m12 3 8 9-8 9-8-9zM3 4v16m18-16v16',
  jump:'m4 6 6 6-6 6m7-12 6 6-6 6m6-12 6 6-6 6'
}
export function icon(name){
  if(Object.hasOwn(arsenal,name))name=arsenal[name][0].family
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="sf-icon"><path d="${paths[name]}"/></svg>`
}

interface ButtonOptions {
  value?:string|number
  style?:string
  hint?:string
  off?:boolean
  pressed?:boolean
}
export function button(action:string,text:string,{value='',style='',hint='',off=false,pressed}:ButtonOptions={}){
  return `<button type="button" class="sf-btn ${style}" data-sf="${action}" data-value="${value}"
    ${hint?'title="'+hint+'" aria-label="'+hint+'"':''} ${off?'disabled':''}
    ${pressed===undefined?'':'aria-pressed="'+pressed+'"'}>${text}</button>`
}
export const tool=(name,action=name,title=name)=>button(action,icon(name),{hint:label(title),style:'sf-tool'})
export const cost=n=>`<span class="sf-cost">${icon('credits')} ${n}</span>`
export const gunName=gun=>gun.name??label('guns.'+gun.key)
export const role=value=>label('roles.'+value)
export function gunArc(gun){
  if(!gun.mounts?.length)return (gun.key==='broadside'?'2 × ':'')+gun.arc+'°'
  const openings=gun.mounts.map(m=>m.arc+'°')
  if(openings.length===1)return openings[0]
  return openings.every(a=>a===openings[0])?openings.length+' × '+openings[0]:openings.join(' / ')
}
export const gunRange=gun=>gun.min+'–'+gun.range

// Give the same correction before a click and after a rejected tap.
export function rockOrder(info,rate=1){
  const {issue,retained,turn,wait,minimum,maximum,energy}=info
  switch(issue){
    case 'turn':return message(issue)+' '+(turn>0?'↷':'↶')+' '+Math.abs(turn)+'°'
    case 'reload':return message(issue)+' '+Math.max(.1,wait/Math.max(.15,rate)).toFixed(1)+' s'
    case 'near':case 'far':return message(issue)+' · '+minimum+'–'+maximum+' km'
    case 'power':return message(issue)+' · −'+energy+' ⚡'
    case '':return retained?message('rockPierce',{n:Math.round(100*retained)}):message('rockStop')
    default:return message(issue)
  }
}
export const effectLink=id=>`<a class="sf-effect" href="?fx=${id}" target="_blank" rel="noopener">Eteru VFX ↗</a>`
