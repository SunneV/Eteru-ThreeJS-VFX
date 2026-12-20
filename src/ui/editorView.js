import {controlsOf} from '../core/registry.js'
import {sourceSeconds} from '../engine/retime.js'
import {num} from './editorButtons.js'
import {mountHud,updateHud,updateStats} from './editorHud.js'
import {renderEditorPanel} from './editorPanel.js'
import {shotStatus} from './volley.js'
import {updateStudioBar} from './workspaceNav.js'

// Individual drawers and timelines own their event listeners. This view
// projects one session onto the mounted HUD and coordinates their updates.
export function createEditorView({session,clock,actors,studio,catalog,timeline,sequencer,palette,sound,pic}){
  const $=selector=>document.querySelector(selector)
  const hud=$('#hud'),editor=$('#editor')
  const {nodeGraph,debugDrawer,debugGizmos,creativeStudio,liveBridge}=studio
  const {rail,review}=catalog
  const {settings,inScene,filmUI}=session
  let compass

  function renderHud(){
    $('#view').setAttribute('aria-label',session.stage.flat?'Simplified 2D preview':'3D preview. Drag to orbit and scroll to zoom.')
    document.body.classList.toggle('cinematic',filmUI())
    compass=mountHud(hud,{pic,timeline,liveBridge,sceneView:inScene()})
    syncHud()
  }
  function updateCompass(){
    compass(session.stage,session.state.direction)
  }
  function syncStudioBar(){
    const {stage,currentDoc,practice,creativeMode}=session
    updateStudioBar({stage,currentDoc,practice,actorsEnabled:actors.enabled,previewActorMode:actors.mode,
      nodeGraph,timeline,debugDrawer,liveBridge,creativeMode})
  }
  function stats(){
    updateStats(session.stage,session.state,clock.playing,clock.fps)
  }
  function renderPanel(){
    const {state,currentDoc,stage,panel,settingsHistory}=session
    const {stack,future}=settingsHistory
    renderEditorPanel(editor,panel,{
      state,currentDoc,actorsEnabled:actors.enabled,stage,actorOptions:actors.options,
      canUndo:stack.length,canRedo:future.length,linkedTheme:settings.linkedTheme,paletteMode:palette.mode,
      audio:sound.enabled,encounter:actors.scenario,lengthOf:clock.lengthOf,pic
    })
    if(panel)stats()
  }
  function updateTrack(span=clock.lengthOf()){
    const {state,creativeMode}=session
    const current=clock.positionInCycle(span)
    if(creativeMode)creativeStudio.updateWindow?.()
    if(controlsOf(state).status){
      const health=$('#shieldHealth')
      if(!health.hidden)shotStatus(state,sourceSeconds(state,current),health)
    }
    const progress=current/span
    clock.lastPhase=clock.marks.findLastIndex(([p])=>p<=progress)
    timeline.sync(state,current,span,clock.playing)
    nodeGraph.sync()
    debugDrawer.sync()
  }
  function rebuildTrack(){
    const {state,currentDoc}=session
    const duration=clock.lengthOf()
    clock.marks=timeline.rebuild(state,duration,currentDoc?.raw)
    sequencer.setData({doc:currentDoc,schedule:currentDoc?.schedule,state,duration,revision:currentDoc??state})
    debugGizmos.setDocument(currentDoc?.resolved??currentDoc?.raw,currentDoc?.schedule,state)
    updateTrack(duration)
  }
  function syncHud(light=false){
    clock.pendingHud=false
    const {state,currentDoc,soloContext,creativeMode,stage}=session
    review.sync(currentDoc?null:state.id)
    document.body.classList.toggle('cinematic',filmUI())
    const look=settings.linkedTheme?state.style:'cinematic'
    if(document.body.dataset.look!==look)document.body.dataset.look=look
    document.body.classList.toggle('documentView',!!currentDoc)
    document.body.classList.toggle('sceneView',inScene())
    if(!light){
      const {stack,future}=creativeMode?session.docHistory:session.settingsHistory
      updateHud(hud,{state,currentDoc,soloContext,sceneView:inScene(),creativeMode,
        fav:settings.fav,stage,rail,speed:clock.speed,isPlaying:clock.playing,
        replay:!state.repeat&&!clock.playing&&clock.time>=clock.lengthOf(),
        canUndo:stack.length,canRedo:future.length})
    }
    const force=$('#force'),wind=num(state.wind,1)+' m/s'
    if(force.textContent!==wind)force.textContent=wind
    updateCompass()
    rebuildTrack()
    stats()
    syncStudioBar()
  }
  function refreshHud(){
    if(document.body.classList.contains('cinematic')!==filmUI())renderHud()
    else syncHud()
  }
  function updatePractice(frame){
    const status=$('#practiceStatus')
    const label=frame.charge?'Charge '+Math.round(frame.charge*100)+'%':frame.active?'Attack '+frame.hits:'Ready'
    if(status.textContent!==label)status.textContent=label
  }

  return {
    renderHud,refreshHud,syncHud,syncStudioBar,stats,renderPanel,
    updateTrack,rebuildTrack,updateCompass,updatePractice,
    closeDrawers(){nodeGraph.setOpen(false);debugDrawer.setOpen(false)},
    refreshNodes:()=>nodeGraph.refresh(),
    refreshDrawers(){nodeGraph.refresh();debugDrawer.refresh()},
    get hidden(){return hud.hidden}
  }
}
