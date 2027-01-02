import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {t,label as term} from '../i18n/runtime.js'
import {unit as unitText} from './units.js'
import {cameraOf,runtimeReady} from '../core/registry.js'
import {numberFields} from '../core/document/state.js'
import {inSource,onRoll} from '../engine/retime.js'
import {cameraPhase,cameraCue} from '../engine/cameraClock.js'
import {isAutomatic} from '../engine/storyboard.js'
import {timecode} from '../i18n/lang.js'
import {compositionTrack} from '../engine/impactMotion.js'

// Values are intensities. Axis labels and tooltips show the camera's physical output.
const channels=[
  {key:'travel',name:'Lens angle',unit:'°',value:p=>p.fovDeg,base:50,scale:2.6},
  {key:'shake',name:'Camera shift',unit:'cm',value:p=>p.shiftM*100,base:92,scale:2.5},
  {key:'impactBlur',name:'Impact blur',unit:'',value:p=>p.blur,base:92,scale:83}
]
const maximum=key=>Math.round(numberFields[key][2]*(key==='holdMs'?1:100))
const input=(key,name)=>'<label class="impactField '+key+'"><span>'+name+(key==='holdMs'?'':'<em></em>')+'</span>'+
  '<input type="number" min="0" max="'+maximum(key)+'" step="1" data-shot="'+key+'" '+
  'aria-label="'+name+(key==='holdMs'?` ${t('timeline.inMilliseconds')}`:` ${t('timeline.intensityInPercent')}`)+'">'+
  '<small>'+(key==='holdMs'?'ms':'%')+'</small></label>'
export const impactLabels=()=>input('holdMs',t('timeline.hitStop'))+
  channels.map(c=>input(c.key,esc(term('timeline',c.name)))).join('')
export const impactGraph=()=>'<div id="impactGraph"><div class="holdBand"></div>'+
  channels.map(c=>'<div class="curve '+c.key+'"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">'+
    '<path class="baseline" d="M0 '+c.base+'h1000"/><path class="trace"/></svg>'+
    '<button type="button" class="peak" role="slider" aria-label="'+th('workspace.intensity',{name:term('timeline',c.name)})+'" aria-valuemin="0" aria-valuemax="'+maximum(c.key)+'"></button></div>').join('')+
  `<button type="button" class="enableShot">${th('timeline.enableCinematicCamera')}</button></div>`

export function shotCurves(s,track){
  const settings={...s,viewMode:'cinema',shot:'auto',main:true}
  const duration=s.duration/((s.energy??1)*(s.rate??1))
  const curves=channels.map(()=>({path:'',peak:0,at:onRoll(s,track.at)}))
  for(let i=0;i<=300;i++){
    const point=track.sample(settings,cameraPhase(settings,inSource(s,i/300)*duration))
    for(let j=0;j<channels.length;j++){
      const channel=channels[j],curve=curves[j],value=channel.value(point)
      const y=channel.base-value*channel.scale
      curve.path+=(i?'L':'M')+(i*10/3).toFixed(1)+' '+y.toFixed(2)
      if(Math.abs(value)>Math.abs(curve.peak))Object.assign(curve,{peak:value,at:i/300})
    }
  }
  return curves
}
const unit=(key,value)=>key==='holdMs'?value:value/100
const percent=(s,key)=>Math.round(s[key]/unit(key,1))
const clamp=(key,x)=>Math.min(maximum(key),Math.max(0,Math.round(x)))

export function bindImpact(root,change,seek){
  const graph=root.querySelector('#impactGraph'),enable=graph.querySelector('.enableShot')
  const rows=Array.from(graph.querySelectorAll('.curve'),(el:HTMLElement,i)=>({
    line:el.querySelector<SVGElement>('.trace'),handle:el.querySelector<HTMLElement>('.peak'),
    output:root.querySelector('.impactField.'+channels[i].key+' em')
  }))
  const fields=Array.from<HTMLInputElement>(root.querySelectorAll('[data-shot]'))
  let state,track,total,drag=null
  function paint(s){
    const sample=shotCurves(s,track)
    fields.forEach(field=>{field.value=String(percent(s,field.dataset.shot))})
    rows.forEach(({line,handle,output},i)=>{
      const {key,name,unit,base,scale}=channels[i],curve=sample[i]
      line.setAttribute('d',curve.path)
      handle.style.left=curve.at*100+'%'
      handle.style.top=(base-curve.peak*scale)+'%'
      handle.setAttribute('aria-valuenow',String(percent(s,key)))
      handle.setAttribute('aria-valuetext',percent(s,key)+'%')
      const peak=curve.peak.toFixed(unit?1:2)+(unit==='cm'?unitText(' cm'):unit)
      output.textContent=`${t('timeline.peak')} `+peak
      handle.title=t('workspace.peak',{name:term('timeline',name),value:peak,time:timecode(total*curve.at)})
    })
  }
  function commit(key,value){
    const next=unit(key,clamp(key,value))
    if(next!==state[key])change({[key]:next})
    else paint(state)
  }
  for(const field of fields){
    const key=field.dataset.shot
    field.onchange=()=>field.value.trim()===''?paint(state):commit(key,Number(field.value))
    field.onkeydown=e=>{
      if(e.key==='Escape'){e.stopPropagation();paint(state);field.blur()}
      else if(e.key==='Enter'){e.preventDefault();field.blur()}
    }
  }
  rows.forEach(({handle},i)=>{
    const {key}=channels[i]
    handle.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
      e.stopPropagation();e.preventDefault()
      const delta=(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(e.shiftKey?10:1)
      commit(key,e.key==='Home'?0:e.key==='End'?maximum(key):percent(state,key)+delta)
    }
    handle.onpointerdown=e=>{
      if(e.button!==0||drag)return
      e.preventDefault();e.stopPropagation()
      handle.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,y:e.clientY,start:percent(state,key),value:percent(state,key)}
      handle.classList.add('moving')
    }
    handle.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return
      const value=clamp(key,drag.start+(drag.y-e.clientY)*(e.shiftKey?.25:1.5))
      if(value===drag.value)return
      drag.value=value
      paint({...state,[key]:unit(key,value)})
    }
    function finish(e,cancel){
      if(drag?.id!==e.pointerId)return
      const {value}=drag
      drag=null
      handle.classList.remove('moving')
      if(cancel)paint(state)
      else commit(key,value)
    }
    handle.onpointerup=e=>finish(e,false)
    handle.onpointercancel=handle.onlostpointercapture=e=>finish(e,true)
  })
  graph.onclick=e=>{
    if(e.target.closest('button'))return
    const box=graph.getBoundingClientRect()
    seek(total*(e.clientX-box.left)/Math.max(1,box.width))
  }
  enable.onclick=()=>change({viewMode:'cinema',shot:'auto',main:true})
  return (s,duration,visible,shot=null)=>{
    if(shot)s={...s,...shot,rate:1,energy:1,duration,shot:'auto',main:true,cadence:0,cameraCadence:'native',phaseTiming:null,loop:true}
    state=s
    total=duration
    track=visible&&(shot?compositionTrack(shot,total):runtimeReady()&&cameraOf(s).impactTrack?.(s))
    root.classList.toggle('hasImpact',!!track)
    document.body.classList.toggle('impactTime',!!track)
    if(!track)return
    enable.hidden=isAutomatic(s)
    const start=onRoll(s,track.at)
    const band=graph.querySelector('.holdBand')
    band.style.left=start*100+'%'
    band.style.width=track.hold*100+'%'
    const cue=root.querySelector('#impactCue')
    const contact=onRoll(s,cameraCue(s,track.at))
    cue.textContent=`${t('timeline.impact')} `+timecode(total*contact)
    cue.title=`${t('timeline.seekToImpactHold')} `+Math.round(total*track.hold*1000)+unitText(' ms')
    cue.onclick=()=>seek(total*contact)
    paint(s)
  }
}
