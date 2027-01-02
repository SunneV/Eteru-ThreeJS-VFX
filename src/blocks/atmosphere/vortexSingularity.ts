import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,smoothstep,timeState
} from '../shared.js'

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
