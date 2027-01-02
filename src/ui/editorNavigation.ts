import {t} from '../i18n/runtime.js'
import {byId} from '../catalog/collection.js'
import {combatToCreativeDoc} from '../catalog/creativeConvert.js'
import {createCombatEntry} from './combatEntry.js'
import {homePanel} from './editorSession.js'
import {createGameEntry} from './survivalEntry.js'
import {activeGame,games} from './games.js'

// Scenes and effects retain their own selection, timeline, panel and undo
// history. A new FX selected from a scene only needs the FX settings back.
export function createSceneSessions({session,clock,timeline,rail,actors,view}){
  let effects=null,scene=null
  function snapshot(){
    const {state,currentDoc,settingsHistory,soloContext,panel}=session
    return {
      state,currentDoc,settingsHistory,soloContext,panel,
      time:clock.time,playing:clock.playing,nle:timeline.nle,range:timeline.range,rail:rail.visible
    }
  }
  function restore(saved){
    const {state,currentDoc,settingsHistory,soloContext,panel}=saved
    Object.assign(session,{state,currentDoc,settingsHistory,soloContext,panel})
    clock.time=saved.time
    clock.playing=saved.playing
    clock.now=0
    timeline.clear()
    const {stage}=session
    if(currentDoc){
      const instance=stage.configureDoc?.(currentDoc.resolved,state)
      if(soloContext?.scene){
        const region=instance?.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
        if(region)timeline.loopWindow(region)
      }
    }else{
      stage.configure(state)
      actors.applyPreviewMode()
    }
    if(rail.visible!==saved.rail)rail.toggle(saved.rail)
    if(saved.range)timeline.loopWindow(saved.range)
    timeline.setNle(saved.nle)
    stage.invalidate()
    view.refreshHud()
    view.renderPanel()
    view.refreshDrawers()
  }
  function suspendEffect(){effects=snapshot()}
  function resumeScene(){
    if(!scene||session.inScene())return
    suspendEffect()
    restore(scene)
  }
  function resumeEffect(selecting=false){
    if(!effects||!session.inScene())return false
    scene=snapshot()
    if(selecting){
      session.state=effects.state
      session.settingsHistory=effects.settingsHistory
      session.panel=homePanel()
      timeline.setNle(effects.nle)
    }else restore(effects)
    effects=null
    return true
  }
  return {
    suspendEffect,resumeScene,resumeEffect,
    get hasScene(){return !!scene},
    get hasEffect(){return !!effects}
  }
}

export function createWorkspaceNavigation({session,clock,timeline,dialogs,actors,catalog,selection,view,
  creative,sound,toast,loadCombat=undefined,loadSurvival=undefined,loadStarfield=undefined}){
  const {rail}=catalog
  const sessions=createSceneSessions({session,clock,timeline,rail,actors,view})
  const combatEntry=createCombatEntry({session,selection,toast,load:loadCombat})
  const loaders={survival:loadSurvival,starfield:loadStarfield}
  const gameEntries=new Map(games.map(game=>[game.key,createGameEntry(game,{
    session,selection,toast,load:loaders[game.key]
  })]))
  let lastCombat=null,combatLook=null

  function switchWorkspace(key,home=false){
    if(session.warming||session.disposed)return
    selection.cancel()
    document.querySelector<HTMLElement>('#notice').hidden=true
    const current=activeGame(session)
    if(current){
      if(session[key]!==current)current.close(key)
      return
    }
    if(session.combat){
      if(key!=='context')session.combat.close(key)
      return
    }
    if(key==='games')return dialogs.openGames()
    if(gameEntries.has(key))return launchGame(key,{workspace:true})
    if(key==='context')return launchCombat(lastCombat,{workspace:true})
    dialogs.closeModal()
    dialogs.closePop()
    if(key==='creative'){
      if(home)creative.newProject()
      else creative.enterCreative()
      return
    }
    if(session.creativeMode){
      creative.leave()
      if(key==='effects'){
        const origin=/^fx:(\d+)$/.exec(session.currentDoc?.raw?.origin||'')
        const id=origin?Number(origin[1]):session.state.id
        session.panel=homePanel()
        selection.selectEffect(byId.has(id)?id:4767)
        if(home&&innerWidth>=1050)rail.toggle(true)
        return
      }
    }
    view.closeDrawers()
    if(key==='scenes'){
      if(home||(!session.inScene()&&!sessions.hasScene))catalog.sceneCatalog.open()
      else sessions.resumeScene()
      return
    }
    if(!sessions.resumeEffect()&&home&&!session.currentDoc){
      actors.disable()
      if(innerWidth>=1050)rail.toggle(true)
    }
  }

  function returnFromCombat(config,destination,look){
    if(session.disposed)return
    dialogs.closePop()
    lastCombat=config
    combatLook=look
    session.combat=null
    clock.now=0
    view.localize?.()
    if(destination==='creative-combat'){
      creative.enterCreative(combatToCreativeDoc(config))
      toast(t('navigation.convertedCombatAttackIntoCreativeStudio'))
      return
    }
    if(destination==='creative'){
      creative.enterCreative()
      return
    }
    const resume=destination==='effects'&&session.inScene()&&sessions.hasEffect||
      destination==='scenes'&&!session.inScene()&&sessions.hasScene
    if(resume){switchWorkspace(destination);return}
    const {stage,currentDoc,soloContext,state}=session
    if(currentDoc){
      const instance=stage.configureDoc(currentDoc.resolved,state)
      if(soloContext?.scene)instance.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
    }else stage.configure(state)
    stage.invalidate()
    view.syncHud()
    if(destination)switchWorkspace(destination)
    else dialogs.openWorkspaces()
  }

  function launchCombat(initial=lastCombat,{workspace,browse}:{workspace?:boolean,browse?:boolean}={}){
    if(session.disposed||session.working||session.warming||session.combat||activeGame(session))return
    function leaveWorkspace(){
      dialogs.closeModal()
      dialogs.closePop()
      if(workspace&&session.creativeMode)creative.leave()
    }
    if(!session.stage?.configureCombat){
      if(workspace)leaveWorkspace()
      toast(t('navigation.combatStudioRequiresWebGl2'))
      return
    }
    return combatEntry.enter(startCombat=>{
      selection.cancel()
      leaveWorkspace()
      actors.endPractice()
      view.closeDrawers()
      sound.stop()
      session.combat=startCombat({
        stage:session.stage,base:combatLook??session.state,initial,toast,timeline,sound,
        fullscreen:dialogs.fullscreen,linkedTheme:session.settings.linkedTheme,onClose:returnFromCombat
      })
      if(browse)session.combat.browse()
    })
  }
  function returnFromGame(key,instance,destination){
    if(session.disposed||session[key]!==instance)return
    dialogs.closePop()
    session[key]=null
    view.localize?.()
    rail.suspend(false)
    clock.now=0
    session.stage?.invalidate?.()
    view.syncHud()
    if(destination)switchWorkspace(destination)
    else dialogs.openWorkspaces()
  }

  function launchGame(key,{workspace}:{workspace?:boolean}={}){
    if(session.disposed||session.working||session.warming||activeGame(session)||!gameEntries.has(key))return
    if(session.combat){session.combat.close(key);return}
    return gameEntries.get(key).enter(startGame=>{
      selection.cancel()
      dialogs.closeModal()
      dialogs.closePop()
      if(workspace&&session.creativeMode)creative.leave()
      actors.endPractice()
      view.closeDrawers()
      sound.stop()
      const instance=startGame({
        stageEl:document.getElementById('stage'),fullscreen:dialogs.fullscreen,
        onClose:destination=>returnFromGame(key,instance,destination)
      })
      session[key]=instance
      rail.suspend(true)
    })
  }
  return {switchWorkspace,launchCombat,launchGame,sessions,combatEntry,gameEntries,
    launchSurvival:(options?)=>launchGame('survival',options),survivalEntry:gameEntries.get('survival')}
}
