import {translatedHtml as th} from './dom.js'
import {t} from '../i18n/runtime.js'
import {unit} from './units.js'
import {clipLimits,validClipSeconds} from '../core/document/state.js'
import {icon} from './icons.js'

const {min,max}=clipLimits
export function durationField(){
  const label=t('timeline.effectDurationInSeconds')
  return '<label class="clipLength" title="'+label+' · '+min+'–'+max+unit(' s')+'">'+
  `<span>${th('common.duration')}</span><input id="clipDuration" type="number" inputmode="decimal" aria-label="`+label+
  '" min="'+min+'" max="'+max+'" step=".01"><b>'+unit('s')+'</b></label>'+
  `<button type="button" id="resetDuration" title="${th('timeline.restoreOriginalDuration')}" aria-label="${th('timeline.restoreOriginalDuration')}">`+icon('restart')+'</button>'
}

// Apply a single undoable edit on blur / Enter. Keep unfinished decimals and
// selection intact when a playback action refreshes the controls mid-entry.
export function bindDuration(root,change,notify){
  const field=root.querySelector('#clipDuration'),reset=root.querySelector('#resetDuration')
  let current=''
  function restore(){field.value=current}
  field.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();restore();field.blur()}
    else if(e.key==='Enter'){e.preventDefault();field.blur()}
  }
  field.onchange=()=>{
    if(field.value===current)return
    const clipSeconds=Number(field.value)
    if(!validClipSeconds(clipSeconds)){
      restore()
      notify(t('workspace.durationRange',{min,max}))
      return
    }
    change({clipSeconds:Math.round(clipSeconds*100)/100})
  }
  reset.onclick=()=>change({clipSeconds:undefined,rate:1})
  return (s,total,enabled)=>{
    root.classList.toggle('hasDuration',enabled)
    if(!enabled)return
    const next=total.toFixed(2)
    if(current!==next||document.activeElement!==field)field.value=next
    current=next
    reset.hidden=!(s.clipSeconds||s.rate!==1)
  }
}
