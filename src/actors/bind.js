// Physical cause-and-effect actor binding planner for standalone VFX & preview modes.
// Pure deterministic f(settings, mode, contactList) -> actor rig spec + alignment.
import {clipPeak} from './clips.js'

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))

const PRIMARY_RE=/\b(contact|cut|impact|blast|quake|wave)\b/i
const BREAK_RE=/\b(breach|break)\b/i
const SLASH_RE=/blade|slash|crescent|cleave|cut/i
const SHIELD_RE=/shield|barrier|bastion|guard/i
const GROUND_RE=/quake|crater|slam|ground|shatter|fracture|siege|eruption/i
const AURA_RE=/aura|seal|buff|heal|ritual|grimoire|aureole|empower|celestia/i
const BEAM_RE=/beam|ray|laser|cannon/i

function findEventAt(contactList,re){
  if(!Array.isArray(contactList))return null
  for(const item of contactList){
    if(item==null)continue
    const tag=String(item.type??item.kind??item.event??item.label??item.name??'')
    if(re.test(tag)&&Number.isFinite(item.at))return clamp(item.at,0,1)
  }
  return null
}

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

export function planActorBinding(settings={},mode='auto',contactList=[]){
  if(!mode||mode==='off')return null

  const type=String(settings?.type??'').toLowerCase()
  const kind=String(settings?.kind??'').toLowerCase()
  const elem=String(settings?.element??'')
  const shieldMode=String(settings?.shieldMode??'').toLowerCase()

  const primaryPeak=findEventAt(contactList,PRIMARY_RE)??0.48
  const breakNorm=findEventAt(contactList,BREAK_RE)??(shieldMode==='break'?0.42:0.42)

  const isSlash=mode==='swordsman'||mode==='duel'||(mode==='auto'&&(type==='slash'||SLASH_RE.test(kind)))
  const isShield=mode==='guard'||(mode==='auto'&&(type==='barrier'||type==='shield'||SHIELD_RE.test(kind)))
  const isGround=mode==='auto'&&(type==='ground'||type==='impact'||GROUND_RE.test(kind))
  const isAura=mode==='auto'&&(type==='aura'||type==='seal'||type==='buff'||type==='heal'||AURA_RE.test(kind))

  let style,weapon,bindMode,socket,position,alignOffset,motions

  if(isSlash){
    style=mode==='duel'?'mannequin':'silhouette'
    weapon=(elem==='Void'||elem==='Wind'||mode==='duel')?'katana':'sword'
    const clip=mode==='duel'
      ?'sword_combo_3hit'
      :(/cleave|overhead|slam|smash/.test(kind)?'sword_overhead_cleave':(/rising|upper|launch/.test(kind)?'sword_rising_cut':'sword_horizontal_slash'))
    bindMode='blade_sweep'
    socket='weapon_mid'
    position=[0,0,-0.85]
    alignOffset=[0,0,0.85]
    motions=[{clip,at:syncWindow(clip,primaryPeak)}]
  }else if(isShield){
    style='archmage_ivory'
    weapon='crescent_staff'
    bindMode='center_shield'
    socket='front_guard'
    position=[0,0,0]
    alignOffset=[0,0,0]
    const hasBreak=shieldMode==='break'||findEventAt(contactList,BREAK_RE)!=null
    motions=hasBreak
      ?[{clip:'guard_raise',at:[0,clamp(breakNorm,0.1,0.85)]},{clip:'stagger_knockback',at:[clamp(breakNorm,0.1,0.85),Math.min(1,clamp(breakNorm,0.1,0.85)+0.45)]}]
      :[{clip:'guard_raise',at:[0,0.72]},{clip:'idle_ready',at:[0.72,1]}]
  }else if(isGround){
    style=(elem==='Shadow'||elem==='Void'||elem==='Dark')?'mage':'archmage_ivory'
    weapon='crescent_staff'
    const clip='staff_slam_ground'
    bindMode='ground_slam'
    socket='weapon_tip'
    position=[0,0,-0.75]
    alignOffset=[0,0,0.75]
    motions=[{clip,at:syncWindow(clip,primaryPeak)}]
  }else if(isAura){
    const darkAura=elem==='Shadow'||elem==='Void'||elem==='Poison'||elem==='Dark'
    style=darkAura?'archmage_witch':'archmage_ivory'
    weapon=darkAura?'crystal_staff':'crescent_staff'
    const clip=/burst|supernova|empower|hover/.test(kind)?'hover_aura_burst':'orbit_chant_poise'
    bindMode='center_aura'
    socket='origin'
    position=[0,0,0]
    alignOffset=[0,0,0]
    motions=[{clip,at:[0,1]}]
  }else{
    const coolElem=elem==='Ice'||elem==='Water'||elem==='Shadow'||elem==='Void'||elem==='Lightning'
    style=coolElem?'archmage_witch':'archmage_ivory'
    weapon=coolElem?'crystal_staff':'crescent_staff'
    const clip=BEAM_RE.test(type+' '+kind)?'staff_cast_beam':'staff_thrust_fire'
    bindMode='muzzle_socket'
    socket='staff_orb'
    position=[0,0,-1.55]
    alignOffset=[0,0,1.55]
    motions=[{clip,at:syncWindow(clip,primaryPeak)}]
  }

  const colors=pickPalette(settings,style)
  return {
    rig:{type:style,style,weapon,cloak:true,colors,motions},
    position,
    rotation:[0,0,0],
    scale:1,
    bindMode,
    socket,
    alignOffset
  }
}
