import {battleFor} from './battle.js'
import {arsenal} from './arsenal.js'
import {beginApproach} from './approach.js'
import {launchIssue,outfit,systems,yard} from './catalog.js'
import {fitCopy} from './gunCopy.js'
import {equip,install} from './campaign.js'
import {jumpDuration} from './transit.js'
import {inspectProject} from './research.js'
import {available,currentTour,clearedIn} from './patrol.js'

export const departureSeconds=4.8
export const combatRate=.5
const wrap=(index,n)=>(index+n)%n

// The departure and arrival clocks are wall seconds. Once the combatants
// close to range the simulation eases into command time, including audio cues.
export function clockRate(state){
  const battle=state.battle
  if(!battle||state.intro>0||battle.done)return 1
  const p=Math.min(1,Math.max(0,battle.approach??0))
  const factor=combatRate*(state.slow?.5:1)
  return factor+(1-factor)*p*p*(3-2*p)
}

interface VoyageView {
  guideTab?:string
  departing?:boolean
  resetBack?:string
  orbitRate?:number
  graphics?:string
  showPursuit?:boolean
  freezeOrbits?:boolean
  graphicsPending?:boolean
  rate?:number
  saveIssue?:string
}
export function initial(save){
  const tour=currentTour(save)
  const state={save,view:'dock',tour,index:clearedIn(save,tour),preview:save.ship,fieldPreview:'',tab:'arm',rack:0,bank:'',sample:null,caliber:'',dialog:'',
    slot:0,slow:false,bankSlot:0,battle:null,reward:0,intro:0,backTo:'',showStat:'',
    departure:0,queue:'',standby:null,systems:false,elapsed:0,cursor:null,waypoint:null}
  return state as typeof state & VoyageView
}

export function prepareRoute(state){
  if((state.battle&&!state.battle.done)||!available(state.save,state.index,state.tour))return null
  if(state.standby?.index!==state.index||state.standby.tour!==state.tour){
    state.standby=beginApproach(battleFor(state.save,state.index,state.tour))
  }
  return state.standby
}

export function voyage({state,audio,stage=undefined,draw,commit}){
  const {save}=state
  function resolveIssue(issue){
    state.tab=issue==='weakCore'?'core':'arm'
    return port('refit')
  }
  function launch(){
    const battle=prepareRoute(state)
    if(!battle)return
    const issue=launchIssue(battle.units[0].spec)
    if(issue)return resolveIssue(issue)
    Object.assign(state,{battle,slot:0,bankSlot:0,dialog:'',view:'battle',showPursuit:!save.cleared,
      intro:jumpDuration,reward:0,systems:false,elapsed:0,waypoint:null,cursor:null,standby:null,departing:true,queue:'',slow:false})
    audio.pause(false)
    draw()
  }
  function port(view,project?){
    const wasPlaying=!!state.battle||state.view==='departure'
    if(view!=='map'&&view!=='orbit')state.departure=0
    Object.assign(state,{dialog:'',view,battle:null,intro:0,preview:save.ship,rack:0,bank:'',sample:null,caliber:'',fieldPreview:'',queue:''})
    if(project)inspectProject(state,project)
    if(wasPlaying)audio.play('engine',{power:0})
    if(stage?.lens.cinema)stage.lens.toggle()
    draw()
  }
  function depart(queued=''){
    const issue=launchIssue(outfit(save))
    if(issue)return resolveIssue(issue)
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
      case 'tour':{
        const tour=Number(value)
        if(!Number.isSafeInteger(tour)||tour<0||tour>currentTour(save))return
        state.tour=tour
        state.index=Math.min(systems.length-1,clearedIn(save,tour))
        break
      }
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
        state.rack=Number(value);state.bank='';state.sample=null;state.caliber=''
        break
      case 'editSupport':
        if(value!==save.ship)return
        state.view='refit';state.tab='support'
        break
      case 'edit':
        state.view='refit';state.preview=save.ship
        state.tab=Number(value)<0?'core':'arm'
        state.rack=Math.max(0,Number(value));state.bank='';state.sample=null;state.caliber=''
        break
      case 'duplicate':{
        const slot=fitCopy(save,state.rack,value)
        if(slot===null)return
        Object.assign(state,{rack:slot,bank:'',sample:null,caliber:'',standby:null})
        commit()
        audio.play('buy')
        break
      }
      case 'install':{
        const [type,rank]=value.split('/')
        if(!install(save,state.rack,type||null,Number(rank)))return
        state.bank=''
        if(!type)state.caliber=''
        state.sample=Number(rank)
        state.standby=null
        audio.play('buy')
        commit()
        break
      }
      case 'ship':case 'tech':case 'calibration':case 'core':case 'field':case 'hangar':case 'flak':case 'socket':
        if(name==='hangar'||name==='flak'||name==='socket')value=Number(value)
        if(!equip(save,name,value))return
        if(name==='socket')Object.assign(state,{view:'refit',preview:save.ship,tab:'arm',rack:value,bank:'',sample:null,caliber:''})
        state.standby=null
        commit()
        audio.play('buy')
        break
      case 'previewField':state.fieldPreview=value;break
      case 'showStat':state.showStat=state.showStat===value?'':value;break
      case 'tab':state.tab=value;break
      case 'caliber':{
        const [size,model]=value.split('/')
        if(!Object.hasOwn(arsenal,model)||size&&arsenal[model][0].size!==size)return
        if(state.bank!==model)state.sample=null
        state.caliber=size
        state.bank=model
        break
      }
      case 'family':case 'bank':
        if(!Object.hasOwn(arsenal,value))return
        if(arsenal[value][0].size!==state.caliber)state.caliber=''
        state.bank=value;state.sample=null
        break
      case 'assign':{
        const [slot,weapon]=value.split('/')
        if(!save.ship||!outfit(save).slots[Number(slot)])return
        state.rack=Number(slot)
        state.bank=weapon
        break
      }
      case 'demo':state.sample=Number(value)===1?1:0;break
      case 'launch':
        if(!available(save,state.index,state.tour))return
        if(state.departure<1)return depart('launch')
        return launch()
      default:return
    }
    draw()
  }
  return {action,advance,launch,port}
}
