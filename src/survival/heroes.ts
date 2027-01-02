import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {createActor} from '../actors/index.js'
import {clipPeak} from '../actors/clips.js'
import {scytheFade,scytheLead} from './scythe.js'
import {castPhase,clipTime} from './primary.js'
import {getHero} from './data.js'
import {swingPattern} from './swings.js'
import {createRealPhysicsCape} from './capePhysics.js'
import {OUTFITS,dressHero} from './heroes/equipment.js'
import {createAscension} from './heroes/ascension.js'
import {createHeroGrip} from './heroes/grip.js'
import {windRibbons} from './heroes/ribbons.js'
import {footfalls} from './heroes/footfalls.js'
import {charms} from './heroes/charms.js'
import {shadowFlame} from './heroes/shadowflame.js'
import {createHeroProgress} from './heroes/progress.js'
import {fuseRigid} from './heroes/fuse.js'

const {clamp,smoothstep}=T.MathUtils
const hit=new T.Color(0xff565a),rush=new T.Color(0x84e7ff)
const TAU=Math.PI*2

function buildHero(scene,hero){
  const id=hero.id,outfit=OUTFITS[id]
  const motion={clip:outfit.idle,at:[0,1],from:[0,0,0],yaw:0}
  const rig=createActor({
    as:hero.name,rig:{
      style:outfit.style,weapon:outfit.weapon,cloak:false,
      colors:['#191929',outfit.light,outfit.trim],
      motions:[motion]
    }
  },{duration:1})
  const find=name=>rig.group.getObjectByName('dummy_'+name)
  const nodes={id,hero,outfit,motion,rig,torso:find('torso_pivot'),head:find('head_pivot'),
    left:find('hand_L'),right:find('hand_R'),body:find('torso')}
  const shield=dressHero(nodes)
  const cape=createRealPhysicsCape(scene,{id,fabric:outfit.fabric,trim:outfit.trim,drape:outfit.drape,
    gradientMap:(nodes.body as RenderNode).material.gradientMap})
  const progress=createHeroProgress(nodes,cape)
  const grip=createHeroGrip(nodes)
  const baseState={leftShadow:find('shadow_handL'),rightShadow:find('shadow_handR'),
    cut:false,mirror:false,cast:0,guard:0,dash:0,recoil:0,swing:0,hop:0,ultimate:0,phase:0,leanX:0,leanZ:0}
  const state:typeof baseState & {reap?:{age:number,progress:number,bearing:number,profile:{duration:number}}}=baseState
  scene.add(rig.group)
  const adorn=charms(nodes),silk=windRibbons(nodes)
  fuseRigid(rig.group)
  return {...nodes,state,shield,cape,progress,grip,adorn,silk}
}

export function createKnightActor(scene){return createHeroActor(scene,'knight')}

export function createHeroActor(scene,heroId){
  const hero=typeof heroId==='string'?getHero(heroId):heroId
  const {id,rig,motion,outfit,torso,head,body,state,shield,cape,progress,grip,adorn,silk}=buildHero(scene,hero)
  const trail=footfalls(scene,id,outfit)
  const flames=id==='phantom'?shadowFlame(torso,cape):null
  const ascension=createAscension(rig,body,motion,outfit.weapon)
  const basicWeapon=hero.startWeapon
  const baseColor=(body as RenderNode).material.color.clone()
  const headOffset=new T.Vector3(),prior=new T.Quaternion(),delta=new T.Quaternion()
  const base=new T.Vector3(),tip=new T.Vector3(),segment={base,tip}
  let walk=0,move=0,pitch=0,roll=0,yawReady=false,visibility=1,disposed=false
  let slash=0,slashDuration=.4,index=0,slashClip,mirror=false
  let cast=0,castDuration=.4,dash=0,dashDuration=.22
  let block=0,flash=0,guard=0,ultimate=0

  function triggerSlash(duration=.4,clipName=null,sign=1){
    const pattern=swingPattern(index++)
    slashClip=clipName||pattern.clip
    mirror=(clipName?sign:pattern.sign)<0
    slash=slashDuration=Math.max(.16,duration)
    yawReady=false
  }
  function triggerCast(duration=.41){cast=castDuration=Math.max(.15,duration)}
  function triggerDash(duration=.22){dash=dashDuration=Math.max(.08,duration)}
  function triggerHit(){flash=.23}
  function triggerShieldBlock(){block=.18}

  function applyVisibility(){
    rig.group.visible=cape.group.visible=visibility>0
    rig.group.scale.setScalar(visibility)
    cape.group.scale.setScalar(visibility)
    // The solver stores cloth in world space. Scale it toward the same
    // portal as the body without shrinking the underlying collision rig.
    cape.group.position.copy(rig.group.position).multiplyScalar(1-visibility)
    rig.group.updateMatrixWorld(true)
  }
  function setVisibility(scale){
    const value=clamp(scale,0,1)
    if(visibility===value)return
    if(!value||!visibility)cape.reset(null)
    visibility=value
    applyVisibility()
  }
  function reset(){
    ascension.land()
    walk=move=pitch=roll=slash=cast=dash=block=flash=guard=ultimate=0
    yawReady=false
    index=0
    silk?.reset()
    trail.reset()
    ;(body as RenderNode).material.color.copy(baseColor)
    if(shield)shield.visible=false
    setVisibility(1)
    cape.reset(null)
  }

  function pose(dt,elapsed,dashing,parryActive,ultimaActive,basic,cinematic){
    dash=Math.max(0,dash-dt)
    slash=Math.max(0,slash-dt)
    cast=Math.max(0,cast-dt)
    block=Math.max(0,block-dt)
    flash=Math.max(0,flash-dt)
    const sprint=dashing||dash>0
    const guarding=!sprint&&(parryActive||block>0)
    guard+=((guarding?1:0)-guard)*(1-Math.exp(-dt*23))
    ultimate+=((ultimaActive?1:0)-ultimate)*(1-Math.exp(-dt*12))
    state.ultimate=ultimate
    state.recoil=guarding?Math.sin(Math.PI*block/.18):0
    state.guard=sprint?0:guard
    state.dash=state.cast=0
    state.cut=state.mirror=false
    if(ultimaActive){
      motion.clip=cinematic?.id==='meteors'?'orbit_chant_poise':'hover_aura_burst'
      if(!cinematic)return .47-.39*Math.cos(elapsed*5.7)
      const {age,impact,duration}=cinematic
      const peak=clipPeak(motion.clip)
      state.cast=Math.sin(Math.PI*age/duration)
      return age<=impact?peak*age/impact:peak+(1-peak)*(age-impact)/(duration-impact)
    }
    if(sprint){
      const t=1-dash/dashDuration
      state.dash=dashing?Math.max(.82,Math.sin(t*Math.PI)):Math.sin(t*Math.PI)
      motion.clip='dash_forward'
      return dashing&&t>.68?.68:t
    }
    if(state.reap){
      const g=state.reap
      motion.clip=outfit.cast
      state.cast=1-smoothstep(g.age-g.profile.duration,0,scytheFade)
      return .45+.27*g.progress+.28*(1-state.cast)
    }
    if(guarding){
      motion.clip='guard_raise'
      return .22+guard*.26
    }
    if(slash>0){
      state.cut=true
      state.mirror=mirror
      motion.clip=slashClip
      return 1-slash/slashDuration
    }
    if(basic||cast>0){
      const t=basic?castPhase(basic):1-cast/castDuration
      state.cast=smoothstep(t,0,.33)*(1-smoothstep(t,.41,1))
      motion.clip=outfit.cast
      state.cut=id==='knight'
      return clipTime(basicWeapon,t)
    }
    motion.clip=outfit.idle
    return outfit.weapon==='bow'?.255+.015*Math.sin(elapsed*3):.5-.5*Math.cos(elapsed*2.08)
  }

  function stride(dt,vx,vz,speed){
    const sin=Math.sin(motion.yaw),cos=Math.cos(motion.yaw)
    const k=1-Math.exp(-dt*12)
    const strength=speed>.22?Math.min(1,speed/2.8):0
    move+=(strength-move)*k
    walk=(walk+dt*(1.08+speed*.28)*strength)%1
    pitch+=(clamp((vx*sin+vz*cos)*.059,-.23,.245)-pitch)*k
    roll+=(clamp((vz*sin-vx*cos)*.055,-.24,.24)-roll)*k
    const swing=Math.sin(walk*TAU)*move*(1-state.dash)*(state.cut?.62:1)
    const lift=state.reap?.14*Math.sin(Math.PI*state.reap.progress):0
    const hop=Math.abs(swing)*.096+lift+.16*ultimate
    const lean=pitch*(1-.5*state.dash)-state.recoil*.19+.08*state.cast
    const sway=roll+swing*.081
    prior.copy(torso.quaternion)
    headOffset.subVectors(head.position,torso.position)
    torso.position.y+=hop
    torso.rotation.x+=lean
    torso.rotation.z+=sway
    delta.copy(torso.quaternion).multiply(prior.invert())
    head.position.copy(torso.position).add(headOffset.applyQuaternion(delta))
    head.rotation.x+=lean*.58
    head.rotation.z+=sway*.58
    state.hop=hop
    state.swing=swing
    state.leanX=-Math.sin(sway)*.45
    state.leanZ=Math.sin(lean)*.45+.22*state.dash
  }

  function update({dt,elapsed,x,z,vx=0,vz=0,aimAngle=0,dashing=undefined,parryActive=undefined,shieldUnlocked=undefined,ultimaActive=undefined,basic=undefined,cinematic=undefined,reap=undefined,lod=2,entry=undefined}){
    trail.update(x,z,dt,visibility===1&&!dashing&&!cinematic,lod)
    state.reap=id==='witch'&&reap?.active&&!dashing&&!ultimaActive?reap:null
    if(id==='witch')rig.sockets.weapon_hilt.scale.setScalar(1)
    if(cinematic?.flight){
      const airborne=ascension.update(cinematic)
      yawReady=false
      if(shield)shield.visible=false
      slash=cast=dash=block=flash=0
      progress.update(elapsed,airborne.wind,1)
      flames?.(elapsed,motion.yaw,0,0,1)
      adorn?.(elapsed,1,true,lod)
      silk?.update(elapsed,dt,motion.yaw,0,0,1)
      cape.update(dt,elapsed,torso,head,0,0,airborne.air>.2,0,lod)
      return
    }
    ascension.land()
    if(entry){
      motion.yaw=entry.yaw
      yawReady=true
    }else if(state.reap){
      motion.yaw=state.reap.bearing+scytheLead
      yawReady=true
    }else if(!yawReady){
      motion.yaw=aimAngle
      yawReady=true
    }else{
      const wind=id==='witch'&&basic&&!basic.fired?smoothstep(basic.age/basic.release,0,1)*scytheLead*2:0
      const angle=aimAngle+wind-motion.yaw
      motion.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*23))
    }
    const speed=Math.hypot(vx,vz)
    const phase=pose(dt,elapsed,dashing,parryActive,ultimaActive,basic,cinematic)
    state.phase=phase
    rig.update(phase,1,.35+speed*.09)
    // Movement belongs to gameplay. Clip offsets must not move hitboxes.
    rig.group.position.set(x,0,z)
    rig.group.updateMatrixWorld(true)
    stride(dt,vx,vz,speed)
    if(entry){
      head.rotation.x+=entry.nod
      head.rotation.y+=entry.look
      head.rotation.z+=entry.tilt
    }
    grip(state)
    if(shield)shield.visible=!!shieldUnlocked
    ;(body as RenderNode).material.color.copy(baseColor).lerp(rush,state.dash*.43).lerp(hit,flash/.23)
    const flare=Math.max(state.cast,ultimate,state.recoil,state.dash*.53,
      state.cut?Math.sin(phase*Math.PI):0)
    progress.update(elapsed,state.cast,flare,entry)
    flames?.(elapsed,motion.yaw,vx,vz,flare)
    adorn?.(elapsed,flare,false,lod)
    silk?.update(elapsed,dt,motion.yaw,vx,vz,flare)
    if(visibility>0)cape.update(dt,elapsed,torso,head,vx,vz,state.dash>0,entry?.gust,lod)
    if(visibility!==1)applyVisibility()
  }

  function getWeaponSegment(b=base,t=tip){
    segment.base=b.setFromMatrixPosition(rig.sockets.weapon_base.matrixWorld)
    segment.tip=t.setFromMatrixPosition(rig.sockets.weapon_tip.matrixWorld)
    return segment
  }
  function dispose(){
    if(disposed)return
    disposed=true
    trail.dispose()
    progress.dispose()
    cape.dispose()
    rig.dispose()
  }
  function suspend(value){
    trail.suspend(value)
    if(value)scene.remove(rig.group,cape.group)
    else scene.add(rig.group,cape.group)
  }
  return {id,suspend,rebase:cape.rebase,rig,unit:ascension.unit,triggerSlash,triggerDash,triggerHit,triggerCast,triggerShieldBlock,
    setProgress:progress.setProgress,setVisibility,reset,resetCape:()=>cape.reset(null),getWeaponSegment,update,dispose}
}
