import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  blockMeta,clamp,createDynamicRibbon,createRibbonSpace,createTracker,
  createLocalLight,gaussianPulse,lerp,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from '../shared.js'
import {createLoomMotion} from './loomMotion.js'
import {spindleShader,threadShader,needleShader,rosetteShader,dustShader} from './loomShaders.js'

const TAU=Math.PI*2

function createParts(ctx,tracker,uniforms,{steps,stitchCount}){
  const T=ctx.T
  // Two counter-rotating sewing spindle hoops with engraved metric ticks
  const ringSeg=Math.max(24,Math.round(56*ctx.lodFactor))
  const spindleMat=makeBlockMaterial(ctx,{uniforms,...spindleShader})
  const spindleGeo=new T.CylinderGeometry(1,1,0.16,ringSeg,1,true)
  const upperRing=tracker.mesh('loom-spindle-top',spindleGeo,spindleMat,4)
  const lowerRing=tracker.mesh('loom-spindle-bottom',spindleGeo,spindleMat,4)

  // Dynamic taut threads (hyperboloid corset)
  const threadMat=makeBlockMaterial(ctx,{uniforms,...threadShader})
  const threads=[]
  for(let i=0;i<stitchCount;i++){
    const rib=createDynamicRibbon(ctx,steps)
    const mesh=tracker.mesh('loom-thread-'+i,rib.geometry,threadMat,5)
    const fromPts=Array.from({length:steps+1},()=>[0,0,0])
    threads.push({rib,mesh,fromPts,phaseOffset:i*0.97,angle:i/stitchCount*TAU,start:i*(0.24/stitchCount)})
  }

  // Luminous sewing needles leading each thread
  const needleGeo=new T.OctahedronGeometry(1,0)
  const needleMat=makeBlockMaterial(ctx,{uniforms,...needleShader})
  const needles=tracker.instances('loom-needles',needleGeo,needleMat,stitchCount,6)

  // Seam-snap scissor star rosette at focus point
  const rosetteGeo=new T.PlaneGeometry(2,2)
  const rosetteMat=makeBlockMaterial(ctx,{uniforms,...rosetteShader})
  const rosette=tracker.mesh('loom-snap-rosette',rosetteGeo,rosetteMat,7)

  // Harmonic golden thread-dust motes shaken off vibrating strings
  const dustCount=Math.max(12,Math.round(54*ctx.lodFactor))
  const rng=ctx.jumpRng(4201)
  const dustSeeds=Array.from({length:dustCount},(_,i)=>{
    const u=.12+.76*rng(),ang=rng()*TAU
    return {
      point:threads[i%stitchCount].fromPts[Math.min(steps,Math.round(u*steps))],
      u,ang,x:Math.cos(ang),z:Math.sin(ang),
      speed:.7+1.3*rng(),size:.024+.032*rng()
    }
  })
  const dustGeo=new T.OctahedronGeometry(1,0)
  const dustMat=makeBlockMaterial(ctx,{uniforms,...dustShader})
  const dustMesh=tracker.instances('loom-pollen',dustGeo,dustMat,dustCount,6)
  return {upperRing,lowerRing,threads,needles,rosette,dustMesh,dustSeeds}
}

defineBlock({
  ...blockMeta('blk-aether-loom'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const stitchCount=Math.max(3,Math.min(12,Math.round((params.stitchCount??6)*(ctx.lod>=3?0.5:1))))
    const steps=Math.max(12,Math.round(28*ctx.lodFactor))
    const rad=params.radius??1.55
    const harmonics=params.harmonics??3.0
    const snapAt=clamp(params.snapAt??0.74,0.45,0.92)
    const intensity=params.intensity??1.85

    const uniforms={
      ...paletteUniforms(ctx),
      uHarmonics:{value:harmonics},
      uTension:{value:0},
      uSnap:{value:0}
    }
    uniforms.uIntensity.value=intensity

    const hasSockets=Boolean(params.from||params.to)
    const defaultFrom=[0,1.4,-2.4],defaultTo=[0,1.3,2]
    const shape={steps,stitchCount,rad,harmonics,hasSockets}
    const parts=createParts(ctx,tracker,uniforms,shape)
    const {vA,vB,vMid,updateGeometry}=createLoomMotion(T,parts,shape)
    const space=createRibbonSpace(ctx)
    const vWorldA=new T.Vector3(),vWorldB=new T.Vector3()
    const localA=[0,0,0],localB=[0,0,0]
    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[2]).getHexString(),Math.max(9,rad*5.5))

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        const p=st.p
        const snapPhase=p<snapAt?0:clamp((p-snapAt)/Math.max(0.06,1-snapAt),0,1)
        const tension=smoothstep(0.18,0.42,p)*(1-smoothstep(snapAt,snapAt+0.12,p))
        const cinch=p<snapAt?1-0.12*smoothstep(0.36,snapAt,p):lerp(0.88,0.06,smoothstep(0,0.45,snapPhase))

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=p
        uniforms.uEnv.value=st.env
        uniforms.uTension.value=tension
        uniforms.uSnap.value=snapPhase
        uniforms.uIntensity.value=intensity

        const tSample=extra.tScene??st.t
        let wFrom=null,wTo=null
        if(hasSockets){
          space.refresh()
          wFrom=resolvePoint(ctx,params.from,tSample,defaultFrom)
          wTo=resolvePoint(ctx,params.to,tSample,defaultTo)
          space.write(localA,wFrom)
          space.write(localB,wTo)
          vA.fromArray(localA)
          vB.fromArray(localB)
        }else{
          vA.set(0,0.24,0)
          vB.set(0,2.42,0)
        }

        const effRad=rad*cinch
        updateGeometry(st,snapPhase,tension,effRad)

        // Reactive mist, dynamic light & snap post-processing
        const snapSpike=gaussianPulse(p-snapAt,0.045)
        if(extra.mist){
          if(hasSockets&&wFrom&&wTo){
            vWorldA.fromArray(wFrom)
            vWorldB.fromArray(wTo)
            extra.mist.trail(vWorldA,vWorldB,0.48+effRad*0.35,(0.55+0.45*snapSpike)*st.env,0,Math.min(1,p*3.2))
          }else{
            extra.mist.wave(ctx.group,effRad*1.25,(0.45+0.55*snapSpike)*st.env)
          }
        }
        if(st.env>0.02){
          emitLight(vMid,(2.4+3.2*tension+8.5*snapSpike)*st.env)
        }
        if(snapSpike>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:snapSpike*0.14,bloomSpike:snapSpike*1.25,exposureBoost:1+snapSpike*0.22})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
