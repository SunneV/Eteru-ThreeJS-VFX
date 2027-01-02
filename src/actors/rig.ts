// Procedural articulated actor rig using the minimalist cel-shaded anime VFX dummy
// (floating pill torso, sphere head, expressive glowing eyes, floating sphere hands,
// deterministic PBD physics cape, and shared sockets). Zero ShaderMaterial usage.
import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {sampleRootPosition,solvePose} from './clips.js'
import {buildSkeleton,applyPose} from './skeleton.js'
import {buildWeaponMesh} from './weapons.js'
import {DUMMY_PALETTES,buildCelDummy,evalExpressions} from './dummy.js'
import {castAim,castDetail} from './castDetail.js'
import {castWake} from './castWake.js'
import {recoveryPose} from './recovery.js'
import {createMage,hasMage} from './mage/index.js'

const DEFAULT_COLORS={
  silhouette:['#161922','#f3f5f8','#ff6b3d'],
  mannequin:['#161922','#f5f6f8','#ff703c'],
  knight:['#1c2330','#eef2f8','#ff8d2c'],
  mage:['#16122c','#f2f5fb','#3ce0ff'],
  archmage_ivory:['#1a2234','#f7f8fc','#f5c852'],
  archmage_witch:['#0d1018','#282d3b','#3ef096'],
  archmage_dusk:['#131020','#34394a','#c070ff']
}

function decorateActor(skel,{style,hasCloak,weapon,isGhost,expressions},colors){
  const dummy=buildCelDummy(skel,style,hasCloak,colors,isGhost,expressions)
  const wBuilt=buildWeaponMesh(weapon,colors??(style==='archmage_dusk'?DEFAULT_COLORS.archmage_dusk:null))
  skel.hilt.add(wBuilt.group)
  if(weapon==='bow'){
    skel.string=wBuilt.group.getObjectByName('bow_string')
    skel.arrow=wBuilt.group.getObjectByName('nocked_arrow')
  }
  return dummy
}

function readSocketWorld(skel,socketName,outVec){
  const node=skel.sockets[socketName]??skel.sockets.origin
  node.getWorldPosition(outVec)
  return [outVec.x,outVec.y,outVec.z]
}

function readSocketOffsetWorld(skel,socketName,localOffset,outVec){
  const node=skel.sockets[socketName]??skel.sockets.origin
  node.getWorldPosition(outVec)
  // Orient offset by horizontal actor yaw only so eyeAnchor stays level on the horizon
  const yaw=skel.root.rotation.y
  const cy=Math.cos(yaw),sy=Math.sin(yaw)
  const ox=localOffset?.[0]??0,oy=localOffset?.[1]??0,oz=localOffset?.[2]??0
  return [
    outVec.x+ox*cy+oz*sy,
    outVec.y+oy,
    outVec.z-ox*sy+oz*cy
  ]
}

const sampleSkelCache=new Map()
function getKinematicRig(weapon){
  const key=weapon||'sword'
  let skel=sampleSkelCache.get(key)
  if(!skel){
    skel=buildSkeleton(key)
    sampleSkelCache.set(key,skel)
  }
  return skel
}

function parseRigSpec(spec){
  const rig=spec?.rig??spec??{}
  const rawStyle=rig.style??rig.type??spec?.style??spec?.type??'silhouette'
  const isHidden=rawStyle==='hidden'
  const isGhost=rawStyle==='ghost'
  const style=isHidden||isGhost?'silhouette':(DUMMY_PALETTES[rawStyle]?rawStyle:'silhouette')
  const weapon=rig.weapon??spec?.weapon??'sword'
  const hasCloak=rig.cloak!==undefined?Boolean(rig.cloak):(style==='knight'||style==='mage'||style==='archmage_ivory'||style==='archmage_witch'||style==='archmage_dusk')
  const colors=rig.colors??spec?.colors??null
  const motions=rig.motions??spec?.motions??[]
  const expressions=rig.expressions??spec?.expressions??[]
  const rootPos=spec?.position??rig.position??[0,0,0]
  const rootRot=spec?.rotation??rig.rotation??[0,0,0]
  const scale=spec?.scale??rig.scale??1
  const seedHash=((spec?.as??'a').charCodeAt(0)*17+(style.length*31))&255
  return {style,weapon,hasCloak,colors,motions,motionSeconds:rig.motionSeconds,expressions,rootPos,rootRot,scale,isHidden,isGhost,seedHash}
}

function poseFor(cfg,tNorm){
  return solvePose(cfg.motions,tNorm,cfg.rootPos,cfg.rootRot,cfg.scale,cfg.weapon,cfg.motionSeconds)
}

// Use an absolute-time velocity window, even for random-access camera samples.
// Weapon traces do not need a second pose evaluation for the floating body.
function applyFrame(skel,cfg,pose,tSec,duration){
  const dt=.033
  const prevNorm=Math.min(1,Math.max(0,tSec-dt)/duration)
  const useVelocity=cfg.motionSeconds===duration||pose.stroke
  const previous=useVelocity?null:tSec>1e-4?
    sampleRootPosition(cfg.motions,prevNorm,cfg.rootPos,cfg.rootRot,cfg.motionSeconds):pose.rootPosition
  skel.frame.apply(skel,pose,previous,dt,tSec,cfg.seedHash)
}

export function sampleSocket(spec,socketName,tSec=0,duration=4){
  const cfg=parseRigSpec(spec)
  const dur=Math.max(1e-5,duration)
  const t=Math.max(0,tSec)
  const pose=poseFor(cfg,Math.min(1,t/dur))
  const kin=getKinematicRig(cfg.weapon)
  applyPose(kin,pose)
  if(kin.sockets[socketName]?.parent===kin.frame.headPivot)applyFrame(kin,cfg,pose,t,dur)
  return readSocketWorld(kin,socketName,new T.Vector3())
}

export function createActor(spec,opts:{palette?:string[],duration?:number}={}){
  const cfg=parseRigSpec(spec)
  const colors=cfg.colors??opts.palette??null
  const visual=buildSkeleton(cfg.weapon)
  visual.root.name=spec?.as??'actor'
  const dummy=decorateActor(visual,cfg,colors)
  if(cfg.isHidden)visual.root.visible=false

  // Dedicated lightweight kinematic clone for pure non-mutating sampleSocket(socket, t)
  const kinematic=buildSkeleton(cfg.weapon)
  const scratch=new T.Vector3(),expression={}
  const defaultDuration=Math.max(1e-5,opts.duration??4)
  let curT=0,curDuration=defaultDuration,lastSample=-1,lastPose
  let frameTime=-1,frameDuration=-1
  let direct,prepare,wake,costume,floor,disposed=false
  // Speed of the body now and at some moments before, in its own space: the
  // cloth of a costume lags behind it.
  const air=Array.from({length:5},()=>new T.Vector3()),turned=new T.Quaternion()
  function airAt(tSec){
    turned.copy(visual.root.quaternion).invert()
    const at=t=>sampleRootPosition(cfg.motions,Math.min(1,Math.max(0,t)/curDuration),cfg.rootPos,cfg.rootRot,cfg.motionSeconds)
    let [x,y,z]=at(tSec)
    for(const v of air){
      tSec-=.085
      const [a,b,c]=at(tSec)
      v.set(x-a,y-b,z-c).divideScalar(.085).applyQuaternion(turned)
      x=a;y=b;z=c
    }
    return air
  }
  // The full costume is built when somebody first asks for it.
  function dress(on){
    if(!hasMage(cfg.style)||cfg.isGhost)return false
    if(on&&!costume)costume=createMage(visual,cfg)
    costume?.show(on)
    frameTime=-1
    if(on)update(curT,curDuration)
    return true
  }
  function setCastTrack(cues){
    if(disposed)return
    if(prepare)disposeTree(prepare.group)
    if(wake)disposeTree(wake.group)
    direct=castAim(cues)
    prepare=castDetail(visual.sockets.staff_orb,cues)
    frameTime=lastSample=-1
    wake=castWake(visual.root,cues,sampleActorSocket)
  }
  // The ground a body walks on may sink under it. In the air it does not count.
  function stand(tNorm){
    const pose=poseFor(cfg,tNorm),p=pose.rootPosition
    if(floor)p[1]+=floor(p[0],p[2],tNorm*curDuration)*(1-T.MathUtils.smoothstep(p[1],.35,1.7))
    return pose
  }
  function setFloor(heightAt){
    floor=heightAt
    frameTime=lastSample=-1
  }
  function poseAt(tNorm){
    if(lastSample===tNorm)return
    lastPose=stand(tNorm)
    applyPose(kinematic,lastPose)
    direct?.(kinematic,tNorm*curDuration)
    lastSample=tNorm
    frameTime=-1
  }

  function prepareSocket(socketName,tSec,duration){
    const dur=Math.max(1e-5,duration||defaultDuration),t=Math.max(0,tSec)
    poseAt(Math.min(1,t/dur))
    if(kinematic.sockets[socketName]?.parent!==kinematic.frame.headPivot)return
    // Equal normalized phases can have different velocity and hover phases.
    if(frameTime===t&&frameDuration===dur)return
    applyFrame(kinematic,cfg,lastPose,t,dur)
    frameTime=t
    frameDuration=dur
  }

  function update(tSec=0,duration=defaultDuration,windMag=0.45,adjust?){
    curT=Math.max(0,tSec)
    curDuration=Math.max(1e-5,duration||defaultDuration)
    const pose=stand(Math.min(1,curT/curDuration))
    adjust?.(pose)
    applyPose(visual,pose)
    direct?.(visual,curT)
    prepare?.(curT)
    wake?.(curT)
    applyFrame(visual,cfg,pose,curT,curDuration)
    const expState=evalExpressions(cfg.expressions,curT,curDuration,cfg.seedHash,expression)
    dummy.update(curT,pose,expState,windMag,cfg.seedHash)
    costume?.update({time:curT,air:airAt(curT),expression:expState,wind:windMag,seed:cfg.seedHash*.173})
    return pose
  }

  function getSocket(socketName){
    visual.root.updateMatrixWorld(true)
    return readSocketWorld(visual,socketName,scratch)
  }

  function sampleActorSocket(socketName,tSec=curT,duration=curDuration){
    prepareSocket(socketName,tSec,duration)
    return readSocketWorld(kinematic,socketName,scratch)
  }

  function sampleBlade(tNorm,base,tip){
    poseAt(tNorm)
    base.setFromMatrixPosition(kinematic.sockets.weapon_base.matrixWorld)
    tip.setFromMatrixPosition(kinematic.sockets.weapon_tip.matrixWorld)
  }

  function sampleActorSocketOffset(socketName,localOffset,tSec=curT,duration=curDuration){
    prepareSocket(socketName,tSec,duration)
    return readSocketOffsetWorld(kinematic,socketName,localOffset,scratch)
  }

  update(0,defaultDuration)

  return {
    group:visual.root,setCastTrack,setFloor,dress,captureRecovery:()=>recoveryPose(visual,dummy),
    style:cfg.style,
    weapon:cfg.weapon,
    cloak:cfg.hasCloak,
    sockets:visual.sockets,
    update,
    getSocket,
    sampleBlade,
    sampleSocket:sampleActorSocket,
    sampleSocketOffset:sampleActorSocketOffset,
    dispose(){
      if(disposed)return
      disposed=true
      // The visual tree owns the dummy, cape, weapon and current casting cues.
      disposeTree(visual.root)
    }
  }
}
