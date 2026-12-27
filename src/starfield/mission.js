import {trackedContact} from './approach.js'
import {command,tick} from './battle.js'
import {ignitionLead} from './transit.js'
import {scanBlocked} from './commands.js'
import {persist,settle} from './campaign.js'
import {route,voyage} from './voyage.js'
import {message} from './instruments.js'
import {classes} from '../combat/space/classes.js'
import {spatialCue} from './spatialAudio.js'

export {initial} from './voyage.js'

export function createMission({state,audio,stage,draw,modal,notify}){
  const save=state.save
  const drive={power:0,mass:1}
  function commit(){
    if(!persist(save))notify(message('noSave'))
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
    if(name==='selectGun'){
      const foe=battle.units[battle.target]
      if(foe.scanned>0&&foe.spec.loadout[Number(value)])state.bankSlot=Number(value)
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
  function action(name,value){
    if(name==='dismiss'){
      if(state.dialog==='result')return travel.port('dock')
      return modal(state.dialog==='manual'?state.backTo:'')
    }
    if(name==='manual'){
      state.backTo=state.dialog
      return modal('manual')
    }
    if(name==='pause'&&state.battle&&!state.battle.done)return modal('pause')
    if(name==='retry'&&state.battle?.done)return travel.launch()
    if(name==='leave')return travel.port('dock')
    if(name==='continue'){
      state.index=Math.min(route(save),state.index+1)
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
    if(state.departing){state.departing=false;audio.play('engine',{power:0});audio.play('jump')}
    if(state.intro>0){
      const left=Math.max(0,state.intro-dt)
      if(state.intro>ignitionLead&&left<=ignitionLead)audio.play('ignition')
      state.intro=left
      return
    }
    const steps=Math.ceil(dt*60)
    for(let i=0;i<steps;i++)tick(battle,dt/steps)
    if(!battle.units[battle.target].scanned)state.bankSlot=0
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
