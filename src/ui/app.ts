import {mountLanguageMenu,restoreLanguage} from './languageMenu.js'
import {onLanguageChange,t} from '../i18n/runtime.js'
import '../loaders.js'
import {listeners} from '../engine/listeners.js'
import {actionMap,bindEditorPointerActions,parseAction} from './editorActions.js'
import {createStudioWorkspace} from './studioWorkspace.js'
import {createEditorHistory} from './editorData.js'
import {escapeHtml as esc} from './dom.js'
import {controlsOf} from '../core/registry.js'
import {createEditorExports} from './editorExports.js'
import {btn} from './editorButtons.js'
import {createEditorDialogs} from './editorDialogs.js'
import {syncVariation} from './variation.js'
import {createEditorCatalog,firstStudyId} from './editorCatalog.js'
import {bindEditorInputs} from './editorInputs.js'
import {combatToCreativeDoc} from '../catalog/creativeConvert.js'
import {createCreativeOpener} from './creativeOpener.js'
import {onRoll} from '../engine/retime.js'
import {createMonitor} from './monitor.js'
import {bindAim} from './aim.js'
import {createEditorStatus,createPreview,prepareEditor,schedulePrefetch,startsInScene,startupKinds,startupRoute} from './editorStartup.js'
import {art} from './art.js'
import {icon,engraving} from './icons.js'
import {bindPalette} from './paletteEditor.js'
import {setupSceneProviders} from '../sceneProviders.js'
import {createActorPreview} from './actorPreview.js'
import {bindPractice,manualControlEnabled} from './practice.js'
import {compositionShot} from '../engine/impactMotion.js'
import {myEffects} from './myEffects.js'
import {createDocumentTransfers} from './editorTransfers.js'
import {createEditorSelection,createPresetActivator} from './editorPresets.js'
import {createEditorSession,homePanel} from './editorSession.js'
import {createEditorClock} from './editorClock.js'
import {createEditorView} from './editorView.js'
import {createEditorAnimation} from './editorAnimation.js'
import {createPreviewLoading} from './sceneLoading.js'
import {createActorControls} from './actorControls.js'
import {createSceneControls,createScenePlayer,createSoloInspector} from './editorScenes.js'
import {createWorkspaceNavigation} from './editorNavigation.js'
import {createWorkspaceActions} from './workspaceActions.js'
import {createPanelControls} from './panelControls.js'
import {createVersionBar} from './versionBar.js'
import {createRatings} from './infoPanel.js'
import {createLibraryActions} from './libraryActions.js'
import {createPlaybackActions} from './playbackActions.js'
import {createEditorDocuments} from './editorDocuments.js'
import {createEditorChanges} from './editorChanges.js'
import {bindEditorKeyboard,editorShortcuts} from './editorKeyboard.js'
import {createEditorTracks} from './editorTracks.js'
import {createCreativeSession} from './creativeSession.js'
import {createViewGuide} from './viewGuide.js'
import {currentView} from './guideViews.js'
import {activeGame,gameRoute} from './games.js'

setupSceneProviders()
const languageReady=restoreLanguage()
const disposeLanguageMenu=mountLanguageMenu()
const appEvents=listeners()
let view,unbindAim,unbindPractice,cancelPrefetch
const $=q=>document.querySelector(q)
const hud=$('#hud'),editor=$('#editor'),curtain=$('#curtain'),dialog=$('#dialog'),menu=$('#pop')
let canvas=$('#view')
const keepPopover=new Set(['speed','quality','phases','frameBack','frameNext','demos'])
const query=new URLSearchParams(typeof location==='undefined'?'':location.search)
query.delete('src')
query.delete('utm_source')
const directGame=!globalThis.location?.hash&&gameRoute(query)
const reviewing=query.get('review')==='legends'
const requestedId=Number(query.get('fx'))||(reviewing?firstStudyId:0)
const session=createEditorSession(query,requestedId,reviewing)
const {settings,filmUI,inScene,currentSceneId}=session
const sound=createMonitor(undefined,()=>inScene()&&!session.combat&&!!session.currentDoc.resolved.sound)
for(const event of ['pointerdown','touchend','keydown'])appEvents.on(window,event,sound.wake,true)
session.panel=homePanel()
const pic=k=>'<span class="art">'+(filmUI()?engraving(k):art(k))+'</span>'
const actorPreview=createActorPreview(session.state,query)
const clock=createEditorClock(session,actorPreview,requestedId)
const {lengthOf,positionInCycle}=clock
const status=createEditorStatus($('#notice'),$('#loader'))
const {toast}=status
const previews=createPreviewLoading($('#loader'),{session,clock,sound,toast})
const dialogs=createEditorDialogs({
  curtain,dialog,menu,sound,pic,toast,release:type=>{
    catalog.closeDialog(type)
    if(type==='workspaces'||type==='games')view.localize()
  },
  read:()=>({
    state:session.state,working:session.working,speed:session.combat?.speed??clock.speed,
    span:lengthOf(),marks:clock.marks,currentDoc:session.currentDoc,lastPhase:clock.lastPhase
  })
})
const {showModal,closeModal,openPop,closePop,openWorkspaces,visits}=dialogs
let studioWorkspace
const selection=createEditorSelection({
  read:()=>({
    state:session.state,working:session.working,currentDoc:session.currentDoc,
    combat:session.combat,actorsEnabled:actorPreview.enabled,stage:session.stage
  }),
  apply:(...args)=>applySelected(...args as Parameters<typeof applySelected>),toast,loading:previews.begin
})
const {anticipate,selectEffect}=selection
const guide=createViewGuide({
  view:()=>currentView({modal:dialogs.modal,survival:session.survival,combat:session.combat,creativeMode:session.creativeMode,scene:inScene()}),
  shortcuts:()=>panels.actions.help()
})
const projects=myEffects(toast,()=>studioWorkspace?.creativeStudio.refreshProjects())
const tracks=createEditorTracks({
  hud,session,clock,getStudio:()=>studioWorkspace,getDocuments:()=>documents,
  seek:jumpTo,handle,edit:patch=>edit(patch),syncHud:()=>view.syncHud(),notify:toast
})
const {timeline,sequencer}=tracks
appEvents.on(window,'resize',()=>timeline.resize())
const documents=createEditorDocuments({
  session,clock,timeline,selection,projects,sound,toast,viewMode:query.get('view'),beforeInstall,
  onInstalled(editing){
    syncHud()
    if(!editing){renderPanel();view.refreshDrawers()}
  },
  onEdited(composition){
    if(!composition)syncHud()
    creativeStudio.refresh()
  }
})
const {openDocument}=documents
const opener=createCreativeOpener({
  read:()=>({
    state:session.state,currentDoc:session.currentDoc,creativeMode:session.creativeMode,
    warming:session.warming,disposed:session.disposed
  }),
  selection,openDocument,activate:(doc,id)=>creativeSession.activate(doc,id),closeModal,toast
})
const creative={...opener,newProject:()=>creativeSession.newProject(),leave:()=>creativeSession.leave()}
const {enterCreative,openPresetInCreative,openSceneActorInCreative}=opener
studioWorkspace=createStudioWorkspace({
  stageEl:$('#stage'),session,clock,documents,creative,projects,
  onSelectLayer:tracks.selectLayer,onSeek:jumpTo,handle,getView:()=>view,notify:toast
})
const {cookingVfx,debugGizmos,combinedDebugOverlay,liveBridge,creativeStudio}=studioWorkspace
function beforeInstall(doc,{scene,editing,creative}){
  if(creative)creativeSession.start(doc,creative.projectId)
  if(!editing)liveBridge?.projectChanged()
  if(session.practice)endPractice()
  if(scene){
    if(!inScene()){
      navigation.sessions.suspendEffect()
      session.panel=''
      view.closeDrawers()
    }
    if(session.currentDoc?.raw.name!==doc.name)session.settingsHistory=createEditorHistory(64)
    session.soloContext=null
  }
  if((!session.currentDoc||scene)&&rail.visible)rail.toggle(false)
}
const catalog=createEditorCatalog({
  events:appEvents,dialog,panels:$('#panels'),railRoot:$('#rail'),reviewRoot:$('#spellReview'),
  read:()=>({state:session.state,currentDoc:session.currentDoc,fav:settings.fav,recent:settings.recent,modal:dialogs.modal}),
  currentScene:currentSceneId,play:(...args)=>playCatalogScene(...args as Parameters<typeof playCatalogScene>),
  icon,esc,showModal,toast,anticipate,
  select:(id,gear)=>gear?startContext(id,true,'auto',gear):selectEffect(id,false,true),
  choose:id=>selectEffect(id,false,true,true),
  seek:phase=>jumpTo(onRoll(session.state,phase)*lengthOf()),replay:()=>handle('restart')
})
const {rail,review,library,sceneEffects}=catalog
const editorPalette=bindPalette(editor,{
  read:()=>session.state.colors,
  preview(colors){session.state={...session.state,colors};clock.dirty=true},
  commit(colors){saveChange({...session.state,colors});refresh(true)}
})
const versions=createVersionBar({hud,session,restart(next){clock.time=0;clock.playing=true;edit(next)}})
const ratings=createRatings({events:appEvents,editor,session,toast})
view=createEditorView({
  session,clock,actors:actorPreview,studio:studioWorkspace,catalog,timeline,sequencer,palette:editorPalette,sound,pic,versions,ratings
})
const {renderHud,syncHud,renderPanel}=view
const changes=createEditorChanges({session,clock,documents,view})
const {edit,undo,saveChange,refresh}=changes
const actors=createActorControls({session,clock,preview:actorPreview,dialogs,view,catalog,selection,edit})
const {startContext,startPractice,endPractice}=actors
const inspectSoloPart=createSoloInspector({session,clock,dialogs,view,timeline,selection,openDocument,edit,toast})
const playCatalogScene=createScenePlayer({session,clock,dialogs,view,timeline,studio:studioWorkspace,openDocument,toast})
const scenes=createSceneControls({session,catalog,dialogs,view,play:playCatalogScene,inspectSoloPart,openSceneActorInCreative})
const {openSceneCatalog}=scenes
const media=createEditorExports({
  read:()=>({
    state:session.state,combat:session.combat,creativeMode:session.creativeMode,currentDoc:session.currentDoc,
    modal:dialogs.modal,canvas,stage:session.stage,time:clock.time,speed:clock.speed,
    playing:clock.playing,working:session.working,disposed:session.disposed
  }),
  dialog,btn,icon,esc,showModal,closeModal,sound,timeline,positionInCycle:()=>positionInCycle(),syncHud,toast,
  setWorking:value=>{session.working=value},
  setPlayback:value=>{clock.time=value.time;clock.speed=value.speed;clock.playing=value.playing},
  resetClock:()=>{clock.now=0}
})
function jumpTo(seconds){
  clock.seek(seconds)
  syncHud()
}
const transfers=createDocumentTransfers({
  isDisposed:()=>session.disposed,begin:selection.begin,toast,openDocument,enterCreative,closeModal,
  restore(next,restart){
    if(restart){clock.time=0;clock.playing=true}
    edit(next)
  }
})
$('#import').onchange=transfers.importProject
const panels=createPanelControls({session,clock,dialogs,view,rail,media,edit,undo,toast})
appEvents.on(document,'fullscreenchange',panels.fullscreenChanged)
const creativeSession=createCreativeSession({
  session,clock,studio:studioWorkspace,tracks,projects,dialogs,view,catalog,actors,documents,opener
})
const navigation=createWorkspaceNavigation({
  session,clock,timeline,dialogs,actors,catalog,selection,view,creative,sound,toast
})
const {switchWorkspace,launchCombat,launchGame,combatEntry,gameEntries}=navigation
const openingGame=gameEntries.get(directGame)
const applySelected=createPresetActivator({
  session,clock,timeline,preview:actorPreview,actors,navigation,view,review,dialogs,changes
})
const workspaceActions=createWorkspaceActions({
  session,studio:studioWorkspace,timeline,dialogs,view,navigation,creative,handle,toast
})
const catalogActions=createLibraryActions({
  session,catalog,dialogs,view,panels,studio:studioWorkspace,creative,selection,scenes,seek:jumpTo
})
const playbackActions=createPlaybackActions({session,clock,timeline,dialogs,view,sound,edit,seek:jumpTo,toast})
const shareActions={
  shareDoc(){closeModal();closePop();transfers.share(session.state,session.currentDoc?.raw)},
  export(){media.exporting()},
  copyFight(){closeModal();session.combat?.copyLink()},
  import(){$('#import').click()},
  save({key}){media.exportFile(key)},
  bake(){media.bake()}
}

const actions=actionMap(
  workspaceActions,scenes.actions,actors.actions,catalogActions,playbackActions,panels.actions,versions.actions,ratings.actions,shareActions
)

function handle(action){
  if(session.disposed||session.working||session.warming)return
  if(action.startsWith('switch:')){switchWorkspace(action.split(':')[1]);return}
  const command=parseAction(action)
  const {name,key,value}=command
  if(name==='guide'){
    closePop()
    if(!guide.open()&&!activeGame(session))panels.actions.help()
    return
  }
  const game=activeGame(session)
  if(game&&!dialogs.modal){
    if(name==='home'){game.close(null);return}
    return
  }
  if(session.combat&&!dialogs.modal&&name!=='export'){
    if(name==='speed'){openPop(name);return}
    closePop()
    session.combat.action(name,key,value)
    return
  }
  if(session.practice&&name!=='practice')endPractice()
  if(name==='practice'){if(session.practice)endPractice();else startPractice();return}
  if(dialogs.pop&&!keepPopover.has(name))closePop()
  if(session.state.shieldMode==='still'&&(name==='toggle'||name==='restart')){
    clock.time=0;clock.playing=true
    edit({shieldMode:controlsOf(session.state).shieldModes?'powered':'active',loop:true,repeat:true})
    return
  }
  actions.get(name)?.(command)
}
bindEditorPointerActions(appEvents,{curtain,menu,closeModal,closePop,handle})
const inputs=bindEditorInputs(appEvents,{
  hud,editor,timeline,toast,edit,selectEffect,saveChange,refresh,lengthOf,
  getState:()=>session.state,getDoc:()=>session.currentDoc,getHistory:()=>session.settingsHistory,
  openScene:next=>openDocument(next,{sceneId:currentSceneId()}),
  preview(next,hudChanged){session.state=next;clock.dirty=true;if(hudChanged)clock.pendingHud=true},
  restart(playing){clock.time=0;clock.playing=playing}
})
const shortcuts=editorShortcuts({session,clock,rail,selection,changes,handle,seek:jumpTo})
bindEditorKeyboard(appEvents,{session,dialogs,studio:studioWorkspace,view,media,actors,panels,review,shortcuts})
function playback(active){
  catalog.playback(active)
  if(!active&&!cancelPrefetch&&!session.currentDoc)cancelPrefetch=schedulePrefetch(session.state.id)
}
const animation=createEditorAnimation({session,clock,timeline,dialogs,view,sound,inputs,cookingVfx,previews,playback})
appEvents.on(document,'visibilitychange',animation.reset)
const fail=error=>{previews.close();status.fail(error,media.saveSource)}
function openStartupRoute(){
  const hash=typeof location==='undefined'?null:location.hash
  const route=startupRoute(query,{hashDoc:transfers.loadHash(hash),reviewing,home:typeof location!=='undefined'&&!hash})
  switch(route.type){
    case 'home':openWorkspaces();break
    case 'games':dialogs.openGames();break
    case 'survival':case 'starfield':launchGame(route.type);break
    case 'project':transfers.loadProject(projects,route.id,openWorkspaces);break
    case 'combat':launchCombat(route.config,route);break
    case 'scene':playCatalogScene(route.id,route.at,null,route.solo);break
    case 'scenes':openSceneCatalog();break
    case 'scene-effects':sceneEffects.open('',route.search);break
    case 'vfx':library.catalog();break
    case 'new':creative.newProject();break
    case 'angelic':enterCreative(combatToCreativeDoc(route.config));break
    case 'preset':
      openPresetInCreative(route.id,'exact').then(opened=>{
        if(!opened||session.disposed||!session.creativeMode||!route.camera)return
        handle('crTrack:camera')
        if(route.impact)jumpTo(compositionShot(session.currentDoc.raw).at*lengthOf())
      })
      break
    case 'creative':enterCreative();break
    case 'review':
      review.open(session.state.id)
      if(route.impact){
        timeline.setNle(false,{expand:true})
        review.cue()
      }
      break
    case 'sceneDoc':transfers.loadScene(route.url);break
  }
}

async function startApp(){
  if(session.disposed)return
  try{
    ;({canvas,stage:session.stage}=createPreview(canvas,session.state))
    combatEntry.watch()
    for(const entry of gameEntries.values())entry.watch()
    actorPreview.initialize(session.stage,session.state)
    if(manualControlEnabled)unbindPractice=bindPractice(canvas,()=>session.combat?.player??session.practice)
    const gameStart=openingGame?.ready
    if(gameStart)rail.suspend(true)
    renderHud();renderPanel()
    if(cookingVfx)session.stage.setCookingOverlay?.(cookingVfx)
    session.stage.setDebugOverlay?.(combinedDebugOverlay)
    debugGizmos.setDocument(session.currentDoc?.resolved??session.currentDoc?.raw,session.currentDoc?.schedule,session.state)
    unbindAim=bindAim(canvas,()=>session.combat?null:session.state,(x,y)=>session.stage.pickShield(x,y,clock.time),(patch,at)=>{
      if(session.working||dialogs.modal)return
      clock.playing=true;clock.time=lengthOf()*at
      edit(patch)
      clock.now=0
    })
    const sceneStart=startsInScene(query)
    if(requestedId&&!sceneStart&&!query.has('seed'))syncVariation(session.state)
    if(previewStart&&session.stage.cold){
      await previews.warmPreview()
      if(session.disposed)return
    }else{
      previews.close()
      if(!sceneStart&&!gameStart)session.stage.draw(clock.time,0,true)
      $('#loader').hidden=true
    }
    animation.start()
    catalog.loadStills()
    if(document.prerendering)appEvents.on(document,'prerenderingchange',visits.record,{once:true})
    else visits.record()
    openStartupRoute()
    appEvents.on(canvas,'webglcontextlost',e=>{e.preventDefault();toast(t('navigation.renderingInterruptedWaitingForGraphicsContextRecovery'))})
    appEvents.on(canvas,'webglcontextrestored',()=>location.reload())
  }catch(err){fail(err)}
}
// A document retained in the browser's back/forward cache will resume
// with all its renderers and controls. Only tear down a terminal departure.
function disposeApp(event){
  if(event.persisted||session.disposed)return
  session.disposed=true
  documents.cancelEdits()
  selection.dispose()
  combatEntry.dispose()
  for(const entry of gameEntries.values())entry.dispose()
  animation.dispose()
  cancelPrefetch?.()
  previews.close()
  status.dispose()
  disposeLanguageMenu()
  removeLanguageListener()
  appEvents.dispose()
  visits.stop()
  unbindAim?.()
  unbindPractice?.()
  $('#import').onchange=null
  panels.dispose()
  guide.close()
  editorPalette.dispose()
  transfers.dispose()
  media.dispose()
  catalog.dispose()
  session.combat?.dispose()
  activeGame(session)?.dispose()
  liveBridge.dispose()
  sequencer.dispose()
  studioWorkspace.dispose()
  sound.dispose()
  session.stage?.dispose?.({releaseContext:true})
}
appEvents.on(window,'pagehide',disposeApp)

const previewStart=!globalThis.location?.hash&&['preview','review'].includes(startupRoute(query,{reviewing,home:true}).type)
if(previewStart)previews.begin(session.state,true)
const initial=prepareEditor(query,startupKinds(session.state),combatEntry.warm)
const removeLanguageListener=onLanguageChange(()=>{
  if(session.disposed||!session.stage)return
  if(activeGame(session))return
  if(session.combat){
    queueMicrotask(()=>{if(!session.disposed)timeline.localizeCombat()})
    if(dialogs.modal==='help')panels.actions.help()
    if(dialogs.modal==='license')$('#modalName').textContent=t('about.licenses')
    return
  }
  if(dialogs.modal==='workspaces')return dialogs.localizeHome()
  if(dialogs.modal==='games')return dialogs.localizeGames()
  const top=dialog.scrollTop
  view.localize()
  if(dialogs.modal==='help')panels.actions.help()
  if(dialogs.modal==='license')$('#modalName').textContent=t('about.licenses')
  if(dialogs.modal==='context')actors.actions.context()
  if(dialogs.modal)dialog.scrollTop=top
  if(dialogs.pop){
    const name=dialogs.pop
    closePop()
    if(name==='phases')dialogs.showPhases()
    else openPop(name)
  }
})
const boot=openingGame||languageReady?Promise.all([initial,languageReady,openingGame?.warm()]):initial
if(boot)boot.then(startApp,fail)
else startApp()
