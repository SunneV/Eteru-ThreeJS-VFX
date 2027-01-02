import {button,icon,label,message} from './instruments.js'
import {clamp} from './tactics.js'

// Triangle coordinates are normalized to the SVG's drawing area. Two
// feeds per system remain online at the three preset corners.
export function allocation(x,y){
  const down=clamp(y,0,1)
  const right=clamp(x-.5*(1-down),0,down)
  const point=[down-right,1-down,right].map(n=>n*6)
  const result=point.map(n=>2+Math.floor(n))
  for(let spare=12-result[0]-result[1]-result[2];spare>0;spare--){
    let best=0
    for(let i=1;i<3;i++)if(point[i]-result[i]>point[best]-result[best])best=i
    result[best]++
  }
  return result
}

export function marker(routing){
  const p=routing.map(n=>Math.max(0,n-2)),sum=p[0]+p[1]+p[2]
  return [(p[2]+.5*p[1])/sum,(p[0]+p[2])/sum]
}

const channels=['drive','shield','weapons']
export function diverter(){
  const corners=channels.map((key,i)=>button('routeTip',icon(key==='drive'?'logo':key==='shield'?'shield':'pulse')+'<b></b>',
    {hint:label(key),value:i,style:'sf-tip'})).join('')
  return `<div class="sf-triad" aria-label="${label('allocation')}">
    <button class="sf-diverter" data-power type="button" aria-label="${label('powerHint')}" title="${label('powerHint')}">
    <svg viewBox="0 0 120 104" aria-hidden="true">
      <defs>
        ${['#6adfc0','#7ddcff','#ffb46b'].map((h,i)=>`<radialGradient id="sf-valve-${i}" cx="${[0,.5,1][i]}" cy="${i===1?0:1}" r=".85">
          <stop stop-color="${h}" stop-opacity=".55"/><stop offset="1" stop-color="${h}" stop-opacity="0"/></radialGradient>`).join('')}
      </defs>
      <path d="M60 0 120 104H0Z" fill="#060f19"/>
      ${channels.map((_,i)=>`<path d="M60 0 120 104H0Z" fill="url(#sf-valve-${i})"/>`).join('')}
      <path d="M60 0 120 104H0Z" fill="none" stroke="#92c8e8" stroke-opacity=".62"/>
      <path d="M30 52H90L60 104ZM0 104 90 52M120 104 30 52M60 104V0" fill="none" stroke="#bce7ff" stroke-opacity=".24" stroke-dasharray="2 3"/>
      <path class="sf-flow" fill="none" stroke="#ceefff" stroke-opacity=".55"/>
      <g class="sf-point"><circle r="9" stroke="#ddf8ff" fill="#142334"/><circle r="4.3" fill="#eafbff"/></g>
    </svg></button>${corners}
  </div>`
}
export function displayPower(root,unit){
  const triangle=root.querySelector('.sf-triad')
  const id=unit.routing.join('/')
  if(triangle.dataset.split===id)return
  triangle.dataset.split=id
  const [u,v]=marker(unit.routing),x=120*u,y=104*v
  triangle.querySelector('.sf-point').setAttribute('transform','translate('+x+' '+y+')')
  triangle.querySelector('.sf-flow').setAttribute('d','M60 0L'+x+' '+y+' 0 104M120 104L'+x+' '+y)
  triangle.querySelectorAll('.sf-tip').forEach((el,i)=>{
    el.querySelector('b').textContent=unit.routing[i]
    el.setAttribute('aria-label',message(channels[i])+' '+unit.routing[i]+' / 12')
  })
}
