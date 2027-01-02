import {PREVIEW_MODES,DEFAULT_DISTANCE,scenariosFor} from '../api/actions.js'
import {equipmentFor} from '../catalog/compatibility.js'
import {idOfKey} from '../catalog/collection.js'
import {controlsOf} from '../core/registry.js'
import {preferences} from './preferences.js'
import {actionPicker,compatibleModes} from './workspaces.js'

const actorKey='eteru-vfx-actors'
const distanceKey='eteru-vfx-range-v2'

// Practice temporarily changes visibility. Only explicit user actions
// persist that preference or the distance to the target.
export function createActorPreview(state,query){
  const requested=query.get('actor')
  let enabled=requested?requested!=='off':preferences.read(actorKey,false)
  let mode=Object.hasOwn(PREVIEW_MODES,requested)&&requested!=='off'?requested:'auto'
  let weapon=equipmentFor(state).compatible.find(k=>k===query.get('weapon'))||null
  let scenario=scenariosFor(state).find(k=>k===query.get('scenario'))||'auto'
  let distance=Math.max(4,Math.min(24,Number(query.get('distance')||
    preferences.read(distanceKey,DEFAULT_DISTANCE))||DEFAULT_DISTANCE))

  function apply(stage,practice=false){
    stage?.setPreviewActor?.(enabled?mode:'off',distance,weapon,practice?'solo':scenario)
  }
  function initialize(stage,initial){
    if(!compatibleModes(initial).includes(mode))mode='auto'
    apply(stage)
  }
  function resetFor(record){
    if(!scenariosFor(record).includes(scenario))scenario='auto'
    if(!(mode==='sumi'&&record.id===idOfKey('classic:katana-draw'))&&!compatibleModes(record).includes(mode))mode='auto'
    if(!equipmentFor(record).compatible.includes(weapon))weapon=null
  }
  function enable(value,persist=true){
    enabled=value
    if(persist)preferences.write(actorKey,value)
  }
  function start(value,nextMode,nextWeapon){
    scenario='auto'
    enable(value)
    mode=nextMode
    weapon=nextWeapon
  }
  function options(source,compact=false){
    return actionPicker(source,{mode,weapon,distance,scenario,compact})
  }
  function choose(current,name,key){
    if(name==='motion'){
      if(!Object.hasOwn(PREVIEW_MODES,key))return false
      if(key==='sumi')weapon='katana'
      if(key==='actor')scenario='solo'
      mode=key==='off'?'auto':key
    }else if(name==='encounter'){
      if(!scenariosFor(current).includes(key))return false
      scenario=key
      if(mode==='actor'&&key!=='solo')mode='auto'
    }else if(name==='equip'){
      if(!equipmentFor(current).compatible.includes(key))return false
      weapon=key
      if(mode==='sumi')mode='auto'
    }else if(name==='distance'){
      const value=Number(key)
      if(!Number.isFinite(value))return false
      distance=value
      preferences.write(distanceKey,value)
    }else return false
    return true
  }
  function volley(current,key,value){
    const controls=controlsOf(current)
    if(key==='pattern'){
      if(!Object.hasOwn(controls.patterns??{},value))return null
    }else{
      const choices=controls.options?.[key]
      if(!Array.isArray(choices)||!choices.includes(value))return null
    }
    const basePatch={[key]:value}
    const patch:typeof basePatch & {aim?:string,pattern?:string}=basePatch
    const barrier=key==='target'&&value!=='none'
    if(barrier&&current.aim==='formation')patch.aim='focus'
    if(key==='arrow'&&value!=='native'&&current.pattern==='line'&&current.count===1)patch.pattern='bow'
    const next={...current,...patch}
    const solo=barrier&&(scenario==='crowd'||scenario==='passive')
    if(solo)scenario='solo'
    const weaponChanged=weapon&&!equipmentFor(next).compatible.includes(weapon)
    const modeChanged=!compatibleModes(next).includes(mode)
    if(weaponChanged)weapon=null
    if(modeChanged)mode='auto'
    return {patch,refresh:solo||weaponChanged||modeChanged}
  }
  return {
    apply,initialize,resetFor,enable,start,options,choose,volley,
    get mode(){return mode},
    get scenario(){return scenario},
    get enabled(){return enabled}
  }
}
