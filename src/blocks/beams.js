import {defineBlock} from '../core/blocks.js'
import {planeRotation} from './contactPlane.js'
import {contactField} from './contactField.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from './shared.js'

function toLocalVec(group,worldVec,out){
  out.copy(worldVec)
  if(group)group.worldToLocal(out)
  return out
}

const BEAM_DASH=`
  uniform float uLength, uDashed, uSoot;
  float dashMask(float t, float z){
    float p = fract(z * uLength * 1.65 - t * 9.0);
    return mix(1.0, smoothstep(0.,0.035,p)*(1.-smoothstep(0.69,0.75,p)), uDashed);
  }
`

function addSoot(ctx,tracker,holder,uniforms,segs){
  const count=Math.max(42,Math.round(320*ctx.lodFactor))
  const cloud=ctx.geo.instancedPlane({count,attributes:{aSeed:[ctx.geo.seededArray(count,4,ctx.jumpRng(583)),4]}})
  const smoke=makeBlockMaterial(ctx,{
    uniforms,blending:ctx.T.NormalBlending,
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
  })
  tracker.mesh('beam-cinders',cloud,smoke,3,holder)
  const rings=ctx.geo.instancedFrom(new ctx.T.TorusGeometry(1,0.036,5,segs),2,{aRing:[[0,1],1]})
  const shock=makeBlockMaterial(ctx,{
    uniforms,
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
      vertex:`
        uniform float uPhase, uRadius, uLength;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float charge = smoothstep(0.0, 0.14, uPhase);
          float pulse = 1.0 + 0.08 * sin(uv.y * 18.0 - uPhase * 32.0);
          float rad = uRadius * 0.42 * charge * pulse * (1.0 - smoothstep(0.84, 1.0, uPhase));
          ${ctx.pathMotion?'rad *= 0.46 + 0.36 * position.z;':''}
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
    tracker.mesh('beam-core',coreGeo,coreMat,4,holder)

    const sheathGeo=new T.CylinderGeometry(1,1,1,segs,ctx.bendPath?64:12,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const sheathMat=makeBlockMaterial(ctx,{
      uniforms,
      side:T.FrontSide,
      vertex:`
        uniform float uTime, uPhase, uRadius, uLength;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float fire = smoothstep(0.08, 0.22, uPhase) * (1.0 - smoothstep(0.8, 1.0, uPhase));
          float swell = 1.0 + 0.16 * sin(uv.y * 16.0 - uTime * 14.0);
          float rad = uRadius * 1.18 * swell * fire;
          ${ctx.pathMotion?'rad *= 0.54 + 0.32 * position.z;':''}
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
          ${ctx.pathMotion?'col = mix(uShadow, uMid, 0.4 + 0.48 * n) + uHigh * shockRing * 0.12; fade *= 0.57;':''}
          gl_FragColor = vec4(col * uIntensity, sat(band * (0.45 + 0.55 * rim + 0.35 * shockRing) * uEnv)*fade);
        }
      `
    })
    tracker.mesh('beam-sheath',sheathGeo,sheathMat,5,holder)
    if(params.sootSheath>0)addSoot(ctx,tracker,holder,uniforms,segs)

    const hCount=Math.max(0,Math.min(4,Math.round(params.helixCount*(1-params.dashed)*(ctx.lod>=3?0.5:1))))
    if(hCount>0){
      const hSteps=Math.max(24,Math.round((ctx.bendPath?128:64)*ctx.lodFactor))
      // Build the tube at its real length before normalizing the shader's
      // Z coordinate. Otherwise its cross-section stretches into a ribbon.
      const helixLength=ctx.pathMotion?params.length:1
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
        tracker.trackGeo(tg)
        const hMat=makeBlockMaterial(ctx,{
          uniforms,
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
        })
        tracker.mesh('beam-helix-'+h,tg,hMat,6,holder)
      }
    }

    // Richer muzzle rune ring & diffraction spikes
    const ringGeo=new T.PlaneGeometry(2,2)
    const muzzleMat=makeBlockMaterial(ctx,{
      uniforms,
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
    })
    tracker.mesh('beam-muzzle',ringGeo,muzzleMat,6,holder)

    const flareGeo=new T.PlaneGeometry(2,2)
    const flareMat=makeBlockMaterial(ctx,{
      uniforms,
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
      update(t,extra={}){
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

// 6. blk-beam-clash
defineBlock({
  ...blockMeta('blk-beam-clash'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(10,Math.round(24*ctx.lodFactor))
    const leftColorHex=params.leftColor||'#ff9828'
    const rightColorHex=params.rightColor||'#2cc6ff'
    const uniforms={
      ...paletteUniforms(ctx),
      uClashX:{value:0},
      uSpan:{value:params.span},
      uBeamR:{value:params.beamRadius},
      uSphereR:{value:params.sphereRadius},
      uLeftColor:{value:new T.Color(leftColorHex)},
      uRightColor:{value:new T.Color(rightColorHex)}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.position.set(0,1.2,0)
    tracker.add(holder)

    // Left beam (-span/2 -> clashX) & Right beam (+span/2 -> clashX) in holder local space (centered at Y=0)
    const cylGeo=new T.CylinderGeometry(1,1,1,segs,8,true).rotateZ(Math.PI*0.5)
    const beamMat=side=>makeBlockMaterial(ctx,{
      uniforms,side:T.FrontSide,blending:T.NormalBlending,
      vertex:`
        uniform float uTime, uPhase, uClashX, uSpan, uBeamR;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float startX = ${side<0?'-uSpan * 0.5':'uSpan * 0.5'};
          float len = abs(uClashX - startX);
          float midX = (startX + uClashX) * 0.5;
          float x = midX + position.x * len;
          // Grow both cylinders from the exact socket instead of an open rim.
          float nozzle = smoothstep(0.0, 0.24 * len, abs(x - startX));
          float r = uBeamR * nozzle * (1.0 + 0.16 * sin(uv.y * 16.0 - uTime * 14.0));
          vec3 p = vec3(x, position.y * r, position.z * r);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh, uLeftColor, uRightColor;
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vec2(vUv.x * 4.0, vUv.y * 10.0 - uTime * 11.0 * ${side<0?'1.0':'-1.0'}));
          float shock = pow(0.5 + 0.5 * sin(vUv.y * 20.0 - uTime * 22.0 * ${side<0?'1.0':'-1.0'}), 3.0);
          float core = exp(-pow(1.0 - sat(fres), 2.0) * 10.0);
          vec3 sideCol = ${side<0?'uLeftColor':'uRightColor'};
          vec3 hotCore = ${side<0?'vec3(1.0, 0.92, 0.66)':'mix(vec3(0.68, 0.92, 1.0), vec3(0.72, 0.56, 1.0), 0.38)'};
          vec3 col = mix(sideCol, hotCore, sat(pow(sat(fres), 4.0) * 0.8 + n * 0.08 + shock * 0.12)) + vec3(1.0, 0.98, 0.94) * core * 0.12;
          gl_FragColor = vec4(col * uIntensity, sat((0.42 + 0.48 * fres + 0.22 * shock) * uEnv));
        }
      `
    })
    tracker.mesh('clash-beam-left',cylGeo,beamMat(-1),4,holder)
    tracker.mesh('clash-beam-right',cylGeo,beamMat(1),4,holder)

    // Twisting dual outer helices around BOTH beams
    const helicesPerSide=ctx.lod>=3||params.sphereRadius<0.45?1:2
    const hSteps=Math.max(18,Math.round(48*ctx.lodFactor))
    const hRadSegs=Math.max(4,Math.round(6*ctx.lodFactor))
    for(const side of [-1,1]){
      for(let h=0;h<helicesPerSide;h++){
        const baseA=(h/helicesPerSide)*Math.PI*2+(side>0?Math.PI*0.5:0)
        const pts=[]
        for(let i=0;i<=hSteps;i++){
          const f=i/hSteps
          const a=baseA+f*Math.PI*5*side
          pts.push(new T.Vector3(f,Math.cos(a),Math.sin(a)))
        }
        const curve=new T.CatmullRomCurve3(pts)
        const hGeo=new T.TubeGeometry(curve,hSteps,0.03,hRadSegs,false)
        tracker.trackGeo(hGeo)
        const hMat=makeBlockMaterial(ctx,{
          uniforms,
          vertex:`
            uniform float uTime, uClashX, uSpan, uBeamR;
            varying vec2 vUv;
            void main(){
              vUv = uv;
              float startX = ${side<0?'-uSpan * 0.5':'uSpan * 0.5'};
              float along = clamp(position.x, 0.0, 1.0);
              float xPos = mix(startX, uClashX, along);
              float spin = uTime * 7.5 * ${side<0?'1.0':'-1.0'};
              float c = cos(spin), s = sin(spin);
              float r = uBeamR * 1.65 * smoothstep(0.0, 0.24, along);
              vec2 yz = vec2(position.y * c - position.z * s, position.y * s + position.z * c) * r;
              vec3 p = vec3(xPos, yz.x, yz.y);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragment:`
            uniform vec3 uLeftColor, uRightColor, uHigh;
            uniform float uTime, uEnv, uIntensity;
            varying vec2 vUv;
            void main(){
              float streak = smoothstep(0.15, 0.9, sin(vUv.x * 18.0 - uTime * 14.0) * 0.5 + 0.5);
              vec3 base = ${side<0?'uLeftColor':'uRightColor'};
              vec3 col = mix(base, vec3(1.0, 0.98, 0.95), streak * 0.65);
              gl_FragColor = vec4(col * uIntensity, sat((0.22 + 0.30 * streak) * uEnv));
            }
          `
        })
        tracker.mesh(`clash-helix-${side<0?'L':'R'}-${h}`,hGeo,hMat,5,holder)
      }
    }

    const reaction=contactField(ctx,tracker,holder,{left:uniforms.uLeftColor,right:uniforms.uRightColor})

    // Supernova flare rays at struggle point
    const novaGeo=new T.PlaneGeometry(2,2)
    const novaMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uClashX, uSphereR;
        varying vec2 vUv;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float climax = 1.0 + 1.45 * smoothstep(0.52, 0.84, uPhase);
          float r = uSphereR * 2.8 * climax;
          gl_Position = projectionMatrix * billboardMV(vec3(uClashX, 0.0, 0.0), position.xy * r);
        }
      `,
      fragment:`
        uniform vec3 uLeftColor, uRightColor, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity;
        varying vec2 vUv;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          float a = atan(d.y, d.x) + uTime * 1.8;
          float rays = pow(abs(cos(a * 6.0)), 12.0) * exp(-r * 2.2) + pow(abs(cos(a * 3.0 + 0.5)), 18.0) * exp(-r * 1.7);
          float core = exp(-r * r * 9.0);
          vec3 sideTint = mix(uLeftColor, uRightColor, smoothstep(-0.35, 0.35, d.x));
          vec3 col = mix(sideTint, vec3(1.0, 0.99, 0.95), sat(core * 0.85 + rays * 0.45));
          float climaxBoost = 0.19 + 0.47 * smoothstep(0.64, 0.9, uPhase);
          gl_FragColor = vec4(col * uIntensity * climaxBoost, sat((rays * 0.58 + core*0.68) * uEnv)*(1.-smoothstep(0.72,1.,r)));
        }
      `
    })
    tracker.mesh('clash-supernova',novaGeo,novaMat,7,holder)

    // Shockwave collision disc perpendicular to local X
    const discGeo=new T.PlaneGeometry(2,2).rotateY(Math.PI*0.5)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uClashX, uSphereR;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uSphereR * (1.9 + 1.6 * smoothstep(0.4, 0.9, uPhase));
          vec3 p = vec3(uClashX, 0.0, 0.0) + position * r;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          float a = atan(d.y, d.x) + uTime * 4.5;
          float ring = exp(-pow((r - 0.68) * 9.0, 2.0)) * (0.7 + 0.3 * sin(a * 10.0));
          float ray = pow(abs(cos(a * 6.0)), 6.0) * exp(-r * 2.2);
          vec3 col = rampPalette(sat(ring + ray * 0.5), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((ring + ray * 0.75) * uEnv));
        }
      `
    })
    tracker.mesh('clash-disc',discGeo,discMat,6,holder)

    const sparkCount=Math.max(8,Math.round(52*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(sparkCount,4,ctx.jumpRng(71))
    const spGeo=ctx.geo.instancedPlane({count:sparkCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uClashX, uSphereR;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        varying float vSide;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vSide = aSeed.w;
          float a = aSeed.x * 6.2831853;
          float life = fract(aSeed.y + uTime * (1.2 + aSeed.z));
          float r = uSphereR * (0.6 + life * 2.8);
          vec3 dir = vec3((aSeed.w - 0.5) * 0.9, cos(a), sin(a));
          vec3 p = vec3(uClashX, 0.0, 0.0) + dir * r;
          vFade = 1.0 - life;
          float sz = 0.05 + 0.06 * aSeed.z;
          gl_Position = projectionMatrix * streakMV(p, dir, position.xy, sz * 0.6, sz * 3.8);
        }
      `,
      fragment:`
        uniform vec3 uLeftColor, uRightColor, uHigh;
        uniform float uEnv, uIntensity;
        varying vec2 vUv;
        varying float vFade;
        varying float vSide;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.6);
          vec3 col = mix(mix(uLeftColor, uRightColor, step(0.5, vSide)), vec3(1.0, 0.99, 0.95), vFade * 0.65);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('clash-sparks',spGeo,spMat,7,holder)

    const clashLightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFromWorld=new T.Vector3(),vToWorld=new T.Vector3()
    const vFromLocal=new T.Vector3(),vToLocal=new T.Vector3(),vMidLocal=new T.Vector3(),vDir=new T.Vector3()
    const vClashWorld=new T.Vector3(),vX=new T.Vector3(1,0,0),quat=new T.Quaternion()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const lHex=params.leftColor||leftColorHex
        const rHex=params.rightColor||rightColorHex
        uniforms.uLeftColor.value.set(lHex)
        uniforms.uRightColor.value.set(rHex)

        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        let activeSpan=params.span
        if(fPt&&tPt){
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.set(tPt[0],tPt[1],tPt[2])
          toLocalVec(ctx.group,vFromWorld,vFromLocal)
          toLocalVec(ctx.group,vToWorld,vToLocal)
          vDir.subVectors(vToLocal,vFromLocal)
          activeSpan=Math.max(0.0001,vDir.length())
          vDir.divideScalar(activeSpan)
          vMidLocal.addVectors(vFromLocal,vToLocal).multiplyScalar(0.5)
          quat.setFromUnitVectors(vX,vDir)
          holder.position.copy(vMidLocal)
          holder.quaternion.copy(quat)
          uniforms.uSpan.value=activeSpan
        }else{
          holder.position.set(0,1.2,0)
          holder.quaternion.identity()
          uniforms.uSpan.value=params.span
          vFromWorld.set(-params.span*0.5,1.2,0)
          vToWorld.set(params.span*0.5,1.2,0)
        }

        const osc=Math.sin(st.p*Math.PI*6)*0.06
        const ratio=clamp(params.clashRatio+osc,0.05,0.95)
        const clashX=(ratio-0.5)*activeSpan
        uniforms.uClashX.value=clashX
        reaction(st.t,st.p,Math.min(activeSpan*.31,params.sphereRadius*1.12),st.env).position.x=clashX

        vClashWorld.lerpVectors(vFromWorld,vToWorld,ratio)
        const climax=smoothstep(0.55,0.78,st.p)*(1-smoothstep(0.84,1,st.p))
        const glow=smoothstep(0.05,0.2,st.p)*(1-smoothstep(0.86,1,st.p))*Math.min(1,params.sphereRadius**2)
        if(glow>0.01){
          ctx.emitLight({color:lHex,position:[vFromWorld.x,vFromWorld.y,vFromWorld.z],intensity:(3.2+2.4*climax)*glow,distance:10})
          ctx.emitLight({color:rHex,position:[vToWorld.x,vToWorld.y,vToWorld.z],intensity:(3.2+2.4*climax)*glow,distance:10})
          ctx.emitLight({color:clashLightHex,position:[vClashWorld.x,vClashWorld.y,vClashWorld.z],intensity:(5.0+6.0*climax)*glow,distance:13})
        }
        if(climax>0.01){
          ctx.emitPost({
            whiteout:params.whiteoutPeak*climax,
            bloomSpike:params.bloomPeak*climax,
            exposureBoost:1+0.55*climax
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 7. blk-arc-lightning
defineBlock({
  ...blockMeta('blk-arc-lightning'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(12,Math.round(36*ctx.lodFactor))
    const branches=Math.max(0,Math.round(params.branches*ctx.lodFactor))
    const totalBolts=1+branches
    const seeds=ctx.geo.seededArray(totalBolts,4,ctx.jumpRng(83))
    const boltGeo=ctx.geo.instancedPlane({width:1,height:1,segX,segY:1,count:totalBolts,attributes:{aSeed:[seeds,4]}})

    const uniforms={
      ...paletteUniforms(ctx),
      uFrom:{value:new T.Vector3(0,2.6,0)},
      uTo:{value:new T.Vector3(0,0.1,0)},
      uJagged:{value:params.jaggedness},
      uWidth:{value:params.width},
      uStep:{value:0}
    }
    uniforms.uIntensity.value=params.intensity

    const boltMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform vec3 uFrom, uTo;
        uniform float uJagged, uWidth, uStep, uSeed;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vBranch;
        void main(){
          vUv = uv;
          // Bolt index 0 is main trunk; others branch off mid-way
          float trunkFlag = step(0.15, aSeed.w);
          vBranch = trunkFlag;
          float u = position.x + 0.5;
          vec3 baseFrom = mix(uFrom, mix(uFrom, uTo, 0.2 + 0.5 * aSeed.x), trunkFlag);
          vec3 branchEnd = mix(uFrom, uTo, 0.55 + 0.45 * aSeed.y) + vec3((aSeed.z - 0.5) * 2.4, -0.3, (aSeed.w - 0.5) * 2.4);
          vec3 baseTo = mix(uTo, branchEnd, trunkFlag);
          vec3 axis = baseTo - baseFrom;
          float len = max(0.1, length(axis));
          vec3 dir = axis / len;
          vec3 side = normalize(cross(dir, abs(dir.y) > 0.92 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0)));
          vec3 up = cross(side, dir);
          float pin = sin(u * 3.14159265);
          float jx = (hash(vec2(floor(u * 14.0), uStep + aSeed.x * 31.0 + uSeed)) - 0.5) * 2.0;
          float jy = (hash(vec2(floor(u * 14.0) + 19.0, uStep + aSeed.y * 27.0 + uSeed)) - 0.5) * 2.0;
          float amp = uJagged * pin * (trunkFlag > 0.5 ? 0.65 : 1.0);
          vec3 center = mix(baseFrom, baseTo, u) + side * (jx * amp) + up * (jy * amp);
          float w = uWidth * 1.25 * (trunkFlag > 0.5 ? 0.6 : 1.0) * (1.0 - 0.35 * u * trunkFlag);
          vec4 mv = modelViewMatrix * vec4(center, 1.0);
          vec3 vDir = (modelViewMatrix * vec4(dir, 0.0)).xyz;
          vec2 n2 = length(vDir.xy) > 1e-4 ? normalize(vec2(-vDir.y, vDir.x)) : vec2(1.0, 0.0);
          mv.xy += n2 * (position.y * w);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying float vBranch;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float d = abs(vUv.y - 0.5) * 2.0;
          float core = exp(-d * d * 13.0);
          float corona = exp(-d * 2.35) * 0.85;
          float dim = mix(1.0, 0.72, vBranch);
          vec3 col = mix(rampPalette(sat(core + 0.3), uShadow, uMid, uHigh), vec3(1.0, 0.99, 1.0) * 1.5, sat(core * 0.88));
          gl_FragColor = vec4(col * uIntensity * dim, sat((core * 1.15 + corona) * dim * uEnv));
        }
      `
    })
    tracker.mesh('arc-bolts',boltGeo,boltMat,6)

    // Endpoint corona flare
    const flareGeo=new T.PlaneGeometry(2,2)
    const flareMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform vec3 uTo;
        uniform float uWidth;
        varying vec2 vUv;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float sz = uWidth * 5.2;
          gl_Position = projectionMatrix * billboardMV(uTo, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float g = exp(-r * r * 5.5);
          vec3 col = mix(rampPalette(g, uShadow, uMid, uHigh), vec3(1.0, 0.99, 1.0) * 1.4, g * 0.7);
          gl_FragColor = vec4(col * uIntensity, sat(g * uEnv));
        }
      `
    })
    tracker.mesh('arc-corona',flareGeo,flareMat,7)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFromWorld=new T.Vector3(),vToWorld=new T.Vector3(),vDir=new T.Vector3()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        uniforms.uStep.value=Math.floor(st.t*params.flickerHz)
        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        if(fPt&&tPt){
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.set(tPt[0],tPt[1],tPt[2])
        }else if(fPt&&!tPt){
          const yaw=(params.yaw??0)*DEG,pitch=(params.pitch??-25)*DEG
          vDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.copy(vFromWorld).addScaledVector(vDir,params.length)
        }else{
          vFromWorld.set(0,0.4+params.length*0.45,0)
          vToWorld.set(0,0.1,0)
        }
        toLocalVec(ctx.group,vFromWorld,uniforms.uFrom.value)
        toLocalVec(ctx.group,vToWorld,uniforms.uTo.value)
        const strobe=0.65+0.35*Math.sin(uniforms.uStep.value*13.7)
        if(st.env>0.02){
          ctx.emitLight({
            color:lightHex,
            position:[vToWorld.x,vToWorld.y+0.4,vToWorld.z],
            intensity:6.0*st.env*strobe,
            distance:10
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 8. blk-charge-orb
defineBlock({
  ...blockMeta('blk-charge-orb'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(10,Math.round(26*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uPower:{value:params.condensePower}
    }
    uniforms.uIntensity.value=params.intensity

    const coreGeo=new T.SphereGeometry(1,segs,Math.max(8,Math.round(segs*0.75)))
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uRadius, uPower;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float grow = pow(smoothstep(0.0, 0.88, uPhase), 1.12);
          float pulse = 1.0 + 0.08 * sin(uTime * 16.0);
          float rad = uRadius * (0.055 + 1.025 * grow) * pulse;
          vec3 p = position * rad + vec3(0.0, 1.3, 0.0);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float fres = 1.0 - ndv;
          float n = fbm(vUv * 5.0 + vec2(uTime * 2.5, -uTime * 1.9 + uSeed));
          vec3 col = rampPalette(sat(ndv * 0.75 + n * 0.3), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((0.55 + 0.45 * fres + ndv * 0.3) * uEnv));
        }
      `
    })
    tracker.mesh('charge-core',coreGeo,coreMat,5)

    // Spiraling intake filaments
    const filCount=Math.max(4,Math.round(params.filamentCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(filCount,4,ctx.jumpRng(97))
    const filGeo=ctx.geo.instancedPlane({count:filCount,attributes:{aSeed:[seeds,4]}})
    const filMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uRadius;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float life = fract(aSeed.x + uTime * (0.9 + 0.7 * aSeed.y));
          float r = mix(uRadius * 4.2, uRadius * 0.3, life);
          float a = aSeed.z * 6.2831853 + life * 4.5;
          float phi = (aSeed.w - 0.5) * 2.4;
          vec3 dir = vec3(cos(a) * cos(phi), sin(phi), sin(a) * cos(phi));
          vec3 p = vec3(0.0, 1.3, 0.0) + dir * r;
          vFade = sin(life * 3.14159265);
          float sz = (0.05 + 0.05 * aSeed.y) * uRadius;
          gl_Position = projectionMatrix * streakMV(p, -dir, position.xy, sz * 0.6, sz * 4.2);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying float vFade;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.6);
          vec3 col = rampPalette(vFade, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('charge-filaments',filGeo,filMat,6)

    // Triple concentric condensation rune rings
    const ringCount=Math.max(1,Math.min(4,params.ringCount|0))
    const ringGeo=new T.PlaneGeometry(2,2)
    for(let i=0;i<ringCount;i++){
      const rMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uRadius;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            float s = uRadius * (1.5 + ${i.toFixed(1)} * 0.65) * (.21 + .82*smoothstep(.02,.58,uPhase) - .32*smoothstep(.7,1.,uPhase));
            float a = uTime * ${(i%2===0?1.3:-1.6).toFixed(2)} + ${(i*0.9).toFixed(2)};
            float c = cos(a), si = sin(a);
            vec2 q = vec2(position.x * c - position.y * si, position.x * si + position.y * c) * s;
            vec3 p = vec3(q.x, 1.3 + q.y*.065 + uRadius*${(i*.36-.55).toFixed(2)}, q.y*.997);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uIntensity, uLook;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float a = atan(p.y, p.x);
            float band = exp(-pow((r - 0.78) * 18.0, 2.0)) + exp(-pow((r - 0.64) * 22.0, 2.0)) * 0.5;
            float glyphs = smoothstep(0.25, 0.9, cos(a * ${(8+i*4).toFixed(1)})) * exp(-pow((r - 0.71) * 16.0, 2.0));
            vec3 col = rampPalette(sat(band + glyphs * 0.4), uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * uIntensity, sat((band + glyphs) * uEnv));
          }
        `
      })
      tracker.mesh('charge-ring-'+i,ringGeo,rMat,4+i)
    }

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const charge=smoothstep(0.05,0.88,st.p)*(1-smoothstep(0.9,1,st.p))
        if(charge>0.01&&params.lightIntensity>0){
          ctx.emitLight({color:lightHex,position:[0,1.3,0],intensity:params.lightIntensity*charge,distance:8})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
