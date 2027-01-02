import {newProjectTitle} from './projectTitle.js'
import {createEmptyCreativeDoc} from '../catalog/creativeConvert.js'

// Keep the previous look across consecutive projects. The opening request
// prepares a valid composition before switching modes or clearing history.
export function createCreativeSession({session,clock,studio,tracks,projects,dialogs,view,catalog,actors,documents,opener=undefined}){
  const {creativeStudio,liveBridge}=studio
  const {rail,review}=catalog
  let before=null

  async function newProject(){
    if(session.disposed||session.warming)return
    if(!await opener.enterCreative(newProjectTitle(createEmptyCreativeDoc())))return
    if(!session.disposed&&session.creativeMode&&!session.currentDoc.raw.layers.length&&!projects.active)
      history.replaceState(history.state,'','?creative=new')
  }
  function start(doc,projectId){
    documents.cancelEdits()
    review.close()
    dialogs.closeModal()
    dialogs.closePop()
    actors.endPractice()
    view.closeDrawers()
    session.panel=''
    view.renderPanel()
    if(rail.visible)rail.toggle(false)
    if(!session.creativeMode){
      const {viewMode,mood,platform}=session.state
      before={viewMode,mood,platform}
    }
    if(!session.creativeMode||!doc.layers.length&&!projectId)
      session.state={...session.state,viewMode:'normal',mood:'studio',platform:false}
    session.creativeMode=true
    session.docHistory.clear()
  }
  function activate(doc,projectId){
    if(session.disposed)return
    projects.select(projectId)
    view.closeDrawers()
    liveBridge.openPopover(false)
    creativeStudio.setCameraMode(false)
    creativeStudio.setActive(true)
    if(!doc.layers.length){
      clock.playing=false
      clock.time=0
      session.stage.reset()
      creativeStudio.openShelf(true)
    }
    tracks.timeline.setNle(true,{expand:true})
    tracks.sequencer.render()
    view.syncHud()
  }
  function leave(){
    if(!session.creativeMode||session.disposed)return
    liveBridge.projectChanged()
    documents.cancelEdits()
    session.creativeMode=false
    projects.select(null)
    session.stage.navigation?.clear()
    session.state={...session.state,...before}
    view.closeDrawers()
    liveBridge.openPopover(false)
    document.body.classList.remove('crAux')
    before=null
    session.docHistory.clear()
    creativeStudio.setActive(false)
  }
  return {start,activate,leave,newProject}
}
