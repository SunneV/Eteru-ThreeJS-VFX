import {frameDuration} from './playbackMenu.js'

// Keep the playhead separate from effect settings. Interactive scrubs and
// rendering share the same position, without copying settings on every tick.
export function createEditorClock(session,actors,requestedId){
  const {state}=session
  let time=1.7
  if(!state.loop)time=state.repeat&&!requestedId?(state.previewAt??0):0
  if(state.shieldMode==='still')time=0

  function lengthOf(source=session.state){
    if(source.clipSeconds!=null)return source.clipSeconds
    const preview=source===session.state&&!session.currentDoc&&actors.enabled
    const span=preview?session.stage?.getPreviewBinding?.()?.previewDuration??source.duration:source.duration
    return span/(source.energy*source.rate)
  }
  function positionInCycle(span=lengthOf()){
    return session.state.repeat?clock.time%span:Math.min(span,clock.time)
  }
  function seek(seconds){
    clock.playing=false
    if(session.creativeMode)session.stage.resumeShot?.()
    clock.time=Math.min(lengthOf()-.000015,Math.max(0,seconds))
    session.stage.invalidate()
  }
  const clock={
    time,playing:state.shieldMode!=='still',speed:1,now:0,fps:0,
    dragging:false,dirty:false,pendingHud:false,
    marks:[],lastPhase:-1,
    frameStep:()=>frameDuration(session.state),
    lengthOf,positionInCycle,seek
  }
  return clock
}
