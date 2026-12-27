import {battleFor} from './battle.js'
import {beginApproach} from './approach.js'
import {outfit,systems,yard} from './catalog.js'
import {equip,install} from './campaign.js'
import {jumpDuration} from './transit.js'

export const departureSeconds=4.8
export const combatRate=.5
const wrap=(index,n)=>(index+n)%n
export const route=save=>Math.min(systems.length-1,save.cleared)

// The departure and arrival clocks are wall seconds. Once the combatants
// close to range the simulation eases into command time, including audio cues.
export function clockRate(state){
  const battle=state.battle
  if(!battle||state.intro>0||battle.done)return 1
  const p=Math.min(1,Math.max(0,battle.approach??0))
  const factor=combatRate*(state.slow?.5:1)
  return factor+(1-factor)*p*p*(3-2*p)
}

export function initial(save){
  return {save,view:'dock',index:route(save),preview:save.ship,tab:'arm',rack:0,bank:'',dialog:'',
    slot:0,slow:false,bankSlot:0,battle:null,reward:0,intro:0,backTo:'',
    departure:0,queue:'',standby:null,systems:false,elapsed:0,cursor:null,waypoint:null}
}

export function prepareRoute(state){
  if((state.battle&&!state.battle.done)||state.index>state.save.cleared)return null
  if(state.standby?.index!==state.index)state.standby=beginApproach(battleFor(state.save,state.index))
  return state.standby
}

export function voyage({state,audio,stage,draw,commit}){
  const {save}=state
  function launch(){
    const battle=prepareRoute(state)
    if(!battle||!battle.units[0].spec.loadout.length)return
    Object.assign(state,{battle,slot:0,bankSlot:0,dialog:'',view:'battle',
      intro:jumpDuration,reward:0,systems:false,elapsed:0,waypoint:null,cursor:null,standby:null,departing:true,queue:'',slow:false})
    audio.pause(false)
    draw()
  }
  function port(view){
    const wasPlaying=!!state.battle||state.view==='departure'
    if(view!=='map'&&view!=='orbit')state.departure=0
    Object.assign(state,{dialog:'',view,battle:null,intro:0,preview:save.ship,rack:0,bank:'',queue:''})
    if(wasPlaying)audio.play('engine',{power:0})
    if(stage?.lens.cinema)stage.lens.toggle()
    draw()
  }
  function depart(queued=''){
    if(!outfit(save).loadout.length){
      state.tab='arm'
      return port('refit')
    }
    Object.assign(state,{view:'departure',preview:save.ship,departure:0,queue:queued,dialog:''})
    audio.play('ignition')
    draw()
  }
  function advance(dt){
    if(state.view!=='departure')return
    const t=state.departure=Math.min(1,state.departure+dt/departureSeconds)
    const power=Math.min(1,Math.max(0,(t-.15)*3))
    audio.play('engine',{power})
    if(t<1)return
    if(state.queue==='launch')launch()
    else port(state.queue==='map'?'map':'orbit')
  }
  function action(name,value){
    if(state.view==='departure'){
      if(name==='proceed'&&!state.queue)state.queue='map'
      if(name==='return')port('dock')
      return
    }
    if(name==='proceed'){
      if(state.view==='map')name='launch'
      else if(state.view==='orbit')return port('map')
      else return depart()
    }
    switch(name){
      case 'view':
        if(value==='refit')state.tab='arm'
        return port(value)
      case 'system':state.index=Number(value);break
      case 'preview':state.preview=value;state.rack=0;break
      case 'prev':case 'next':{
        const step=name==='next'?1:-1
        if(state.view==='map')state.index=wrap(state.index+step,systems.length)
        else if(state.view==='hangar'){
          const index=yard.findIndex(ship=>ship.key===state.preview)
          state.preview=yard[wrap(index+step,yard.length)].key
          state.rack=0
        }else return
        break
      }
      case 'rack':
        if(state.view==='refit')state.tab='arm'
        state.rack=Number(value);state.bank=''
        break
      case 'edit':
        state.view='refit';state.preview=save.ship
        state.tab=Number(value)<0?'core':'arm'
        state.rack=Math.max(0,Number(value));state.bank=''
        break
      case 'install':{
        const [type,rank]=value.split('/')
        if(!install(save,state.rack,type||null,Number(rank)))return
        state.bank=''
        state.standby=null
        audio.play('buy')
        commit()
        break
      }
      case 'ship':case 'tech':case 'core':
        if(!equip(save,name,value))return
        state.standby=null
        state.index=route(save)
        commit()
        audio.play('buy')
        break
      case 'tab':state.tab=value;break
      case 'bank':state.bank=value;break
      case 'launch':
        if(state.index>save.cleared)return
        if(state.departure<1)return depart('launch')
        return launch()
      default:return
    }
    draw()
  }
  return {action,advance,launch,port}
}
