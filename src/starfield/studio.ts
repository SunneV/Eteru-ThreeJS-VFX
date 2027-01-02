import {onLanguageChange} from '../i18n/runtime.js'
import {graphicsMode} from './quality.js'
import {load} from './campaign.js'
import {serializeCareer} from './storageQueue.js'
import {outfit,previewMount} from './catalog.js'
import {createAudio} from './audio.js'
import {createStarfieldStage} from './stage.js'
import {controls} from './controls.js'
import {clockRate,prepareRoute} from './voyage.js'
import {arrivalOpacity} from './transit.js'
import {createMission,initial} from './mission.js'
import {bridge,updateBridge} from './bridge.js'
import {trackedContact} from './approach.js'
import {updateRange} from './telemetry.js'
import {port} from './port.js'
import {retainPanels} from './panelState.js'
import {popup} from './orders.js'
import {animateReport} from './debrief.js'
import {icon,label} from './instruments.js'

export function startStarfield({stageEl,onClose,fullscreen}:{stageEl:HTMLElement,onClose?:(destination?:string)=>void,fullscreen?:()=>void}){
  const root=document.createElement('section')
  root.id='starfieldStudio'
  root.setAttribute('aria-label','Eteru Starfield Command')
  root.innerHTML='<canvas class="sf-space"></canvas><canvas class="sf-range"></canvas>'+
    '<div class="sf-interface"></div><div class="sf-dialog"></div><output class="sf-toast" hidden></output>'
  const main=root.querySelector<HTMLElement>('.sf-interface'),dialog=root.querySelector('.sf-dialog'),notice=root.querySelector<HTMLElement>('.sf-toast')
  const state=initial(load())
  state.orbitRate=window.matchMedia('(prefers-reduced-motion: reduce)').matches?.38:1
  const preset=new URLSearchParams(location.search).get('graphics')
  state.graphics=preset===null?state.save.graphics:graphicsMode(preset)
  const stage=createStarfieldStage(root,{quality:state.graphics})
  const audio=createAudio({music:state.save.music,wins:state.save.wins})
  const input=controls({root,state,stage,action,unlock:audio.unlock})
  const mission=createMission({state,stage,audio,draw,modal,notify,serialize:serializeCareer})
  const unsubscribe=onLanguageChange(draw)
  let range,arrival
  let disposed=false,time=0,last=0,presented=0,readout=0,timer,suspended=false,blocked=false
  audio.enable(state.save.sound)
  document.body.classList.add('starfieldActive')
  stageEl.append(root)
  document.addEventListener('visibilitychange',visibility)
  visibility()

  function notify(text,storage=false){
    if(disposed)return
    const report=storage&&dialog.querySelector('[data-save-status]') as HTMLElement
    if(report){
      report.hidden=false
      report.textContent=text
      return
    }
    clearTimeout(timer)
    notice.classList.toggle('sf-save-alert',storage)
    notice.textContent=text
    notice.hidden=false
    timer=setTimeout(()=>{notice.hidden=true},storage?6500:2300)
  }
  function syncPause(){
    const {battle,dialog}=state
    audio.pause(suspended||!!(battle&&(battle.plan||dialog&&dialog!=='result')))
  }
  function modal(key){
    input.reset()
    state.dialog=key
    dialog.innerHTML=popup(state)
    main.inert=!!key
    if(key){
      const cover=dialog.querySelector('.sf-cover')
      const selector=key==='tutorial'?'[data-sf=engage]':key==='manual'?'[aria-pressed=true]':'button'
      cover.querySelector<HTMLElement>(selector)?.focus({preventScroll:true})
      if(key==='result')animateReport(cover)
    }
    syncPause()
    last=0
  }
  function sync(){
    if(!state.battle)return
    const hint=state.showPursuit&&!state.intro&&!state.dialog&&state.battle.time<14&&!state.battle.done
    main.classList.toggle('sf-guide-flight',!!hint)
    updateBridge(main,state,stage.lens.cinema,stage.lens.overview)
    if(!stage.lens.cinema&&!state.intro&&!state.battle.done){
      const foe=trackedContact(state.battle)
      if(foe)stage.diagram(main.querySelector('.sf-telemetry .sf-scheme'),foe.id,state.bankSlot,foe.scanned>0?'scanned':'contact')
      if(state.systems)stage.diagram(main.querySelector('.sf-engineering .sf-scheme'),0,state.slot)
      stage.diagram(main.querySelector('.sf-fire .sf-scheme'),0,state.slot,'deck')
    }
  }
  function draw(){
    const {view,index,battle,save,preview}=state
    root.dataset.view=view
    audio.scene(battle)
    const restore=battle?null:retainPanels(main)
    main.innerHTML=battle?bridge(battle):port(state)
    restore?.()
    range=main.querySelector('.sf-target b')
    arrival=main.querySelector('.sf-transit')
    stage.frameOf(main.querySelector('.sf-window'))
    const model=battle??outfit(save,preview)
    stage.configure(view,index,model)
    if(!battle)stage.reserve(['hangar','refit'].includes(view)?null:prepareRoute(state))
    if(view==='hangar'||view==='refit'){
      const slot=view==='refit'&&state.tab==='core'?-2:state.rack
      const plan=view==='refit'&&state.tab==='arm'?previewMount(model,slot,state.bank):model
      stage.diagram(main.querySelector('.sf-scheme'),0,slot,'yard',plan)
    }
    const sound=main.querySelector('[data-sf=sound]')
    if(sound)sound.innerHTML=icon(save.sound?'sound':'muted')
    modal(state.dialog)
    sync()
  }
  function action(name,value){
    if(disposed)return
    if(name==='compareGun'){
      const body=main.querySelector('.sf-shop-body')
      const head=body?.querySelector('.sf-weapon-head')
      if(head){
        const distance=head.getBoundingClientRect().top-body.getBoundingClientRect().top
        body.scrollTop=value==='back'?0:body.scrollTop+distance
      }
      return
    }
    if(name==='back')return close('games')
    if(name==='full')return fullscreen?.()
    if(name==='display'){
      audio.unlock()
      return modal('display')
    }
    if(name==='orbits'&&state.view==='map'){
      const freeze=state.freezeOrbits=!state.freezeOrbits
      const key=main.querySelector<HTMLElement>('[data-sf=orbits]')
      key.innerHTML=icon(freeze?'play':'pause')
      key.title=label(freeze?'resume':'pause')+' · '+label('map')
      key.setAttribute('aria-label',key.title)
      key.setAttribute('aria-pressed',String(freeze))
      return
    }
    if(name==='music'){
      state.save.music=value
      audio.setMusic(value)
      return
    }
    if(name==='saveMusic')return mission.commit()
    if(name==='graphics'){
      state.save.graphics=state.graphics=graphicsMode(value)
      stage.selectQuality(state.graphics)
      state.graphicsPending=stage.quality.pending
      const hint=dialog.querySelector<HTMLElement>('[data-profile-hint]')
      if(hint)hint.hidden=!state.graphicsPending
      mission.commit()
      for(const choice of dialog.querySelectorAll<HTMLElement>('[data-sf=graphics]')){
        choice.setAttribute('aria-pressed',String(choice.dataset.value===state.graphics))
      }
      return
    }
    if(name==='sound'){
      state.save.sound=!state.save.sound
      audio.enable(state.save.sound)
      mission.commit()
      main.querySelector('[data-sf=sound]').innerHTML=icon(state.save.sound?'sound':'muted')
    }
    audio.unlock()
    if(!state.battle||name==='auto')audio.play('click')
    mission.action(name,value)
    if(name==='planning'){
      input.reset()
      syncPause()
      last=0
    }
    sync()
  }
  function visibility(){
    const halt=blocked||document.hidden
    if(halt===suspended)return
    suspended=halt
    input.reset()
    last=0
    syncPause()
  }
  function frame(ms,busy){
    if(disposed)return
    blocked=!!busy
    visibility()
    if(suspended||state.dialog)return
    // A replay, benchmark or tactical slowdown can run on a synthetic
    // timeline. Only real display intervals can indicate GPU pressure.
    const now=performance.now()
    if(last&&presented&&!stage.preparing&&!state.intro&&state.view!=='departure')stage.sample(now-presented)
    presented=now
    const elapsed=last?Math.max(0,Math.min(.1,(ms-last)/1000)):0
    state.rate=clockRate(state)
    const dt=state.battle?.plan?0:state.rate*elapsed
    last=ms
    time+=dt
    if(state.battle){
      if(!stage.preparing){
        input.step(elapsed)
        if(!state.battle.plan){
          if(!state.intro)state.elapsed+=elapsed
          mission.advance(dt)
        }
      }
      if(arrival){
        arrival.style.opacity=arrivalOpacity(state.intro)
        if(!state.intro)arrival=null
      }
      if(ms-readout>=75){readout=ms;sync()}
      else if(range&&!stage.lens.cinema&&!state.intro&&!state.battle.done)updateRange(range,state.battle)
    }else if(state.view==='departure'){
      mission.advance(elapsed)
      const meter=main.querySelector<HTMLElement>('.sf-castoff')
      if(meter)meter.style.setProperty('--released',state.departure*100+'%')
    }
    stage.render(time,dt,state,elapsed)
    if(state.battle){
      state.battle.events.length=0
      if(!state.save.briefed&&!state.battle.done&&!state.dialog&&state.battle.time>=.24){
        sync()
        modal('tutorial')
      }
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    state.dialog=''
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',visibility)
    unsubscribe()
    input.dispose()
    audio.dispose()
    stage.dispose()
    document.body.classList.remove('starfieldActive')
    root.remove()
  }
  function close(destination){
    if(disposed)return
    dispose()
    onClose(destination)
  }
  try{
    draw()
    if(navigator.userActivation?.hasBeenActive)audio.unlock()
  }catch(error){dispose();throw error}
  return {frame,key:input.key,close,dispose}
}
