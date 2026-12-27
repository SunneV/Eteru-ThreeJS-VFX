import {battleFor,command,tick} from './battle.js'
import {jumpDuration,ignitionLead} from './transit.js'
import {scanBlocked} from './commands.js'
import {equip,persist,settle} from './campaign.js'
import {systems,yard} from './catalog.js'
import {message} from './instruments.js'

const wrap=(index,n)=>(index+n)%n
const route=save=>Math.min(systems.length-1,save.cleared)
export function initial(save){
  return {save,view:'hangar',index:route(save),preview:save.ship,tab:'arm',bank:'',dialog:'',
    slot:0,slow:false,inspect:0,bankSlot:0,battle:null,reward:0,intro:0,backTo:''}
}

export function createMission({state,audio,stage,draw,modal,notify}){
  const save=state.save
  function commit(){
    if(!persist(save))notify(message('noSave'))
  }
  function launch(){
    const battle=state.standby?.index===state.index?state.standby:battleFor(save,state.index)
    Object.assign(state,{battle,slot:0,inspect:0,bankSlot:0,dialog:'',view:'battle',intro:jumpDuration,reward:0})
    audio.pause(false)
    state.departing=true
    draw()
  }
  function port(view){
    Object.assign(state,{dialog:'',view,battle:null,intro:0,preview:save.ship})
    audio.play('engine',{power:0})
    if(stage.lens.cinema)stage.lens.toggle()
    draw()
  }
  function yardAction(name,value){
    switch(name){
      case 'view':return port(value)
      case 'system':state.index=Number(value);break
      case 'preview':state.preview=value;break
      case 'prev':case 'next':{
        const step=name==='next'?1:-1
        if(state.view==='map')state.index=wrap(state.index+step,systems.length)
        else{
          const index=yard.findIndex(ship=>ship.key===state.preview)
          state.preview=yard[wrap(index+step,yard.length)].key
        }
        break
      }
      case 'ship':case 'arm':case 'tech':case 'core':
        if(!equip(save,name,value))return
        commit()
        audio.play('buy')
        break
      case 'tab':state.tab=value;break
      case 'bank':state.bank=value;break
      case 'launch':if(state.index<=save.cleared)launch();return
      default:return
    }
    draw()
  }
  function flightAction(name,value){
    const battle=state.battle
    if(name==='slow'){state.slow=!state.slow;return}
    if(name==='chart')return stage.lens.chart()
    if(name==='camera'){
      stage.lens.toggle()
      return
    }
    if(state.intro>0||battle.done)return
    if(name==='inspect'){
      state.inspect=Number(value)===1&&battle.units[battle.target].scanned>0?battle.target:0
      state.bankSlot=0
      return
    }
    if(name==='selectGun'){
      if(state.inspect)state.bankSlot=Number(value)
      else state.slot=Number(value)
      return
    }
    if(['reinforce','fire','bankAuto'].includes(name))value=Number(value)
    if(name==='track'&&battle.cruise&&!battle.broadside)name='hold'
    if(name==='flank'&&battle.broadside)name='hold'
    if(name==='fire'&&battle.units[0].spec.loadout[value]){state.slot=value;state.inspect=0}
    if(!command(battle,name==='nextTarget'?'next':name,value)){
      if(name==='scan'&&scanBlocked(battle.units[0],battle.units[battle.target]))notify(message('scanLost'))
      return
    }
    if(name==='scan'){state.inspect=battle.target;state.bankSlot=0}
    if(name==='target'||name==='nextTarget')state.inspect=0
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
      if(state.dialog==='result')return port('hangar')
      return modal(state.dialog==='manual'?state.backTo:'')
    }
    if(name==='manual'){
      state.backTo=state.dialog
      return modal('manual')
    }
    if(name==='pause'&&state.battle&&!state.battle.done)return modal('pause')
    if(name==='retry')return launch()
    if(name==='leave')return port('hangar')
    if(name==='continue'){
      state.index=Math.min(route(save),state.index+1)
      return port('map')
    }
    if(state.dialog)return
    if(name==='reset')return stage.lens.reset()
    if(state.battle)flightAction(name,value)
    else yardAction(name,value)
  }

  function sounds(battle){
    for(const entry of battle.events){
      const shot=entry.type==='shot',launch=entry.type==='launch'
      const id=shot||launch?entry.source:entry.target
      const source=battle.units[id],hero=battle.units[0]
      const pan=((source.x-hero.x)*Math.cos(stage.lens.yaw)-(source.z-hero.z)*Math.sin(stage.lens.yaw))*.03
      const opts={pan,enemy:!!id,weapon:entry.weapon,power:entry.power}
      if(launch){
        if(!id)notify(message('salvo'))
        audio.play('launch',opts)
      }
      if(shot)audio.play('shot',opts)
      if(entry.type==='reactor')audio.play(entry.capital?'explosion':'burst',opts)
      if(entry.type==='inhale'||entry.type==='debris')audio.play(entry.type,opts)
      if(entry.type==='hit'){
        audio.play(entry.broken?'break':entry.shield?'shield':'hull',opts)
        if(!id&&entry.broken)notify(message('sectorHit',{n:entry.side+1}))
      }
    }
  }

  function advance(dt){
    const battle=state.battle
    if(state.departing){state.departing=false;audio.play('jump')}
    if(state.intro>0){
      const left=Math.max(0,state.intro-dt)
      if(state.intro>ignitionLead&&left<=ignitionLead)audio.play('ignition')
      state.intro=left
      return
    }
    const steps=Math.ceil(dt*60)
    for(let i=0;i<steps;i++)tick(battle,dt/steps)
    if(state.inspect&&(state.inspect!==battle.target||!battle.units[state.inspect].scanned))state.inspect=0
    sounds(battle)
    const hero=battle.units[0]
    audio.play('engine',{power:battle.done?0:hero.velocity/hero.spec.speed})
    if(!battle.done||battle.time<battle.finishAt)return
    state.reward=settle(save,battle)
    if(state.reward)commit()
    audio.play(battle.done==='won'?'victory':'defeat')
    modal('result')
  }
  return {action,advance,commit}
}
