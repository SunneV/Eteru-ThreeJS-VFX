import {onLanguageChange,t} from '../i18n/runtime.js'
import {weaponName} from './combatSpace.js'
import {term} from './combatText.js'
import {bindCombatControls} from './combatControls.js'
import {bindCombatCatalogs,rollSeed} from './combatCatalogs.js'
import {combatMeters} from './combatMeters.js'
import {combatLayout} from './combatLayout.js'
import {loopedPosition} from './timeline.js'
import {attacks,combatConfig} from '../combat/plan.js'
import {combatLink} from '../combat/links.js'
import {combatSettings,createCombat} from '../combat/runtime.js'
import {mountCombatView} from './combatView.js'
import {combatMixer} from './combatSound.js'
export {combatPage} from './combatPanel.js'

export function startCombat({stage,base,initial,onClose,toast,timeline,fullscreen,linkedTheme,sound}){
  let disposed=false
  const fresh=!initial?.type
  const session={
    config:combatConfig(fresh?{behavior:'random'}:initial),
    look:base,repeat:true,shuffle:initial?.shuffle??fresh,
    page:0,arenas:{},undo:[],redo:[],mistOpen:false,take:null,player:null
  }
  const mix=combatMixer()
  let playing=true,speed=1,time=0,now=0,settings,track
  const attackURL=()=>location.pathname+combatLink(session.config)+'&style='+session.look.style
  const syncURL=()=>history.replaceState(null,'',attackURL()+(session.shuffle?'&shuffle=1':''))
  const view=mountCombatView()
  const {root,fields,$}=view
  const baseURL=new URL(location.href).searchParams.has('combat')?location.pathname:location.href
  const viewport=combatLayout(root,stage,()=>session.take)
  const meters=combatMeters(root)
  const {library,palette,barriers,rollAttack}=bindCombatCatalogs(session,{
    view,stage,generate,show,syncURL,toast,timeline
  })
  const controls=bindCombatControls(session,{
    view,stage,viewport,toast,fullscreen,timeline,library,barriers,rollAttack,
    generate,show,syncURL,close,action,changeMist,toggleSound
  })

  const offLanguage=onLanguageChange(()=>{
    view.retranslate(show)
    meters(session.take.plan,time)
    viewport.layout()
  })

  async function toggleSound(){
    try{
      const enabled=await sound.toggle()
      if(disposed)return
      show()
      toast(t(enabled?'controls.impactSoundsEnabled':'controls.previewMuted'))
    }catch{toast(t('controls.soundIsUnavailableInThisView'))}
  }
  function changeMist(values){
    session.config={...session.config,...values}
    session.take.setMist(session.config.mist,session.config)
    view.syncMist(session.config,session.take,session.mistOpen);syncURL();stage.invalidate();now=0
  }
  function show(){
    view.show({...session,c:session.config,palette,speed,linkedTheme,library,audio:!!sound?.enabled})
  }
  function rebuild(config=session.config){
    session.take=(!session.player&&stage.takeCombat?.(JSON.stringify(config)))||createCombat(config,session.player)
    settings={...combatSettings(config,session.look),duration:session.take.duration,repeat:session.repeat}
    sound?.stop()
    track=session.player?null:mix(session.take.plan,config.skin)
    stage.configureCombat(session.take,settings,!!session.player)
    timeline.setCombat(session.take.plan,config)
    viewport.layout()
    stage.resize()
    now=0
  }
  function generate(next,keep=false){
    const space=session.config.type==='space'
    const switching=space!==(next.type==='space')
    if(switching){
      session.arenas[space?'space':'fantasy']=session.config
      session.shuffle=false;session.page=0;fields.scrollTop=0
      session.player?.cancel();session.player=null
      timeline.clear()
      stage.reset()
    }
    session.config=combatConfig(next)
    if(session.player){session.player.active=false;session.player.cancel()}
    rebuild()
    if(!keep||session.player){time=0;playing=true}
    time=Math.min(time,session.take.duration)
    show()
    stage.draw(time,0,true)
    syncURL()
  }
  function seek(at,play=false){
    if(session.player){
      // Review the actual launch point, upgraded power and contact times.
      session.player.cancel();session.player.active=session.player.review=true;session.player.sustain=0
      session.player=null
      session.config={...session.config,power:session.take.plan.config.power}
      track=mix(session.take.plan,session.config.skin)
      syncURL()
      show();stage.reset()
    }
    time=Math.min(session.take.duration,Math.max(0,at))
    playing=play;now=0;stage.invalidate()
  }
  function action(cmd,k,v){
    if(cmd==='speed')return
    if(cmd==='pick'&&k==='speed'){
      speed=Number(v)
      view.setSpeed(speed)
    }else if(cmd==='toggle'){
      if(session.player){seek(time,!session.player.active);return}
      timeline.follow()
      seek(time>=session.take.duration?0:time,!playing)
    }else if(cmd==='restart'){timeline.follow();seek((timeline.range?.[0]??0)*session.take.duration,true)}
    else if(cmd==='repeat'){timeline.clear();session.repeat=!session.repeat;settings.repeat=session.repeat;if(!session.repeat){session.shuffle=false;show();syncURL()}}
    else if(cmd==='frameNext'||cmd==='frameBack')seek(time+(cmd==='frameNext'?1:-1)/60)
    else if(cmd==='phases'){if(timeline.compact)timeline.action('foldTime')}
    else timeline.action(cmd)
    stage.invalidate()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    sound?.stop()
    offLanguage()
    controls.dispose()
    library.dispose()
    barriers.dispose()
    palette.dispose()
    session.player?.cancel()
    viewport.dispose()
    view.dispose()
    timeline.setCombat(null)
  }
  function close(destination){
    if(disposed)return
    dispose()
    history.replaceState(null,'',baseURL)
    stage.resize()
    onClose({...session.config,shuffle:session.shuffle},destination,session.look)
  }
  function control(dt){
    const p=session.player
    p.advance(dt,session.take,time)
    if(p.request){
      p.request=false;p.active=true;p.sustain=0
      rebuild();time=0
    }
    const label=$('.cbHelp b')
    if(!p.active){label.textContent=t('combat.ready');return}
    const first=session.take.plan.beats[0]
    if(p.held&&!p.queued&&p.heldFor>.36&&session.take.plan.config.power!=='heavy'&&time<first.release){
      const frac=Math.max(0,(time-first.ready)/(first.release-first.ready))
      rebuild({...session.config,power:'heavy'})
      const b=session.take.plan.beats[0]
      if(time>first.ready)time=b.ready+frac*(b.release-b.ready)
    }
    const b=session.take.plan.beats[0]
    const wait=p.held&&!p.queued
    if(wait&&time>=b.release-.026)p.sustain+=dt
    time=Math.min(wait?b.release-.026:session.take.duration,time+dt*speed)
    label.textContent=wait?t('combat.charging',{value:Math.min(100,Math.round(p.heldFor*130))}):
      t(p.queued?'combat.queued':session.take.plan.config.power==='heavy'?'combatTerms.powerHeavy':'combat.attack')
    if(time>=session.take.duration||(p.queued&&time>=session.take.plan.beats.at(-1).end)){
      p.finish(session.take);time=0
    }
  }
  function prepareCapture(){
    const previous={...session.take.framing}
    stage.camera.clearViewOffset()
    Object.assign(session.take.framing,{width:1,height:1,tracks:false})
    return ()=>{Object.assign(session.take.framing,previous);viewport.layout();now=0}
  }
  function frame(ms,blocked=false){
    if(blocked||library.open||barriers.open){now=0;sound?.stop();return}
    const dt=now?Math.min(.12,(ms-now)/1000):0
    now=ms
    if(session.player)control(dt)
    else if(playing){
      time+=dt*speed
      if(timeline.range)time=loopedPosition(time/session.take.duration,timeline.range)*session.take.duration
      else if(time>=session.take.duration){
        if(session.shuffle&&session.repeat){rollAttack(true);return}
        if(session.repeat&&session.config.behavior==='wild'){
          session.config={...session.config,brainSeed:rollSeed()}
          time=0;rebuild()
          syncURL()
          if(session.page===1&&!fields.contains(document.activeElement))show()
        }else if(session.repeat)time%=session.take.duration
        else{time=session.take.duration;playing=false;stage.invalidate()}
      }
    }
    const running=session.player?session.player.active:playing
    stage.draw(time,dt,!!session.player||playing)
    if(track)sound?.sync(settings,time,speed,running&&!document.hidden,track)
    meters(session.take.plan,time)
    timeline.sync(settings,time,session.take.duration,running)
  }
  if(fresh)rollAttack(true)
  else generate(session.config)
  return {frame,key:controls.key,close,dispose,action,seek,browse:()=>$('[data-battle=catalog]').click(),get speed(){return speed},get state(){return settings},get player(){return session.player},
    get capture(){return {name:t('combat.capture',{attack:session.config.type==='space'?weaponName(session.config.weaponId):term(attacks[session.config.type]),seed:session.config.seed}),slug:'combat-'+session.config.type+'-'+session.config.seed,time,width:1920,height:1080,prepare:prepareCapture}},
    async copyLink(){
      try{await navigator.clipboard.writeText(new URL(attackURL(),location.href).href);toast(t('combat.copied'))}
      catch{toast(t('combat.linkInAddress'))}
    }}
}
