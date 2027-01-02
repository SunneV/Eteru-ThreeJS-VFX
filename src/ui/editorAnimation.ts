import {loopedPosition} from './timeline.js'
import {activeGame} from './games.js'

// The editor owns a single animation request, including in Combat. Suspending
// the tab resets the elapsed-time estimate without changing the playhead.
export function createEditorAnimation({session,clock,timeline,dialogs,view,sound,inputs,cookingVfx=undefined,previews=undefined,playback=undefined}){
  let request,running=false,nextDraw=0,lastReadout=0,frames=0,elapsedMS=0

  function reset(){
    clock.now=nextDraw=elapsedMS=frames=clock.fps=0
    sound.stop()
  }
  function practiceFrame(dt){
    const {stage,practice}=session
    const binding=stage.getPreviewBinding()
    const frame=practice.advance(dt,clock.lengthOf(),Math.min(.38,(binding.events?.[0]??.36)*.9))
    clock.time=frame.time
    stage.draw(clock.time,dt,true)
    view.updatePractice(frame)
  }
  function advance(dt,elapsed){
    const {working,creativeMode,state,stage}=session
    clock.time+=dt*clock.speed
    const range=!working&&timeline.range
    let reached=false
    if(range||creativeMode||!state.repeat){
      const span=clock.lengthOf()
      if(range)clock.time=span*loopedPosition(clock.time/span,range)
      if(creativeMode&&state.repeat&&clock.time>=span)clock.time%=span
      if(!state.repeat&&clock.time>=span){
        clock.time=span
        clock.playing=false
        stage.invalidate()
        reached=true
      }
    }
    if(elapsed>0){frames++;elapsedMS+=elapsed}
    return reached
  }
  function animate(ms){
    if(!running||session.disposed)return
    request=requestAnimationFrame(animate)
    const {combat,working,warming,practice,state,stage}=session
    const game=activeGame(session)
    const preparing=warming||stage.preparing||previews?.waiting
    playback?.(!!(working||preparing||!dialogs.modal&&(game||combat||clock.playing||stage.cold)))
    if(game){game.frame(ms,!!dialogs.modal||working);return}
    if(combat){combat.frame(ms,!!dialogs.modal||working);return}
    if(stage.flight?.active&&(dialogs.modal||dialogs.pop||working||preparing))stage.flight.clear()
    if(preparing||dialogs.modal&&(!working||dialogs.modal==='progressOut')){clock.now=0;return}
    if(!working&&previews&&stage.cold){
      clock.now=0
      previews.warmPreview()
      return
    }
    const tick=state.hz&&!working?1000/state.hz:0
    if(tick&&ms+.6<nextDraw&&!clock.dirty)return
    nextDraw=tick?Math.max(ms-tick,nextDraw)+tick:ms
    const elapsed=clock.now?Math.max(0,(ms-clock.now)/1000):0
    const dt=Math.min(.24,elapsed)
    clock.now=ms
    if(clock.pendingHud)view.syncHud(true)
    if(practice){practiceFrame(dt);return}

    const reached=clock.playing&&!clock.dragging&&advance(dt,elapsed)
    if(clock.dirty){stage.configure(state);clock.dirty=false}
    if(cookingVfx&&cookingVfx.state!=='idle')stage.invalidate()
    const moving=clock.playing&&!clock.dragging
    stage.draw(clock.time,dt,moving)
    sound.sync(state,clock.time,clock.speed,moving&&!working&&!dialogs.modal&&!inputs.dragging&&!document.hidden,session.currentDoc?.resolved.sound)
    if(reached)view.syncHud()
    if(elapsedMS>.72){
      clock.fps=Math.round(frames/elapsedMS)
      elapsedMS=frames=0
      view.stats()
    }
    if(clock.playing&&!view.hidden&&ms-lastReadout>=15){lastReadout=ms;view.updateTrack()}
    view.updateCompass()
  }
  function start(){
    if(session.disposed||running)return
    running=true
    request=requestAnimationFrame(animate)
  }
  function dispose(){
    running=false
    if(request!=null)cancelAnimationFrame(request)
    request=null
  }
  return {start,reset,dispose}
}
