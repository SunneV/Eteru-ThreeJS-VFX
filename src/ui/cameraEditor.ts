import {t,formatNumber} from '../i18n/runtime.js'
import {translatedHtml as th} from './dom.js'
import {keyIndex,moveKey} from '../core/cameraKeys.js'
import {icon} from './icons.js'

const button=(key,title,active=null)=>`<button type="button" data-cr="camera:${key}"${active==null?'':' aria-pressed="'+active+'"'}>${title}</button>`
const vector=(key,label,pose)=>`<div class="crCoords"><strong>${label}</strong>${pose[key].map((v,i)=>`<label>${'XYZ'[i]}
  <input type="number" step=".05" min="-250" max="250" data-precise="frame:${key}:${i}" value="${+v.toFixed(3)}" aria-label="${label} ${'XYZ'[i]}"></label>`).join('')}</div>`

export function cameraTools(tool,grid){
  return [['orbit','rotate',th('creativeCamera.orbit')],['pan','move',th('creativeCamera.pan')],['zoom','plus',th('creativeCamera.zoom')],['grid','grid',th('creativeCamera.thirds')]].map(([key,glyph,label],i)=>
    `<button type="button" class="crBeltBtn" data-cr="camera:${key}" aria-pressed="${key==='grid'?grid:key===tool}" title="${label} (${i+1})">${icon(glyph)}${label}<kbd>${i+1}</kbd></button>`).join('')
}
export function framePanel(pose,slider){
  return `<div class="crSection crFrame">
    <div class="crCameraActions">${button('front',th('creativeCamera.front'))}${button('side',th('creativeCamera.side'))}${button('top',th('creativeCamera.top'))}${button('center',th('creativeCamera.center'))}</div>
    ${vector('eye',th('creativeCamera.eye'),pose)}${vector('aim',th('creativeCamera.aim'),pose)}
    ${slider('frame:fov',t('creativeCamera.fov'),pose.fov,24,80,.1,'°')}
    ${slider('frame:roll',t('creativeCamera.roll'),pose.roll,-180,180,.5,'°')}
    <div class="crRowHead"><h4>${th('creativeCamera.keyframes')}</h4><small id="crKeyTime"></small></div>
    <div class="crCameraActions">
      <button data-cr="camera:prev" title="${th('creativeCamera.prev')}" aria-label="${th('creativeCamera.prev')}">◀</button>
      <button data-cr="camera:key" title="${th('creativeCamera.insert')}">◆ ${th('creativeCamera.addKey')}</button>
      <button data-cr="camera:next" title="${th('creativeCamera.next')}" aria-label="${th('creativeCamera.next')}">▶</button>
      <button data-cr="camera:delete" title="${th('creativeCamera.delete')}" aria-label="${th('creativeCamera.delete')}">${icon('trash')}</button>
      <select aria-label="${th('creativeCamera.interpolation')}" data-cr-field="frame:ease">
        <option value="smooth">${th('creativeCamera.smooth')}</option><option value="linear">${th('creativeCamera.linear')}</option><option value="hold">${th('creativeCamera.hold')}</option>
      </select>
    </div>
    <div class="crCameraActions">${button('store',th('creativeCamera.save'))}${button('recall',th('creativeCamera.recall'))}</div>
  </div>`
}

export function syncFrame(root,pose,shot,p,duration){
  const time=root.querySelector('#crKeyTime')
  if(!time)return
  const keys=shot.keys??[],index=keyIndex(keys,p)
  const control=key=>root.querySelector('[data-cr="camera:'+key+'"]')
  const label=formatNumber(p*duration,2,2)+' s · '+t('creativeCamera.keys',{count:keys.length},keys.length)
  if(time.textContent!==label)time.textContent=label
  control('prev').disabled=!keys.some(k=>k.at<p-.0001)
  control('next').disabled=!keys.some(k=>k.at>p+.0001)
  control('delete').disabled=index<0
  control('recall').disabled=!shot.eye&&!keys.length
  const add=control('key'),action='◆ '+(index<0?t('creativeCamera.addKey'):t('creativeCamera.update'))
  if(add.textContent!==action)add.textContent=action
  const ease=root.querySelector('[data-cr-field="frame:ease"]')
  ease.disabled=index<0
  if(ease!==document.activeElement)ease.value=keys[index]?.ease??'smooth'
  for(const field of root.querySelectorAll('[data-precise^="frame:"],[type=range][data-cr-field^="frame:"]')){
    if(field===document.activeElement)continue
    const [,key,i]=(field.dataset.precise??field.dataset.crField).split(':')
    const value=+(i==null?pose[key]:pose[key][i]).toFixed(3)
    if(+field.value===value)continue
    field.value=value
    if(field.type==='range')field.style.setProperty('--pct',(value-field.min)/(field.max-field.min)*100+'%')
  }
}

// Dragging a diamond previews time and commits a single reversible edit on release.
export function bindCameraKeys(lane,keys,total,seek,change){
  for(const [index,key] of keys.entries()){
    const mark=document.createElement('button')
    mark.type='button'
    mark.className='crCameraKey'
    mark.textContent='◆'
    mark.dataset.keyIndex=index
    mark.title=t('creativeCamera.retime',{index:index+1,time:formatNumber(key.at*total,3,3)})
    mark.setAttribute('aria-label',mark.title)
    const set=p=>{mark.style.left='clamp(8px,'+p*100+'%,100% - 8px)'}
    set(key.at)
    let drag
    function commit(p){
      const updated=moveKey(keys,index,p)
      const at=updated===keys?key.at:p
      if(updated!==keys&&at!==key.at)change({keys:updated})
      seek(at*total)
    }
    mark.onpointerdown=e=>{
      if(e.button!==0)return
      e.stopPropagation();e.preventDefault()
      mark.setPointerCapture(e.pointerId)
      mark.focus({preventScroll:true})
      drag={x:e.clientX,at:key.at}
    }
    mark.onpointermove=e=>{
      if(!drag)return
      drag.at=Math.max(0,Math.min(1,key.at+(e.clientX-drag.x)/lane.getBoundingClientRect().width))
      set(drag.at)
      seek(drag.at*total)
    }
    mark.onpointerup=()=>{if(drag){const {at}=drag;drag=null;set(key.at);commit(at)}}
    mark.onlostpointercapture=mark.onpointercancel=()=>{if(drag){set(key.at);drag=null}}
    mark.onclick=e=>{e.stopPropagation();if(e.detail===0)seek(key.at*total)}
    mark.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Delete'].includes(e.key))return
      e.preventDefault();e.stopPropagation()
      if(e.key==='Delete')change({keys:keys.filter((_,i)=>i!==index)})
      else commit(Math.max(0,Math.min(1,key.at+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.1:.01)/total)))
    }
    lane.appendChild(mark)
  }
}
