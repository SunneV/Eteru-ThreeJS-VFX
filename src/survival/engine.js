import {clamp} from '../core/ballistics.js'
import {createControls} from './controls.js'
import {approachChapter,leaveHall,hallAxis} from './passage.js'
import {portraitPose} from './camera.js'
import {createPortraitRail} from './portraitRail.js'
import {arrivalTime} from './count/timing.js'
import {WAVES,WEAPONS,UPGRADE_TIERS,SLASH_UPGRADES} from './data.js'
import {spawnChest,spawnEnemy} from './entities.js'
import {createSpecimen} from './specimen.js'
import {createPreview} from './preview.js'
import {choose,levelUp,rebuild} from './progression.js'
import {createSurvivalRenderer} from './renderer.js'
import {createRun,simulate} from './simulation.js'
import {triggerUltimate} from './ultimate.js'
import {applyUpgradeChoice,slashChoice} from './upgrades.js'

export function createSurvivalEngine({canvas,audio,notify}){
  const view=createSurvivalRenderer(canvas,audio)
  const {rig,fx,mist}=view
  const gallery=createPortraitRail(view)
  const controls=createControls(canvas,rig,active,notify)
  let run,portrait,preview,focus,departing=false,paused=false,dirty=true,disposed=false

  function active(){
    if(!paused&&!portrait&&!preview&&!run?.modal&&!run?.ended&&!run?.entry)return run
  }
  function resize(){
    view.resize()
    dirty=true
  }
  function configure(save){
    view.configure(save)
    audio.setEnabled(save.sound)
    audio.setVolume?.(save.volume)
    audio.setMusic?.(save.music)
    dirty=true
  }
  function showPortrait(heroId,save){
    controls.reset(run)
    paused=false
    preview=focus=null
    departing=false
    fx.setDemo(false)
    portrait=createRun({heroId,spells:save.spells,forge:save.forge,relic:save.relic,arena:false,mist})
    portrait.fx=fx
    portrait.x=portrait.z=portrait.prevX=portrait.prevZ=hallAxis
    portrait.aimAngle=portraitPose(portrait)
    gallery.select(portrait)
    return portrait
  }
  function startRun(heroId,save,seed=Math.floor(Math.random()*4294967296),enter=false){
    const source=enter&&portrait?.hero.id===heroId?portrait:null
    controls.reset(run)
    departing=!!source&&gallery.moving
    preview=focus=null
    paused=false
    fx.setDemo(false)
    run=createRun({heroId,spells:save.spells,forge:save.forge,relic:save.relic,seed,mist,notify})
    run.fx=fx
    if(source)leaveHall(run,source,save.selectedStage)
    if(!departing)beginPlay()
    return run
  }
  function beginPlay(){
    departing=false
    gallery.clear()
    portrait=null
    view.reset('play',run)
  }
  function showPreview(source,choice){
    gallery.clear()
    controls.reset(run,true)
    fx.setDemo(true)
    preview=choice.enemy?createSpecimen(source,choice,view):createPreview(source,choice,view)
    view.reset('preview',preview.run)
    return preview
  }
  function closePreview(){
    if(!preview)return
    preview=null
    if(portrait)gallery.select(portrait)
    else view.reset('play',run)
    dirty=true
  }
  function setPaused(value){
    controls.reset(run,!value)
    paused=!!value
    focus=null
    dirty=true
  }
  function frame(seconds,force=false){
    if(disposed||(!force&&!dirty&&!preview&&!portrait&&(paused||run?.ended||run?.modal)))return
    const crossing=!portrait&&!preview&&!paused&&run?.entry
    const dt=preview||portrait||active()||crossing?Math.max(0,Math.min(.05,seconds)):0
    view.begin(seconds)
    let state=run
    if(preview){
      preview.step(dt)
      state=preview.run
    }else if(portrait){
      state=gallery.frame(dt,departing)
      if(departing&&!gallery.moving){
        leaveHall(run,state,run.entry.stage.id)
        beginPlay()
        state=run
      }
    }else if(crossing){
      approachChapter(run,dt)
    }else if(active()){
      controls.update(run)
      simulate(run,dt)
      if(!run.scoreReady&&run.elapsed>=WAVES.at(-2).start)run.scoreReady=!!audio.warmBoss?.()
      if(run.arrival||run.boss)audio.finale?.(run.arrival?.age??arrivalTime)
      if(run.modal||run.ended||run.arrival&&run.arrival.age<=dt)controls.reset(run,!!run.modal||!!run.arrival)
    }
    if(!state)return
    audio.setSlowmo?.(run?.cast&&state===run&&dt>0?clamp(1-run.stepTime/dt,0,1):0)
    view.render(state,dt,controls.markers,focus,preview)
    dirty=false
  }

  function dispose(){
    if(disposed)return
    disposed=true
    controls.dispose()
    view.dispose()
  }
  function unlockWeapon(id,lv=1){
    if(!WEAPONS[id])return
    run.weapons[id]=clamp(Math.floor(lv),1,WEAPONS[id].maxLevel)
    rebuild(run)
    return run.weapons[id]
  }
  const debug={
    state:()=>run,display:()=>preview?.run||portrait||run,metrics:view.metrics,
    grantCoins(n){run.runCoins+=n},
    spawnChestNear(id){return spawnChest(run,id,run.x+2.2,run.z-1.1)},
    spawnEnemyNear(id){return spawnEnemy(run,id,run.x+3.2,run.z+1.2)},
    unlockWeapon,
    unlockShield(lv=1){unlockWeapon('shield_parry',lv);return run.profiles.shield_parry},
    stampTestCrater(){view.fx.crater(run.x+3.2,run.z,3)},
    setZoom:rig.setZoom,
    grantSlashUpgrade(id,tier='rare'){
      if(!SLASH_UPGRADES[id])return
      applyUpgradeChoice(run,slashChoice(id,UPGRADE_TIERS[tier]||UPGRADE_TIERS.rare))
      rebuild(run)
      return run.profiles.slash
    },
    triggerLevelUp(){return levelUp(run)},
    rebuild(){rebuild(run)}
  }
  return {
    get fps(){return view.fps},configure,resize,showPortrait,startRun,showPreview,closePreview,frame,dispose,
    skipEntry(){
      if(!run?.entry)return
      run.entry=null
      beginPlay()
    },
    setFocus(id){focus=id},setPaused,isPaused:()=>paused,isRunning:()=>!!active(),
    applyChoice(index){closePreview();return choose(run,index)},
    triggerUltima:()=>active()&&triggerUltimate(run),
    onKey:controls.key,markers:controls.markers,toggleGroundMarker:controls.toggle,
    resetControls(){
      controls.reset(run)
      for(const key of Object.keys(controls.markers))controls.markers[key]=true
      rig.setZoom()
    },
    startDash:controls.startDash,endDash:controls.endDash,project:rig.project,getHudState:()=>run,debug
  }
}
