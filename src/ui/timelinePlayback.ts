import {t as msg,formatNumber} from '../i18n/runtime.js'
import {displayedCue,inSource,onRoll,sourceSeconds} from '../engine/retime.js'
import {cameraTime} from '../engine/cameraClock.js'
import {poseRate} from '../engine/clock.js'
import {updateMarkup} from './dom.js'
import {icon} from './icons.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const pct=p=>(clamp(p)*100).toFixed(5)+'%'
const precision=(n,dec=2)=>formatNumber(n,dec,dec)
const indexAt=(events,t)=>Math.max(0,events.findLastIndex(e=>e.start<=t+1e-8))
export function visibleStart(s,p){
  const hz=poseRate(s)
  return displayedCue(s,inSource(s,p),hz)
}

function syncCombat(el,combat,s,seconds,running){
  const repeat=s.repeat!==false
  if(repeat!==combat.repeat){
    combat.repeat=repeat
    el.repeat.setAttribute('aria-pressed',String(repeat))
    el.repeat.title=repeat?msg('timeline.loopEnabled'):msg('timeline.playOnce')
    el.repeat.setAttribute('aria-label',el.repeat.title)
  }
  const replay=!repeat&&!running&&seconds>=combat.duration
  const mode=running?'pause':replay?'restart':'play'
  if(mode!==combat.mode){
    combat.mode=mode
    el.toggle.title=running?msg('navigation.pauseSpace'):replay?msg('navigation.replaySpace'):msg('navigation.playSpace')
    el.toggle.setAttribute('aria-label',el.toggle.title)
    updateMarkup(el.toggle,icon(mode))
  }
  combat.sync(seconds)
}

function syncClip(arr,i,clips,progress){
  const old=arr.current
  if(i!==old){
    if(arr[old])arr[old].removeAttribute('aria-current')
    arr[i]?.setAttribute('aria-current','step')
    arr.current=i
  }
  const box=clips[i]
  arr[i]?.style.setProperty('--played',pct((progress-box.start)/(box.end-box.start)))
}

export function syncPlayback(el,lanes,{s,seconds,total,running,combat,composition,last}){
  const {phases,shots,strikes}=lanes
  const p=clamp(seconds/total)
  const hz=combat?0:poseRate(s)
  const local=hz?onRoll(s,Math.floor(inSource(s,p)*s.duration*hz+1e-6)/(s.duration*hz)):p
  const cp=shots===phases||composition?p:onRoll(s,cameraTime(s,sourceSeconds(s,seconds))/s.duration)
  const n=indexAt(phases,local),shot=indexAt(shots,cp)
  const cur=phases[n]
  if(!cur)return last
  if(last!==n){
    last=n
    el.phaseName.textContent=String(n+1).padStart(2,'0')+' / '+phases.length+'   '+cur.title
    el.liveDetail.textContent=cur.detail
    el.liveDetail.title=cur.detail
    el.liveDetail.animate?.([{opacity:.42,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],{duration:136})
  }
  el.stampNow.textContent=precision(seconds)
  el.roll.style.setProperty('--position',pct(p))
  el.scrub.value=String(seconds)
  if(combat)syncCombat(el,combat,s,seconds,running)
  else{
    syncClip(el.phaseButtons,n,phases,local)
    syncClip(el.shotButtons,shot,shots,cp)
  }
  for(let j=0;j<strikes.length;j++){
    const age=(local-strikes[j].at)*s.duration
    el.hits[j].classList.toggle('firing',age>=0&&age<strikes[j].span)
  }
  return last
}
