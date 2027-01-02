// Runtime side of the deterministic scene compiler.
import * as T from 'three'
import {sceneSpace} from './sceneSpace.js'
import {prepareCasts} from './castPlan.js'
import {tellStage} from './impacts.js'
import {sceneFocus} from './sceneFocus.js'
import {blockOf} from './blocks.js'
import {disposeTree} from './dispose.js'
import {attachActors} from './sceneActors.js'
import {sceneCamera} from './sceneCamera.js'
import {LAMPS,mostLight} from './lamps.js'
import {scenePlayer} from './scenePlayer.js'

export {compileScene} from './sceneSchedule.js'

interface StageController {
  group?:T.Object3D
  heightAt?:(x:number,z:number)=>number
  dispose?:()=>void
}
interface SceneOptions {
  quality?:string
  createStage?:(stage:unknown,options:SceneOptions)=>StageController
  createActor?:typeof import('../actors/rig.js').createActor
  mist?:{volume?:unknown,set:(enabled:boolean)=>void,dispose:()=>void}
  style?:string
  palette?:string[]
  seed?:number
  aliasesFor?:(...args:never[])=>unknown
  settings?:Record<string,unknown>
  lod?:number
}
export function instantiateScene(schedule,opts:SceneOptions={}){
  const root=new T.Group()
  root.name=schedule.name||'Scene'
  let stageCtrl=schedule.stage&&opts.createStage?opts.createStage(schedule.stage,opts):null
  if(stageCtrl?.group)root.add(stageCtrl.group)

  const rigActors=new Map()
  const actorInsts=[],actorsByName=new Map()
  const dynamicLights=[]
  const postState={whiteout:0,bloomSpike:0,exposureBoost:1,impactInk:0,fadeBlack:0,rush:0,impact:0}
  let curT=0,simTime=schedule.displayToSim(0),disposed=false

  const {resolveAnchorPoint,socketRotation,anchorApi,stageGravity,fieldsApi}=sceneSpace(schedule,{
    rigActors,actorInsts,actorsByName,
    clock:{
      get display(){return curT},
      get simulation(){return simTime},
      get disposed(){return disposed},
      get stage(){return stageCtrl}
    }
  })
  let {rigWindows,spawnVisuals,triggeredInsts,finish}=attachActors(schedule,opts,{
    root,stageCtrl,rigActors,actorInsts,actorsByName,anchorApi,fieldsApi
  })
  // The ground has to know its craters before anybody takes aim from it.
  tellStage(schedule,stageCtrl,resolveAnchorPoint)
  if(stageCtrl?.heightAt)for(const rig of rigActors.values())rig.setFloor?.(stageCtrl.heightAt)
  prepareCasts(schedule,rigActors,resolveAnchorPoint)

  // Keep the entire socket graph alive. Muting the characters would silently
  // detach beams and trails, especially when scrubbing backwards.
  let isolated=null,focus=null
  const stageVisible=stageCtrl?.group?.visible
  function isolate(as){
    if(disposed)return null
    const spec=as?schedule.actors.find(a=>!a.muted&&a.doc&&a.as===as):null
    if(as&&!spec)throw Error('Unknown scene effect '+as)
    isolated=spec
    focus=spec?sceneFocus(spec,schedule,resolveAnchorPoint):null
    if(stageCtrl?.group)stageCtrl.group.visible=stageVisible&&(!spec||Boolean(blockOf(spec.doc.render?.kind)?.previewSurface))
    return spec?.at??null
  }

  // A shot can hand the camera to an effect that has a rail of its own.
  function viewOf(as,tDisplay,aspect,side=false){
    const {spec,comp,node}=actorsByName.get(as)??{}
    if(!comp?.view)return null
    const [a0,a1]=spec.at,now=(schedule.held?.(tDisplay)??tDisplay)/Math.max(1e-5,schedule.duration)
    const part=T.MathUtils.clamp((now-a0)/Math.max(1e-5,a1-a0),0,1)
    const run=part*spec.speed
    const view=comp.view(spec.clock?.local(part)??(spec.doc.loop?run%1:Math.min(1,run))*comp.duration,aspect,side)
    const world=p=>new T.Vector3().fromArray(p).multiplyScalar(spec.scale).applyQuaternion(node.quaternion).add(node.position).toArray()
    return view&&{...view,eye:world(view.eye),aim:world(view.aim)}
  }
  // Most effects have no camera of their own, and a muted one is not there.
  // A shot of these stands still in front of their place.
  const frames=new Map()
  function shotOf(as,tDisplay,aspect){
    const own=viewOf(as,tDisplay,aspect)
    if(own)return own
    const spec=schedule.actors.find(a=>a.doc&&a.as===as)
    if(spec&&!frames.has(as))frames.set(as,sceneFocus(spec,schedule,resolveAnchorPoint))
    return frames.get(as)??null
  }
  let cameraAt=sceneCamera(schedule,rigActors,resolveAnchorPoint,shotOf)
  function getCamera(tDisplay=curT,aspect?){
    if(disposed)return null
    if(!isolated)return cameraAt(tDisplay,aspect)
    // An effect tied to a socket keeps the still frame around its whole way.
    const {anchor,doc,as}=isolated,{from,to}=doc.render?.params??{}
    return ([anchor,from,to].some(ref=>typeof ref==='string')?null:viewOf(as,tDisplay,aspect))??focus
  }

  let play=scenePlayer(schedule,opts,{
    stageCtrl,stageGravity,rigActors,rigWindows,actorInsts,spawnVisuals,triggeredInsts,
    dynamicLights,postState,resolveAnchorPoint,socketRotation,anchorApi,finish
  })
  function update(tDisplay,wind=[0,0]){
    if(disposed)return
    curT=Math.max(0,tDisplay)
    simTime=schedule.displayToSim(curT)
    play(curT,simTime,wind,isolated)
  }
  update(0)

  const ownLamps=()=>actorInsts.some(({comp})=>comp.lit)
  return {
    group:root,
    schedule,
    get duration(){return schedule.duration},
    get events(){return schedule.events},
    get outcome(){return schedule.outcome},
    anchors:anchorApi,
    get atmosphere(){return isolated?undefined:opts.mist?.volume},
    get mistEnabled(){return opts.mist&&!isolated?Boolean(opts.mist.volume):undefined},
    setMist(enabled){if(!disposed)opts.mist?.set(enabled)},
    get classicActors(){return finish?.classic},
    setClassicActors(classic){if(!disposed)finish?.setClassic(classic)},
    update,
    getCamera,isolate,
    // A single cast can provide an overview that follows a large encounter.
    // Other scenes keep their stationary side view and interactive orbit.
    getSideCamera(tDisplay,aspect){
      if(disposed||isolated||schedule.shots.length!==1)return null
      const actor=schedule.shots[0].camera
      return actor?viewOf(actor,tDisplay,aspect,true):null
    },
    // True when effects in here bring a lamp of their own.
    get lit(){return ownLamps()},
    getLights({live=false}={}){
      // Only the renderer may borrow this frame's stage lights.
      if(live&&dynamicLights.length<=LAMPS)return dynamicLights
      const lights=ownLamps()?mostLight(dynamicLights):dynamicLights.slice(0,LAMPS)
      return live?lights:lights.map(l=>({...l,...(Array.isArray(l.position)?{position:l.position.slice()}:{})}))
    },
    getPostFx:()=>({...postState}),
    getDiagnostics:()=>({
      tDisplay:curT,
      tSim:simTime,
      timeWarpRate:schedule.rateAt(curT),
      activeActors:actorInsts.filter(a=>a.node.visible).map(a=>a.spec.as),
      firedEvents:schedule.events.filter(e=>e.t<=curT+1e-5),
      firedLinks:schedule.linksFired.filter(l=>l.t<=curT+1e-5),
      outcome:schedule.outcome
    }),
    setLOD:n=>{
      if(disposed)return
      for(const a of actorInsts)a.comp.setLOD(n)
      for(const s of spawnVisuals)s.comp.setLOD(n)
      for(const t of triggeredInsts)t.comp.setLOD(n)
    },
    setDistance:d=>{
      if(disposed)return
      for(const a of actorInsts)a.comp.setDistance(d)
    },
    dispose(){
      if(disposed)return
      disposed=true
      opts.mist?.dispose()
      finish?.setClassic(true)
      stageCtrl?.dispose?.()
      if(stageCtrl?.dispose)stageCtrl.group?.removeFromParent()
      for(const r of rigActors.values()){
        if(!r.dispose)continue
        r.dispose()
        r.group?.removeFromParent()
      }
      for(const a of actorInsts)a.comp.dispose()
      for(const s of spawnVisuals)s.comp.dispose()
      for(const t of triggeredInsts)t.comp.dispose()
      disposeTree(root)
      // Tools may retain a closed handle for diagnostics. Keep its schedule
      // and scalar clock, but release all mutable draw and provider state.
      root.clear()
      rigActors.clear()
      actorsByName.clear()
      actorInsts.length=rigWindows.length=spawnVisuals.length=triggeredInsts.length=0
      dynamicLights.length=0
      stageCtrl=finish=cameraAt=play=isolated=focus=null
      opts={}
    }
  }
}
