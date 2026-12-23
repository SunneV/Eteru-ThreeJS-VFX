import {Vector3} from 'three'
import {clamp,positionAt} from './ballistics.js'
import {hitPlace,impactAnswer} from './impacts.js'

const reach=l=>(l.intensity??4)*(l.distance??12)
const smooth01=x=>{const c=clamp(x,0,1);return c*c*(3-2*c)}

// The camera and socket samplers may seek independently. Consume the pair
// of display and simulation times already evaluated by the scene clock.
export function scenePlayer(schedule,opts,{
  stageCtrl,stageGravity,rigActors,rigWindows,actorInsts,spawnVisuals,triggeredInsts,
  dynamicLights,postState,resolveAnchorPoint,socketRotation,anchorApi,finish
}){
  const lightPos=new Vector3(),projectile=[0,0,0]
  const {impacts=[],held}=schedule
  const emit=light=>dynamicLights.push(light)
  const placeOf=hitPlace(schedule,resolveAnchorPoint)
  const mergeCompPost=pf=>{
    if(!pf)return
    postState.whiteout=Math.max(postState.whiteout,pf.whiteout??0)
    postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike??0)
    if(pf.exposureBoost&&pf.exposureBoost!==1)postState.exposureBoost=pf.exposureBoost
    postState.impactInk=Math.max(postState.impactInk,pf.impactInk??0)
    postState.fadeBlack=Math.max(postState.fadeBlack,pf.fadeBlack??0)
    postState.rush=Math.max(postState.rush,pf.rush??0)
    postState.impact=Math.max(postState.impact,pf.impact??0)
  }

  // The house answers to the same hits as the mist, the light and the lens.
  let told=!stageCtrl?.setHits
  function tellStage(){
    told=true
    stageCtrl.setHits(impacts.flatMap(h=>{
      const at=placeOf(h)
      return at&&h.stage!==0?[{t:schedule.displayToSim(h.t),at,radius:h.radius,power:h.power*(h.stage??1),normal:h.normal,kind:h.kind,heat:h.heat,digs:h.digs}]:[]
    }))
  }

  return function play(curT,tSim,wind,isolated){
    if(!told)tellStage()
    // Effects share the hold of a hit with the bodies. The lens does not.
    const now=held?held(curT):curT
    const p=clamp(now/Math.max(1e-5,schedule.duration),0,1)
    dynamicLights.length=0
    postState.whiteout=0;postState.bloomSpike=0;postState.exposureBoost=1
    postState.impactInk=0;postState.fadeBlack=0;postState.rush=0;postState.impact=0
    if(impacts.length){
      postState.blur=0;postState.contact=null
      if(!isolated)impactAnswer(impacts,curT,placeOf,emit,postState)
    }

    // 1. Update stage (pillar fracture, floor cracks, chandelier)
    stageCtrl?.update?.(tSim,schedule.outcome,schedule.events,stageGravity(tSim))
    if(!isolated)for(const l of stageCtrl?.getLights?.({live:true})??[])dynamicLights.push(l)

    // 2. Update procedural actors first so sockets are live for attached blocks
    const windMag=Math.min(1.6,Math.hypot(wind[0]||0,wind[1]||0)*0.45+0.35)
    for(const rig of rigActors.values())rig.update?.(tSim,schedule.duration,windMag)
    for(const {group,at,visible} of rigWindows){
      group.visible=visible&&!isolated&&p>=at[0]-1e-6&&p<=at[1]+1e-6
    }

    const mist=isolated?undefined:opts.mist?.begin(tSim,rigActors,stageCtrl?.haze)
    // 3. Update non-spawn actors
    for(const ai of actorInsts){
      const {spec,node,comp,offset}=ai
      const [a0,a1]=spec.at
      const inWin=!spec.supportOnly&&(!isolated||isolated===spec)&&p>=a0-1e-6&&p<=a1+1e-6
      node.visible=inWin
      if(!inWin)continue
      if(spec.anchor&&!spec.anchor.includes('..')){
        const pt=spec.impact?placeOf(spec.impact):resolveAnchorPoint(spec.anchor,tSim)
        if(pt){
          if(ai.localAxis){
            socketRotation(ai,tSim,pt,node.quaternion)
            offset.copy(ai.origin).multiplyScalar(spec.scale).applyQuaternion(node.quaternion)
          }
          node.position.fromArray(pt)
          if(offset)node.position.sub(offset)
        }
      }
      const winNorm=clamp((p-a0)/Math.max(1e-5,a1-a0),0,1)*spec.speed
      const localSec=(spec.doc?.loop?winNorm%1:clamp(winNorm,0,1))*comp.duration
      // Bodies run on their own clock. `when` tells a spell where a target
      // stands at another moment of the spell, also across slow motion.
      const when=local=>schedule.clockToSim((a0+(a1-a0)*(Math.floor(spec.doc?.loop?winNorm:0)+local/comp.duration)/spec.speed)*schedule.duration)
      comp.update(localSec,wind,{actor:spec,anchorRef:spec.anchor,tScene:tSim,tDisplay:curT,when,outcome:schedule.outcome,schedule,mist})
      for(const l of comp.getLights?.()??[]){
        if(offset&&l.position){
          const pos=lightPos.fromArray(l.position).multiplyScalar(spec.scale).applyQuaternion(node.quaternion).add(node.position)
          dynamicLights.push({...l,position:pos.toArray()})
        }else dynamicLights.push(l)
      }
      mergeCompPost(comp.getPostFx?.())
    }

    // 4. Update volley spawns deterministically along Bezier flight curves
    for(const sv of spawnVisuals){
      const [a0,a1]=sv.at
      const tInWin=now-a0*schedule.duration
      const {path:pt,node,comp}=sv
      const active=(!isolated||isolated===sv.spec)&&tInWin>=pt.delay&&tInWin<=pt.hit+0.45&&p<=a1+0.05
      node.visible=active
      if(!active)continue
      const uFlight=clamp((tInWin-pt.launch)/Math.max(1e-5,pt.hit-pt.launch),0,1)
      const worldPos=positionAt(pt,uFlight,wind[0],wind[1],1,projectile)
      node.position.set(worldPos[0],worldPos[1],worldPos[2])
      const localSec=clamp((tInWin-pt.delay)/Math.max(1e-5,pt.hit-pt.delay+0.35),0,1)*comp.duration
      comp.update(localSec,wind,{tScene:tSim})
      for(const l of comp.getLights?.()??[])dynamicLights.push(l)
      mergeCompPost(comp.getPostFx?.())
    }

    // 5. Update link-triggered effects (e.g. barrier.break shatter & sparks)
    for(const tr of triggeredInsts){
      const age=curT-tr.tStart
      const active=!isolated&&age>=0&&age<=tr.duration
      tr.node.visible=active
      if(!active)continue
      tr.comp.update(age,wind,{tScene:tSim})
      for(const l of tr.comp.getLights?.()??[])dynamicLights.push(l)
      mergeCompPost(tr.comp.getPostFx?.())
    }

    finish?.update(tSim)
    // 6. Scene postFx keyframes
    if(isolated)return
    // Only six lights reach the stone. The weakest ones stay out.
    if(impacts.length&&dynamicLights.length>6)dynamicLights.sort((a,b)=>reach(b)-reach(a))
    opts.mist?.update(now,actorInsts,spawnVisuals,anchorApi,{t:curT,lights:dynamicLights,impacts,placeOf})
    for(const pf of schedule.postFx){
      if(p>=pf.at[0]&&p<=pf.at[1]){
        const u=clamp((p-pf.at[0])/Math.max(1e-5,pf.at[1]-pf.at[0]),0,1)
        const env=Math.sin(Math.PI*u)
        const fadeEnv=pf.at[1]>=0.99?smooth01(clamp(u*2.2,0,1)):env
        if(pf.whiteout!=null)postState.whiteout=Math.max(postState.whiteout,pf.whiteout*env)
        if(pf.bloomSpike!=null)postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike*env)
        if(pf.exposure!=null)postState.exposureBoost=1+(pf.exposure-1)*env
        if(pf.impactInk!=null)postState.impactInk=Math.max(postState.impactInk,pf.impactInk*env)
        if(pf.fadeBlack!=null)postState.fadeBlack=Math.max(postState.fadeBlack,pf.fadeBlack*fadeEnv)
        if(pf.rush!=null)postState.rush=Math.max(postState.rush,pf.rush*env)
        if(pf.impact!=null)postState.impact=Math.max(postState.impact,pf.impact*env)
      }
    }
  }
}
