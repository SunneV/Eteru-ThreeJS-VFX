import {evalEnvelope,evalMotionAt,resolveArrayInstances} from './creativeMotion.js'
import {evolvePaletteAt} from './creativeColor.js'
import {baseScaleVec} from './compositionLayers.js'
import {buildTimeWarp} from './warpClock.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

export function buildCompWarp(warps,duration){
  const {displayToSim,rateAt}=buildTimeWarp(warps?.filter(w=>!w.mute),duration)
  return {displayToSim,rateAt}
}

function postEffects(entries,authoredPost,curNorm){
  const agg={whiteout:0,bloomSpike:0,exposureBoost:1,impactInk:0,fadeBlack:0,rush:0,impact:0}
  for(const pf of authoredPost){
    if(!pf.mute&&curNorm>=pf.at[0]&&curNorm<=pf.at[1]){
      const mid=(pf.at[0]+pf.at[1])*0.5,half=Math.max(1e-4,(pf.at[1]-pf.at[0])*0.5)
      const env=1-Math.min(1,Math.abs(curNorm-mid)/half)
      agg.whiteout=Math.max(agg.whiteout,(pf.whiteout??0)*env)
      agg.bloomSpike=Math.max(agg.bloomSpike,(pf.bloomSpike??0)*env)
      if(pf.exposure)agg.exposureBoost=1+(pf.exposure-1)*env
      agg.impactInk=Math.max(agg.impactInk,(pf.impactInk??0)*env)
      agg.fadeBlack=Math.max(agg.fadeBlack,(pf.fadeBlack??0)*env)
      agg.rush=Math.max(agg.rush,(pf.rush??0)*env)
      agg.impact=Math.max(agg.impact,(pf.impact??0)*env)
    }
  }
  for(const e of entries)if(!e.muted&&e.active){
    for(const c of e.clones)if(c.node.visible){
      const p=c.child.getPostFx?.()
      if(p){
        agg.whiteout=Math.max(agg.whiteout,(p.whiteout??0)*c.alpha)
        agg.bloomSpike=Math.max(agg.bloomSpike,(p.bloomSpike??0)*c.alpha)
        if(p.exposureBoost&&p.exposureBoost!==1)agg.exposureBoost=1+(p.exposureBoost-1)*c.alpha
      }
    }
  }
  return agg
}

export function layerPlayback(doc,opts,{entries,anchors,duration,repeat}){
  let warp=doc.timeWarp?.length?buildCompWarp(doc.timeWarp,duration):null
  let authoredPost=doc.postFx??[],curNorm=0

  function resolveAnchorAt(anchorRef){
    if(!anchorRef||anchorRef.includes('..'))return null
    return opts.anchors?.get?.(anchorRef)??anchors[anchorRef]??null
  }

  // Display layout edits on the existing meshes during pointer capture.
  // Topology, child recipes and the event schedule change on commit only.
  function previewLayers(layers,draft){
    if(!layers||layers.length!==entries.length||entries.some((e,i)=>layers[i]?.as!==e.as))return false
    if(draft){
      authoredPost=draft.postFx??[]
      warp=draft.timeWarp?.length?buildCompWarp(draft.timeWarp,duration):null
    }
    for(const item of entries){
      const layer=layers[item.index]
      item.basePos=layer.transform?.position?.slice()??[0,0,0]
      item.baseRot=layer.transform?.rotation?.slice()??[0,0,0]
      item.baseScl=baseScaleVec(layer.transform)
      item.motion=layer.motion??null
      item.envelope=layer.envelope??null
      item.at=layer.at??[0,1]
      item.speed=layer.speed??1
      item.anchor=layer.anchor??null
      if(layer.array){
        const sub=layer.effect??layer.composition
        const specs=resolveArrayInstances(layer.array,sub?.seed??doc.seed??1)
        if(specs.length===item.clones.length)item.clones.forEach((clone,i)=>{clone.spec=specs[i]})
      }
    }
    return true
  }

  function update(seconds,wind=[0,0],extraCtx={}){
    const rawT=Math.max(0,seconds)
    const warpedT=warp?warp.displayToSim(rawT):rawT
    const p=repeat?(warpedT/duration)%1:clamp(warpedT/duration,0,1)
    // Post-processing clips are positioned on the editor's display clock.
    curNorm=repeat?(rawT/duration)%1:clamp(rawT/duration,0,1)
    for(const item of entries){
      if(item.muted){
        item.holder.visible=false
        item.active=false
        item.u=0
        continue
      }
      const [a,b]=item.at
      const inWin=(p>=a-1e-6&&p<=b+1e-6)
      item.active=inWin
      item.holder.visible=inWin
      if(!inWin){
        item.u=0
        if(item.wasActive){
          item.wasActive=false
          for(const cl of item.clones){
            cl.node.visible=true
            cl.child.update?.(0,wind,extraCtx)
          }
        }
        continue
      }
      item.wasActive=true

      const span=Math.max(1e-5,b-a)
      const windowFrac=clamp((p-a)/span,0,1)
      const anchorOffset=item.anchor?resolveAnchorAt(item.anchor):null

      // Evaluate lead trajectory for readouts & gizmos
      const leadMotion=evalMotionAt(item.motion,item.basePos,item.baseRot,windowFrac)
      const anchorGain=(anchorOffset&&(!item.motion?.detachAt||!leadMotion.detached))?anchorOffset:[0,0,0]
      item.anchorOffset=anchorGain
      item.livePos=[
        leadMotion.position[0]+anchorGain[0],
        leadMotion.position[1]+anchorGain[1],
        leadMotion.position[2]+anchorGain[2]
      ]
      item.liveRot=leadMotion.rotation

      for(const cl of item.clones){
        const {spec,node,child,envBinder}=cl
        const delayedFrac=windowFrac-spec.delayNorm
        if(delayedFrac<-1e-6){
          node.visible=false
          continue
        }
        node.visible=true
        const activeSpan=Math.max(1e-4,1-spec.delayNorm)
        const uRaw=(delayedFrac/activeSpan)*item.speed
        const uLocal=item.loop?(uRaw%1):clamp(uRaw,0,1)
        if(spec.index===0)item.u=uLocal

        const motionPhase=clamp(delayedFrac/activeSpan,0,1)
        const mot=motionPhase===windowFrac?leadMotion:evalMotionAt(item.motion,item.basePos,item.baseRot,motionPhase)
        const aOff=(anchorOffset&&(!item.motion?.detachAt||!mot.detached))?anchorOffset:[0,0,0]
        const env=evalEnvelope(item.envelope,uLocal,motionPhase)
        cl.alpha=env.alpha
        node.visible=env.alpha>0

        // Rotate array offset by base yaw so patterns orient with the layer
        const cy=Math.cos(mot.rotation[1]),sy=Math.sin(mot.rotation[1])
        const ox=spec.offset[0]*cy+spec.offset[2]*sy
        const oz=-spec.offset[0]*sy+spec.offset[2]*cy

        node.position.set(
          mot.position[0]+aOff[0]+ox,
          mot.position[1]+aOff[1]+spec.offset[1]+env.lift,
          mot.position[2]+aOff[2]+oz
        )
        node.rotation.set(
          mot.rotation[0]+spec.rotationOffset[0],
          mot.rotation[1]+spec.rotationOffset[1]+env.turn,
          mot.rotation[2]+spec.rotationOffset[2]
        )
        const sMul=spec.scaleMul*env.scale
        node.scale.set(
          item.baseScl[0]*sMul,
          item.baseScl[1]*sMul,
          item.baseScl[2]*sMul
        )

        if(envBinder){
          envBinder.setAlpha(clamp(env.alpha*env.intensity*spec.intensityMul,0,1.5))
          if(Math.abs(env.decayShift)>1e-3){
            envBinder.setPalette(evolvePaletteAt(item.palette,uLocal,env.decayShift))
          }else{
            envBinder.setPalette(item.palette)
          }
        }

        const localSec=uLocal*child.duration
        child.update(localSec,wind,extraCtx)
        cl.curve?.update(item.motion,mot,cl.trailLength)
      }
      anchors[item.as+'.origin']=item.livePos.slice()
    }
  }
  return {update,previewLayers,getPostFx:()=>postEffects(entries,authoredPost,curNorm)}
}
