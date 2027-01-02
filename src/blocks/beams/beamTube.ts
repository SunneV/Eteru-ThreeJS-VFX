import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {planeRotation} from '../contactPlane.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,resolvePoint,smoothstep,timeState,toLocalVec
} from '../shared.js'

const BEAM_DASH=`
  uniform float uLength, uDashed, uSoot;
  float dashMask(float t, float z){
    float p = fract(z * uLength * 1.65 - t * 9.0);
    return mix(1.0, smoothstep(0.,0.035,p)*(1.-smoothstep(0.69,0.75,p)), uDashed);
  }
`

const smokeShader={
  vertex:`
    uniform float uTime,uPhase,uRadius,uLength;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying vec4 vSeed;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      vSeed = aSeed;
      float angle = aSeed.x * 6.2831853 + uTime * 2.5;
      float offset = fract(aSeed.y + uTime * 1.2);
      float z = uLength * smoothstep(0.08,0.24,uPhase) * offset;
      float ring = uRadius * (0.6 + aSeed.w);
      vec3 p = vec3(vec2(cos(angle),sin(angle))*ring,z);
      vec2 size = vec2(0.4+0.65*aSeed.z,0.18+0.25*aSeed.w) * uRadius;
      gl_Position = projectionMatrix * streakMV(p,vec3(0.,0.,1.),position.xy,size.y,size.x);
    }
  `,
  fragment:`
    uniform float uEnv,uSoot,uPhase;
    uniform vec3 uShadow;
    varying vec2 vUv;
    varying vec4 vSeed;
    void main(){
      vec2 p = vUv*2.-1.;
      float noise = fbm(p*3.+vSeed.xy*9.);
      float ash = 1.-smoothstep(0.2,0.94,length(p)+noise*0.36);
      vec3 col = mix(vec3(0.005,0.,0.),uShadow,noise);
      gl_FragColor = vec4(col,ash*uSoot*uEnv*smoothstep(0.08,0.2,uPhase));
    }
  `
}

const shockShader={
  vertex:`
    uniform float uPhase,uLength,uRadius;
    attribute float aRing;
    void main(){
      float front = uLength*smoothstep(0.08,0.24,uPhase);
      vec3 p = position * (1.45 + aRing*0.6)*uRadius;
      p.z += max(0.,front-uRadius*(0.6+1.65*aRing));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
    }
  `,
  fragment:`
    uniform vec3 uMid;
    uniform float uEnv,uPhase,uSoot;
    void main(){
      gl_FragColor=vec4(uMid+vec3(0.20,0.09,0.03),uSoot*uEnv*smoothstep(0.10,0.22,uPhase)*0.63);
    }
  `
}

const coreShader=(pathMotion)=>({
  vertex:`
    uniform float uPhase, uRadius, uLength;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float charge = smoothstep(0.0, 0.14, uPhase);
      float pulse = 1.0 + 0.08 * sin(uv.y * 18.0 - uPhase * 32.0);
      float rad = uRadius * 0.42 * charge * pulse * (1.0 - smoothstep(0.84, 1.0, uPhase));
      ${pathMotion?'rad *= 0.46 + 0.36 * position.z;':''}
      float reach = uLength * smoothstep(0.08, 0.24, uPhase);
      vec3 p = vec3(position.x * rad, position.y * rad, position.z * reach);
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uCoreGlow;
    ${BEAM_DASH}
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float fres = abs(dot(normalize(vNorm), normalize(vView)));
      float beam = pow(sat(fres), 0.72);
      float filament = exp(-pow(1.0 - sat(fres), 2.0) * 14.0) * uCoreGlow;
      float flow = fbm(vec2(vUv.x * 4.0, vUv.y * 12.0 - uTime * 11.0));
      vec3 col = mix(uMid, uHigh * 1.65 + vec3(0.3), sat(beam * 0.78 + flow * 0.22)) + vec3(1.0, 0.99, 0.96) * filament;
      col = mix(col, uMid + vec3(0.32,0.06,0.025)*filament, uSoot);
      gl_FragColor = vec4(col * uIntensity, sat((beam + filament * 0.65) * uEnv)*dashMask(uTime,vUv.y));
    }
  `
})

const sheathShader=(pathMotion)=>({
  vertex:`
    uniform float uTime, uPhase, uRadius, uLength;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float fire = smoothstep(0.08, 0.22, uPhase) * (1.0 - smoothstep(0.8, 1.0, uPhase));
      float swell = 1.0 + 0.16 * sin(uv.y * 16.0 - uTime * 14.0);
      float rad = uRadius * 1.18 * swell * fire;
      ${pathMotion?'rad *= 0.54 + 0.32 * position.z;':''}
      vec3 p = vec3(position.x * rad, position.y * rad, position.z * uLength * smoothstep(0.08, 0.24, uPhase));
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uSeed;
    ${BEAM_DASH}
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float rim = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
      float n = fbm(vec2(vUv.x * 5.0 + uTime * 1.4, vUv.y * 8.0 - uTime * 7.5 + uSeed));
      float shockRing = pow(0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 24.0), 3.0);
      float band = smoothstep(0.18, 0.9, n + (1.0 - rim) * 0.35 + shockRing * 0.45);
      vec3 col = rampPalette(1.0 - rim * 0.65 + n * 0.2 + shockRing * 0.35, uShadow, uMid, uHigh);
      col += uHigh * shockRing * 0.65;
      col = mix(col, uMid * (0.68-0.42*rim), uSoot);
      float fade = mix(1.,0.16,uDashed)*dashMask(uTime,vUv.y);
      ${pathMotion?'col = mix(uShadow, uMid, 0.4 + 0.48 * n) + uHigh * shockRing * 0.12; fade *= 0.57;':''}
      gl_FragColor = vec4(col * uIntensity, sat(band * (0.45 + 0.55 * rim + 0.35 * shockRing) * uEnv)*fade);
    }
  `
})

const helixShader={
  vertex:`
    uniform float uTime, uPhase, uLength;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float spin = uTime * 6.5;
      float c = cos(spin), s = sin(spin);
      float reach = uLength * smoothstep(0.08, 0.24, uPhase);
      vec3 p = vec3(position.x * c - position.y * s, position.x * s + position.y * c, position.z * reach);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uPhase, uEnv, uIntensity, uLook;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float streak = smoothstep(0.15, 0.85, sin(vUv.x * 16.0 - uTime * 12.0) * 0.5 + 0.5);
      float fire = smoothstep(0.12, 0.26, uPhase) * (1.0 - smoothstep(0.8, 0.98, uPhase));
      vec3 col = rampPalette(0.4 + 0.6 * streak, uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat((0.4 + 0.6 * streak) * fire * uEnv));
    }
  `
}

const muzzleShader={
  vertex:`
    uniform float uPhase, uRadius;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float r = uRadius * 3.8 * smoothstep(0.0, 0.16, uPhase);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * r, 0.05, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uCoreGlow;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      float a = atan(p.y, p.x) + uTime * 2.6;
      float ring = exp(-pow((r - 0.78) * 16.0, 2.0)) + exp(-pow((r - 0.52) * 18.0, 2.0)) * 0.85 + exp(-pow((r - 0.30) * 20.0, 2.0)) * 0.6;
      float ticks = smoothstep(0.3, 0.9, cos(a * 12.0)) * smoothstep(0.55, 0.85, r) * (1.0 - smoothstep(0.84, 0.96, r));
      float spikes = pow(abs(cos(a * 3.0)), 14.0) * exp(-r * 3.4);
      float core = exp(-r * r * 10.0) * (0.95 + 0.35 * uCoreGlow);
      vec3 col = rampPalette(sat(core + ticks * 0.5 + spikes * 0.4), uShadow, uMid, uHigh) + vec3(1.0, 0.98, 0.92) * core * 0.5;
      gl_FragColor = vec4(col * uIntensity, sat((ring + ticks + spikes + core) * uEnv));
    }
  `
}

const flareShader={
  vertex:`
    uniform float uPhase, uRadius, uLength;
    varying vec2 vUv;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float reach = uLength * smoothstep(0.08, 0.24, uPhase);
      float act = smoothstep(0.16, 0.28, uPhase) * (1.0 - smoothstep(0.84, 1.0, uPhase));
      float sz = uRadius * 4.2 * act;
      gl_Position = projectionMatrix * billboardMV(vec3(0.0, 0.0, reach), position.xy * sz);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uCoreGlow;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      float a = atan(p.y, p.x) - uTime * 3.2;
      float rays = pow(abs(cos(a * 4.0)), 10.0) * exp(-r * 2.6) + pow(abs(cos(a * 2.0 + 0.78)), 16.0) * exp(-r * 2.1);
      float halo = exp(-pow((r - 0.56) * 10.0, 2.0)) * 0.7;
      float core = exp(-r * r * 7.5) * (1.0 + 0.3 * uCoreGlow);
      vec3 col = rampPalette(sat(core + rays * 0.45 + halo * 0.3), uShadow, uMid, uHigh) + vec3(1.0, 0.98, 0.94) * core * 0.55;
      gl_FragColor = vec4(col * uIntensity, sat((core + rays + halo) * uEnv));
    }
  `
}

function addSoot(ctx,tracker,holder,uniforms,segs){
  const count=Math.max(42,Math.round(320*ctx.lodFactor))
  const cloud=ctx.geo.instancedPlane({count,attributes:{aSeed:[ctx.geo.seededArray(count,4,ctx.jumpRng(583)),4]}})
  const smoke=makeBlockMaterial(ctx,{
    uniforms,blending:ctx.T.NormalBlending,
    ...smokeShader
  })
  tracker.mesh('beam-cinders',cloud,smoke,3,holder)
  const rings=ctx.geo.instancedFromOwned(new ctx.T.TorusGeometry(1,0.036,5,segs),2,{aRing:[[0,1],1]})
  const shock=makeBlockMaterial(ctx,{
    uniforms,
    ...shockShader
  })
  tracker.mesh('beam-compression',rings,shock,6,holder)
}

// 5. blk-beam-tube
defineBlock({
  ...blockMeta('blk-beam-tube'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(10,Math.round(28*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uLength:{value:params.length},
      uDashed:{value:params.dashed},
      uSoot:{value:params.sootSheath},
      uCoreGlow:{value:params.coreGlow??1.4}
    }
    // A close, curved pass can put several sections on the same pixels.
    // Leave room for the helices and the warm edge of the outer sheath.
    uniforms.uIntensity.value=params.intensity*(ctx.pathMotion ? .42 : 1)

    const holder=new T.Group()
    tracker.add(holder)

    // Unit cylinder along +Z [0..1]
    const coreGeo=new T.CylinderGeometry(1,1,1,segs,ctx.bendPath?64:1,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      side:T.FrontSide,
      ...coreShader(ctx.pathMotion)
    })
    tracker.mesh('beam-core',coreGeo,coreMat,4,holder)

    const sheathGeo=new T.CylinderGeometry(1,1,1,segs,ctx.bendPath?64:12,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const sheathMat=makeBlockMaterial(ctx,{
      uniforms,
      side:T.FrontSide,
      ...sheathShader(ctx.pathMotion)
    })
    tracker.mesh('beam-sheath',sheathGeo,sheathMat,5,holder)
    if(params.sootSheath>0)addSoot(ctx,tracker,holder,uniforms,segs)

    const hCount=Math.max(0,Math.min(4,Math.round(params.helixCount*(1-params.dashed)*(ctx.lod>=3?0.5:1))))
    if(hCount>0){
      const hSteps=Math.max(24,Math.round((ctx.bendPath?128:64)*ctx.lodFactor))
      // Build the tube at its real length before normalizing the shader's
      // Z coordinate. Otherwise its cross-section stretches into a ribbon.
      const helixLength=ctx.pathMotion?params.length:1
      const hMat=makeBlockMaterial(ctx,{
        uniforms,
        ...helixShader
      })
      for(let h=0;h<hCount;h++){
        const baseA=(h/hCount)*Math.PI*2
        const pts=[]
        for(let i=0;i<=hSteps;i++){
          const f=i/hSteps
          const a=baseA+f*Math.PI*6
          const r=params.radius*(ctx.pathMotion?1.12:1.4)
          pts.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,f*helixLength))
        }
        const curve=new T.CatmullRomCurve3(pts)
        const tg=new T.TubeGeometry(curve,hSteps,params.radius*0.11,Math.max(4,Math.round(6*ctx.lodFactor)),false)
        if(ctx.pathMotion)tg.scale(1,1,1/helixLength)
        tracker.mesh('beam-helix-'+h,tg,hMat,6,holder)
      }
    }

    // Richer muzzle rune ring & diffraction spikes
    const ringGeo=new T.PlaneGeometry(2,2)
    const muzzleMat=makeBlockMaterial(ctx,{
      uniforms,
      ...muzzleShader
    })
    tracker.mesh('beam-muzzle',ringGeo,muzzleMat,6,holder)

    const flareGeo=new T.PlaneGeometry(2,2)
    const flareMat=makeBlockMaterial(ctx,{
      uniforms,
      ...flareShader
    })
    tracker.mesh('beam-impact-flare',flareGeo,flareMat,7,holder)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFromWorld=new T.Vector3(),vToWorld=new T.Vector3()
    const vFromLocal=new T.Vector3(),vToLocal=new T.Vector3(),vDir=new T.Vector3(),vZ=new T.Vector3(0,0,1)
    const quat=new T.Quaternion()
    const reflected=new T.Group()
    const normal=new T.Vector3(0,0,1).applyQuaternion(planeRotation(T,params.normalYaw,params.normalPitch))
    const reflectedEnd=new T.Vector3()
    if(params.reflectLength>0){
      tracker.add(reflected)
      // Share the two beam materials. Scaling along local Z controls the reflected front.
      tracker.mesh('beam-reflection-core',coreGeo,coreMat,4,reflected)
      tracker.mesh('beam-reflection-sheath',sheathGeo,sheathMat,5,reflected)
    }

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        uniforms.uCoreGlow.value=(params.coreGlow??1.4)*(ctx.pathMotion ? .5 : 1)
        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        if(ctx.pathMotion&&!fPt&&!tPt){
          // In a moving layer the emitter tip is the pivot. World-space
          // socket resolution would undo the parent path transform.
          const reach=params.length*smoothstep(.08,.24,st.p)
          holder.position.set(0,0,-reach)
          holder.quaternion.identity()
          uniforms.uLength.value=params.length
          reflected.visible=false
          ctx.group.getWorldPosition(vToWorld)
          ctx.emitLight({color:lightHex,position:vToWorld.toArray(),intensity:st.env*params.radius*4,distance:5})
          return
        }
        if(fPt&&tPt){
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.set(tPt[0],tPt[1],tPt[2])
        }else if(fPt&&!tPt){
          const yaw=params.yaw*DEG,pitch=params.pitch*DEG
          vDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.copy(vFromWorld).addScaledVector(vDir,params.length)
        }else{
          const yaw=params.yaw*DEG,pitch=params.pitch*DEG
          vDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
          vFromWorld.set(0,1.25,0).addScaledVector(vDir,-params.length*0.45)
          vToWorld.copy(vFromWorld).addScaledVector(vDir,params.length)
        }
        toLocalVec(ctx.group,vFromWorld,vFromLocal)
        toLocalVec(ctx.group,vToWorld,vToLocal)
        vDir.subVectors(vToLocal,vFromLocal)
        const len=Math.max(0.0001,vDir.length())
        vDir.divideScalar(len)
        quat.setFromUnitVectors(vZ,vDir)
        holder.position.copy(vFromLocal)
        holder.quaternion.copy(quat)
        uniforms.uLength.value=len

        if(params.reflectLength>0){
          const progress=smoothstep(0.24,0.36,st.p)
          reflected.visible=progress>0
          reflectedEnd.subVectors(vToWorld,vFromWorld).normalize().reflect(normal)
          reflectedEnd.multiplyScalar(params.reflectLength).add(vToWorld)
          extra.mist?.trail(vToWorld,reflectedEnd,.39+params.radius,.75*st.env*progress,0,progress)
          toLocalVec(ctx.group,reflectedEnd,vDir).sub(vToLocal)
          reflected.position.copy(vToLocal)
          reflected.scale.z=progress*vDir.length()/len
          reflected.quaternion.setFromUnitVectors(vZ,vDir.normalize())
        }

        const glow=smoothstep(0.05,0.22,st.p)*(1-smoothstep(0.84,1,st.p))
        if(glow>0.01){
          const front=smoothstep(0.08,0.24,st.p)
          vDir.lerpVectors(vFromWorld,vToWorld,front)
          extra.mist?.trail(vFromWorld,vDir,.43+params.radius,.84*glow*front)
          const power=Math.min(5.5,params.radius*params.radius*62)*glow
          ctx.emitLight({color:lightHex,position:[vDir.x,vDir.y,vDir.z],intensity:power,distance:10})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
