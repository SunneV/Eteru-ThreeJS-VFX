import {t} from '../i18n/runtime.js'
import {unit} from './units.js'
import {authoredScore} from '../catalog/score.js'
import {validTiming} from '../engine/retime.js'

export function compatibleTiming(state,timing){
  return validTiming(timing,authoredScore(state))
}

const timingKeys=new Set(['ArrowLeft','ArrowRight','Home','End'])
const pct=u=>(u*100).toFixed(5)+'%'
const seconds=n=>n.toFixed(2)+unit(' s')

// Commit on release. The pointer belongs to the lane, never to a slot which
// may be replaced during a rebuild. A cancelled gesture leaves no undo entry.
export function bindPhaseTiming(lane,phases,s,total,commit){
  const handles=[]
  const score=authoredScore(s)
  const slots=Array.from<HTMLElement>(lane.children)
  let active=null
  function move(i,x){
    const handle=handles[i],left=phases[i-1],right=phases[i]
    const pad=Math.min(.04/total,score[i-1].end-score[i-1].start,score[i].end-score[i].start,
      left.end-left.start,right.end-right.start)
    const lo=left.start+pad,hi=right.end-pad
    const u=Math.min(hi,Math.max(lo,x))
    slots[i-1].style.width=pct(u-left.start)
    slots[i].style.left=pct(u);slots[i].style.width=pct(right.end-u)
    handle.style.left=pct(u)
    handle.setAttribute('aria-valuemin',String(lo*total))
    handle.setAttribute('aria-valuemax',String(hi*total))
    handle.setAttribute('aria-valuenow',String(u*total))
    handle.setAttribute('aria-valuetext',seconds(u*total))
    handle.dataset.value=seconds(u*total)
    return u
  }
  function save(i,u,focus=false){
    if(Math.abs(u-phases[i].start)<1e-6)return
    const timing=score.slice(1).map(({start},j)=>[start,i===j+1?u:phases[j+1].start])
    commit(timing.every(([from,to])=>Math.abs(from-to)<1e-6)?null:timing,u*total)
    if(focus)lane.querySelector('[data-boundary="'+i+'"]')?.focus()
  }
  for(let i=1;i<phases.length;i++){
    const grip=document.createElement('button')
    grip.type='button';grip.className='phaseGrip';grip.dataset.boundary=String(i)
    grip.setAttribute('role','slider')
    grip.setAttribute('aria-label',`${t('timeline.startOf')} `+phases[i].title)
    grip.title=`${t('timeline.dragToRetime')} `+phases[i].title+` ${t('timeline.arrowKeysAdjustBy001S')}`
    lane.appendChild(grip)
    handles[i]=grip
    move(i,phases[i].start)
    grip.onkeydown=e=>{
      if(!timingKeys.has(e.key))return
      e.preventDefault();e.stopPropagation()
      const delta=(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.1:.01)/total
      save(i,move(i,e.key==='Home'?0:e.key==='End'?1:phases[i].start+delta),true)
    }
    grip.onpointerdown=e=>{
      if(e.button!==0||active)return
      e.preventDefault();e.stopPropagation()
      lane.setPointerCapture(e.pointerId)
      active={id:e.pointerId,x:e.clientX,i,u:phases[i].start,width:lane.getBoundingClientRect().width}
      grip.classList.add('moving')
    }
  }
  lane.onpointermove=e=>{
    if(active?.id!==e.pointerId)return
    const {x,i,width}=active
    active.u=move(i,phases[i].start+(e.clientX-x)/Math.max(1,width))
  }
  function finish(e,cancel){
    if(active?.id!==e.pointerId)return
    const {i,u}=active
    active=null
    handles[i].classList.remove('moving')
    if(cancel)move(i,phases[i].start)
    else save(i,u)
  }
  lane.onpointerup=e=>finish(e,false)
  lane.onpointercancel=lane.onlostpointercapture=e=>finish(e,true)
}
