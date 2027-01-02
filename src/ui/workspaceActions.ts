import {t} from '../i18n/runtime.js'
import {responseExample} from '../combat/responseExamples.js'
import {showLiveSetup} from './liveSetup.js'

export function createWorkspaceActions({session,studio,timeline,dialogs,view,navigation,creative,handle,toast}){
  const {nodeGraph,debugDrawer,liveBridge,creativeStudio}=studio
  return {
    home(){dialogs.openWorkspaces()},
    workspace({key}){navigation.switchWorkspace(key,true)},
    openCreative({key}){creative.openPresetInCreative(key,'exact')},
    openCreativeBlocks({key}){creative.openPresetInCreative(key,'blocks')},
    openCreativeCurrent(){
      if(session.creativeMode)navigation.switchWorkspace('effects')
      else creative.enterCreative()
    },
    renameProject(){if(session.creativeMode)creativeStudio.nameProject()},
    crTrack({key}){
      if(!session.creativeMode)return
      const {stage,state}=session
      const camera=key==='camera'
      if(camera&&!stage?.cameraFrame){toast(t('navigation.cameraEditingRequiresWebGl2'));return}
      view.closeDrawers()
      liveBridge.openPopover(false)
      timeline.setNle(!camera,{expand:true})
      creativeStudio.setCameraMode(camera)
      if(camera&&state.viewMode!=='cinema')handle('view:cinema')
      stage.invalidate()
      view.syncHud()
    },
    livePop(){
      if(!liveBridge.available)return
      dialogs.closeModal()
      dialogs.closePop()
      liveBridge.openPopover(true)
    },
    liveHelp(){if(liveBridge.available)showLiveSetup(dialogs.showModal,document.querySelector('#dialog'))},
    liveToggle(){
      if(!liveBridge.available)return
      view.closeDrawers()
      liveBridge.openPopover()
      view.syncStudioBar()
    },
    drawer({key}){
      if(session.creativeMode)liveBridge.openPopover(false)
      if(key==='nodes'){nodeGraph.toggle();if(nodeGraph.open)debugDrawer.setOpen(false)}
      if(key==='debug'){debugDrawer.toggle();if(debugDrawer.open)nodeGraph.setOpen(false)}
      view.syncStudioBar()
    },
    combat(){navigation.launchCombat()},
    testResponse(){
      if(session.state.surfaceResponse)navigation.launchCombat(responseExample(session.state))
    }
  }
}
