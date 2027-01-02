import {sameData} from './editorData.js'
import {checkTiming,updateDuration} from './editorSettings.js'
import {syncVariation} from './variation.js'

// Settings edits and composition transactions use independent histories.
// Slider previews call refresh directly. A committed edit has already fitted
// its duration before saving, so the renderer does not need to fit it again.
export function createEditorChanges({session,clock,documents=undefined,view}){
  const {settings}=session
  function saveChange(before){
    if(sameData(before,session.state))return
    session.settingsHistory.save(before)
    if(!session.inScene())settings.save(session.state)
  }
  function refresh(keep=false,durationReady=false){
    clock.dirty=false
    const {state,currentDoc,stage,soloContext}=session
    if(currentDoc){
      const instance=stage.configureDoc?.(currentDoc.resolved,state,null,true)
      if(soloContext?.scene)instance?.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
      clock.now=0
    }else{
      if(!session.creativeMode&&!session.combat)syncVariation(state)
      if(!durationReady)updateDuration(state)
      if(state.shieldMode==='still'){clock.playing=false;clock.time=0}
      if(!state.repeat&&clock.time>=clock.lengthOf()){clock.time=0;clock.playing=true}
      stage.configure(state)
    }
    view.refreshHud()
    if(session.panel&&!keep)view.renderPanel()
  }
  function progress(){
    const span=clock.lengthOf()
    return clock.positionInCycle(span)/span
  }
  function restoreClipPosition(before,fraction){
    const {state}=session
    if(before.id===state.id&&before.clipSeconds!==state.clipSeconds){
      clock.time=Math.min(fraction,1-1e-8)*clock.lengthOf()
      clock.now=0
    }
  }
  function edit(patch,keep=false){
    if(session.disposed)return
    const before=session.state
    const next=patch.id?patch:{...before,...patch}
    const retime=!session.currentDoc&&before.id===next.id&&before.clipSeconds!==next.clipSeconds
    const fraction=retime?progress():0
    session.state=next
    if(session.currentDoc)next.duration=session.currentDoc.resolved.duration
    else{
      updateDuration(next)
      if(retime)restoreClipPosition(before,fraction)
    }
    checkTiming(next)
    saveChange(before)
    refresh(keep,true)
  }
  function undo(redo=false){
    if(session.disposed)return
    if(session.creativeMode&&session.currentDoc?.raw){
      return session.docHistory.restore(session.currentDoc.raw,redo,documents.editDocument)
    }
    const before=session.state
    const next=session.settingsHistory.move(before,redo)
    if(!next)return
    const fraction=progress()
    session.state=next
    if(!session.currentDoc)restoreClipPosition(before,fraction)
    if(!session.inScene())settings.save(next)
    refresh()
  }
  return {saveChange,refresh,edit,undo}
}
