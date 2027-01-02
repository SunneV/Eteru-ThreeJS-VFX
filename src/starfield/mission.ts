import {trackedContact} from './approach.js'
import {stoneReadout} from './rockAim.js'
import {command,tick} from './battle.js'
import {ignitionLead,jumpCue} from './transit.js'
import {scanBlocked} from './commands.js'
import {isStale,persist,settle,resetCareer} from './campaign.js'
import {initial,voyage} from './voyage.js'
import {systems} from './catalog.js'
import {currentTour} from './patrol.js'
import {gunArc,gunRange,message,rockOrder} from './instruments.js'
import {classes} from '../combat/space/classes.js'
import {spatialCue} from './spatialAudio.js'

export {initial} from './voyage.js'

interface MissionOptions {
  state:ReturnType<typeof initial>
  audio?:{play(name:string,options?:object):void,pause?(on:boolean):void}
  stage?:{lens:{cinema?:boolean,reset?():void,toggle?():void,chart?():void}}
  draw?:(...args:never[])=>void
  modal?:(dialog:string)=>void
  notify?:(message:string,error?:boolean)=>void
  serialize?:(change:()=>unknown)=>unknown
}
export function createMission({state,audio,stage,draw,modal,notify,serialize=change=>change()}:MissionOptions){
  const save=state.save
  const drive={power:0,mass:1}
  let resetRequest=null
  function storageIssue(){
    state.saveIssue=isStale(save)?'staleSave':'noSave'
    if(!state.battle?.done||state.dialog==='result')notify(message(state.saveIssue),true)
  }
  function commit(){
    return serialize(()=>{
      if(persist(save))state.saveIssue=''
      else storageIssue()
    })
  }
  const travel=voyage({state,audio,stage,draw,commit})
  function flightAction(name,value){
    const battle=state.battle
    if(name==='slow'){state.slow=!state.slow;return}
    if(name==='chart')return stage.lens.chart()
    if(name==='camera'){
      stage.lens.toggle()
      return
    }
    if(state.intro>0||battle.done)return
    if(name==='systems'){state.systems=!state.systems;return}
    if(name==='selectGun'||name==='cycleGun'){
      const foe=trackedContact(battle)
      if(!foe||foe.scanned<=0)return
      const guns=foe.spec.loadout
      const slot=name==='cycleGun'?(state.bankSlot+1)%guns.length:Number(value)
      const gun=guns[slot]
      if(!gun)return
      state.bankSlot=slot
      notify?.(message('guns.'+gun.key)+(gun.grade?' II':'')+' · '+gunArc(gun)+' · '+gunRange(gun)+' km')
      return
    }
    if(name==='excavate'){
      const info=stoneReadout(battle,state.slot,value)
      if(!info)return
      if(info.issue)notify(rockOrder(info,state.rate))
      else command(battle,name,{...value,slot:state.slot})
      return
    }
    if(name==='quickRepair'){
      if(command(battle,'focusRepair',value))audio.play('click')
      return
    }
    if(name==='focusRepair')state.systems=true
    if(name==='selectOwn'||name==='fire'){
      const slot=Number(value)
      if(!battle.units[0].spec.loadout[slot])return
      if(battle.standoff&&state.slot!==slot)command(battle,'holdRange',slot)
      state.slot=slot
      if(name==='selectOwn')return
    }
    if(['reinforce','fire','bankAuto'].includes(name))value=Number(value)
    if(name==='holdRange'){
      if(battle.standoff?.slot===state.slot)name='hold'
      else value=state.slot
    }
    if(name==='track'&&battle.cruise&&!battle.broadside&&!battle.standoff)name='hold'
    if(['track','holdRange','flank','hold','stop'].includes(name))state.waypoint=null
    if(name==='flank'&&battle.broadside)name='hold'
    if(!command(battle,name==='nextTarget'?'next':name,value)){
      if(name==='scan'){
        const target=trackedContact(battle)
        if(!target)notify(message('selectTarget'))
        else if(scanBlocked(battle.units[0],target))notify(message('scanLost'))
      }
      return
    }
    if(['track','holdRange','flank','hold','stop','course','speed'].includes(name))state.showPursuit=false
    if(name==='scan'||name==='target'||name==='nextTarget')state.bankSlot=0
    if(name==='auto'){
      save.auto=battle.auto
      commit()
    }
    if(name==='shields')audio.play(battle.units[0].shields?'shieldUp':'shieldDown')
    if(name==='scan'||name==='alert')audio.play(name)
    if(name==='reinforce')audio.play('shieldUp')
    if(name==='volley'||name==='repair'||name==='bankAuto'||name==='track'||name==='flank')audio.play('click')
  }
  function action(name,value?){
    if(state.dialog==='tutorial'&&(name==='engage'||name==='dismiss')){
      if(name==='engage'){
        const {battle}=state
        // Explicitly start pursuit. Unlike the toggle, this cannot cancel an
        // order given in the brief instant between arrival and the briefing.
        if(!battle||!command(battle,'track'))return
        if(!battle.auto)command(battle,'auto')
        save.auto=battle.auto
        state.showPursuit=false
        state.waypoint=null
        audio.play('click')
      }
      save.briefed=true
      commit()
      return modal('')
    }
    if(name==='dismiss'){
      if(state.dialog==='result')return travel.port('dock')
      if(state.dialog==='resetCareer'){
        resetRequest=null
        return modal(state.resetBack)
      }
      return modal(state.dialog==='manual'?state.backTo:'')
    }
    if(name==='manual'){
      state.backTo=state.dialog==='tutorial'?'tutorial':state.dialog
      state.guideTab=state.battle?'helm':'port'
      return modal('manual')
    }
    if(name==='guideTab'&&state.dialog==='manual'){
      state.guideTab=value
      return modal('manual')
    }
    if(name==='restart'&&!state.battle&&['dock','refit','hangar','map'].includes(state.view)){
      state.resetBack=state.dialog
      return modal('resetCareer')
    }
    if(name==='erase'&&state.dialog==='resetCareer'&&!state.battle){
      if(resetRequest)return
      const request=Symbol()
      resetRequest=request
      return serialize(()=>{
        if(resetRequest!==request)return
        resetRequest=null
        if(state.dialog!=='resetCareer')return
        if(!resetCareer(save))return storageIssue()
        state.saveIssue=''
        Object.assign(state,initial(save))
        stage.lens.reset()
        travel.port('dock')
      })
    }
    if(name==='pause'&&state.battle&&!state.battle.done)return modal('pause')
    if(name==='retry'&&state.battle?.done)return travel.launch()
    if(name==='leave')return travel.port('dock')
    if(name==='project'&&(!state.battle||state.dialog==='result'))return travel.port('refit',value)
    if(name==='continue'){
      if(state.index===systems.length-1){
        state.tour=Math.min(currentTour(save),state.tour+1)
        state.index=0
      }else state.index++
      return travel.port('map')
    }
    if(state.dialog)return
    if(name==='reset')return stage.lens.reset()
    if(state.battle)flightAction(name,value)
    else travel.action(name,value)
  }

  function sounds(battle){
    for(const entry of battle.events){
      if(entry.type==='destroy')continue
      const shot=entry.type==='shot',launch=entry.type==='launch'
      const opts=spatialCue(stage?.lens,battle,entry)
      if(launch){
        if(!opts.enemy)notify(message('salvo'))
        audio.play('launch',opts)
      }
      if(shot)audio.play('shot',opts)
      if(entry.type==='rockHit'||entry.type==='debrisHit'){
        audio.play(entry.through?'shear':entry.broken?'debris':'hull',opts)
      }
      if(entry.type==='collision'){
        audio.play(entry.breach?'break':entry.shield?'shield':'hull',opts)
        if(entry.broken)audio.play('debris',opts)
        if(!entry.target&&entry.speed>.48)notify(message('rockCollision'))
      }
      if(entry.type==='flak')audio.play(entry.kill?'burst':'shot',{...opts,power:opts.power*.26,weapon:'pulse'})
      if(entry.type==='reactor')audio.play(entry.capital?'explosion':'burst',opts)
      if(entry.type==='inhale'||entry.type==='debris')audio.play(entry.type,opts)
      if(entry.type==='hit'){
        audio.play(entry.broken?'break':entry.shield?'shield':'hull',opts)
        if(entry.ability)notify(message(entry.ability))
        else if(!opts.enemy&&entry.broken)notify(message('sectorHit',{n:entry.side+1}))
      }
    }
  }

  function advance(dt){
    const battle=state.battle
    if(!battle)return travel.advance(dt)
    if(battle.plan)return
    if(state.departing){state.departing=false;audio.play('spool')}
    if(state.intro>0){
      const left=Math.max(0,state.intro-dt)
      if(state.intro>jumpCue&&left<=jumpCue){
        audio.play('engine',{power:0})
        audio.play('jump')
      }
      if(state.intro>ignitionLead&&left<=ignitionLead)audio.play('ignition')
      state.intro=left
      return
    }
    const previous=battle.target
    const steps=Math.ceil(dt*60)
    for(let i=0;i<steps;i++)tick(battle,dt/steps)
    if(previous!==battle.target||!battle.units[battle.target].scanned)state.bankSlot=0
    sounds(battle)
    const hero=battle.units[0]
    drive.power=battle.done?0:hero.velocity/hero.spec.speed
    drive.mass=classes[hero.key].mass
    audio.play('engine',drive)
    if(!battle.done||battle.time<battle.finishAt)return
    state.reward=settle(save,battle)
    if(state.reward)commit()
    audio.play(battle.done==='won'?'victory':'defeat')
    modal('result')
  }
  return {action,advance,commit}
}
