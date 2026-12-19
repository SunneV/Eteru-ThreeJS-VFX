// Four bespoke Atelier Arcana native VFX blocks:
//   42. blk-aether-loom      (tailored standing-wave threads, needles & seam snap)
//   43. blk-chrono-astrolabe (tri-axial gimbal armillary, frozen time-shards & rewind)
//   44. blk-mycelium-bloom   (creeping bioluminescent hyphae, chalices & medusa spores)
//   45. blk-ferro-crucible   (magnetic Rosensweig liquid-metal core, slag & ricochet sparks)
import {defineBlock} from '../core/blocks.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,clamp,createDynamicRibbon,createRibbonSpace,
  createShardBase,createTracker,lerp,makeBlockMaterial,paletteUniforms,
  resolvePoint,smoothstep,timeState,writeRibbonPoints
} from './shared.js'

const TAU=Math.PI*2

function toWorldArray(group,v,lx,ly,lz){
  v.set(lx,ly,lz)
  if(group?.parent){
    group.updateWorldMatrix(true,false)
    group.localToWorld(v)
  }
  return [v.x,v.y,v.z]
}

// ---------------------------------------------------------------------------
// 42. blk-aether-loom — Golden Loom (Aether Seam)
// ---------------------------------------------------------------------------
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

    // Two counter-rotating sewing spindle hoops with engraved metric ticks
    const ringSeg=Math.max(24,Math.round(56*ctx.lodFactor))
    const spindleMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uTension;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float band=sin(vUv.y*3.14159265);
          float majorTick=smoothstep(0.82,0.97,cos(vUv.x*TAU*12.0));
          float minorTick=smoothstep(0.90,0.99,cos(vUv.x*TAU*48.0))*0.55;
          float seamLine=exp(-pow(abs(vUv.y-0.5)*7.5,2.0));
          float filigree=seamLine*0.75+(majorTick+minorTick)*band;
          float pulse=0.72+0.28*sin(vUv.x*TAU*3.0-uTime*4.5);
          float a=sat(filigree*band*pulse*(0.45+0.55*uTension)*uEnv);
          if(a<0.01)discard;
          vec3 col=rampPalette(sat(0.35+0.65*filigree),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*(1.0+0.6*majorTick),a);
        }
      `
    })
    const spindleGeo=new T.CylinderGeometry(1,1,0.16,ringSeg,1,true)
    const upperRing=tracker.mesh('loom-spindle-top',spindleGeo,spindleMat,4)
    const lowerRing=tracker.mesh('loom-spindle-bottom',spindleGeo,spindleMat,4)

    // Dynamic taut threads (hyperboloid corset)
    const threadMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv=uv;
          vEdge=aEdge;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uPhase,uEnv,uIntensity,uLook,uHarmonics,uTension,uSnap;
        varying vec2 vUv;
        varying float vEdge;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float across=1.0-abs(vEdge*2.0-1.0);
          float core=pow(sat(across),2.4);
          float sheen=pow(sat(across),0.75)*0.45;
          float nodeWave=abs(sin(vUv.x*3.14159265*uHarmonics));
          float antinode=0.55+0.75*nodeWave*uTension;
          float travel=0.75+0.35*sin(vUv.x*22.0-uTime*14.0);
          float endFade=smoothstep(0.0,0.06,vUv.x)*smoothstep(1.0,0.93,vUv.x);
          float lum=(core*1.55+sheen)*antinode*travel*(1.0+uSnap*1.4);
          float alpha=sat(lum*endFade*uEnv);
          if(alpha<0.008)discard;
          vec3 col=rampPalette(sat(0.32+core*0.68+uSnap*0.25),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*lum,alpha);
        }
      `
    })

    const threads=[]
    for(let i=0;i<stitchCount;i++){
      const rib=createDynamicRibbon(ctx,steps)
      const mesh=tracker.mesh('loom-thread-'+i,rib.geometry,threadMat,5)
      const fromPts=Array.from({length:steps+1},()=>[0,0,0])
      const toPts=Array.from({length:steps+1},()=>[0,0,0])
      threads.push({rib,mesh,fromPts,toPts,phaseOffset:i*0.97})
    }

    // Luminous sewing needles leading each thread
    const needleGeo=new T.OctahedronGeometry(1,0)
    const needleMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec3 vLocal;
        void main(){
          vLocal=position;
          vec4 wp=instanceMatrix*vec4(position,1.0);
          gl_Position=projectionMatrix*modelViewMatrix*wp;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook;
        varying vec3 vLocal;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float tip=sat(0.55+0.45*abs(vLocal.y));
          vec3 col=rampPalette(sat(0.55+tip*0.45),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.9,sat(uEnv*0.95));
        }
      `
    })
    const needles=new T.InstancedMesh(needleGeo,needleMat,stitchCount)
    needles.name='loom-needles'
    needles.frustumCulled=false
    needles.renderOrder=6
    tracker.trackGeo(needleGeo);tracker.trackMat(needleMat);tracker.add(needles)

    // Seam-snap scissor star rosette at focus point
    const rosetteGeo=new T.PlaneGeometry(2,2)
    const rosetteMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv=uv*2.0-1.0;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uSnap,uEnv,uIntensity,uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float r=length(vUv);
          if(r>1.0||uSnap<0.01)discard;
          float ang=atan(vUv.y,vUv.x);
          float rays=pow(abs(cos(ang*3.0)),14.0)*exp(-r*2.4);
          float crossSlash=pow(abs(cos(ang*2.0+0.52)),26.0)*exp(-r*1.6);
          float ring=exp(-pow((r-0.22-uSnap*0.58)*11.0,2.0))*(1.0-uSnap*0.65);
          float core=exp(-r*9.5)*(1.0-uSnap*0.4);
          float val=(rays*1.3+crossSlash*1.6+ring*1.4+core*1.8)*sin(uSnap*3.14159265);
          float a=sat(val*uEnv);
          if(a<0.01)discard;
          vec3 col=rampPalette(sat(0.4+val*0.5),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.8,a);
        }
      `
    })
    const rosette=tracker.mesh('loom-snap-rosette',rosetteGeo,rosetteMat,7)

    // Harmonic golden thread-dust motes shaken off vibrating strings
    const dustCount=Math.max(12,Math.round(54*ctx.lodFactor))
    const rng=ctx.jumpRng(4201)
    const dustSeeds=Array.from({length:dustCount},(_,i)=>({
      strand:i%stitchCount,
      u:0.12+0.76*rng(),
      ang:rng()*TAU,
      speed:0.7+1.3*rng(),
      size:0.024+0.032*rng()
    }))
    const dustGeo=new T.OctahedronGeometry(1,0)
    const dustMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        void main(){
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec3 col=rampPalette(0.82,uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.6,sat(uEnv*0.88));
        }
      `
    })
    const dustMesh=new T.InstancedMesh(dustGeo,dustMat,dustCount)
    dustMesh.name='loom-pollen'
    dustMesh.frustumCulled=false
    dustMesh.renderOrder=6
    tracker.trackGeo(dustGeo);tracker.trackMat(dustMat);tracker.add(dustMesh)

    const space=createRibbonSpace(ctx)
    const dummy=new T.Object3D()
    const vA=new T.Vector3(),vB=new T.Vector3(),vAxis=new T.Vector3(),vSide1=new T.Vector3(),vSide2=new T.Vector3()
    const vUp=new T.Vector3(0,1,0),vAlt=new T.Vector3(1,0,0)
    const vP0=new T.Vector3(),vP1=new T.Vector3(),vMid=new T.Vector3(),vDir=new T.Vector3(),vPerp=new T.Vector3()
    const vWorldA=new T.Vector3(),vWorldB=new T.Vector3(),vLight=new T.Vector3()
    const localA=[0,0,0],localB=[0,0,0]
    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t,extra={}){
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

        const hasSockets=Boolean(params.from||params.to)
        const tSample=extra.tScene??st.t
        let wFrom=null,wTo=null
        if(hasSockets){
          space.refresh()
          wFrom=resolvePoint(ctx,params.from,tSample,[0,1.4,-2.4])
          wTo=resolvePoint(ctx,params.to,tSample,[0,1.3,2.0])
          space.write(localA,wFrom)
          space.write(localB,wTo)
          vA.fromArray(localA)
          vB.fromArray(localB)
        }else{
          vA.set(0,0.24,0)
          vB.set(0,2.42,0)
        }

        vAxis.subVectors(vB,vA)
        const span=Math.max(0.35,vAxis.length())
        vAxis.divideScalar(span)
        const refUp=Math.abs(vAxis.dot(vUp))>0.92?vAlt:vUp
        vSide1.crossVectors(vAxis,refUp).normalize()
        vSide2.crossVectors(vAxis,vSide1).normalize()

        // Target corset center: around `to` when socket-bound, or middle of vertical loom
        const centerFrac=hasSockets?0.82:0.5
        vMid.lerpVectors(vA,vB,centerFrac)
        const cageHalf=hasSockets?Math.min(1.35,span*0.28):span*0.48
        const effRad=rad*cinch

        // Position the two spindle hoops around the corset ends
        const qAlign=new T.Quaternion().setFromUnitVectors(vUp,vAxis)
        upperRing.position.copy(vMid).addScaledVector(vAxis,cageHalf)
        upperRing.quaternion.copy(qAlign)
        upperRing.rotateY(st.t*1.4)
        upperRing.scale.set(effRad,1,effRad)
        upperRing.visible=st.env>0.01&&snapPhase<0.75

        lowerRing.position.copy(vMid).addScaledVector(vAxis,-cageHalf)
        lowerRing.quaternion.copy(qAlign)
        lowerRing.rotateY(-st.t*1.4)
        lowerRing.scale.set(effRad*(hasSockets?0.72:1),1,effRad*(hasSockets?0.72:1))
        lowerRing.visible=upperRing.visible

        // Build hyperboloid crossing threads & needles
        const twistAngle=2.15 // ~123 deg hyperboloid waist twist
        for(let i=0;i<stitchCount;i++){
          const th=threads[i]
          const baseAng=(i/stitchCount)*TAU+st.t*0.28
          const stitchStart=i*(0.24/stitchCount)
          const drawProg=smoothstep(stitchStart,stitchStart+0.18,p)
          th.mesh.visible=drawProg>0.01&&st.env>0.01

          if(hasSockets&&i%2===0){
            // Alternating threads anchor directly back to the caster's staff tip!
            vP0.copy(vA)
          }else{
            const a0=baseAng
            const r0=effRad*(hasSockets?0.72:1)
            vP0.copy(vMid).addScaledVector(vAxis,-cageHalf)
              .addScaledVector(vSide1,Math.cos(a0)*r0)
              .addScaledVector(vSide2,Math.sin(a0)*r0)
          }
          const a1=baseAng+twistAngle*(i%2===0?1:-1)
          vP1.copy(vMid).addScaledVector(vAxis,cageHalf)
            .addScaledVector(vSide1,Math.cos(a1)*effRad)
            .addScaledVector(vSide2,Math.sin(a1)*effRad)

          vDir.subVectors(vP1,vP0)
          const segLen=Math.max(0.05,vDir.length())
          vDir.divideScalar(segLen)
          vPerp.crossVectors(vDir,vAxis)
          if(vPerp.lengthSq()<1e-5)vPerp.copy(vSide1)
          else vPerp.normalize()

          const ribbonHalfW=(0.026+0.022*tension)*(1+0.9*Math.sin(snapPhase*Math.PI))
          const vibAmp=(0.085*tension+0.03*(1-drawProg))*Math.min(1.4,rad)
          const omega=st.t*26.0+th.phaseOffset

          for(let s=0;s<=steps;s++){
            const u=(s/steps)*drawProg
            const px=lerp(vP0.x,vP1.x,u)
            const py=lerp(vP0.y,vP1.y,u)
            const pz=lerp(vP0.z,vP1.z,u)
            // Standing acoustic wave sin(n*pi*u)*cos(omega*t)
            const wave=Math.sin(u*Math.PI*harmonics)*Math.cos(omega)*vibAmp
            const wx=px+vPerp.x*wave
            const wy=py+vPerp.y*wave
            const wz=pz+vPerp.z*wave
            // Binormal across ribbon width
            const bx=vSide2.x*ribbonHalfW,by=vSide2.y*ribbonHalfW,bz=vSide2.z*ribbonHalfW
            const fp=th.fromPts[s],tp=th.toPts[s]
            fp[0]=wx-bx;fp[1]=wy-by;fp[2]=wz-bz
            tp[0]=wx+bx;tp[1]=wy+by;tp[2]=wz+bz
          }
          writeRibbonPoints(th.rib,th.fromPts,th.toPts)

          // Needle rides the thread head during stitching, then hovers poised around the corset
          const headX=lerp(vP0.x,vP1.x,drawProg)
          const headY=lerp(vP0.y,vP1.y,drawProg)
          const headZ=lerp(vP0.z,vP1.z,drawProg)
          dummy.position.set(headX,headY,headZ)
          dummy.quaternion.setFromUnitVectors(vUp,vDir)
          const nScale=drawProg>0.01?st.env*(1-0.7*snapPhase):0
          dummy.scale.set(0.036*nScale,0.28*nScale,0.036*nScale)
          dummy.updateMatrix()
          needles.setMatrixAt(i,dummy.matrix)
        }
        needles.instanceMatrix.needsUpdate=true

        // Rosette snap flare at corset center (always write transform for deterministic reverse seek)
        rosette.visible=snapPhase>0.01&&st.env>0.01
        rosette.position.copy(vMid)
        rosette.rotation.set(0,st.t*1.8,snapPhase*1.2)
        const rs=rad*(0.55+1.75*Math.sqrt(snapPhase))
        rosette.scale.set(rs,rs,rs)

        // Golden string-dust motes
        for(let i=0;i<dustCount;i++){
          const d=dustSeeds[i]
          const th=threads[d.strand]
          const idx=Math.min(steps,Math.round(d.u*steps))
          const basePt=th.fromPts[idx]
          let dx=basePt[0],dy=basePt[1],dz=basePt[2]
          if(snapPhase>0){
            const burst=snapPhase*d.speed*rad*1.65
            dx=vMid.x+Math.cos(d.ang)*burst
            dy=vMid.y+(d.u-0.45)*burst*1.2-0.9*snapPhase*snapPhase
            dz=vMid.z+Math.sin(d.ang)*burst
          }else{
            const jitter=0.14*tension*Math.sin(st.t*11.0+i)
            dx+=Math.cos(d.ang)*jitter
            dy+=0.08*tension*Math.cos(st.t*9.0+i)
            dz+=Math.sin(d.ang)*jitter
          }
          const sc=d.size*st.env*(tension*0.85+Math.sin(snapPhase*Math.PI)*1.35)
          dummy.position.set(dx,dy,dz)
          dummy.rotation.set(st.t*3+i,d.ang,0)
          dummy.scale.setScalar(Math.max(0.0001,sc))
          dummy.updateMatrix()
          dustMesh.setMatrixAt(i,dummy.matrix)
        }
        dustMesh.instanceMatrix.needsUpdate=true

        // Reactive mist, dynamic light & snap post-processing
        const snapSpike=Math.exp(-Math.pow((p-snapAt)/0.045,2))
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
          const lp=toWorldArray(ctx.group,vLight,vMid.x,vMid.y,vMid.z)
          ctx.emitLight({
            color:lightHex,
            position:lp,
            intensity:(2.4+3.2*tension+8.5*snapSpike)*st.env,
            distance:Math.max(9,rad*5.5)
          })
        }
        if(snapSpike>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:snapSpike*0.14,bloomSpike:snapSpike*1.25,exposureBoost:1+snapSpike*0.22})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// ---------------------------------------------------------------------------
// 43. blk-chrono-astrolabe — Chronoshatter Astrolabe
// ---------------------------------------------------------------------------
defineBlock({
  ...blockMeta('blk-chrono-astrolabe'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rad=params.radius??1.95
    const freezeAt=clamp(params.freezeAt??0.26,0.12,0.45)
    const rewindAt=clamp(params.rewindAt??0.70,Math.max(freezeAt+0.12,0.50),0.88)
    const dispersion=params.dispersion??1.15
    const intensity=params.intensity??1.8
    const shardCount=Math.max(12,Math.round((params.shardCount??56)*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uDispersion:{value:dispersion},
      uStasis:{value:0},
      uRewind:{value:0},
      uHandAngle:{value:0}
    }
    uniforms.uIntensity.value=intensity

    const center=new T.Group()
    center.name='astrolabe-gimbal-root'
    center.position.y=1.42
    tracker.add(center)

    // Three concentric gimbal armillary bands with procedural vernier degree ticks
    const ringSeg=Math.max(28,Math.round(64*ctx.lodFactor))
    const armillaryMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        varying vec3 vNormV;
        void main(){
          vUv=uv;
          vNormV=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uStasis;
        varying vec2 vUv;
        varying vec3 vNormV;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float edgeRail=smoothstep(0.34,0.46,abs(vUv.y-0.5));
          float ticks60=smoothstep(0.84,0.98,cos(vUv.x*TAU*60.0))*smoothstep(0.38,0.12,abs(vUv.y-0.5));
          float ticks12=smoothstep(0.92,0.995,cos(vUv.x*TAU*12.0));
          float centerSlot=1.0-smoothstep(0.08,0.18,abs(vUv.y-0.5));
          float cutout=edgeRail*0.9+ticks60*0.75+ticks12*1.15+centerSlot*0.28;
          if(cutout<0.12)discard;
          float fres=pow(1.0-abs(vNormV.z),1.8);
          float lockGlow=1.0+0.55*uStasis*ticks12;
          vec3 baseCol=rampPalette(sat(0.28+cutout*0.55+fres*0.25),uShadow,uMid,uHigh);
          vec3 brassTint=vec3(1.0,0.80,0.42);
          vec3 col=mix(baseCol,brassTint*(0.75+0.45*fres),edgeRail*0.62);
          gl_FragColor=vec4(col*uIntensity*lockGlow*(0.88+0.42*fres),sat(cutout*uEnv*0.94));
        }
      `
    })

    const gimbals=[]
    const radii=[rad,rad*0.78,rad*0.58]
    const widths=[0.20,0.16,0.13]
    for(let i=0;i<3;i++){
      const geo=new T.CylinderGeometry(radii[i],radii[i],widths[i],ringSeg,1,true)
      const ring=tracker.mesh('astrolabe-ring-'+i,geo,armillaryMat,4,center)
      gimbals.push(ring)
    }

    // Clock dial & escapement hands inside the gimbal
    const dialGeo=new T.PlaneGeometry(rad*1.5,rad*1.5)
    const dialMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv=uv*2.0-1.0;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook,uHandAngle,uStasis;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float r=length(vUv);
          if(r>1.0)discard;
          float a=atan(vUv.y,vUv.x);
          float chapterRing=exp(-pow((r-0.84)*26.0,2.0))+0.65*exp(-pow((r-0.68)*32.0,2.0));
          float numerals=smoothstep(0.88,0.99,cos(a*12.0))*smoothstep(0.66,0.74,r)*smoothstep(0.88,0.80,r);
          // Minute & hour hands rotating by uHandAngle
          vec2 dMin=vec2(cos(uHandAngle),sin(uHandAngle));
          float projM=clamp(dot(vUv,dMin),0.0,0.80);
          float minHand=smoothstep(0.026,0.006,length(vUv-dMin*projM));
          vec2 dHr=vec2(cos(uHandAngle*0.25+0.8),sin(uHandAngle*0.25+0.8));
          float projH=clamp(dot(vUv,dHr),0.0,0.52);
          float hrHand=smoothstep(0.034,0.008,length(vUv-dHr*projH));
          float hub=exp(-r*16.0);
          float ink=chapterRing*0.75+numerals*1.1+(minHand+hrHand)*1.45+hub*1.6;
          float alpha=sat(ink*uEnv*(0.65+0.35*uStasis));
          if(alpha<0.012)discard;
          vec3 col=rampPalette(sat(0.35+ink*0.5),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.35,alpha);
        }
      `
    })
    const dial=tracker.mesh('astrolabe-clock-face',dialGeo,dialMat,5,center)

    // Prismatic time-dilation stasis dome
    const domeSeg=Math.max(18,Math.round(36*ctx.lodFactor))
    const domeGeo=new T.SphereGeometry(rad*1.04,domeSeg,Math.round(domeSeg*0.65))
    const domeMat=makeBlockMaterial(ctx,{
      uniforms,
      side:T.FrontSide,
      vertex:`
        varying vec3 vN;
        varying vec3 vV;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          vN=normalize(normalMatrix*normal);
          vV=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uDispersion,uStasis,uRewind;
        varying vec3 vN;
        varying vec3 vV;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv=sat(abs(dot(vN,vV)));
          float fres=pow(1.0-ndv,3.2);
          float ripple=0.5+0.5*sin((1.0-ndv)*18.0-uTime*3.0);
          vec3 spectrum=0.5+0.5*cos(TAU*(fres*1.35+uTime*0.08+vec3(0.0,0.33,0.67)));
          vec3 base=rampPalette(sat(fres*0.9+0.2),uShadow,uMid,uHigh);
          vec3 col=mix(base,spectrum*uHigh*1.35,sat(uDispersion*0.55));
          float shellAlpha=sat(fres*(0.11+0.34*uStasis+0.18*uRewind)*(0.75+0.25*ripple)*uEnv);
          if(shellAlpha<0.006)discard;
          gl_FragColor=vec4(col*uIntensity*(0.62+0.45*uStasis),shellAlpha);
        }
      `
    })
    const dome=tracker.mesh('astrolabe-stasis-dome',domeGeo,domeMat,3,center)

    // Prismatic glass shards suspended in warped virtual time tau(p)
    const shardGeo=createShardBase(ctx,2.35,4301)
    const shardMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        varying vec3 vN;
        varying vec3 vV;
        varying float vSeed;
        void main(){
          vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
          vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          vV=normalize(-mv.xyz);
          vSeed=instanceMatrix[3][0]*0.37+instanceMatrix[3][1]*0.71;
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook,uDispersion,uStasis;
        varying vec3 vN;
        varying vec3 vV;
        varying float vSeed;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv=sat(abs(dot(normalize(vN),normalize(vV))));
          float rim=pow(1.0-ndv,2.1);
          float facet=smoothstep(0.55,0.95,ndv);
          vec3 prism=0.5+0.5*cos(TAU*(ndv*1.4+vSeed+vec3(0.0,0.33,0.67)));
          vec3 glass=rampPalette(sat(0.3+rim*0.65+facet*0.35),uShadow,uMid,uHigh);
          vec3 col=mix(glass,prism*1.25,sat(uDispersion*0.48*rim))*(0.7+1.15*rim+0.75*facet);
          float alpha=sat((0.38+0.58*rim+0.25*uStasis)*uEnv);
          gl_FragColor=vec4(col*uIntensity,alpha);
        }
      `
    })
    const shards=new T.InstancedMesh(shardGeo,shardMat,shardCount)
    shards.name='astrolabe-chrono-shards'
    shards.frustumCulled=false
    shards.renderOrder=6
    tracker.trackGeo(shardGeo);tracker.trackMat(shardMat);center.add(shards)

    const rng=ctx.jumpRng(4302)
    const shardData=Array.from({length:shardCount},()=>{
      const theta=rng()*TAU,phi=Math.acos(2*rng()-1)
      const dir=[Math.sin(phi)*Math.cos(theta),Math.cos(phi)*0.78,Math.sin(phi)*Math.sin(theta)]
      return {
        dir,
        dist:rad*(0.46+0.68*rng()),
        spin:[rng()*5-2.5,rng()*5-2.5,rng()*5-2.5],
        baseRot:[rng()*TAU,rng()*TAU,rng()*TAU],
        scale:0.056+0.088*rng(),
        driftPhase:rng()*TAU
      }
    })

    // Central hourglass singularity core
    const coreGeo=new T.OctahedronGeometry(0.22,1)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec3 vN;
        void main(){
          vN=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook;
        varying vec3 vN;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float glow=0.55+0.45*abs(vN.z);
          vec3 col=rampPalette(0.88,uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*2.2*glow,sat(uEnv));
        }
      `
    })
    const coreMesh=tracker.mesh('astrolabe-core',coreGeo,coreMat,7,center)

    const dummy=new T.Object3D()
    const vLight=new T.Vector3()
    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        const p=st.p

        // Compute warped virtual clock tau in [0, 1]:
        // 0..freezeAt -> fast deceleration burst to 1.0
        // freezeAt..rewindAt -> frozen mid-air stasis with damped escapement shudder
        // rewindAt..1.0 -> accelerating temporal rewind back to 0.0
        let tau=0,stasis=0,rewind=0,handAngle=0
        if(p<freezeAt){
          const q=p/Math.max(1e-4,freezeAt)
          tau=1-Math.pow(1-q,2.8)
          handAngle=Math.floor(q*12)*TAU/12
        }else if(p<rewindAt){
          const hold=(p-freezeAt)/Math.max(1e-4,rewindAt-freezeAt)
          const shudder=Math.exp(-hold*11.0)*Math.sin(hold*38.0)*0.035
          tau=1.0+shudder
          stasis=1.0-0.15*hold
          handAngle=TAU+shudder*2.4
        }else{
          const rw=(p-rewindAt)/Math.max(1e-4,1-rewindAt)
          rewind=smoothstep(0,0.3,rw)
          tau=Math.max(0,1-Math.pow(rw,2.1))
          handAngle=TAU*(1-rw*2.5)
        }

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=p
        uniforms.uEnv.value=st.env
        uniforms.uStasis.value=stasis
        uniforms.uRewind.value=rewind
        uniforms.uHandAngle.value=handAngle
        uniforms.uDispersion.value=dispersion
        uniforms.uIntensity.value=intensity

        // Tri-axial gimbal lock & reverse spin
        gimbals[0].rotation.set(0.38+tau*1.15,tau*1.9,0.15)
        gimbals[1].rotation.set(-0.62,tau*-2.4,0.52+tau*1.3)
        gimbals[2].rotation.set(0.95-tau*1.7,0.35,-tau*2.8)
        dial.rotation.set(-0.28,0,0)
        dome.scale.setScalar(0.24+0.42*Math.min(1.08,tau))

        const freezeFlash=Math.exp(-Math.pow((p-freezeAt)/0.04,2))
        const implosionFlash=Math.exp(-Math.pow((p-0.94)/0.045,2))
        const corePulse=1+0.65*freezeFlash+1.1*implosionFlash+0.15*Math.sin(st.t*7)
        coreMesh.scale.setScalar(corePulse)
        coreMesh.rotation.set(st.t*1.5,handAngle,0)

        // Position all frozen/rewound prismatic shards analytically from tau
        for(let i=0;i<shardCount;i++){
          const s=shardData[i]
          const microFloat=stasis*0.022*Math.sin(st.t*2.4+s.driftPhase)
          const reach=s.dist*tau+microFloat
          dummy.position.set(
            s.dir[0]*reach,
            s.dir[1]*reach+microFloat*0.6,
            s.dir[2]*reach
          )
          dummy.rotation.set(
            s.baseRot[0]+s.spin[0]*tau,
            s.baseRot[1]+s.spin[1]*tau,
            s.baseRot[2]+s.spin[2]*tau
          )
          const sc=s.scale*smoothstep(0.02,0.16,tau)*st.env
          dummy.scale.set(sc*0.8,sc*1.65,sc*0.32)
          dummy.updateMatrix()
          shards.setMatrixAt(i,dummy.matrix)
        }
        shards.instanceMatrix.needsUpdate=true

        if(extra.mist){
          extra.mist.wave(ctx.group,rad*(0.4+0.75*tau),(0.4+0.6*Math.max(freezeFlash,implosionFlash))*st.env)
        }
        if(st.env>0.02){
          const lp=toWorldArray(ctx.group,vLight,0,1.42,0)
          ctx.emitLight({
            color:lightHex,
            position:lp,
            intensity:(2.5+2.0*stasis+7.5*Math.max(freezeFlash,implosionFlash))*st.env,
            distance:Math.max(10,rad*5.0)
          })
        }
        const postPeak=Math.max(freezeFlash*0.65,implosionFlash)
        if(postPeak>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:postPeak*0.12,bloomSpike:postPeak*1.15,exposureBoost:1+postPeak*0.18})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// ---------------------------------------------------------------------------
// 44. blk-mycelium-bloom — Mycelial Nocturne Bloom
// ---------------------------------------------------------------------------
function buildChaliceGeometry(T,lod){
  const prof=[]
  const segs=lod>=2?14:26
  // Slender stem flaring into a delicate ribbed parasol chalice cup
  const pts=[
    [0.022,0.0],[0.020,0.14],[0.018,0.28],[0.024,0.38],
    [0.065,0.44],[0.135,0.49],[0.205,0.53],[0.245,0.545],
    [0.215,0.555],[0.110,0.525],[0.030,0.48],[0.0,0.465]
  ]
  for(const [r,y] of pts)prof.push(new T.Vector2(r,y))
  const geo=new T.LatheGeometry(prof,segs)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const a=Math.atan2(z,x)
    const cupMask=smoothstep(0.36,0.54,y)
    // Gentle stem S-bend + scalloped bioluminescent gill rim
    const bend=0.035*Math.sin(y*4.5)
    const scallop=1+0.08*cupMask*Math.cos(a*7)
    pos.setXYZ(i,x*scallop+bend,y+0.012*cupMask*Math.sin(a*7),z*scallop)
  }
  geo.computeVertexNormals()
  return geo
}

defineBlock({
  ...blockMeta('blk-mycelium-bloom'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rad=params.radius??2.1
    const capCount=Math.max(3,Math.min(20,Math.round((params.capCount??9)*(ctx.lod>=2?0.6:1))))
    const sporeCount=Math.max(8,Math.round((params.sporeCount??36)*ctx.lodFactor))
    const pulseRate=params.pulseRate??1.25
    const clearCenter=clamp(params.clearCenter??0.0,0,Math.max(0,rad*0.7))
    const intensity=params.intensity??1.65
    const playback=ctx.loop===false?'once':'loop'

    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:rad},
      uClear:{value:clearCenter},
      uPulseRate:{value:pulseRate},
      uGrowth:{value:1}
    }
    uniforms.uIntensity.value=intensity

    // 1. Branching ground hyphae web disc
    const webSeg=Math.max(24,Math.round(56*ctx.lodFactor))
    const webGeo=new T.PlaneGeometry(rad*2.2,rad*2.2,1,1).rotateX(-Math.PI*0.5)
    webGeo.translate(0,0.018,0)
    const webMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vXZ;
        void main(){
          vXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uRadius,uClear,uPulseRate,uGrowth,uSeed;
        varying vec2 vXZ;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float r=length(vXZ);
          float maxR=uRadius*uGrowth;
          if(r>maxR||r<uClear*0.75)discard;
          float clearMask=uClear>0.001?smoothstep(uClear*0.75,uClear*1.15,r):1.0;
          float outerMask=smoothstep(maxR,maxR*0.68,r);
          float a=atan(vXZ.y,vXZ.x);
          float warp=fbm(vXZ*1.85+uSeed);
          // Multi-order branching dendritic hyphae filaments with deep forest contrast
          float branch1=pow(abs(cos(a*4.0+r*1.9+(warp-0.5)*3.4)),14.0);
          float branch2=pow(abs(cos(a*9.0-r*2.8+(warp-0.5)*5.0)),18.0)*smoothstep(0.12,0.55,r/max(0.2,uRadius));
          float fine=pow(abs(cos(a*18.0+warp*7.0)),22.0)*0.45;
          float hyphae=sat(branch1+branch2*0.85+fine);
          // Heartbeat bioluminescent nutrient pulse traveling outward along roots
          float beat=0.52+0.48*sin(r*4.2-uTime*uPulseRate*3.6);
          float softGlow=exp(-r*1.55)*0.10*(uClear>0.01?clearMask:1.0);
          float lum=(hyphae*(0.42+0.62*beat)+softGlow)*clearMask*outerMask;
          float alpha=sat(lum*uEnv*0.88);
          if(alpha<0.01)discard;
          vec3 col=rampPalette(sat(0.18+hyphae*0.48+beat*0.28),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*0.64,alpha);
        }
      `
    })
    tracker.mesh('mycelium-hyphae-web',webGeo,webMat,2)

    // 2. Sculpted 3D root tendrils hugging the earth
    const rootCount=ctx.lod>=2?4:7
    const rng=ctx.jumpRng(4401)
    const rootMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uPulseRate,uGrowth;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          if(vUv.x>uGrowth)discard;
          float tipFade=smoothstep(uGrowth,max(0.0,uGrowth-0.18),vUv.x);
          float pulse=0.5+0.5*sin(vUv.x*9.0-uTime*uPulseRate*3.8);
          vec3 col=rampPalette(sat(0.3+0.65*pulse),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*(0.8+0.9*pulse),sat(tipFade*uEnv*0.88));
        }
      `
    })
    const startR=Math.max(0.06,clearCenter*0.95)
    for(let i=0;i<rootCount;i++){
      const baseA=(i/rootCount)*TAU+rng()*0.35
      const pts=[]
      const segs=ctx.lod>=2?8:14
      for(let s=0;s<=segs;s++){
        const q=s/segs
        const rr=lerp(startR,rad*(0.78+0.2*rng()),q)
        const wig=baseA+0.28*Math.sin(q*5.2+i*1.7)
        const archY=0.014+0.032*Math.sin(q*Math.PI*2.0)*Math.max(0,1-q*0.6)
        pts.push(new T.Vector3(Math.cos(wig)*rr,archY,Math.sin(wig)*rr))
      }
      const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),segs*2,0.018,ctx.lod>=2?4:6,false)
      tracker.mesh('mycelium-root-'+i,tube,rootMat,3)
    }

    // 3. Translucent bioluminescent chalice mushrooms
    const chaliceGeo=buildChaliceGeometry(T,ctx.lod)
    const chaliceMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vLocal;
        void main(){
          vLocal=position;
          vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
          vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          vV=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uPulseRate;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vLocal;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv=sat(abs(dot(normalize(vN),normalize(vV))));
          float fres=pow(1.0-ndv,1.85);
          float capZone=smoothstep(0.32,0.54,vLocal.y);
          float a=atan(vLocal.z,vLocal.x);
          float gills=abs(cos(a*14.0))*capZone;
          float breath=0.74+0.26*sin(uTime*uPulseRate*3.2-vLocal.y*4.0);
          vec3 capCol=rampPalette(sat(0.24+capZone*0.38+fres*0.35),uShadow,uMid,uHigh);
          vec3 gillWarm=mix(uMid,vec3(1.0,0.78,0.36),0.65);
          vec3 col=mix(capCol,gillWarm,gills*0.58);
          float lum=(0.42+0.78*fres+0.42*gills)*breath;
          float alpha=sat((0.54+0.42*fres)*uEnv);
          gl_FragColor=vec4(col*uIntensity*lum,alpha);
        }
      `
    })
    const chalices=new T.InstancedMesh(chaliceGeo,chaliceMat,capCount)
    chalices.name='mycelium-chalices'
    chalices.frustumCulled=false
    chalices.renderOrder=5
    tracker.trackGeo(chaliceGeo);tracker.trackMat(chaliceMat);tracker.add(chalices)

    const minCapR=clearCenter>0.01?Math.max(clearCenter+0.12,rad*0.32):0.0
    const capSpecs=Array.from({length:capCount},(_,i)=>{
      const hero=i===0&&clearCenter<=0.01
      const ang=(i/Math.max(1,capCount-(clearCenter<=0.01?1:0)))*TAU+rng()*0.42
      const dist=hero?0.04:lerp(minCapR,rad*0.82,0.18+0.82*((i*0.618034)%1))
      return {
        x:Math.cos(ang)*dist,
        z:Math.sin(ang)*dist,
        yaw:rng()*TAU,
        tilt:(rng()-0.5)*0.22,
        scale:(hero?1.32:0.58+0.62*rng())*Math.min(1.35,0.55+rad*0.32),
        delay:hero?0.02:0.06+0.28*(dist/Math.max(0.2,rad)),
        phase:rng()*TAU
      }
    })

    // 4. Floating medusa-jellyfish spores with vertex-animated tendrils
    const sporeGeo=new T.SphereGeometry(0.055,ctx.lod>=2?7:12,ctx.lod>=2?6:10)
    const sPos=sporeGeo.attributes.position
    for(let i=0;i<sPos.count;i++){
      const x=sPos.getX(i),y=sPos.getY(i),z=sPos.getZ(i)
      // Flatten lower hemisphere into a medusa bell skirt
      sPos.setXYZ(i,x*(y<0?1.25:1.0),y<0?y*1.65:y*0.95,z*(y<0?1.25:1.0))
    }
    sporeGeo.computeVertexNormals()
    const sporeMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying float vBell;
        varying vec3 vN;
        varying vec3 vV;
        uniform float uTime,uPulseRate;
        void main(){
          vBell=smoothstep(-0.08,0.05,position.y);
          vec3 p=position;
          float swim=sin(uTime*uPulseRate*4.5+instanceMatrix[3][1]*5.0);
          p.xz*=1.0+0.22*(1.0-vBell)*swim;
          p.y+=0.015*vBell*swim;
          vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.0);
          vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          vV=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook;
        varying float vBell;
        varying vec3 vN;
        varying vec3 vV;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres=pow(1.0-sat(abs(dot(normalize(vN),normalize(vV)))),1.6);
          vec3 col=rampPalette(sat(0.45+0.45*vBell+0.25*fres),uShadow,uMid,uHigh);
          float alpha=sat((0.35+0.62*fres)*uEnv);
          gl_FragColor=vec4(col*uIntensity*(1.1+0.9*fres),alpha);
        }
      `
    })
    const spores=new T.InstancedMesh(sporeGeo,sporeMat,sporeCount)
    spores.name='mycelium-medusa-spores'
    spores.frustumCulled=false
    spores.renderOrder=6
    tracker.trackGeo(sporeGeo);tracker.trackMat(sporeMat);tracker.add(spores)

    const sporeSpecs=Array.from({length:sporeCount},(_,i)=>{
      const host=capSpecs[i%capSpecs.length]
      return {
        ox:host.x+(rng()-0.5)*0.24,
        oz:host.z+(rng()-0.5)*0.24,
        baseY:0.28*host.scale,
        rise:0.85+1.45*rng(),
        phase:rng(),
        swirlR:0.08+0.24*rng(),
        swirlHz:0.8+1.4*rng(),
        size:0.65+0.75*rng()
      }
    })

    const dummy=new T.Object3D()
    const vLight=new T.Vector3()
    const lightHex='#'+new T.Color(ctx.palette[1]).lerp(new T.Color(ctx.palette[2]),0.5).getHexString()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,playback)
        const growth=playback==='loop'?1:smoothstep(0,0.28,st.p)
        const breath=0.5+0.5*Math.sin(st.t*pulseRate*3.2)

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=st.p
        uniforms.uEnv.value=st.env
        uniforms.uRadius.value=rad
        uniforms.uClear.value=clearCenter
        uniforms.uPulseRate.value=pulseRate
        uniforms.uGrowth.value=growth
        uniforms.uIntensity.value=intensity

        // Update breathing bioluminescent chalices
        for(let i=0;i<capCount;i++){
          const c=capSpecs[i]
          const sprout=playback==='loop'?1:smoothstep(c.delay,c.delay+0.24,st.p)
          const localBreath=1+0.07*Math.sin(st.t*pulseRate*3.2+c.phase)
          const sc=c.scale*sprout*st.env
          dummy.position.set(c.x,0,c.z)
          dummy.rotation.set(c.tilt,c.yaw,0.05*Math.sin(st.t*1.4+c.phase))
          dummy.scale.set(sc*localBreath,Math.max(0.0001,sc*(2-localBreath)),sc*localBreath)
          dummy.updateMatrix()
          chalices.setMatrixAt(i,dummy.matrix)
        }
        chalices.instanceMatrix.needsUpdate=true

        // Sample ambient wind field for drifting medusa spores
        const field=ctx.fields([0,0.6,0])
        const wx=(extra.wx??field?.wind?.[0]??0)*0.16
        const wz=(extra.wz??field?.wind?.[1]??0)*0.16

        for(let i=0;i<sporeCount;i++){
          const sp=sporeSpecs[i]
          const cycle=(st.t*0.22*pulseRate+sp.phase)%1
          const lifeEnv=Math.sin(cycle*Math.PI)*growth*st.env
          const ang=cycle*TAU*sp.swirlHz+sp.phase*TAU
          const x=sp.ox+Math.cos(ang)*sp.swirlR+wx*cycle*sp.rise
          const y=sp.baseY+cycle*sp.rise
          const z=sp.oz+Math.sin(ang)*sp.swirlR+wz*cycle*sp.rise
          dummy.position.set(x,y,z)
          dummy.rotation.set(0.15*Math.sin(ang),ang,0.15*Math.cos(ang))
          const sc=Math.max(0.0001,sp.size*lifeEnv*Math.min(0.76,0.34+rad*0.16))
          dummy.scale.setScalar(sc)
          dummy.updateMatrix()
          spores.setMatrixAt(i,dummy.matrix)
        }
        spores.instanceMatrix.needsUpdate=true

        if(extra.mist){
          extra.mist.wave(ctx.group,rad*growth*0.95,(0.32+0.26*breath)*st.env)
        }
        if(st.env>0.02){
          const lp=toWorldArray(ctx.group,vLight,0,0.45,0)
          ctx.emitLight({
            color:lightHex,
            position:lp,
            intensity:(1.4+1.3*breath)*growth*st.env,
            distance:Math.max(6,rad*3.8)
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// ---------------------------------------------------------------------------
// 45. blk-ferro-crucible — Ferrofluid Crucible (Iron Sun)
// ---------------------------------------------------------------------------
defineBlock({
  ...blockMeta('blk-ferro-crucible'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const coreRadius=params.coreRadius??0.82
    const spikeGain=params.spikeGain??0.72
    const spikeFreq=params.spikeFreq??6.0
    const eruptAt=clamp(params.eruptAt??0.56,0.25,0.82)
    const sparkCount=Math.max(16,Math.round((params.sparkCount??72)*ctx.lodFactor))
    const intensity=params.intensity??2.0
    const coreY=1.42

    const uniforms={
      ...paletteUniforms(ctx),
      uCoreR:{value:coreRadius},
      uSpikeGain:{value:spikeGain},
      uSpikeFreq:{value:spikeFreq},
      uCharge:{value:0},
      uErupt:{value:0}
    }
    uniforms.uIntensity.value=intensity

    // 1. Levitating Rosensweig ferrofluid core with glossy black spikes & molten valleys
    const detail=ctx.lod===0?4:ctx.lod===1?3:2
    const coreGeo=new T.IcosahedronGeometry(1,detail)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      side:T.FrontSide,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        uniform float uTime,uCoreR,uSpikeGain,uSpikeFreq,uCharge,uErupt;
        varying float vSpike;
        varying vec3 vNormV;
        varying vec3 vViewDir;
        varying vec3 vDir;

        float ferroField(vec3 d,float t,float freq){
          float rot=t*1.15;
          float c=cos(rot),s=sin(rot);
          vec3 r=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);
          float f=freq*0.92;
          float g1=abs(cos(r.x*f)*cos(r.y*f)*cos(r.z*f));
          vec3 q=vec3(r.x*0.72+r.y*0.69,r.z*0.76-r.x*0.65,r.y*0.71-r.z*0.70);
          float g2=abs(cos(q.x*f+t*1.4)*cos(q.y*f-t*1.1)*cos(q.z*f+0.7));
          float raw=max(g1,g2*0.92);
          return pow(sat((raw-0.12)/0.88),2.15);
        }

        void main(){
          vec3 n=normalize(position);
          vDir=n;
          float spike=ferroField(n,uTime,uSpikeFreq);
          float amp=uSpikeGain*1.32*uCharge*(1.0-0.58*uErupt);
          // Finite-difference normal perturbation for liquid-metal specular highlights
          vec3 t1=normalize(abs(n.y)<0.9?cross(n,vec3(0.0,1.0,0.0)):cross(n,vec3(1.0,0.0,0.0)));
          vec3 t2=cross(n,t1);
          float eps=0.028;
          float s1=ferroField(normalize(n+t1*eps),uTime,uSpikeFreq);
          float s2=ferroField(normalize(n+t2*eps),uTime,uSpikeFreq);
          vec3 displacedN=normalize(n-((s1-spike)*t1+(s2-spike)*t2)*(amp*4.8));

          vSpike=spike;
          float radius=uCoreR*(1.0-0.22*uErupt)+amp*spike;
          vec3 p=n*radius;
          vec4 mv=modelViewMatrix*vec4(p,1.0);
          vNormV=normalize(normalMatrix*displacedN);
          vViewDir=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uCharge,uErupt;
        varying float vSpike;
        varying vec3 vNormV;
        varying vec3 vViewDir;
        varying vec3 vDir;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec3 N=normalize(vNormV);
          vec3 V=normalize(vViewDir);
          float ndv=sat(dot(N,V));
          float fres=pow(1.0-ndv,3.4);
          // Studio metallic reflection bands on glossy jet-black ferrofluid thorns
          vec3 R=reflect(-V,N);
          float specKey=pow(sat(dot(R,normalize(vec3(0.45,0.78,0.42)))),18.0)*0.85;
          float skyBand=pow(sat(0.5+0.5*R.y),4.0)*0.22;
          vec3 obsidian=vec3(0.012,0.014,0.022)+vec3(0.24,0.27,0.34)*(skyBand+specKey)+uMid*fres*0.28;

          // Incandescent molten iron strictly inside the narrow deep crevices between thorns
          float crevice=pow(smoothstep(0.14,0.0,vSpike),1.85);
          float vein=pow(sat(1.0-abs(fbm(vDir.xy*5.2+vec2(uTime*0.7,-uTime*0.5))*2.0-1.0)),7.0)*smoothstep(0.35,0.04,vSpike);
          float magmaHeat=sat((crevice*0.95+vein*0.7)*(0.55+0.75*uCharge+0.65*uErupt));
          vec3 magma=rampPalette(sat(0.38+magmaHeat*0.62),uShadow,uMid,uHigh)*uIntensity*(1.15+1.1*magmaHeat);

          vec3 col=mix(obsidian,magma,smoothstep(0.06,0.58,magmaHeat));
          if(isToon(uLook))col=floor(col*4.0+0.25)/4.0;
          gl_FragColor=vec4(col,sat(uEnv));
        }
      `
    })
    const coreMesh=tracker.mesh('ferro-core',coreGeo,coreMat,5)
    coreMesh.position.y=coreY

    // 2. Magnetic dipole induction flux rings
    const fluxGroup=new T.Group()
    fluxGroup.name='ferro-flux-cage'
    fluxGroup.position.y=coreY
    tracker.add(fluxGroup)
    const fluxMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uTime,uEnv,uIntensity,uLook,uCharge,uErupt;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float pulse=smoothstep(0.35,0.98,0.5+0.5*sin(vUv.x*TAU*3.0-uTime*9.0));
          float fade=(1.0-uErupt*0.85)*uCharge;
          float a=sat(pulse*fade*uEnv*0.72);
          if(a<0.01)discard;
          vec3 col=rampPalette(sat(0.45+0.5*pulse),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.4,a);
        }
      `
    })
    const fluxCount=ctx.lod>=2?2:4
    for(let i=0;i<fluxCount;i++){
      const torus=new T.TorusGeometry(coreRadius*1.48,0.016,6,ctx.lod>=2?28:48)
      const m=tracker.mesh('ferro-flux-'+i,torus,fluxMat,4,fluxGroup)
      m.rotation.y=(i/fluxCount)*Math.PI
      m.rotation.x=0.35*(i%2===0?1:-1)
    }

    // 3. Anvil scorch & molten ripple ring on the floor upon slag impact
    const anvilGeo=new T.RingGeometry(0.18,1,Math.max(20,Math.round(48*ctx.lodFactor)),4).rotateX(-Math.PI*0.5)
    anvilGeo.translate(0,0.025,0)
    const anvilMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vXZ;
        void main(){
          vXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook,uErupt,uSeed;
        varying vec2 vXZ;
        ${PALETTE_COLOR_FRAG}
        void main(){
          if(uErupt<0.01)discard;
          float r=length(vXZ);
          float front=0.25+0.72*sqrt(uErupt);
          float ring=exp(-pow((r-front)*9.5,2.0));
          float slag=fbm(vXZ*5.5+uSeed)*smoothstep(front+0.08,0.18,r)*(1.0-uErupt*0.55);
          float lum=ring*1.45+slag*0.85;
          float a=sat(lum*(1.0-0.6*uErupt)*uEnv);
          if(a<0.01)discard;
          vec3 col=rampPalette(sat(0.3+ring*0.65),uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*1.6,a);
        }
      `
    })
    const anvilRing=tracker.mesh('ferro-anvil-scorch',anvilGeo,anvilMat,3)

    // 4. Detaching hardened slag wedges & ricocheting ballistic forge sparks
    const wedgeCount=Math.max(8,Math.round(22*ctx.lodFactor))
    const wedgeGeo=createShardBase(ctx,2.5,4501)
    const wedgeMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        varying float vTip;
        void main(){
          vTip=sat(0.5+0.5*position.y);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook,uErupt;
        varying float vTip;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float cooling=sat(1.15-uErupt*0.75);
          vec3 hot=rampPalette(sat(0.35+vTip*0.65),uShadow,uMid,uHigh)*uIntensity*1.6;
          vec3 darkIron=uShadow*0.22;
          vec3 col=mix(darkIron,hot,sat(vTip*cooling));
          gl_FragColor=vec4(col,sat(uEnv));
        }
      `
    })
    const wedges=new T.InstancedMesh(wedgeGeo,wedgeMat,wedgeCount)
    wedges.name='ferro-slag-wedges'
    wedges.frustumCulled=false
    wedges.renderOrder=5
    tracker.trackGeo(wedgeGeo);tracker.trackMat(wedgeMat);tracker.add(wedges)

    const sparkGeo=new T.OctahedronGeometry(1,0)
    const sparkMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        void main(){
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow,uMid,uHigh;
        uniform float uEnv,uIntensity,uLook;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec3 col=rampPalette(0.86,uShadow,uMid,uHigh);
          gl_FragColor=vec4(col*uIntensity*2.1,sat(uEnv));
        }
      `
    })
    const sparks=new T.InstancedMesh(sparkGeo,sparkMat,sparkCount)
    sparks.name='ferro-forge-sparks'
    sparks.frustumCulled=false
    sparks.renderOrder=6
    tracker.trackGeo(sparkGeo);tracker.trackMat(sparkMat);tracker.add(sparks)

    const rng=ctx.jumpRng(4502)
    const wedgeData=Array.from({length:wedgeCount},(_,i)=>{
      const ang=(i/wedgeCount)*TAU+(rng()-0.5)*0.22
      const landR=coreRadius*(1.35+1.85*rng())
      return {ang,landR,tilt:0.35+0.35*rng(),size:0.065+0.055*rng()}
    })
    const sparkData=Array.from({length:sparkCount},()=>{
      const ang=rng()*TAU
      const speedR=2.2+4.8*rng()
      const vy0=-1.8-3.2*rng()
      return {
        vx:Math.cos(ang)*speedR,
        vz:Math.sin(ang)*speedR,
        vy0,
        ang,
        bounce:0.36+0.26*rng(),
        size:0.018+0.024*rng(),
        delay:rng()*0.09
      }
    })

    const dummy=new T.Object3D()
    const vDir=new T.Vector3(),vUp=new T.Vector3(0,1,0),vLight=new T.Vector3()
    const lightHex='#'+new T.Color(ctx.palette[1]).lerp(new T.Color(ctx.palette[2]),0.55).getHexString()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        const p=st.p
        const charge=smoothstep(0.02,eruptAt,p)
        const erupt=p<eruptAt?0:clamp((p-eruptAt)/Math.max(0.08,1-eruptAt),0,1)
        const blastFlash=Math.exp(-Math.pow((p-eruptAt)/0.045,2))

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=p
        uniforms.uEnv.value=st.env
        uniforms.uCoreR.value=coreRadius
        uniforms.uSpikeGain.value=spikeGain
        uniforms.uSpikeFreq.value=spikeFreq
        uniforms.uCharge.value=charge
        uniforms.uErupt.value=erupt
        uniforms.uIntensity.value=intensity

        const vibration=charge*(1-erupt)*0.028
        coreMesh.position.set(
          Math.sin(st.t*37)*vibration,
          coreY+0.08*Math.sin(st.t*2.6),
          Math.cos(st.t*41)*vibration
        )
        coreMesh.rotation.y=st.t*0.55
        fluxGroup.position.copy(coreMesh.position)
        fluxGroup.rotation.y=-st.t*1.9

        const ringScale=coreRadius*3.6
        anvilRing.visible=erupt>0.01&&st.env>0.01
        anvilRing.scale.set(ringScale,1,ringScale)

        // Slag wedges shoot from spike tips into the anvil floor ring and stick embedded
        wedges.visible=erupt>0.005&&st.env>0.01
        for(let i=0;i<wedgeCount;i++){
          const w=wedgeData[i]
          const flight=clamp(erupt*3.4,0,1)
          const startR=coreRadius+spikeGain*0.85
          const r=lerp(startR*0.7,w.landR,flight)
          const y=lerp(coreY+0.15,0.09,flight*flight)
          dummy.position.set(Math.cos(w.ang)*r,y,Math.sin(w.ang)*r)
          vDir.set(Math.cos(w.ang)*0.65,-0.75,Math.sin(w.ang)*0.65).normalize()
          dummy.quaternion.setFromUnitVectors(vUp,vDir)
          const sc=w.size*st.env*(1-0.45*smoothstep(0.65,1,erupt))
          dummy.scale.set(sc*0.65,sc*2.1,sc*0.65)
          dummy.updateMatrix()
          wedges.setMatrixAt(i,dummy.matrix)
        }
        wedges.instanceMatrix.needsUpdate=true

        // Ballistic forge sparks with analytical floor ricochet at y = 0.03
        sparks.visible=erupt>0.005&&st.env>0.01
        const postDur=Math.max(0.2,(1-eruptAt)*st.dur)
        for(let i=0;i<sparkCount;i++){
          const s=sparkData[i]
          const localE=Math.max(0,erupt-s.delay)
          const ts=localE*postDur
          const g=15.5
          const disc=s.vy0*s.vy0+2*g*(coreY-0.03)
          const tHit=(s.vy0+Math.sqrt(Math.max(0,disc)))/g
          let x,y,z,vx=s.vx,vy,vz=s.vz
          if(ts<=tHit){
            x=Math.cos(s.ang)*coreRadius*0.75+vx*ts
            z=Math.sin(s.ang)*coreRadius*0.75+vz*ts
            y=coreY+s.vy0*ts-0.5*g*ts*ts
            vy=s.vy0-g*ts
          }else{
            const tb=ts-tHit
            const vImpact=Math.abs(s.vy0-g*tHit)*s.bounce
            vx*=0.72;vz*=0.72
            x=Math.cos(s.ang)*coreRadius*0.75+s.vx*tHit+vx*tb
            z=Math.sin(s.ang)*coreRadius*0.75+s.vz*tHit+vz*tb
            const rawY=0.03+vImpact*tb-0.5*g*tb*tb
            if(rawY>=0.03){
              y=rawY
              vy=vImpact-g*tb
            }else{
              y=0.03
              vy=0
            }
          }
          vDir.set(vx,vy,vz)
          const spd=vDir.length()
          if(spd>1e-3)vDir.divideScalar(spd)
          else vDir.set(0,1,0)
          dummy.position.set(x,Math.max(0.02,y),z)
          dummy.quaternion.setFromUnitVectors(vUp,vDir)
          const fade=(localE>0?1:0)*(1-smoothstep(0.55,1.0,localE))*st.env
          const sc=Math.max(0.0001,s.size*fade)
          dummy.scale.set(sc*0.55,sc*(1.5+Math.min(5.5,spd*0.55)),sc*0.55)
          dummy.updateMatrix()
          sparks.setMatrixAt(i,dummy.matrix)
        }
        sparks.instanceMatrix.needsUpdate=true

        if(extra.mist){
          const waveR=erupt>0?coreRadius*(1.2+2.6*Math.sqrt(erupt)):coreRadius*1.25
          extra.mist.wave(ctx.group,waveR,(0.35+0.65*Math.max(charge*0.5,blastFlash))*st.env)
        }
        if(st.env>0.02){
          const lp=toWorldArray(ctx.group,vLight,0,erupt>0.2?0.65:coreY,0)
          ctx.emitLight({
            color:lightHex,
            position:lp,
            intensity:(2.2+2.8*charge+9.5*blastFlash)*st.env,
            distance:Math.max(10,coreRadius*11.0)
          })
        }
        if(blastFlash>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:blastFlash*0.15,bloomSpike:blastFlash*1.35,exposureBoost:1+blastFlash*0.24})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
