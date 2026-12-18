import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from './shared.js'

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
      uLength:{value:params.length}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    tracker.add(holder)

    // Unit cylinder along +Z [0..1]
    const coreGeo=new T.CylinderGeometry(1,1,1,segs,1,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius, uLength;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float charge = smoothstep(0.0, 0.14, uPhase);
          float pulse = 1.0 + 0.08 * sin(uv.y * 18.0 - uPhase * 32.0);
          float rad = uRadius * 0.42 * charge * pulse * (1.0 - smoothstep(0.84, 1.0, uPhase));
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
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = abs(dot(normalize(vNorm), normalize(vView)));
          float beam = pow(sat(fres), 0.75);
          float flow = fbm(vec2(vUv.x * 4.0, vUv.y * 10.0 - uTime * 9.0));
          vec3 col = mix(uMid, uHigh * 1.6 + vec3(0.25), sat(beam * 0.8 + flow * 0.2));
          gl_FragColor = vec4(col * uIntensity, sat(beam * uEnv));
        }
      `
    })
    tracker.mesh('beam-core',coreGeo,coreMat,4,holder)

    const sheathGeo=new T.CylinderGeometry(1,1,1,segs,8,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const sheathMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uRadius, uLength;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float fire = smoothstep(0.08, 0.22, uPhase) * (1.0 - smoothstep(0.8, 1.0, uPhase));
          float swell = 1.0 + 0.16 * sin(uv.y * 14.0 - uTime * 11.0);
          float rad = uRadius * 1.15 * swell * fire;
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
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float rim = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vec2(vUv.x * 5.0 + uTime * 1.4, vUv.y * 8.0 - uTime * 7.5 + uSeed));
          float band = smoothstep(0.2, 0.9, n + (1.0 - rim) * 0.35);
          vec3 col = rampPalette(1.0 - rim * 0.7 + n * 0.2, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(band * (0.45 + 0.55 * rim) * uEnv));
        }
      `
    })
    tracker.mesh('beam-sheath',sheathGeo,sheathMat,5,holder)

    const hCount=Math.max(0,Math.min(4,Math.round(params.helixCount*(ctx.lod>=3?0.5:1))))
    if(hCount>0){
      const hSteps=Math.max(24,Math.round(64*ctx.lodFactor))
      const pos=[],uv=[]
      for(let h=0;h<hCount;h++){
        const baseA=(h/hCount)*Math.PI*2
        const pts=[]
        for(let i=0;i<=hSteps;i++){
          const f=i/hSteps
          const a=baseA+f*Math.PI*6
          pts.push(new T.Vector3(Math.cos(a)*params.radius*1.4,Math.sin(a)*params.radius*1.4,f))
        }
        const curve=new T.CatmullRomCurve3(pts)
        const tg=new T.TubeGeometry(curve,hSteps,params.radius*0.11,Math.max(4,Math.round(6*ctx.lodFactor)),false)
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
      void pos;void uv
    }

    // Muzzle rune ring & target impact flare
    const ringGeo=new T.PlaneGeometry(2,2)
    const muzzleMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * 3.2 * smoothstep(0.0, 0.16, uPhase);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * r, 0.05, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float a = atan(p.y, p.x) + uTime * 2.2;
          float ring = exp(-pow((r - 0.72) * 14.0, 2.0)) + exp(-pow((r - 0.45) * 16.0, 2.0)) * 0.8;
          float ticks = smoothstep(0.3, 0.9, cos(a * 12.0)) * smoothstep(0.55, 0.85, r) * (1.0 - smoothstep(0.82, 0.95, r));
          float core = exp(-r * r * 9.0) * 0.85;
          vec3 col = rampPalette(sat(core + ticks * 0.5), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((ring + ticks + core) * uEnv));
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
          float act = smoothstep(0.18, 0.28, uPhase) * (1.0 - smoothstep(0.84, 1.0, uPhase));
          float sz = uRadius * 3.4 * act;
          gl_Position = projectionMatrix * billboardMV(vec3(0.0, 0.0, reach), position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float a = atan(p.y, p.x) - uTime * 3.0;
          float rays = pow(abs(cos(a * 4.0)), 10.0) * exp(-r * 3.2);
          float core = exp(-r * r * 8.0);
          vec3 col = rampPalette(sat(core + rays * 0.4), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((core + rays) * uEnv));
        }
      `
    })
    tracker.mesh('beam-impact-flare',flareGeo,flareMat,7,holder)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFrom=new T.Vector3(),vTo=new T.Vector3(),vDir=new T.Vector3(),vZ=new T.Vector3(0,0,1)
    const quat=new T.Quaternion()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        if(fPt&&tPt){
          vFrom.set(fPt[0],fPt[1],fPt[2])
          vTo.set(tPt[0],tPt[1],tPt[2])
          vDir.subVectors(vTo,vFrom)
          const len=Math.max(0.25,vDir.length())
          vDir.divideScalar(len)
          quat.setFromUnitVectors(vZ,vDir)
          holder.position.copy(vFrom)
          holder.quaternion.copy(quat)
          uniforms.uLength.value=len
        }else{
          const yaw=params.yaw*DEG,pitch=params.pitch*DEG
          vDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
          vFrom.set(0,1.25,0).addScaledVector(vDir,-params.length*0.45)
          vTo.copy(vFrom).addScaledVector(vDir,params.length)
          quat.setFromUnitVectors(vZ,vDir)
          holder.position.copy(vFrom)
          holder.quaternion.copy(quat)
          uniforms.uLength.value=params.length
        }
        const glow=smoothstep(0.05,0.22,st.p)*(1-smoothstep(0.84,1,st.p))
        if(glow>0.01){
          ctx.emitLight({color:lightHex,position:[vTo.x,vTo.y,vTo.z],intensity:5.5*glow,distance:10})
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
    const uniforms={
      ...paletteUniforms(ctx),
      uClashX:{value:0},
      uSpan:{value:params.span},
      uBeamR:{value:params.beamRadius},
      uSphereR:{value:params.sphereRadius}
    }
    uniforms.uIntensity.value=params.intensity

    // Left beam (-span/2 -> clashX) & Right beam (+span/2 -> clashX)
    const cylGeo=new T.CylinderGeometry(1,1,1,segs,1,true).rotateZ(Math.PI*0.5)
    const beamMat=side=>makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uClashX, uSpan, uBeamR;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float startX = ${side<0?'-uSpan * 0.5':'uSpan * 0.5'};
          float len = max(0.2, abs(uClashX - startX));
          float midX = (startX + uClashX) * 0.5;
          float r = uBeamR * (1.0 + 0.14 * sin(uv.y * 14.0 - uTime * 10.0));
          vec3 p = vec3(midX + position.x * len, 1.2 + position.y * r, position.z * r);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vec2(vUv.x * 4.0, vUv.y * 8.0 - uTime * 9.0 * ${side<0?'1.0':'-1.0'}));
          vec3 base = ${side<0?'uMid':'uShadow'};
          vec3 col = mix(base, uHigh * 1.4, pow(sat(fres), 1.4) + n * 0.2);
          gl_FragColor = vec4(col * uIntensity, sat((0.45 + 0.55 * fres) * uEnv));
        }
      `
    })
    tracker.mesh('clash-beam-left',cylGeo,beamMat(-1),4)
    tracker.mesh('clash-beam-right',cylGeo,beamMat(1),4)

    const spSegs=Math.max(12,Math.round(28*ctx.lodFactor))
    const sphereGeo=new T.SphereGeometry(1,spSegs,Math.max(8,Math.round(spSegs*0.75)))
    const sphereMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uClashX, uSphereR;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float climax = 1.0 + 0.55 * smoothstep(0.65, 0.85, uPhase);
          float pulse = 1.0 + 0.1 * sin(uTime * 22.0 + position.y * 6.0);
          vec3 p = position * uSphereR * climax * pulse + vec3(uClashX, 1.2, 0.0);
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
          float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vUv * 6.0 + vec2(uTime * 3.0, -uTime * 2.4 + uSeed));
          vec3 col = rampPalette(sat(n * 0.65 + (1.0 - fres) * 0.6), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity * 1.3, sat((0.55 + 0.45 * fres + n * 0.2) * uEnv));
        }
      `
    })
    tracker.mesh('clash-sphere',sphereGeo,sphereMat,5)

    // Shockwave collision disc perpendicular to X
    const discGeo=new T.PlaneGeometry(2,2).rotateY(Math.PI*0.5)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uClashX, uSphereR;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uSphereR * (1.8 + 1.4 * smoothstep(0.4, 0.9, uPhase));
          vec3 p = vec3(uClashX, 1.2, 0.0) + position * r;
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
          float a = atan(d.y, d.x) + uTime * 4.0;
          float ring = exp(-pow((r - 0.68) * 9.0, 2.0)) * (0.7 + 0.3 * sin(a * 10.0));
          float ray = pow(abs(cos(a * 6.0)), 6.0) * exp(-r * 2.4);
          vec3 col = rampPalette(sat(ring + ray * 0.5), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((ring + ray * 0.7) * uEnv));
        }
      `
    })
    tracker.mesh('clash-disc',discGeo,discMat,6)

    const sparkCount=Math.max(8,Math.round(44*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(sparkCount,4,ctx.jumpRng(71))
    const spGeo=ctx.geo.instancedPlane({count:sparkCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uClashX, uSphereR;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float a = aSeed.x * 6.2831853;
          float life = fract(aSeed.y + uTime * (1.2 + aSeed.z));
          float r = uSphereR * (0.6 + life * 2.6);
          vec3 dir = vec3((aSeed.w - 0.5) * 0.8, cos(a), sin(a));
          vec3 p = vec3(uClashX, 1.2, 0.0) + dir * r;
          vFade = 1.0 - life;
          float sz = 0.05 + 0.06 * aSeed.z;
          gl_Position = projectionMatrix * streakMV(p, dir, position.xy, sz * 0.6, sz * 3.5);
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
    tracker.mesh('clash-sparks',spGeo,spMat,7)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const osc=Math.sin(st.p*Math.PI*6)*0.06
        const ratio=clamp(params.clashRatio+osc,0.05,0.95)
        const clashX=(ratio-0.5)*params.span
        uniforms.uClashX.value=clashX

        const climax=smoothstep(0.55,0.78,st.p)*(1-smoothstep(0.84,1,st.p))
        const glow=smoothstep(0.05,0.2,st.p)*(1-smoothstep(0.86,1,st.p))
        ctx.emitLight({color:lightHex,position:[clashX,1.2,0],intensity:(4.5+5*climax)*glow,distance:12})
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
          float isMain = aSeed.x < 0.01 && aSeed.y < 0.5 ? 0.0 : 1.0;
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
          float w = uWidth * (trunkFlag > 0.5 ? 0.55 : 1.0) * (1.0 - 0.35 * u * trunkFlag);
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
          float core = exp(-d * d * 12.0);
          float corona = exp(-d * 3.2) * 0.65;
          float dim = mix(1.0, 0.65, vBranch);
          vec3 col = rampPalette(sat(core + 0.25), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity * dim, sat((core + corona) * dim * uEnv));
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
          float sz = uWidth * 4.5;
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
          float g = exp(-r * r * 6.0);
          vec3 col = rampPalette(g, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(g * uEnv));
        }
      `
    })
    tracker.mesh('arc-corona',flareGeo,flareMat,7)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        uniforms.uStep.value=Math.floor(st.t*params.flickerHz)
        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        if(fPt&&tPt){
          uniforms.uFrom.value.set(fPt[0],fPt[1],fPt[2])
          uniforms.uTo.value.set(tPt[0],tPt[1],tPt[2])
        }else{
          uniforms.uFrom.value.set(0,0.4+params.length*0.45,0)
          uniforms.uTo.value.set(0,0.1,0)
        }
        const strobe=0.65+0.35*Math.sin(uniforms.uStep.value*13.7)
        if(st.env>0.02){
          ctx.emitLight({
            color:lightHex,
            position:[uniforms.uTo.value.x,uniforms.uTo.value.y+0.4,uniforms.uTo.value.z],
            intensity:5.0*st.env*strobe,
            distance:9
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
          float grow = pow(smoothstep(0.0, 0.88, uPhase), 0.7);
          float pulse = 1.0 + 0.08 * sin(uTime * 16.0);
          float rad = uRadius * (0.25 + 0.9 * grow) * pulse;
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
            float s = uRadius * (1.5 + ${i.toFixed(1)} * 0.65) * (1.15 - 0.35 * smoothstep(0.0, 0.9, uPhase));
            float a = uTime * ${(i%2===0?1.3:-1.6).toFixed(2)} + ${(i*0.9).toFixed(2)};
            float c = cos(a), si = sin(a);
            vec2 q = vec2(position.x * c - position.y * si, position.x * si + position.y * c) * s;
            vec3 p = vec3(q.x, 1.3 + q.y * 0.35 + ${(i*0.18-0.25).toFixed(2)}, q.y * 0.93);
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
        if(charge>0.01){
          ctx.emitLight({color:lightHex,position:[0,1.3,0],intensity:4.5*charge,distance:8})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
