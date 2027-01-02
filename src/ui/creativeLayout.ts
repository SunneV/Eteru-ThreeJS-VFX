import {t,onLanguageChange} from '../i18n/runtime.js'
import {translatedHtml as th} from './dom.js'
import {listeners} from '../engine/listeners.js'
import {preferences} from './preferences.js'

// Positions of floating panels are relative to the space left above the tracks.
const key='eteru.creative.docks.v2'
const dockSides=new Set(['left','right','free'])
const initial=()=>{const value={
  creativeShelf:{side:'free',width:266,x:0,y:0},
  creativeInspector:{side:'free',width:310,x:1,y:0},
  tracks:null
};return value as typeof value & {cameraHeight?:number}}
const bound=(n,min,max)=>Math.max(min,Math.min(max,n))
function read(){
  const layout=initial()
  const saved=preferences.read(key,null)
  for(const k of ['creativeShelf','creativeInspector']){
    const p=saved?.[k]
    if(p&&dockSides.has(p.side)&&Number.isFinite(p.width)&&Number.isFinite(p.x??0)
      &&Number.isFinite(p.y??0)&&Number.isFinite(p.height??0))
      layout[k]={side:p.side,width:p.width,x:p.x,y:p.y,height:p.height}
  }
  if(Number.isFinite(saved?.tracks))layout.tracks=saved.tracks
  if(Number.isFinite(saved?.cameraHeight))layout.cameraHeight=saved.cameraHeight
  return layout
}
const grip='<span class="crGrip" aria-hidden="true">⠿</span>'
export const dockTools=()=>grip+`<button type="button" class="crDock" data-dock="left" title="${th('creative.dockLeft')}" aria-label="${th('creative.dockLeft')}">◧</button>
  <button type="button" class="crDock" data-dock="right" title="${th('creative.dockRight')}" aria-label="${th('creative.dockRight')}">◨</button>`
export const resizeTools=()=>`<button class="crResize" type="button" aria-label="${th('creative.resizePanel')}" title="${th('creative.resizePanelTip')}" data-resize></button>`

export function bindCreativeLayout(root){
  const {on,dispose:clear}=listeners()
  const area=root.querySelector('.crPaneArea'),body=document.body
  const panels=[...area.children]
  const paneSwitch=root.querySelector('.crPaneSwitch')
  // Narrow screens share one panel slot. Never persist phone dimensions as desktop docks.
  function showPanel(id){
    area.dataset.panel=id
    for(const button of paneSwitch.querySelectorAll('button')){
      button.setAttribute('aria-expanded',String(id===button.dataset.pane))
    }
  }
  showPanel('creativeShelf')
  let layout=read(),drag=null
  function save(){preferences.write(key,layout)}
  function update(){
    if(root.hidden)return
    const {width:w,height:h}=area.getBoundingClientRect()
    if(!w||!h)return
    const compact=paneSwitch.offsetWidth>0
    const offset={left:0,right:0}
    for(const panel of panels){
      if(panel.hidden)continue
      const model=layout[panel.id],collapsed=panel.classList.contains('collapsed')
      if(compact){
        if(collapsed&&area.dataset.panel===panel.id)showPanel('')
        Object.assign(panel.style,{left:'0',top:'0',width:'100%',height:collapsed?'32px':'min(100%, max(280px, 60%))'})
        continue
      }
      const width=bound(model.width,Math.min(236,w),Math.min(w,Math.max(266,Math.min(530,w*.36))))
      const height=collapsed?32:bound(model.height||(model.side==='free'?Math.min(h,665):h),Math.min(h,176),h)
      const x=model.side==='left'?0:model.side==='right'?w-width:(model.x??.5)*(w-width)
      const y=model.side==='free'?(model.y??0)*(h-height):0
      panel.dataset.dockSide=model.side
      Object.assign(panel.style,{left:Math.round(x)+'px',top:Math.round(y)+'px',width:width+'px',height:height+'px'})
      for(const b of panel.querySelectorAll('[data-dock]'))b.setAttribute('aria-pressed',String(b.dataset.dock===model.side))
      if(model.side!=='free'&&!collapsed)offset[model.side]=width+6
    }
    if(w-offset.left-offset.right<320)offset.left=offset.right=0
    body.style.setProperty('--cr-left',offset.left+'px')
    body.style.setProperty('--cr-right',offset.right+'px')
    body.dataset.inspectorDock=layout.creativeInspector.side
    const count=root.querySelectorAll('.crLayerPill').length+document.querySelectorAll('.nleLaneRow[data-row-id^="cue:"]').length
    const fit=Math.min(Math.max(204,97+count*30),Math.max(168,innerHeight*.27))
    body.style.setProperty('--cr-tracks',bound(layout.tracks??fit,134,Math.max(134,innerHeight*.49))+'px')
    body.style.setProperty('--cr-camera-height',bound(layout.cameraHeight??310,225,Math.max(225,innerHeight*.49))+'px')
  }
  function dock(panel,side){
    const p=layout[panel.id],other=panels.find(x=>x!==panel)
    const neighbor=layout[other.id]
    if(neighbor.side===side)neighbor.side=side==='left'?'right':'left'
    else if(neighbor.side==='free'&&neighbor.x===(side==='left'?0:1))neighbor.x=1-neighbor.x
    p.side=side;p.height=0
    update();save()
  }
  on(root,'click',e=>{
    const pane=e.target.closest('[data-pane]')?.dataset.pane
    if(pane)showPanel(area.dataset.panel===pane?'':pane)
    const button=e.target.closest('[data-dock]')
    if(button)dock(button.closest('.crPaneArea > *'),button.dataset.dock)
    if(e.target.closest('[data-layout-reset]')){layout=initial();update();save()}
  })
  on(root,'dblclick',e=>{
    if(paneSwitch.offsetWidth)return
    const panel=e.target.closest('.crPaneArea > *')
    if(!panel||!e.target.closest('.crHead,[data-resize]')||e.target.closest('button:not([data-resize])'))return
    const defaults=initial()[panel.id]
    layout[panel.id]=defaults;update();save()
  })
  on(root,'keydown',e=>{
    if(!e.target.matches('[data-resize]')||!/^Arrow/.test(e.key))return
    const panel=e.target.closest('.crPaneArea > *'),model=layout[panel.id]
    e.preventDefault();e.stopPropagation()
    if(e.key==='ArrowUp'||e.key==='ArrowDown')model.height=panel.offsetHeight+(e.key==='ArrowUp'?-12:12)
    else model.width=panel.offsetWidth+(e.key==='ArrowLeft'?-12:12)*(model.side==='right'?-1:1)
    update();save()
  })
  on(area,'pointerdown',e=>{
    const panel=e.target.closest('.crPaneArea > *')
    if(!panel||e.button!==0||paneSwitch.offsetWidth)return
    for(const p of panels)p.classList.toggle('front',p===panel)
    const resize=!!e.target.closest('[data-resize]')
    if(!resize&&(!e.target.closest('.crHead')||e.target.closest('button,input,select')))return
    e.preventDefault()
    const box=panel.getBoundingClientRect(),space=area.getBoundingClientRect()
    drag={panel,resize,id:e.pointerId,x:e.clientX,y:e.clientY,box,space,initial:{...layout[panel.id]}}
    area.setPointerCapture(e.pointerId)
    panel.classList.add('moving')
  })
  on(area,'pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const {panel,box,space,initial:p}=drag,m=layout[panel.id]
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.started&&Math.hypot(dx,dy)<3)return
    drag.started=true
    if(drag.resize){
      m.width=bound(box.width+dx*(p.side==='right'?-1:1),236,Math.max(266,Math.min(530,space.width*.36)))
      m.height=bound(box.height+dy,176,space.height)
      if(p.side==='free'){
        m.x=bound((box.left-space.left)/Math.max(1,space.width-m.width),0,1)
        m.y=bound((box.top-space.top)/Math.max(1,space.height-m.height),0,1)
      }
    }else{
      m.side='free'
      if(!panel.classList.contains('collapsed'))m.height=box.height
      m.x=bound((box.left-space.left+dx)/Math.max(1,space.width-box.width),0,1)
      m.y=bound((box.top-space.top+dy)/Math.max(1,space.height-box.height),0,1)
      drag.snap=e.clientX-space.left<50?'left':space.right-e.clientX<50?'right':''
      area.dataset.snap=drag.snap
    }
    update()
  })
  function end(e){
    if(drag?.id!==e.pointerId)return
    const {panel,snap,initial:old}=drag
    drag=null
    if(e.type==='pointercancel')layout[panel.id]=old
    else if(snap)dock(panel,snap)
    panel.classList.remove('moving')
    delete area.dataset.snap
    update();save()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(area,name,end)
  const observer=globalThis.ResizeObserver&&new ResizeObserver(update)
  observer?.observe(area)
  const trackHandle=document.createElement('button')
  trackHandle.type='button'
  trackHandle.id='crTrackHeight'
  function localizeHandle(){
    trackHandle.title=t('creative.resizeTimelineTip')
    trackHandle.setAttribute('aria-label',t('creative.resizeTimeline'))
  }
  localizeHandle()
  const stop=onLanguageChange(localizeHandle)
  root.appendChild(trackHandle)
  function tracks(h){
    if(body.classList.contains('crCamera'))layout.cameraHeight=bound(h,225,Math.max(225,innerHeight*.49))
    else layout.tracks=bound(h,134,Math.max(134,innerHeight*.49))
    update()
  }
  let grab
  trackHandle.onpointerdown=e=>{
    if(e.button)return
    e.preventDefault()
    grab={y:e.clientY,h:document.getElementById('score').offsetHeight}
    trackHandle.setPointerCapture(e.pointerId)
  }
  trackHandle.onpointermove=e=>{if(grab)tracks(grab.h+grab.y-e.clientY)}
  trackHandle.onlostpointercapture=()=>{grab=null;save()}
  trackHandle.ondblclick=()=>{layout[body.classList.contains('crCamera')?'cameraHeight':'tracks']=null;update();save()}
  trackHandle.onkeydown=e=>{
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
    e.preventDefault();e.stopPropagation();tracks(document.getElementById('score').offsetHeight+(e.key==='ArrowUp'?16:-16));save()
  }
  return {update,showPanel,dispose(){stop();clear();observer?.disconnect();trackHandle.remove()}}
}
