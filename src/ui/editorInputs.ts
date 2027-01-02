import {t} from '../i18n/runtime.js'
import {wardLoops,wardChoices} from '../core/wardModes.js'
import {byId} from '../catalog/collection.js'
import {variations} from '../catalog/groups.js'
import {controlsOf} from '../core/registry.js'
import {numberFields} from '../api/state.js'
import {onRoll} from '../engine/retime.js'
import {timecode} from '../i18n/lang.js'
import {display} from './editorPanel.js'
import {checkTiming,updateDuration} from './editorSettings.js'

export function withBarrierStrength(doc,strength){
  const index=doc.actors?.findIndex(actor=>actor.as===doc.outcome?.barrier)??-1
  if(index<0)return null
  const actors=doc.actors.slice(),actor=actors[index]={...actors[index]}
  if(actor.effect){
    const {render}=actor.effect
    actor.effect={...actor.effect,render:{...render,params:{...render.params,strength}}}
  }else actor.with={...actor.with,strength}
  return {...doc,actors}
}

export function bindEditorInputs(appEvents,{hud,editor,timeline=undefined,toast,edit,selectEffect=undefined,saveChange,
  getState,getDoc,openScene=undefined,refresh,getHistory,preview,restart,lengthOf}){
  let dragStart=null
  const $=selector=>editor.ownerDocument.querySelector(selector)
  appEvents.on(editor,'input',e=>{
    let state=getState()
    const el=e.target,{key}=el.dataset
    if(el.dataset.rose){
      const channel=el.dataset.rose
      if(!dragStart)dragStart=state
      const next=[...state[channel]]
      next[Number(el.dataset.index)]=el.value
      preview({...state,[channel]:next},false)
      return
    }
    if(Object.hasOwn(wardChoices,el.id)){
      if(state[el.id]&&Object.hasOwn(wardChoices[el.id],el.value))edit({[el.id]:el.value})
      return
    }
    if(el.id==='shieldMode'){
      timeline.clear()
      const mode=el.value
      restart(mode!=='still')
      const loop=wardLoops(mode)
      edit({shieldMode:mode,loop,repeat:loop})
      return
    }
    if(el.id==='shot'){edit({shot:el.value,viewMode:el.value==='fixed'?'normal':'cinema'});return}
    if(el.id==='cadence'||el.id==='cameraCadence'){edit({[el.id]:el.value});return}
    if(el.id==='electricID'){const id=+el.value;if(byId.get(id)?.kind===state.kind)selectEffect(id,true);return}
    if(el.id==='studyClip'||el.id==='studyClipID'){
      const id=Number(el.value)
      if(byId.has(id)&&controlsOf(byId.get(id)).clip)selectEffect(id,true)
      return
    }
    if(el.id==='sequenceGroup'||el.id==='sequenceID'){
      const id=Number(el.value)
      if(state.cine&&byId.get(id)?.kind===state.kind)selectEffect(id,true)
      return
    }
    if(el.id==='weapon'){selectEffect(1000+Number(el.value)*10+Math.min(10,state.count),true);return}
    if(el.id==='variant'&&variations(state).some(e=>e.id===Number(el.value))){selectEffect(Number(el.value),true);return}
    if(el.id==='finish'||el.id==='realm'||el.id==='walkBehind'){edit({[el.id]:Number(el.value)});return}
    if(!key){
      // The pickers that a kind lists as data (core/controls.js).
      const own=controlsOf(state),picker=['clip','lead','fields'].some(k=>own[k]?.some(row=>row.type==='select'&&row.key===el.id))
      if(picker)edit({[el.id]:Number(el.value)})
      return
    }
    if(!dragStart)dragStart=state
    const value=Number(el.value)
    state={...state,[key]:value}
    if(key==='impactX'||key==='impactY')delete state.impactZ
    if(key==='rate'){
      const [,min,max]=numberFields.rate
      // The thumb can start outside the usual slider limits after a long or
      // short take. Keep a portable duration until it enters the standard range.
      if(value<min||value>max)state.clipSeconds=state.duration/(value*state.energy)
      else delete state.clipSeconds
    }
    updateDuration(state)
    checkTiming(state)
    preview(state,true)
    $('#o-'+key).textContent=display(state,key)
    el.style.setProperty('--pct',(value-Number(el.min))/(Number(el.max)-Number(el.min))*100+'%')
    if(key==='wind')editor.querySelectorAll('.seg').forEach(b=>b.classList.toggle('active',Number(b.dataset.act.split(':')[1])===value))
    if(key==='rate'&&state.cine)editor.querySelectorAll('[data-cue]').forEach(n=>n.textContent=timecode(lengthOf()*onRoll(state,state.cine[n.dataset.cue])))
    const between=$('.volleyBox .between span')
    if(between)between.textContent=timecode(lengthOf())
  })
  function applySeed(input){
    const state=getState()
    const seed=Number(input.value)
    if(input.value===''||!Number.isInteger(seed)||seed<0||seed>4294967295){
      input.value=state.seed
      toast(t('controls.useAWholeNumberFrom0To'))
    }else if(seed!==state.seed){
      restart(true);edit({seed})
    }
  }
  appEvents.on(hud,'change',e=>{
    if(e.target.id==='quickSeed')applySeed(e.target)
  })
  appEvents.on(hud,'keydown',e=>{
    if(e.target.id==='quickSeed'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
  })
  appEvents.on(editor,'change',e=>{
    const currentDoc=getDoc()
    if(e.target.id==='docBarrierStrength'&&currentDoc){
      const next=withBarrierStrength(currentDoc.raw,Number(e.target.value))
      if(next)openScene(next)
      return
    }
    if(e.target.id==='variationSeed')return applySeed(e.target)
    if(e.target.dataset.text)return edit({[e.target.dataset.text]:e.target.value})
    if(dragStart){
      const state=getState()
      const refold=!!e.target.dataset.rose||(dragStart.volume===0)!==(state.volume===0)
      saveChange(dragStart);dragStart=null;refresh(!refold)
      const {stack,future}=getHistory()
      const local=editor.querySelector('[data-act="undo"]')
      if(local){local.disabled=!stack.length;editor.querySelector('[data-act="redo"]').disabled=!future.length}
    }
  })
  return {get dragging(){return dragStart!==null}}
}
