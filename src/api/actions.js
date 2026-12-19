import {actionProfile,ACTION_LABELS,isBlast} from '../catalog/actions.js'
import {planActorBinding,PREVIEW_MODES} from '../actors/bind.js'
import {contacts} from '../engine/events/index.js'
import {durationFor} from '../catalog/collection.js'
import {fitClip} from '../core/document/state.js'
import {equipmentFor,EQUIPMENT_LABELS} from '../catalog/compatibility.js'

export {ACTION_LABELS,PREVIEW_MODES,actionProfile,equipmentFor,EQUIPMENT_LABELS}
export const SCENARIOS={solo:'Solo',passive:'1 passive NPC',counter:'Attack vs attack',crowd:'10 targets',blast:'4 NPCs · knockback'}
export {isBlast}
export const DEFAULT_DISTANCE=14
const actions={
  melee:['rush','launch','duel','swordsman','overhead','rising','thrust'],
  archery:['bow'],cast:['mage'],summon:['summon'],self:['aura'],
  ward:['ward'],guard:['guard'],movement:['dash'],ground:['slam']
}
export function compatibleModes(s){
  const {action,unarmed}=actionProfile(s)
  if(unarmed)return ['auto','actor']
  if(isBlast(s))return ['auto','summon']
  return ['auto',...(action==='melee'?['actor','sumi']:[]),...(actions[action]??[])]
}
export function scenariosFor(s){
  if(isBlast(s))return ['solo','blast']
  const p=actionProfile(s)
  if(p.action==='melee')return ['solo','passive','counter']
  if(p.delivery==='volley')return ['solo','passive','crowd']
  return ['solo']
}
export function previewSettings(s,mode,scenario){
  if(mode==='off')return s
  if((scenario==='crowd'||scenario==='passive')&&actionProfile(s).delivery==='volley'){
    const count=Math.max(s.count||1,scenario==='crowd'?10:1)
    const adjusted={...s,count,target:'none'}
    return fitClip({...adjusted,duration:durationFor(adjusted)})
  }
  const span={rush:1.75,launch:2.16,duel:1.44}[mode]
  return span&&!s.clipSeconds?{...s,duration:span*(s.energy||1)*(s.rate||1)}:s
}

export function actionPlan(settings,mode='auto',distance=DEFAULT_DISTANCE,weapon=null,scenario='auto'){
  if(!Object.hasOwn(PREVIEW_MODES,mode))throw new Error('Unsupported actor mode: '+mode)
  if(!Number.isFinite(distance)||distance<4||distance>24)throw new RangeError('Actor distance must be 4–24 m')
  if(mode==='off')return null
  if(mode!=='actor'&&!compatibleModes(settings).includes(mode))throw new Error('Unsupported motion for this action: '+mode)
  if(scenario!=='auto'&&!scenariosFor(settings).includes(scenario))throw new Error('Unsupported scenario: '+scenario)
  settings=previewSettings(settings,mode,scenario)
  const profile=actionProfile(settings)
  const tools=equipmentFor(settings,profile)
  if(weapon&&!tools.compatible.includes(weapon))throw new Error('Unsupported equipment for '+profile.action+': '+weapon)
  const plan=planActorBinding(settings,mode,contacts(settings),profile)
  if(plan){
    plan.scenario=scenario==='auto'?(isBlast(settings)?'blast':plan.target?'passive':'solo'):scenario
    if(plan.bindMode==='blade_sweep')plan.target=plan.scenario!=='solo'
    plan.previewDuration=settings.duration
    if(profile.unarmed){
      plan.strike=profile.unarmed
      plan.socket=plan.strike==='kick'?'foot_R':'hand_R'
    }
  }
  if(plan&&mode!=='sumi'){
    if(weapon||mode==='auto'||mode==='actor'||profile.action==='melee')plan.rig.weapon=weapon||tools.recommended
    if(profile.action==='throw')plan.socket=plan.rig.weapon==='none'?'hand_R':'weapon_tip'
  }
  if(plan&&['projectile_release','volley_release','muzzle_socket','incantation'].includes(plan.bindMode)){
    plan.distance=distance
    plan.position[0]=-distance*plan.scale
  }
  return plan
}
