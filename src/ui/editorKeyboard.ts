import {nextID} from '../catalog/groups.js'
import {editorShortcut} from './editorActions.js'
import {activeGame} from './games.js'

// The same arrow keys scrub a composition one frame at a time, move one
// second through a scene, or step through the currently filtered effects.
export function editorShortcuts({session,clock,rail,selection,changes,handle,seek}){
  return (e,liveAvailable)=>{
    if(e.target.matches('input,select,textarea')&&!(e.target.type==='range'&&e.key===' '))return
    const key=e.key.toLowerCase()
    if(e.shiftKey&&key==='c'&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault()
      handle('openCreativeCurrent')
      return
    }
    if(e.ctrlKey||e.metaKey){
      if(key==='z'||key==='y'){e.preventDefault();changes.undo(key==='y'||e.shiftKey)}
      return
    }
    if(e.altKey)return
    if(key==='v'&&!e.shiftKey&&session.inScene?.()){
      e.preventDefault()
      if(!e.repeat)handle('view:free')
      return
    }
    if(liveAvailable&&e.shiftKey&&key==='l'){e.preventDefault();handle('liveToggle');return}
    if(e.shiftKey&&key==='s'){e.preventDefault();handle('scenes');return}
    if(key===','||key==='.'){
      e.preventDefault()
      seek(clock.positionInCycle()+(key==='.'?1:-1)*clock.frameStep())
      return
    }
    if(key==='arrowleft'||key==='arrowright'){
      e.preventDefault()
      const step=key==='arrowleft'?-1:1
      if(session.creativeMode)seek(clock.positionInCycle()+step*clock.frameStep())
      else if(session.inScene())seek(clock.positionInCycle()+step)
      else if(!rail.step(step))selection.selectEffect(nextID(session.state.id,step))
      return
    }
    const action=editorShortcut(key)
    if(action){
      e.preventDefault()
      if(!e.repeat||action==='in'||action==='out')handle(action)
    }
  }
}

export function bindEditorKeyboard(events,{session,dialogs,studio,view=undefined,media,actors=undefined,panels=undefined,review=undefined,shortcuts}){
  const {nodeGraph,debugDrawer,liveBridge,creativeStudio}=studio
  function dismiss(){
    if(dialogs.modal)dialogs.closeModal()
    else if(dialogs.pop)dialogs.closePop()
    else if(!document.querySelector<HTMLElement>('#spellReview').hidden)review.close()
    else if(nodeGraph.open){nodeGraph.setOpen(false);view.syncStudioBar()}
    else if(debugDrawer.open){debugDrawer.setOpen(false);view.syncStudioBar()}
    else if(view.hidden)panels.toggleHUD()
    else panels.closePanel()
  }
  events.on(document,'keydown',e=>{
    if(session.disposed||session.warming)return
    const {creativeMode,combat,working,practice,stage}=session
    const game=activeGame(session)
    if(game&&!dialogs.modal&&!working){game.key(e);return}
    const flight=stage.flight
    if(!working&&!dialogs.modal&&!dialogs.pop&&!practice&&!combat&&!creativeMode&&session.inScene?.()&&flight){
      if(flight.active&&e.key==='Escape'){
        e.preventDefault()
        flight.stop()
        view.syncHud()
        return
      }
      if(!flight.active&&!e.repeat&&e.code==='KeyW'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
        !e.target?.closest?.('input,select,textarea,[contenteditable=true]')){
        stage.navigation?.clear()
        if(flight.start())view.syncHud()
      }
      if(flight.key(e))return
    }
    const navigating=creativeMode||combat&&!combat.player
    if(navigating&&!working&&!dialogs.modal&&!dialogs.pop&&!practice&&stage.navigation?.key(e))return
    if(combat&&!dialogs.modal&&!working){combat.key(e);return}
    if(practice){
      if(e.key==='Escape'){actors.endPractice();return}
      if(practice.key(e.code,true))e.preventDefault()
      return
    }
    if(working){if(e.key==='Escape')media.cancel();return}
    if(!dialogs.modal&&!dialogs.pop&&creativeStudio?.handleKey(e))return
    if(e.key==='Escape'){dismiss();return}
    if(dialogs.modal){
      const guide=e.key==='?'&&!e.target.closest?.('input,select,textarea')&&document.querySelector('#dialog .guideLaunch') as HTMLElement
      if(guide){e.preventDefault();guide.click()}
      else dialogs.modalKey(e)
      return
    }
    shortcuts(e,liveBridge.available)
  })
}
