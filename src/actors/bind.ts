// Physical cause-and-effect actor binding planner for standalone VFX & preview modes.
// Pure deterministic f(settings, mode, contactList) -> actor rig spec + alignment.
import {clipPeak} from './clips.js'
import {clamp} from './poseCurve.js'
import {weaponAction} from './actions.js'
import {guardPlacement,guardYaw,guardScale} from './guard.js'

const PRIMARY_RE=/contact|cut|impact|blast|quake|wave/i

function syncWindow(clip,peak){
  const p=clamp(clipPeak(clip),0.05,0.95)
  const target=clamp(peak,0.05,0.95)
  const span=0.76
  let start=target-p*span
  let end=start+span
  if(start<0){
    start=0
    end=clamp(target/p,0.01,1)
  }else if(end>1){
    end=1
    start=clamp((target-p)/(1-p),0,0.99)
  }
  return [+start.toFixed(4),+end.toFixed(4)]
}

function pickPalette(settings,style){
  const c=Array.isArray(settings?.colors)&&settings.colors.length>=2?settings.colors:null
  const hi=c?.[2]??c?.[1]??c?.[0]??null
  const mid=c?.[1]??c?.[0]??null
  if(style==='archmage_ivory')return ['#1a2234','#f2f5ff',hi??'#f5c852']
  if(style==='archmage_witch')return ['#0d1018','#1e2436',hi??'#44ff9c']
  if(style==='mage')return ['#16122c',mid??'#392a6a',hi??'#74e8ff']
  if(style==='mannequin')return ['#2b3342','#dad7ce',hi??'#6ee7ff']
  return ['#0b0e18',mid??'#1b243c',hi??'#4de2ff']
}

export const PREVIEW_MODES=Object.freeze({
  auto:'Auto',off:'Effect only',actor:'Solo actor',sumi:'Sumi · ink slash',
  swordsman:'Horizontal cut',overhead:'Overhead cut',rising:'Rising cut',
  rush:'Dash combo ×3',launch:'Aerial combo ×4',thrust:'Thrust',duel:'Triple Z',bow:'Draw bow',mage:'Cast spell',
  guard:'Block',ward:'Magic shield',aura:'On character',slam:'Ground strike',dash:'Dash',summon:'Summon'
})

export interface PreviewBinding {
  target?:boolean
  scenario?:string
  previewDuration?:number
  strike?:string
  distance?:number
}
export function planActorBinding(settings:{kind?:string,type?:string,shieldMode?:string,scale?:number,element?:string,duration?:number}={},mode='auto',contactList=[],profile?){
  if(!mode||mode==='off')return null
  const type=settings.type
  const meta=profile??{action:({slash:'melee',barrier:'ward',aura:'self',impact:'impact'})[type]??'cast'}
  const manual=mode==='actor'?'auto':mode
  if(manual==='auto'&&meta.action==='duel')return null
  const weapon=weaponAction(settings,manual,meta,contactList)
  if(weapon){
    if(mode==='actor')weapon.target=false
    return {...weapon,profile:meta}
  }
  const action=({mage:'cast',guard:'guard',ward:'ward',aura:'self',slam:'ground',dash:'movement',summon:'summon'})[manual]??meta.action
  const hit=contactList.find(c=>PRIMARY_RE.test(c.type)&&Number.isFinite(c.at))?.at??.48
  const breach=contactList.find(c=>/breach|break/i.test(c.type))?.at??(settings.shieldMode==='break'?.42:null)
  const scale=settings.scale||1
  const cast=action==='cast',guard=action==='guard',self=action==='self'
  const armed=['cast','ward','ground','summon'].includes(action)
  const dark=['Ice','Water','Shadow','Void','Lightning'].includes(settings.element)
  const style=armed?(dark?'archmage_dusk':'archmage_ivory'):'mannequin'
  const tool=armed?(dark?'crystal_staff':'crescent_staff'):guard?'shield':self&&meta.weapon?meta.weapon:'none'
  const colors=pickPalette(settings,style)
  const rig={type:style,style,weapon:tool,cloak:armed,colors,motions:[]}
  const baseOut={rig,profile:meta,position:[0,0,0],rotation:[0,0,0],scale,bindMode:'world',socket:'origin'}
  const out:typeof baseOut & PreviewBinding & {events?:number[]}=baseOut
  const play=(clip,at=[0,1],extra={})=>rig.motions.push({clip,at,...extra})
  if(guard||action==='ward'){
    if(!guard){
      out.position=guardPlacement(settings,scale)
      out.rotation[1]=guardYaw(settings)
      out.scale=guardScale(settings,scale)
    }
    out.bindMode=guard?'physical_guard':'center_shield'
    out.socket=guard?'weapon_tip':'front_guard'
    const end=clamp(breach??.72,.05,.95)
    play('guard_raise',[0,end])
    play(breach==null?'idle_ready':'stagger_knockback',[end,1])
  }else if(self){
    out.bindMode=meta.weapon?'weapon_aura':'center_aura'
    out.socket=meta.weapon?'weapon_mid':'origin'
    play(meta.weapon?'idle_ready':'hover_aura_burst')
  }else if(action==='movement'){
    out.bindMode='stride'
    play('dash_forward',[0,1],{from:[-2.5*scale,0,-1.2],to:[2.5*scale,0,-1.2],yaw:Math.PI/2})
  }else if(action==='ground'){
    out.bindMode='ground_slam'
    out.socket='weapon_tip'
    out.position=[0,0,-scale]
    play('staff_slam_ground',syncWindow('staff_slam_ground',hit),{aimAt:[0,0,0]})
    out.events=[hit]
  }else if(action==='impact'){
    out.bindMode='impact'
    out.socket='chest'
    play('stagger_knockback',syncWindow('stagger_knockback',hit))
  }else if(cast||action==='summon'){
    const incantation=action==='summon'||meta.delivery==='world'
    out.bindMode=incantation?'incantation':'muzzle_socket'
    out.socket='staff_orb'
    out.position=[-6*scale,0,0]
    out.rotation=[0,Math.PI/2,0]
    const destination=[0,1.45*scale,0]
    if(incantation){
      const release=clamp(1.05/(settings.duration||4),.15,.33)
      out.events=[release]
      play('orbit_chant_poise',[0,release*.61])
      play('staff_thrust_fire',[release*.61,release*1.63],{aimAt:destination})
      play('mage_standoff_breath',[release*1.63,1])
    }else{
      const clip=type==='beam'||meta.type==='beam'?'staff_cast_beam':'staff_thrust_fire'
      play(clip,syncWindow(clip,hit),{aimAt:destination})
    }
  }else play('idle_ready')
  return out
}
