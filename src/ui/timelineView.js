import {onRoll} from '../engine/retime.js'
import {phaseScore} from '../catalog/score.js'
import {cameraCue} from '../engine/cameraClock.js'
import {shotList} from '../engine/storyboard.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {timecode} from '../i18n/lang.js'
import {compositionShot} from '../engine/impactMotion.js'
import {updateMarkup} from './dom.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const pct=p=>(clamp(p)*100).toFixed(5)+'%'

// Timing handles own gesture state. Recreate those bindings while preserving
// stable clip buttons and keyboard focus when only playback settings changed.
function updateLane(host,markup,handles){
  if(updateMarkup(host,markup))return
  for(const handle of host.querySelectorAll(handles))handle.remove()
  for(const slot of host.children){
    slot.removeAttribute('aria-current')
    slot.style.removeProperty('--played')
  }
}

export function renderLanes(el,{s,total,doc,composition,btn,esc}){
  const sceneShots=doc?.shots??[]
  const phases=doc?(sceneShots.length?sceneShots.map((item,i)=>({
    start:item.at[0],end:item.at[1],
    title:(item.as||'Shot '+(i+1)).replace(/^\d+_/,'').replaceAll('_',' '),
    detail:doc.name
  })):[{start:0,end:1,title:doc.name||'Composition',detail:doc.description||''}]):phaseScore(s,'en')
  const list=doc?[]:shotList(s)
  let shots=list.map(([start,label],i)=>({start:onRoll(s,cameraCue(s,start)),end:onRoll(s,cameraCue(s,list[i+1]?.[0]??1)),title:label}))
  if(composition){
    const {at}=compositionShot(composition)
    const end=Math.min(.995,at+Math.min(.08,(1-at)/2))
    shots=[{start:0,end:at,title:'Approach'},{start:at,end,title:'Contact'},{start:end,end:1,title:'Aftershock'}]
  }else if(doc)shots=phases
  else if(!shots.length)shots=[{start:0,end:1,title:s.viewMode==='normal'||s.shot==='fixed'||s.shieldMode==='still'?'Fixed camera':'Manual shot'}]
  const strikes=(doc?[]:contacts(s)).map(hit=>{
    const at=onRoll(s,hit.at)
    return {...hit,at,span:(onRoll(s,Math.min(1,hit.at+hit.span/s.duration))-at)*s.duration}
  })
  const lane=(array,action)=>array.map(({start,end,title,detail},i)=>{
    const tip=timecode(start*total)+' – '+timecode(end*total)+' · '+title+(detail?' · '+detail:'')
    return btn(action+':'+i,'<span>'+esc(title)+'</span>',tip,'slot','style="left:'+pct(start)+';width:'+pct(end-start)+'"')
  }).join('')
  updateLane(el.effectsLane,lane(phases,'jump'),'.phaseGrip')
  updateLane(el.cameraLane,lane(shots,composition?'shotSeek':list.length?'take':'jump'),'.crCameraKey')
  const markers=composition?'<i class="crContactLine" style="left:'+pct(shots[1].start)+'"></i>':strikes.map((hit,i)=>{
    const width=Math.min(1-hit.at,hit.span/s.duration)
    return btn('contact:'+i,'<i></i><b>'+esc(eventLabel(hit))+'</b>',eventLabel(hit)+' · '+timecode(hit.at*total),'markButton contactMark','style="left:'+pct(hit.at)+';--power:'+Math.min(1,hit.power)+';--tail:'+pct(width)+'"')
  }).join('')||'<span class="noHits">No contacts</span>'
  updateMarkup(el.marks,markers)
  return {phases,shots,strikes}
}
