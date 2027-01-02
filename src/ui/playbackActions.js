import {t} from '../i18n/runtime.js'
import {cueTime} from './playbackMenu.js'

export function createPlaybackActions({session,clock,timeline,dialogs,view,sound,edit,seek,toast}){
  function setView(mode){
    const {state,stage}=session
    if(mode==='free'){
      if(!session.inScene()||!stage.flight)return
      stage.navigation?.clear()
      if(stage.flight.active)stage.flight.stop()
      else stage.flight.start()
      view.syncHud()
      return
    }
    if(stage.flight?.active){
      stage.flight.stop()
      view.syncHud()
    }
    if(mode===state.viewMode){
      if(session.inScene())stage.setSceneView?.(mode)
      return
    }
    if((session.creativeMode||session.inScene())&&stage.setSceneView){
      session.state={...state,viewMode:mode}
      stage.setSceneView(mode)
      view.syncHud()
      if(session.panel==='camera')view.renderPanel()
      return
    }
    if(!state.repeat&&clock.time>=clock.lengthOf()){clock.time=0;clock.playing=true}
    edit({viewMode:mode,...(mode==='cinema'&&state.shot==='fixed'?{shot:'auto'}:{})})
    stage.invalidate()
  }
  return {
    shotSeek({key}){seek(clock.lengthOf()*timeline.shotAt(+key))},
    'zoomMore zoomLess zoomAll foldTime nleMode markIn markOut rangeClear rangeLoop'({name}){
      timeline.action(name)
      session.stage.invalidate()
      view.syncStudioBar()
    },
    resetTiming(){timeline.clear();edit({phaseTiming:null})},
    sound(){
      sound.toggle().then(enabled=>{
        if(session.disposed)return
        if(session.panel==='camera')view.renderPanel()
        view.syncHud()
        toast(enabled?t('controls.impactSoundsEnabled'):t('controls.previewMuted'))
      }).catch(()=>toast(t('controls.soundIsUnavailableInThisView')))
    },
    view({key}){setView(key||(session.state.viewMode==='normal'?'cinema':'normal'))},
    'cue take contact jump'(command){
      const time=cueTime(command,session.state,clock.lengthOf(),clock.marks,session.currentDoc)
      if(time!==undefined)seek(time)
    },
    phases(){dialogs.showPhases()},
    'frameNext frameBack'({name}){
      seek(clock.positionInCycle()+(name==='frameNext'?1:-1)*clock.frameStep())
    },
    repeat(){
      if(session.creativeMode&&session.currentDoc){
        clock.time=clock.positionInCycle()
        session.state={...session.state,repeat:!session.state.repeat}
        timeline.clear()
        view.syncHud()
        session.stage.invalidate()
        return
      }
      timeline.clear()
      clock.time=clock.positionInCycle()
      edit({repeat:!session.state.repeat})
    },
    toggle(){
      timeline.follow()
      if(!session.state.repeat&&clock.time>=clock.lengthOf())clock.time=0
      clock.playing=!clock.playing
      if(session.creativeMode&&clock.playing)session.stage.resumeShot?.()
      session.stage.invalidate()
      view.syncHud()
    },
    restart(){
      timeline.follow()
      clock.time=(timeline.range?.[0]??0)*clock.lengthOf()
      clock.playing=true
      session.stage.invalidate()
      view.syncHud()
    },
    'speed quality'({name}){dialogs.openPop(name)},
    pick({key,value}){
      if(key==='speed'){clock.speed=+value;view.syncHud()}
      else edit({quality:value})
    },
    resetView(){session.stage.reset();view.syncHud()},
    in(){session.stage.magnify(.84)},
    out(){session.stage.magnify(1/.84)}
  }
}
