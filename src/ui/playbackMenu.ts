import {cueText} from '../i18n/catalogText.js'
import {t,label,formatNumber} from '../i18n/runtime.js'
import {displayedCue,inSource,onRoll} from '../engine/retime.js'
import {cameraCue} from '../engine/cameraClock.js'
import {shotList} from '../engine/storyboard.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {poseRate} from '../engine/clock.js'
import {timecode} from '../i18n/lang.js'
import {btn,num,tick,pressed} from './editorButtons.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'

const markTime=x=>formatNumber(x,2,2)
export const frameDuration=state=>Number(state.cadence)>0?1/(Number(state.cadence)*state.rate*state.energy):state.cadence==='auto'&&state.style==='toon'?1/(15*state.rate*state.energy):1/(state.hz||60)

export function cueTime({name,key},state,span,marks,currentDoc){
  if(name==='cue'){
    const event=state.cine?.[key]
    if(Number.isFinite(event))return displayedCue(state,event,poseRate(state))*span+.000001
  }
  if(name==='take'){
    const take=shotList(state)[+key]
    if(take)return onRoll(state,cameraCue(state,take[0]))*span+.00001
  }
  if(name==='contact'){
    const event=contacts(state)[+key]
    if(event)return displayedCue(state,event.at,poseRate(state))*span+.00001
  }
  if(name==='jump'){
    const mark=marks[+key]?.[0]
    if(mark==null)return
    if(currentDoc)return mark*span
    return displayedCue(state,inSource(state,mark),poseRate(state))*span+.000001
  }
}

export function phaseMenu(menu,{state,span,marks,currentDoc,lastPhase}){
  const $=selector=>menu.ownerDocument.querySelector(selector)
  const takes=currentDoc?[]:shotList(state).map(([v,name])=>[v,cueText(name)])
  const events=currentDoc?[]:contacts(state)
  menu.innerHTML=`<div class="paper menu phases"><div class="phaseHead"><b>${th('controls.timeline')}</b><span>`+timecode(span)+'</span></div>'+
    marks.map(([v,label],i)=>btn('jump:'+i,'<span>'+esc(label)+'</span><b>'+markTime(span*v)+' – '+timecode(span*(marks[i+1]?.[0]??1))+'</b>',label,'flat'+(i===lastPhase?' on':''))).join('')+
    (takes.length?`<div class="phaseHead"><b>${th('controls.shots2')}</b></div>`+takes.map(([a,label],i)=>btn('take:'+i,'<span>'+esc(label)+'</span><b>'+timecode(onRoll(state,cameraCue(state,a))*span)+'</b>',label,'flat')).join(''):'')+
    (events.length?'<div class="hitList">'+events.map((e,i)=>btn('contact:'+i,'<span>'+esc(cueText(eventLabel(e)))+'</span><b>'+timecode(displayedCue(state,e.at,poseRate(state))*span)+'</b>',cueText(eventLabel(e)),'flat')).join('')+'</div>':'')+
    '<div class="row">'+btn('frameBack',icon('left')+t('common.frame'),t('controls.previousFrame'),'flat')+btn('frameNext',t('common.frame')+icon('right'),t('controls.nextFrame'),'flat')+'</div></div>'
  const el=menu.firstElementChild,box=$('#phaseName').getBoundingClientRect()
  el.style.left=Math.max(9,Math.min(innerWidth-el.offsetWidth-9,box.x+box.width/2-el.offsetWidth/2))+'px'
  el.style.top=Math.max(7,Math.min(innerHeight-el.offsetHeight-7,box.y<innerHeight/2?box.bottom+15:box.y-el.offsetHeight-10))+'px'
}

export function settingMenu(menu,name,current,qualityLabels){
  const $=selector=>menu.ownerDocument.querySelector(selector)
  const speedOptions=[.1,.25,.5,1,1.5,2].map(n=>[n,num(n)+'×'])
  const options=name==='speed'?speedOptions:Object.entries(qualityLabels).map(([k,name])=>[k,label('editorTerms',name)])
  menu.innerHTML='<div class="menu paper">'+options.map(([k,label])=>btn('pick:'+name+':'+k,esc(label)+tick(k,current),label,'flat'+(k===current?' on':''),pressed(k===current))).join('')+'</div>'
  const el=menu.firstElementChild,rect=$('#'+name).getBoundingClientRect()
  el.style.left=Math.min(window.innerWidth-el.offsetWidth-12,Math.max(12,rect.x+rect.width/2-el.offsetWidth/2))+'px'
  el.style.top=Math.max(7,rect.top-el.offsetHeight-9)+'px'
}
