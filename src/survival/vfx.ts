import * as T from 'three'
import {sat,smooth} from '../combat/math.js'
import {createBeamFx} from './beamFx.js'
import {createRadiance} from './radiance.js'
import {createShrineFx} from './shrineFx.js'
import {createSigilFx} from './sigilFx.js'
import {createCombatFx} from './combatFx.js'
import {createDashFx} from './dashFx.js'
import {createParabolicArrowPool} from './groundMarkers.js'
import {createHeroActor} from './heroes.js'
import {portraitPose} from './camera.js'
import {createGiftFx} from './giftFx.js'
import {createImpactFx,frost} from './impactFx.js'
import {createIndicators} from './indicators.js'
import {dashTransfer} from './movement.js'
import {createSkyFx} from './skyFx.js'
import {createScytheFx} from './scytheFx.js'
import {createSlashFx} from './slashFx.js'
import {createTideFx} from './tideFx.js'
import {createUltimateFx} from './ultimateFx.js'

const amber=new T.Color('#ff9f56'),gold=new T.Color('#ffec87')
const blood=new T.Color('#ff4744'),steel=new T.Color('#dbf8ff'),soul=new T.Color(0xdf94ff)
const castSounds=new Map([['orb','orb'],['bolt','bolt'],['lightning','windup'],['meteor','meteor'],['needles','windup'],['beam','beam'],['wave','waveCut']])

function visibility(dash){
  if(!dash||!dashTransfer(dash.level))return 1
  const difference=Math.abs(dash.age/dash.duration-dashTransfer(dash.level))
  return smooth((difference-.065)/.31)
}

// Both the reward theatre and live play drive this same set of pooled effects.
export function createSurvivalVfx(actors,{cue,kick,crater,glow}){
  const parent=new T.Group()
  parent.name='Live combat'
  actors.add(parent)
  const ice=createParabolicArrowPool(parent,frost)
  const impacts=createImpactFx(parent),gifts=createGiftFx(parent)
  const combat=createCombatFx(parent)
  const travel=createDashFx(parent)
  const slash=createSlashFx(parent)
  const scythe=createScytheFx(parent)
  const ultimateFx=createUltimateFx(parent,glow)
  const sky=createSkyFx(parent),shrines=createShrineFx(parent)
  const signs=createIndicators(parent),tide=createTideFx(parent)
  const rays=createBeamFx(parent),sigils=createSigilFx(parent)
  const layers=[tide,shrines,gifts,rays,sigils,ice,impacts,combat,travel,slash,scythe,ultimateFx,sky,signs]
  const lighting=createRadiance()
  const pose={}
  let run,hero,reserve,outgoing,demo=false
  function beginPortrait(next){
    const {x,z,from}=next.trip
    outgoing=hero
    outgoing.rebase(x-from.x,z-from.z)
    hero=null
    progress(next)
  }
  function endPortrait(){
    outgoing?.dispose()
    outgoing=null
  }

  // Keep the live cloth, grip, yaw and unfinished basic animation intact.
  // One cached actor handles all draft and bestiary rehearsals.
  function setDemo(value){
    if(value===demo)return false
    demo=value
    const suspended=hero
    suspended?.suspend(true)
    hero=reserve
    reserve=suspended
    hero?.suspend(false)
    run=null
    return true
  }
  function progress(state){
    run=state
    if(hero?.id!==state.hero.id){
      hero?.dispose()
      hero=createHeroActor(actors,state.hero)
    }
    hero.setProgress(state)
  }
  function pan(x,z){
    return ((x-run.x)-(z-run.z))*.075
  }
  function contact(e,crit,killed,dx,dz,power,source){
    const strength=power*(crit?1.38:killed?1.1:.82)
    impacts.burst(e.x,.72,e.z,strength,crit?gold:e.chestType?steel:source==='aura'?soul:amber,crit||killed?15:6)
    if(run.cast)return
    cue(crit?'crit':'hit',pan(e.x,e.z),killed?.83:1,source)
    if(crit||killed||source===run.hero.startWeapon){
      const offset=(e.x-run.x)**2+(e.z-run.z)**2
      const weight=source===run.hero.startWeapon?1:.52
      kick(Math.min(.36,(crit?.15:killed?.085:.05)*strength)*weight/(1+offset*.029),dx,dz)
    }
  }
  function block(dx,dz,broken){
    hero.triggerShieldBlock()
    combat.block(dx,dz,broken)
    lighting.flash(run.x+dx*run.shieldRadius,run.z+dz*run.shieldRadius,broken?3.8:2.6,0x4eedff)
    kick(broken?.53:.29,-dx,-dz)
    cue(broken?'break':'block',(dx-dz)*.34)
  }
  function hurt(dx,dz,damage){
    hero.triggerHit()
    impacts.burst(run.x,.8,run.z,1.3,blood,22)
    kick(Math.min(.64,.26+damage*.095),dx,dz)
    cue('hurt',(dz-dx)*.34)
  }
  function blast(x,z,radius,electric,source='earth'){
    impacts.blast(x,z,radius,electric)
    lighting.blast(x,z,radius,electric)
    kick(Math.min(.29,radius*.055)/(1+((x-run.x)**2+(z-run.z)**2)*.036),run.x-x,run.z-z)
    if(!electric)cue('blast',pan(x,z),1,source)
  }
  function orbImpact(x,z,vx,vz,radius,hostile){
    combat.orbImpact(x,z,vx,vz,radius,hostile)
    lighting.orb(x,z,radius,hostile)
    cue('blast',pan(x,z),hostile?.8:1,'orb')
    kick(Math.min(.28,radius*.06)/(1+((x-run.x)**2+(z-run.z)**2)*.036),vx,vz)
  }
  function stone(p){
    impacts.burst(p.x,p.y,p.z,.8,steel,8)
    cue('stone',pan(p.x,p.z))
  }
  function lightning(x,z,fromX,fromZ){
    impacts.bolt(run.elapsed,x,z,fromX,fromZ)
    lighting.bolt(x,z,fromX,fromZ)
    cue('lightning',pan(x,z))
  }
  function dash(d){
    hero.triggerDash(d.duration)
    cue(dashTransfer(d.level)?'blink':'dash')
    kick(.075,d.bx-d.ax,d.bz-d.az)
  }
  function arrival(d){
    hero.resetCape()
    kick(.19,d.bx-d.ax,d.bz-d.az)
    cue('arrival')
  }
  function reward(state,tier){
    const c=new T.Color(tier.color)
    impacts.burst(state.x,.3,state.z,1.32,c,42)
    impacts.ring(state.x,state.z,2.4,tier.color)
    cue('reward')
  }
  function sync(state,dt,lod,markers,focus){
    if(run!==state)progress(state)
    const {x,z,vx,vz,dash,cast,elapsed,airTime,arrival}=run
    const stepTime=dt?run.stepTime:0
    const newest=run.hero.startWeapon==='slash'?run.swings.at(-1):null
    const angle=arrival?arrival.yaw+Math.PI:dash?Math.atan2(dash.bx-dash.ax,dash.bz-dash.az):newest?.angle??run.aimAngle
    hero.setVisibility(run.specimen?0:visibility(dash))
    const entry=run.entry
    Object.assign(pose,{x:entry?.x??x,z:entry?.z??z,vx:arrival?0:entry?.v??vx,vz:arrival?0:entry?.v??vz,entry,lod,
      dt:cast||entry||arrival?dt:stepTime,elapsed:airTime,aimAngle:angle,dashing:!!dash,
      parryActive:run.shieldFlash>.64,shieldUnlocked:!!run.shieldHitsMax,ultimaActive:!!cast,basic:run.basic,cinematic:cast,reap:run.reap})
    hero.update(pose)
    if(outgoing&&run.trip){
      const {x,z,from}=run.trip
      from.elapsed=airTime
      outgoing.update({...pose,x,z,aimAngle:portraitPose(from),shieldUnlocked:!!from.shieldHitsMax})
    }
    parent.visible=!entry&&!run.arrival
    if(!parent.visible)return
    const {base,tip}=hero.getWeaponSegment()
    signs.sync(run,markers,focus)
    tide.sync(run,markers.danger,lod)
    if(run.hero.startWeapon==='slash')slash.sync(run,base,tip,lod)
    else slash.sync(run,null,null,lod)
    scythe.sync(run,base,tip,lod)
    ice.sync(run.magicArrows,elapsed)
    sky.sync(run,lod)
    rays.sync(run,lod)
    sigils.sync(run,lod)
    gifts.sync(run,lod)
    shrines.sync(run,lod)
    impacts.sync(run,stepTime,lod)
    combat.sync(run,elapsed,stepTime,lod)
    travel.sync(run,elapsed,stepTime,lod)
    ultimateFx.sync(cast,lod,hero.unit)
  }
  function reset(keepPose=false){
    endPortrait()
    if(!keepPose)hero?.reset()
    lighting.reset()
    for(const layer of layers)if('reset' in layer)layer.reset?.()
  }
  function dispose(){
    endPortrait()
    hero?.dispose()
    reserve?.dispose()
    for(const layer of layers)layer.dispose()
    actors.remove(parent)
  }
  return {
    angelCamera:ultimateFx.camera,setDemo,illuminate:lighting.sync,sync,reset,dispose,progress,cue,pan,contact,block,hurt,orbImpact,stone,blast,crater,ring:impacts.ring,
    lightning,dash,arrival,reward,beginPortrait,endPortrait,
    shadeBlast(x,z,radius){
      lighting.flash(x,z,radius*1.26,0x936eff,2.91,.37)
      impacts.burst(x,.67,z,1.13,soul,21)
      kick(.22,run.x-x,run.z-z)
      cue('shadeBlast',pan(x,z))
    },
    pulse({cue:sound,x,z,tone,range,front,inward}){
      lighting.flash(x,z,range,tone,inward?1.12:2.31,.31)
      kick(front.kick,run.x-x,run.z-z)
      cue(sound,pan(x,z))
    },
    ward(e,broken){
      const offset=e.wardRadius*.86
      const x=e.x+Math.sin(e.wardAngle)*offset,z=e.z+Math.cos(e.wardAngle)*offset
      lighting.flash(x,z,broken?e.wardRadius*2.32:1.55,e.isBoss?0xff4169:0xad8bff,1.63,.32)
      if(broken){
        impacts.burst(x,1,z,e.isElite?1.32:.63,steel,e.isElite?18:6)
        cue('break',pan(x,z),.89)
        if(e.isElite)kick(.17,x-e.x,z-e.z)
      }else if(e.isElite)cue('block',pan(x,z),1.27)
    },
    startSwing(s){
      if(run.hero.startWeapon==='slash')hero.triggerSlash(s.profile.swingDuration,s.pattern.clip,s.pattern.sign)
    },
    swing(s){cue('swing',s.pattern.sign*.14,s.pattern.overhead?.73:s.pattern.cross?.85:1)},
    reapHit(dx,dz,crowd){
      kick(crowd?.36:.24,-dz,dx)
      cue('harvest',(dx-dz)*.12,crowd?.81:1)
    },
    reap(turn){
      cue('reap',0,turn?1.13:1)
    },
    cast(id){
      cue(castSounds.get(id)||id)
    },
    windup(c){cue('ascend');cue(c.id)},
    ultimate(){kick(1,1,1);cue('nova')}
  }
}
