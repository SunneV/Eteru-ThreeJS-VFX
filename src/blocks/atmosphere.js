import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,
  createTracker,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

// 23. blk-vortex-singularity
defineBlock({
  ...blockMeta('blk-vortex-singularity'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(12,Math.round(32*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uCoreR:{value:params.coreRadius},
      uHaloR:{value:params.haloRadius},
      uSwirl:{value:params.swirlSpeed}
    }
    uniforms.uIntensity.value=params.intensity

    // Dark singularity core sphere
    const coreGeo=new T.SphereGeometry(1,segs,Math.max(8,Math.round(segs*0.75)))
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        uniform float uPhase, uCoreR;
        varying vec3 vNorm, vView;
        void main(){
          float grow = smoothstep(0.0, 0.22, uPhase) * (1.0 - smoothstep(0.86, 1.0, uPhase));
          float r = uCoreR * (0.3 + 0.75 * grow);
          vec3 p = position * r + vec3(0.0, 1.4, 0.0);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float rim = pow(1.0 - ndv, 4.4);
          float razor = pow(1.0 - ndv, 8.5);
          vec3 abyss = vec3(0.004, 0.004, 0.008);
          vec3 einsteinRim = mix(uMid * 0.9, vec3(1.0, 0.99, 1.0) * 2.4, sat(razor * 1.4));
          vec3 col = mix(abyss, einsteinRim * uIntensity, sat(rim * 1.15));
          gl_FragColor = vec4(col, sat((0.97 + 0.03 * rim) * uEnv));
        }
      `
    })
    tracker.mesh('vortex-core',coreGeo,coreMat,4)

    // Lensing accretion halo disc
    const haloGeo=new T.PlaneGeometry(2,2)
    const haloMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uHaloR;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uHaloR * (0.55 + 0.55 * smoothstep(0.0, 0.3, uPhase));
          vec3 p = vec3(position.x * r, 1.4 + position.y * r * 0.36, position.y * r * 0.93);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSwirl, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float a = atan(p.y, p.x);
          float swirlA = a + 4.2 / max(0.16, r) - uTime * uSwirl * 3.1;
          float n = fbm(vec2(cos(swirlA) * r * 3.4, sin(swirlA) * r * 3.4) + uSeed);
          float spiralWave = smoothstep(0.28, 0.92, sin(swirlA * 3.0 + n * 2.2) * 0.5 + 0.5);
          float ring = exp(-pow((r - 0.52) * 5.2, 2.0)) * (0.35 + 0.85 * spiralWave);
          float einstein = exp(-pow((r - 0.28) * 14.0, 2.0));
          float doppler = 0.65 + 0.35 * cos(a - 0.8);
          vec3 indigo = mix(uShadow * 0.55, vec3(0.14, 0.18, 0.42), 0.5);
          vec3 silverWhite = mix(uHigh, vec3(0.95, 0.97, 1.0) * 1.45, 0.65);
          vec3 col = mix(indigo, silverWhite, sat(spiralWave * 0.72 + einstein * 0.95));
          col = mix(col, vec3(1.0, 0.99, 1.0) * 1.9, einstein * 0.85);
          float alpha = sat((ring + einstein * 1.15) * doppler * (1.0 - smoothstep(0.84, 1.0, r)) * uEnv);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })
    tracker.mesh('vortex-halo',haloGeo,haloMat,5)

    // Inward spiraling debris wisps
    const wispCount=Math.max(6,Math.round(params.wispCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(wispCount,4,ctx.jumpRng(231))
    const wispGeo=ctx.geo.instancedPlane({count:wispCount,attributes:{aSeed:[seeds,4]}})
    const wispMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uCoreR, uHaloR, uSwirl;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float life = fract(aSeed.x + uTime * (0.55 + 0.5 * aSeed.y));
          float r = mix(uHaloR * 1.15, uCoreR * 0.8, life);
          float a = aSeed.z * 6.2831853 + life * uSwirl * 3.5;
          float y = 1.4 + (aSeed.w - 0.5) * 1.4 * (1.0 - life);
          vec3 p = vec3(cos(a) * r, y, sin(a) * r);
          vec3 vel = normalize(vec3(-sin(a) * r - cos(a) * 0.8, (1.4 - y) * 0.5, cos(a) * r - sin(a) * 0.8));
          vFade = sin(life * 3.14159265);
          float sz = 0.05 + 0.06 * aSeed.y;
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.6, sz * 3.2);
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
    tracker.mesh('vortex-wisps',wispGeo,wispMat,6)

    const lightHex='#'+new T.Color(ctx.palette[1]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const climax=smoothstep(0.65,0.82,st.p)*(1-smoothstep(0.86,1,st.p))
        if(st.env>0.02){
          ctx.emitLight({color:lightHex,position:[0,1.4,0],intensity:4.0*st.env,distance:10})
        }
        if(params.postStrength>0&&climax>0.01){
          ctx.emitPost({
            whiteout:params.postStrength*0.4*climax,
            bloomSpike:params.postStrength*2.4*climax,
            exposureBoost:1+params.postStrength*0.6*climax
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 24. blk-shockwave-ring
defineBlock({
  ...blockMeta('blk-shockwave-ring'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const tSegs=Math.max(16,Math.round(48*ctx.lodFactor))
    const rSegs=Math.max(8,Math.round(14*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uMaxR:{value:params.maxRadius},
      uTubeR:{value:params.tubeRadius}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.position.set(0,1.2,0)
    holder.rotation.set(params.tiltX*DEG,0,params.tiltZ*DEG)
    tracker.add(holder)

    const torusGeo=new T.TorusGeometry(1,0.12,rSegs,tSegs)
    const torusMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uMaxR, uTubeR;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float expand = 0.15 + 0.85 * (1.0 - pow(1.0 - sat(uPhase), 2.8));
          float r = uMaxR * expand;
          float thick = uTubeR * (1.2 - 0.7 * sat(uPhase));
          // Re-extrude torus ring smoothly around unit circle
          vec3 ringPos = normalize(vec3(position.x, position.y, 0.0));
          vec3 offset = position - ringPos;
          vec3 p = ringPos * r + offset * (thick / 0.12);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float ripple = 0.75 + 0.25 * sin(vUv.x * 37.699 - uTime * 8.0);
          float fade = (1.0 - smoothstep(0.45, 1.0, uPhase)) * smoothstep(0.0, 0.06, uPhase);
          vec3 col = rampPalette(sat(fres * 0.7 + 0.3), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((0.4 + 0.6 * fres) * ripple * fade * uEnv));
        }
      `
    })
    tracker.mesh('shockwave-torus',torusGeo,torusMat,5,holder)

    const discGeo=new T.PlaneGeometry(2,2)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uMaxR;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uMaxR * (0.2 + 0.9 * (1.0 - pow(1.0 - sat(uPhase), 2.8)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * r, 0.0, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ring = exp(-pow((r - 0.85) * 12.0, 2.0));
          float fade = 1.0 - smoothstep(0.4, 1.0, uPhase);
          vec3 col = rampPalette(ring, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(ring * 0.75 * fade * uEnv));
        }
      `
    })
    tracker.mesh('shockwave-mach-disc',discGeo,discMat,4,holder)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 25. blk-aura-halo
defineBlock({
  ...blockMeta('blk-aura-halo'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(14,Math.round(32*ctx.lodFactor))
    const segY=Math.max(6,Math.round(12*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uHeight:{value:params.height},
      uRise:{value:params.riseSpeed}
    }
    uniforms.uIntensity.value=params.intensity

    const cylGeo=new T.CylinderGeometry(1.18,0.85,1,segX,segY,true).translate(0,0.5,0)
    const cylMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRadius, uHeight, uRise;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float flare = 1.0 + 0.1 * sin(uv.y * 8.0 - uTime * uRise * 4.0 + uv.x * 12.566);
          vec3 p = vec3(position.x * uRadius * flare, position.y * uHeight, position.z * uRadius * flare);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uRise, uSeed;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 1.5);
          float n = fbm(vec2(vUv.x * 7.0, vUv.y * 4.5 - uTime * uRise * 2.2) + uSeed);
          float streaks = smoothstep(0.25, 0.85, n + 0.25 * sin(vUv.x * 24.0 + n * 3.0));
          float vFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          vec3 col = rampPalette(sat(1.0 - vUv.y * 0.6 + n * 0.25), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(streaks * vFade * (0.45 + 0.65 * fres) * uEnv));
        }
      `
    })
    tracker.mesh('aura-cylinder',cylGeo,cylMat,4)

    const wispCount=Math.max(4,Math.round(params.wispCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(wispCount,4,ctx.jumpRng(241))
    const wispGeo=ctx.geo.instancedPlane({count:wispCount,attributes:{aSeed:[seeds,4]}})
    const wispMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRadius, uHeight, uRise;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float h = fract(aSeed.x + uTime * uRise * (0.32 + 0.25 * aSeed.y));
          float a = aSeed.z * 6.2831853 + uTime * 0.7;
          float r = uRadius * (0.7 + 0.45 * aSeed.w);
          vec3 p = vec3(cos(a) * r, h * uHeight, sin(a) * r);
          vFade = sin(h * 3.14159265);
          float sz = 0.06 + 0.06 * aSeed.w;
          gl_Position = projectionMatrix * streakMV(p, vec3(0.0, 1.0, 0.0), position.xy, sz * 0.65, sz * 2.8);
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
    tracker.mesh('aura-wisps',wispGeo,wispMat,5)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 26. blk-dust-shaft
defineBlock({
  ...blockMeta('blk-dust-shaft'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(12,Math.round(28*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uHeight:{value:params.height}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.rotation.z=params.tilt*DEG
    tracker.add(holder)

    const coneGeo=new T.CylinderGeometry(0.45,1.25,1,segX,4,true).translate(0,0.5,0)
    const coneMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uRadius, uHeight;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          vec3 p = vec3(position.x * uRadius, position.y * uHeight, position.z * uRadius);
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
          float softEdge = pow(abs(dot(normalize(vNorm), normalize(vView))), 1.45);
          float rays = 0.65 + 0.35 * sin(vUv.x * 25.1327 + uTime * 0.4 + uSeed);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
          vec3 col = rampPalette(sat(vUv.y * 0.5 + 0.4), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(softEdge * rays * vFade * 0.42 * uEnv));
        }
      `
    })
    tracker.mesh('dust-shaft-cone',coneGeo,coneMat,3,holder)

    const moteCount=Math.max(4,Math.round(params.moteCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(moteCount,4,ctx.jumpRng(251))
    const moteGeo=ctx.geo.instancedPlane({count:moteCount,attributes:{aSeed:[seeds,4]}})
    const moteMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRadius, uHeight;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vTwinkle;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float h = fract(aSeed.x + uTime * 0.06);
          float a = aSeed.y * 6.2831853 + sin(uTime * 0.4 + aSeed.z * 8.0) * 0.4;
          float r = uRadius * mix(1.1, 0.45, h) * (0.15 + 0.8 * aSeed.z);
          vec3 p = vec3(cos(a) * r, h * uHeight, sin(a) * r);
          vTwinkle = 0.45 + 0.55 * sin(uTime * 2.2 + aSeed.w * 20.0);
          float sz = 0.03 + 0.04 * aSeed.w;
          gl_Position = projectionMatrix * billboardMV(p, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying float vTwinkle;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 4.0);
          vec3 col = rampPalette(vTwinkle, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vTwinkle * 0.85 * uEnv));
        }
      `
    })
    tracker.mesh('dust-shaft-motes',moteGeo,moteMat,5,holder)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 27. blk-light-pulse
defineBlock({
  ...blockMeta('blk-light-pulse'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const uniforms={
      ...paletteUniforms(ctx),
      uFlareSize:{value:params.flareSize}
    }
    let flareMesh=null
    if(params.flareSize>0.01){
      const geo=new T.PlaneGeometry(2,2)
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uFlareSize, uEnv;
          varying vec2 vUv;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            float sz = uFlareSize * (0.5 + 0.8 * uEnv);
            gl_Position = projectionMatrix * billboardMV(vec3(0.0, ${params.height.toFixed(2)}, 0.0), position.xy * sz);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uLook;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 d = (vUv - 0.5) * 2.0;
            float r = length(d);
            float m = exp(-r * r * 6.0);
            vec3 col = rampPalette(m, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * 1.4, sat(m * uEnv));
          }
        `
      })
      flareMesh=tracker.mesh('light-pulse-flare',geo,mat,6)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        const peak=Math.max(0.05,Math.min(0.9,params.peakAt))
        const rise=smoothstep(0,peak,st.p)
        const fall=1-smoothstep(peak,1,st.p)
        const flick=params.pulseHz>0?(0.72+0.28*Math.sin(st.t*params.pulseHz*Math.PI*2)):1
        const env=rise*fall*flick
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=env
        if(flareMesh)flareMesh.visible=env>0.005
        ctx.emitLight({
          color:lightHex,
          position:[0,params.height,0],
          intensity:params.intensity*env,
          distance:params.distance
        })
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 28. blk-post-cue
defineBlock({
  ...blockMeta('blk-post-cue'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const uniforms={
      ...paletteUniforms(ctx),
      uGlow:{value:params.markerGlow}
    }
    let marker=null
    if(params.markerGlow>0.01){
      const geo=new T.PlaneGeometry(2,2)
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uEnv;
          varying vec2 vUv;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            float sz = 0.75 * (0.4 + 0.8 * uEnv);
            gl_Position = projectionMatrix * billboardMV(vec3(0.0, 1.2, 0.0), position.xy * sz);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uGlow, uLook;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float ring = exp(-pow((r - 0.6) * 8.0, 2.0)) + exp(-r * r * 7.0) * 0.6;
            vec3 col = rampPalette(ring, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col, sat(ring * uGlow * uEnv));
          }
        `
      })
      marker=tracker.mesh('post-cue-marker',geo,mat,6)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        const peak=Math.max(0.05,Math.min(0.9,params.peakAt))
        const env=smoothstep(0,peak,st.p)*(1-smoothstep(peak,1,st.p))
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=env
        if(marker)marker.visible=env>0.005
        ctx.emitPost({
          whiteout:params.whiteout*env,
          bloomSpike:params.bloomSpike*env,
          exposureBoost:1+(params.exposureBoost-1)*env
        })
      },
      dispose:()=>tracker.dispose()
    }
  }
})
