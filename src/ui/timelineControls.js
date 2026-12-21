import {t,formatNumber} from '../i18n/runtime.js'
import {bindPhaseTiming} from './phaseTiming.js'
import {bindCameraKeys} from './cameraEditor.js'
import {bindDuration} from './durationField.js'
import {bindImpact} from './impactTrack.js'
import {compositionShot} from '../engine/impactMotion.js'
import {icon} from './icons.js'
import {updateMarkup} from './dom.js'
import {timecode} from '../i18n/lang.js'

const pct=p=>(Math.max(0,Math.min(1,p))*100).toFixed(5)+'%'
const precision=(n,dec=2)=>formatNumber(n,dec,dec)

export function bindTimelineControls(root,{change,seek,notify}){
  const updateDuration=bindDuration(root,change,notify)
  const updateImpact=bindImpact(root,change,seek)
  return function update(el,{source,documentView,combat,compact,nle,composition}){
    const editable=!!source&&!documentView&&!combat&&!!change
    const total=Number(el.scrub.max)
    const composing=!!source&&documentView&&!combat&&document.body.classList.contains('creativeActive')
    updateDuration(source,total,composing||(editable&&source.shieldMode!=='still'))
    const shot=composing&&composition?compositionShot(composition):null
    updateImpact(source,total,(editable||!!shot)&&!compact&&!nle,shot)
  }
}

export function bindLaneControls(root,el,{s,doc,composition,phases,total,change,seek,retime}){
  el.repeat.setAttribute('aria-pressed',String(s.repeat))
  el.repeat.title=s.repeat?t('timeline.loopEnabled'):t('timeline.playOnce')
  el.repeat.setAttribute('aria-label',el.repeat.title)
  el.phaseButtons=Array.from(el.effectsLane.children)
  const reset=root.querySelector('#phaseReset')
  reset.disabled=!!doc||!s.phaseTiming
  reset.title=doc?t('timeline.sceneTimeline'):s.phaseTiming?t('timeline.restoreOriginalPhaseTiming'):t('timeline.dragTheDividersBetweenPhasesToChange')
  updateMarkup(reset,doc?icon('layers')+(composition?t('common.effect'):t('controls.shot')):s.phaseTiming?icon('restart')+t('common.reset'):icon('layers')+t('common.effect'))
  if(doc){
    el.effectsLane.onpointermove=el.effectsLane.onpointerup=null
    el.effectsLane.onpointercancel=el.effectsLane.onlostpointercapture=null
  }else bindPhaseTiming(el.effectsLane,phases,s,total,retime)
  el.shotButtons=Array.from(el.cameraLane.children)
  if(composition?.cameraTrack?.keys?.length)bindCameraKeys(el.cameraLane,composition.cameraTrack.keys,total,seek,change)
  el.hits=Array.from(el.marks.querySelectorAll('button'))
}

export function renderTicks(el,view,viewport=el.lanes.clientWidth){
  el.viewport=viewport
  const total=Number(el.scrub.max)
  const approx=(viewport||830)*view
  if(el.tickWidth===approx&&el.tickTotal===total)return
  el.tickWidth=approx;el.tickTotal=total
  const unit=total/Math.max(2,Math.floor(approx/72))
  const base=10**Math.floor(Math.log10(unit))
  const step=[1,2,2.5,5,10].find(d=>d*base>=unit)*base
  const count=Math.floor(total/step)
  let html=''
  for(let i=0;i<=count;i++){
    const left=i*step/total
    if(left>.975)break
    html+='<span style="left:'+pct(left)+'">'+precision(i*step,step>=1&&Number.isInteger(step)?0:step>=.1&&Number.isInteger(step*10)?1:2)+'</span>'
  }
  updateMarkup(el.ruler,html)
  el.roll.style.setProperty('--step',(100*step/total)+'%')
}

export function renderSelection(el,a,b,region){
  const total=+el.scrub.max,has=a!=null||b!=null
  el.selection.hidden=!has
  const start=Math.min(a??0,b??1),end=Math.max(a??0,b??1)
  el.selection.style.left=pct(start);el.selection.style.width=pct(end-start)
  el.clearRegion.hidden=!has
  el.rangeLoop.setAttribute('aria-pressed',String(!!region))
  el.rangeLoop.querySelector('span').textContent=has?'A–B':t('timeline.phase')
  for(const [button,p,letter] of [[el.inPoint,a,'A'],[el.outPoint,b,'B']]){
    button.setAttribute('aria-pressed',String(p!=null))
    button.textContent=letter
    if(p!=null)button.title=letter+' · '+timecode(total*p)
    else button.title=letter==='A'?t('timeline.setRangeStart'):t('timeline.setRangeEnd')
  }
  el.selection.classList.toggle('playing',!!region)
}
