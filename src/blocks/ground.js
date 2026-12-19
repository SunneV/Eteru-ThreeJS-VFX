import {defineBlock} from '../core/blocks.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,clamp,
  createShardBase,createTracker,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

// 19. blk-ground-wave
defineBlock({
  ...blockMeta('blk-ground-wave'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segR=Math.max(16,Math.round(48*ctx.lodFactor))
    const segRad=Math.max(6,Math.round(14*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uMaxR:{value:params.maxRadius},
      uBand:{value:params.bandWidth},
      uHeight:{value:params.height},
      uLobes:{value:params.lobes}
    }
    uniforms.uIntensity.value=params.intensity

    // Radial displaced floor crest ring
    const ringGeo=new T.RingGeometry(0.15,1,segR,segRad).rotateX(-Math.PI*0.5)
    const waveMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uMaxR, uBand, uHeight, uLobes;
        varying vec2 vPosXZ;
        varying float vDist;
        void main(){
          float front = 0.25 + (uMaxR - 0.25) * (1.0 - pow(1.0 - sat(uPhase), 2.1));
          float r = length(position.xz);
          float a = atan(position.z, position.x);
          float lobe = 1.0 + 0.14 * sin(a * uLobes + uPhase * 4.0);
          float worldR = r * uMaxR * lobe;
          float dFront = abs(worldR - front) / max(0.1, uBand);
          float crest = exp(-dFront * dFront * 2.2);
          vDist = (worldR - front) / max(0.1, uBand);
          vec3 p = vec3(position.x * uMaxR * lobe, 0.04 + crest * uHeight * (1.0 - uPhase * 0.4), position.z * uMaxR * lobe);
          vPosXZ = p.xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vPosXZ;
        varying float vDist;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float n = fbm(vPosXZ * 1.4 - normalize(vPosXZ + 0.001) * uTime * 2.0 + uSeed);
          float frontGlow = exp(-vDist * vDist * 2.8);
          float wake = smoothstep(-2.4, 0.15, vDist) * (1.0 - smoothstep(0.15, 0.85, vDist));
          float ragged = smoothstep(0.18, 0.85, wake * (0.65 + 0.65 * n));
          vec3 col = rampPalette(sat(frontGlow * 0.85 + n * 0.25), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((frontGlow * 0.8 + ragged * 0.7) * uEnv));
        }
      `
    })
    tracker.mesh('ground-wave',ringGeo,waveMat,3)

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const radius=.25+(params.maxRadius-.25)*(1-(1-st.p)**2.1)
        extra.mist?.wave(ctx.group,radius,st.env*Math.min(1,params.intensity))
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 20. blk-ground-crack
defineBlock({
  ...blockMeta('blk-ground-crack'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rng=ctx.jumpRng(201)
    const branches=Math.max(3,Math.round(params.branches*ctx.lodFactor))
    const segs=Math.max(8,Math.round(20*ctx.lodFactor))
    const pos=[],uv=[]
    const indices=[]
    let vOffset=0

    for(let b=0;b<branches;b++){
      const baseA=(b/branches)*Math.PI*2+(rng()-0.5)*0.38
      const reach=params.radius*(0.65+0.35*rng())
      let x=0,z=0,a=baseA
      for(let i=0;i<=segs;i++){
        const u=i/segs
        const step=reach/segs
        a+=(rng()-0.5)*0.55
        if(i>0){x+=Math.cos(a)*step;z+=Math.sin(a)*step}
        const nx=-Math.sin(a),nz=Math.cos(a)
        const w=params.crackWidth*(1-u*0.72)*Math.min(1,u*5+0.25)
        pos.push(x-nx*w,0.04,z-nz*w,x+nx*w,0.04,z+nz*w)
        uv.push(u,0,u,1)
      }
      indices.push(...ctx.geo.stripIndices(segs,vOffset))
      vOffset+=(segs+1)*2
    }

    const crackGeo=ctx.geo.buildGeometry({position:[pos,3],uv:[uv,2]},indices)
    const uniforms={
      ...paletteUniforms(ctx),
      uHeat:{value:params.glowHeat},
      uFadeTail:{value:params.fadeTail?1:0},
      uRadius:{value:params.radius}
    }
    uniforms.uIntensity.value=params.glowHeat

    const crackMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uFadeTail, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float etch = smoothstep(0.0, 0.35, uPhase) * 1.08;
          float reveal = 1.0 - smoothstep(etch - 0.08, etch, vUv.x);
          if(reveal <= 0.005) discard;
          float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float n = fbm(vec2(vUv.x * 10.0, vUv.y * 4.0) + uSeed);
          float fissure = pow(sat(across), 1.6);
          float pulse = 0.8 + 0.2 * sin(uTime * 4.5 - vUv.x * 8.0);
          float fade = uFadeTail > 0.5 ? uEnv : smoothstep(0.0, 0.08, uPhase);
          vec3 col = rampPalette(sat(fissure * 0.85 + n * 0.2), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity * pulse, sat(fissure * reveal * fade));
        }
      `
    })
    tracker.mesh('ground-cracks',crackGeo,crackMat,4)

    // Scorched floor halo
    const scorchGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const scorchMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        uniform float uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uRadius, 0.035, position.z * uRadius, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uEnv, uFadeTail, uSeed;
        varying vec2 vUv;
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float n = fbm(p * 4.0 + uSeed);
          float fade = uFadeTail > 0.5 ? uEnv : smoothstep(0.0, 0.1, uPhase);
          float alpha = exp(-r * r * 3.2) * (0.45 + 0.35 * n) * fade;
          gl_FragColor = vec4(uShadow * 0.25, sat(alpha));
        }
      `
    })
    tracker.mesh('ground-scorch',scorchGeo,scorchMat,2)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 21. blk-crater-burst
defineBlock({
  ...blockMeta('blk-crater-burst'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uBlastH:{value:params.blastHeight}
    }
    uniforms.uIntensity.value=params.intensity

    // Floor crater rim decal
    const rimGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const rimMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * (0.45 + 0.65 * smoothstep(0.0, 0.22, uPhase));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 0.04, position.z * r, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float n = fbm(p * 5.0 + uSeed);
          float rim = exp(-pow((r - 0.72) * 8.0, 2.0));
          float core = exp(-r * r * 5.0) * (1.0 - smoothstep(0.25, 0.85, uPhase));
          vec3 col = rampPalette(sat(core + rim * 0.65 + n * 0.15), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((rim * 0.8 + core) * uEnv));
        }
      `
    })
    tracker.mesh('crater-rim',rimGeo,rimMat,3)

    // Erupting plasma column
    const segs=Math.max(12,Math.round(28*ctx.lodFactor))
    const colGeo=new T.CylinderGeometry(0.95,0.42,1,segs,8,true).translate(0,0.5,0)
    const colMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius, uBlastH;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float pop = smoothstep(0.0, 0.18, uPhase) * (1.0 - smoothstep(0.55, 0.96, uPhase));
          float rad = uRadius * 0.58 * (0.65 + 0.55 * pop);
          float h = uBlastH * smoothstep(0.0, 0.25, uPhase) * (1.0 - 0.35 * smoothstep(0.6, 1.0, uPhase));
          vec3 p = vec3(position.x * rad, position.y * h, position.z * rad);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float n = fbm(vec2(vUv.x * 6.0, vUv.y * 5.0 - uTime * 5.0) + uSeed);
          float vFade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));
          float heat = sat((1.0 - vUv.y * 0.65) + n * 0.25);
          vec3 col = rampPalette(heat, uShadow, uMid, uHigh);
          float alpha = vFade * smoothstep(0.2, 0.85, n + 0.3) * (1.0 - smoothstep(0.5, 0.95, uPhase)) * uEnv;
          gl_FragColor = vec4(col * uIntensity, sat(alpha));
        }
      `
    })
    tracker.mesh('crater-blast-column',colGeo,colMat,5)

    // Ejected crater rock slabs
    const rockCount=Math.max(4,Math.round(params.rockCount*ctx.lodFactor))
    const baseRock=createShardBase(ctx,1.2,211)
    tracker.trackGeo(baseRock)
    const seeds=ctx.geo.seededArray(rockCount,4,ctx.jumpRng(213))
    const rockGeo=ctx.geo.instancedFrom(baseRock,rockCount,{aSeed:[seeds,4]})
    const rockMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        uniform float uTime, uPhase, uRadius, uBlastH;
        attribute vec4 aSeed;
        varying vec3 vNorm;
        varying float vHeat;
        void main(){
          float a = aSeed.x * 6.2831853;
          float t = uTime;
          float vRad = uRadius * (0.7 + 1.2 * aSeed.y);
          float vUp = uBlastH * (1.2 + 1.1 * aSeed.z);
          float spin = t * (3.0 + 5.0 * aSeed.w);
          float c = cos(spin), s = sin(spin);
          float sz = (0.12 + 0.16 * aSeed.w) * (1.0 - smoothstep(0.75, 1.0, uPhase));
          vec3 lp = position * sz;
          lp = vec3(lp.x * c - lp.y * s, lp.x * s + lp.y * c, lp.z);
          vec3 center = vec3(cos(a) * vRad * t, max(0.08, vUp * t - 4.9 * t * t), sin(a) * vRad * t);
          vNorm = normalize(normalMatrix * normal);
          vHeat = 1.0 - smoothstep(0.15, 0.75, uPhase);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(center + lp, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uLook;
        varying vec3 vNorm;
        varying float vHeat;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndl = sat(dot(normalize(vNorm), normalize(vec3(-0.4, 0.85, 0.4))) * 0.6 + 0.4);
          vec3 rock = mix(uShadow * 0.45, uMid * 0.65, ndl) + uHigh * vHeat * 0.45;
          gl_FragColor = vec4(rock, sat(uEnv));
        }
      `
    })
    tracker.mesh('crater-rocks',rockGeo,rockMat,4)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const flash=smoothstep(0.02,0.12,st.p)*(1-smoothstep(0.2,0.8,st.p))
        if(flash>0.01){
          ctx.emitLight({color:lightHex,position:[0,1.1,0],intensity:6.5*flash,distance:10})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 22. blk-fracture-debris
defineBlock({
  ...blockMeta('blk-fracture-debris'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const count=Math.max(4,Math.round(params.count*ctx.lodFactor))
    const baseShard=createShardBase(ctx,1.4,221)
    tracker.trackGeo(baseShard)
    const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(223))
    const geo=ctx.geo.instancedFrom(baseShard,count,{aSeed:[seeds,4]})
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uBlast:{value:params.blastSpeed},
      uLevitate:{value:params.levitate},
      uSize:{value:params.shardSize},
      uSpin:{value:params.spinRate},
      uGravity:{value:-9.81},
      uVortexPos:{value:new T.Vector3(0,1.5,0)},
      uVortexStrength:{value:0}
    }

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        uniform float uTime, uPhase, uRadius, uBlast, uLevitate, uSize, uSpin, uGravity, uVortexStrength;
        uniform vec3 uVortexPos;
        attribute vec4 aSeed;
        varying vec3 vNorm;
        varying float vRim;
        void main(){
          float a = aSeed.x * 6.2831853;
          float r0 = uRadius * (0.2 + 0.8 * aSeed.y);
          vec3 p0 = vec3(cos(a) * r0, 0.15 + 0.4 * aSeed.z, sin(a) * r0);
          vec3 dir = normalize(vec3(cos(a), 0.7 + 0.9 * aSeed.w, sin(a)));
          float t = uTime;
          // Ballistic path
          vec3 pBall = p0 + dir * (uBlast * (0.5 + 0.6 * aSeed.z)) * t + vec3(0.0, 0.5 * uGravity * t * t, 0.0);
          if(pBall.y < 0.08) pBall.y = 0.08;
          // Levitated / vortex orbital path
          float isLev = step(aSeed.w, uLevitate + clamp(uVortexStrength * 0.25, 0.0, 0.75));
          float orbitA = a + t * (1.2 + uVortexStrength * 0.8);
          float orbitR = mix(r0, max(0.35, r0 * 0.65), smoothstep(0.0, 0.6, uPhase));
          vec3 pOrbit = uVortexPos + vec3(cos(orbitA) * orbitR, (aSeed.z - 0.3) * 1.4 + sin(t * 2.2 + aSeed.x * 8.0) * 0.25, sin(orbitA) * orbitR);
          vec3 center = mix(pBall, pOrbit, isLev);
          float ang = t * uSpin * (0.5 + aSeed.y);
          float c = cos(ang), s = sin(ang);
          float sz = uSize * (0.65 + 0.7 * aSeed.z) * (1.0 - smoothstep(0.84, 1.0, uPhase));
          vec3 lp = position * sz;
          lp = vec3(lp.x * c - lp.z * s, lp.y, lp.x * s + lp.z * c);
          vNorm = normalize(normalMatrix * normal);
          vRim = isLev;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(center + lp, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uLook;
        varying vec3 vNorm;
        varying float vRim;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndl = sat(dot(normalize(vNorm), normalize(vec3(-0.35, 0.85, 0.45))) * 0.65 + 0.35);
          vec3 col = mix(uShadow * 0.55, uMid, ndl) + uHigh * (0.15 + 0.35 * vRim);
          gl_FragColor = vec4(col, sat(uEnv));
        }
      `
    })
    tracker.mesh('fracture-debris',geo,mat,4)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const f=ctx.fields([0,0.8,0])
        uniforms.uGravity.value=f.gravity?.[1]??-9.81
        if(f.vortex){
          const vp=f.vortex.position??[0,1.5,0]
          uniforms.uVortexPos.value.set(vp[0],vp[1],vp[2])
          uniforms.uVortexStrength.value=f.vortex.strength??1
        }else{
          uniforms.uVortexStrength.value=0
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
